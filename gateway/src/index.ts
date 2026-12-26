import { DurableObject } from "cloudflare:workers";

const MAX_FILE_BYTES = 25 * 1024 * 1024;
const MAX_MEDIA_INPUT_BYTES = 100 * 1024 * 1024;
const ESTIMATED_COMPUTE_SECONDS = 60;
const MEDIA_ESTIMATED_COMPUTE_SECONDS = 100;
const JOB_TTL_SECONDS = 15 * 60;
const RETRYABLE_STATUS = new Set([408, 429, 500, 502, 503, 504]);
const PHASE6_TOOLS = new Set(["compress-pdf", "protect-pdf"]);
const PHASE7_TOOLS = new Map([
  ["docx-to-pdf", { extension: ".docx", mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" }],
  ["pptx-to-pdf", { extension: ".pptx", mime: "application/vnd.openxmlformats-officedocument.presentationml.presentation" }],
  ["xlsx-to-pdf", { extension: ".xlsx", mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }],
]);
const PHASE8_TOOLS = new Map([
  ["extract-audio", { extensions: [".mp4", ".mov", ".m4v", ".webm", ".mkv", ".avi"] }],
  ["video-to-gif", { extensions: [".mp4", ".mov", ".m4v", ".webm", ".mkv", ".avi"] }],
  ["compress-video", { extensions: [".mp4", ".mov", ".m4v", ".webm", ".mkv", ".avi"] }],
]);

function inputLimit(tool: string): number {
  return PHASE8_TOOLS.has(tool) ? MAX_MEDIA_INPUT_BYTES : MAX_FILE_BYTES;
}

function mediaToolEnabled(env: Env, tool: string): boolean {
  const disabled = new Set((env.MEDIA_FFMPEG_DISABLED_TOOLS ?? "").split(",").map((value) => value.trim()).filter(Boolean));
  return String(env.MEDIA_FFMPEG_ENABLED) === "true" && !disabled.has(tool);
}

type JobState =
  | "created"
  | "uploading"
  | "uploaded"
  | "queued"
  | "processing"
  | "completed"
  | "failed"
  | "deleted"
  | "cleanup_pending";

interface JobRow {
  id: string;
  tool: string;
  state: JobState;
  filename: string;
  input_mime: string;
  input_size: number | null;
  input_key: string;
  output_key: string | null;
  output_name: string | null;
  output_size: number | null;
  options_json: string;
  idempotency_hash: string;
  upload_token_hash: string;
  access_token_hash: string;
  created_at: number;
  updated_at: number;
  expires_at: number;
  attempt_count: number;
  estimated_compute_seconds: number;
  estimated_egress_bytes: number;
  actual_compute_seconds: number;
  actual_egress_bytes: number;
  error_code: string | null;
}

interface GateUsage {
  reservedJobs: number;
  usedJobs: number;
  reservedComputeSeconds: number;
  usedComputeSeconds: number;
  reservedEgressBytes: number;
  usedEgressBytes: number;
}

interface Reservation {
  day: string;
  month: string;
  computeSeconds: number;
  egressBytes: number;
  ipHash: string;
}

interface JobMessage {
  version: 1;
  jobId: string;
}

const emptyUsage = (): GateUsage => ({
  reservedJobs: 0,
  usedJobs: 0,
  reservedComputeSeconds: 0,
  usedComputeSeconds: 0,
  reservedEgressBytes: 0,
  usedEgressBytes: 0,
});

const json = (value: unknown, status = 200, headers?: HeadersInit) =>
  Response.json(value, { status, headers });

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/u, "");
}

function fromBase64Url(value: string): Uint8Array {
  const normalized = value.replaceAll("-", "+").replaceAll("_", "/");
  const binary = atob(normalized + "=".repeat((4 - (normalized.length % 4)) % 4));
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function hmac(secret: string, value: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  return toBase64Url(new Uint8Array(signature));
}

async function tokenHash(value: string): Promise<string> {
  return sha256(value);
}

async function passwordKey(secret: string): Promise<CryptoKey> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret));
  return crypto.subtle.importKey("raw", digest, "AES-GCM", false, ["encrypt", "decrypt"]);
}

async function encryptPassword(secret: string, password: string): Promise<Uint8Array> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    await passwordKey(secret),
    new TextEncoder().encode(password),
  );
  return new TextEncoder().encode(JSON.stringify({ iv: toBase64Url(iv), cipher: toBase64Url(new Uint8Array(cipher)) }));
}

async function decryptPassword(secret: string, envelope: Uint8Array): Promise<string> {
  const value = JSON.parse(new TextDecoder().decode(envelope)) as { iv: string; cipher: string };
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: fromBase64Url(value.iv) },
    await passwordKey(secret),
    fromBase64Url(value.cipher),
  );
  return new TextDecoder().decode(plain);
}

function passwordKeyForJob(id: string): string {
  return `jobs/${id}/password.enc`;
}

async function deriveJobTokens(secret: string, id: string, idempotencyKey: string) {
  const material = `${id}\n${idempotencyKey}`;
  return {
    uploadToken: await hmac(secret, `upload\n${material}`),
    accessToken: await hmac(secret, `access\n${material}`),
  };
}

function safeFilename(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) return "file.pdf";
  const basename = value.replaceAll("\\", "/").split("/").at(-1) ?? "file.pdf";
  return basename.replace(/[^\p{L}\p{N} .()_-]/gu, "_").slice(0, 120) || "file.pdf";
}

function validOptions(tool: string, value: unknown, stagingProbe: boolean): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const options = value as Record<string, unknown>;
  if (tool === "compress-pdf") {
    return Object.keys(options).length === 1 &&
      ["screen", "ebook", "printer"].includes(String(options.preset))
      ? { preset: options.preset }
      : null;
  }
  if (tool === "protect-pdf") {
    // Password material is sent separately during Phase 6 and never stored in D1 or Queue messages.
    return Object.keys(options).length === 0 ? {} : null;
  }
  if (PHASE7_TOOLS.has(tool)) return Object.keys(options).length === 0 ? {} : null;
  if (tool === "extract-audio") return Object.keys(options).length === 0 ? {} : null;
  if (tool === "video-to-gif") {
    const { start, duration, width, fps } = options;
    return Object.keys(options).length === 4 &&
      typeof start === "number" && Number.isFinite(start) && start >= 0 &&
      typeof duration === "number" && Number.isFinite(duration) && duration >= 1 && duration <= 30 &&
      [320, 480, 640].includes(Number(width)) && Number.isInteger(width) &&
      [5, 8, 10, 12, 15].includes(Number(fps)) && Number.isInteger(fps)
      ? { start, duration, width, fps }
      : null;
  }
  if (tool === "compress-video") {
    return Object.keys(options).length === 1 && ["balanced", "smaller"].includes(String(options.preset))
      ? { preset: options.preset }
      : null;
  }
  if (tool === "pipeline-probe" && stagingProbe) {
    const delayMs = options.delayMs ?? 0;
    return Object.keys(options).every((key) => key === "delayMs") &&
      Number.isInteger(delayMs) && Number(delayMs) >= 0 && Number(delayMs) <= 120_000
      ? { delayMs: Number(delayMs) }
      : null;
  }
  return null;
}

async function readJson(request: Request, maximumBytes = 16 * 1024): Promise<unknown> {
  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > maximumBytes) throw new Error("BODY_TOO_LARGE");
  const bytes = await request.arrayBuffer();
  if (bytes.byteLength > maximumBytes) throw new Error("BODY_TOO_LARGE");
  try {
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw new Error("INVALID_JSON");
  }
}

function responseWithCors(request: Request, env: Env, response: Response): Response {
  const origin = request.headers.get("origin");
  if (!origin || !env.CORS_ORIGINS.split(",").includes(origin)) return response;
  const headers = new Headers(response.headers);
  headers.set("access-control-allow-origin", origin);
  headers.set("access-control-allow-methods", "GET,POST,PUT,DELETE,OPTIONS");
  headers.set("access-control-allow-headers", "authorization,content-type,idempotency-key,x-kovert-file-size,x-kovert-probe-token,x-kovert-admin-token");
  headers.set("access-control-max-age", "600");
  headers.append("vary", "Origin");
  return new Response(response.body, { status: response.status, headers });
}

function gateStub(env: Env): DurableObjectStub {
  return env.ADMISSION_GATE.get(env.ADMISSION_GATE.idFromName("global"));
}

async function gateCall<T>(env: Env, action: string, body: Record<string, unknown>): Promise<T> {
  const response = await gateStub(env).fetch(`https://gate.internal/${action}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = (await response.json()) as T & { ok?: boolean };
  if (!response.ok || result.ok === false) {
    const code = (result as { code?: unknown }).code;
    throw new Error(typeof code === "string" ? code : "ADMISSION_GATE_UNAVAILABLE");
  }
  return result;
}

async function constantTimeSecretEqual(provided: string, expected: string): Promise<boolean> {
  const a = await sha256(provided);
  const b = await sha256(expected);
  let difference = 0;
  for (let index = 0; index < a.length; index += 1) difference |= a.charCodeAt(index) ^ b.charCodeAt(index);
  return difference === 0;
}

function bearer(request: Request): string | null {
  const match = /^Bearer\s+([A-Za-z0-9_-]{32,128})$/u.exec(request.headers.get("authorization") ?? "");
  return match?.[1] ?? null;
}

async function authorizedJob(request: Request, env: Env, job: JobRow, tokenColumn: "upload_token_hash" | "access_token_hash") {
  const token = bearer(request);
  if (!token) return false;
  return constantTimeSecretEqual(await tokenHash(token), job[tokenColumn]);
}

function cloudRunUrl(value: string): string {
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error("CLOUD_RUN_NOT_CONFIGURED");
  }
  if (parsed.protocol !== "https:" || !parsed.hostname.endsWith(".run.app")) {
    throw new Error("CLOUD_RUN_URL_INVALID");
  }
  return parsed.origin;
}

function localProcessorUrl(env: Env): string {
  if (env.LOCAL_PROCESSOR_MODE !== "true") throw new Error("CLOUD_RUN_NOT_CONFIGURED");
  let parsed: URL;
  try {
    parsed = new URL(env.LOCAL_PROCESSOR_URL ?? "");
  } catch {
    throw new Error("LOCAL_PROCESSOR_URL_INVALID");
  }
  if (parsed.protocol !== "http:" || !["localhost", "127.0.0.1", "[::1]"].includes(parsed.hostname) ||
    parsed.username || parsed.password || parsed.pathname !== "/" || parsed.search || parsed.hash) {
    throw new Error("LOCAL_PROCESSOR_URL_INVALID");
  }
  return parsed.origin;
}

async function googleIdToken(env: Env, audience: string): Promise<string> {
  if (!env.GOOGLE_SERVICE_ACCOUNT_JSON) throw new Error("GOOGLE_IDENTITY_INVALID");
  const serviceAccount = JSON.parse(env.GOOGLE_SERVICE_ACCOUNT_JSON) as {
    client_email: string;
    private_key: string;
    token_uri?: string;
  };
  if (!serviceAccount.client_email || !serviceAccount.private_key) throw new Error("GOOGLE_IDENTITY_INVALID");

  const now = Math.floor(Date.now() / 1000);
  const header = toBase64Url(new TextEncoder().encode(JSON.stringify({ alg: "RS256", typ: "JWT" })));
  const claims = toBase64Url(new TextEncoder().encode(JSON.stringify({
    iss: serviceAccount.client_email,
    scope: "https://www.googleapis.com/auth/cloud-platform",
    aud: serviceAccount.token_uri ?? "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 600,
  })));
  const unsigned = `${header}.${claims}`;
  const pem = serviceAccount.private_key.replaceAll("-----BEGIN PRIVATE KEY-----", "")
    .replaceAll("-----END PRIVATE KEY-----", "").replaceAll(/\s/gu, "");
  const pkcs8 = Uint8Array.from(fromBase64Url(pem.replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/u, "")));
  const privateKey = await crypto.subtle.importKey(
    "pkcs8",
    pkcs8,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", privateKey, new TextEncoder().encode(unsigned));
  const assertion = `${unsigned}.${toBase64Url(new Uint8Array(signature))}`;
  const tokenResponse = await fetch(serviceAccount.token_uri ?? "https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  if (!tokenResponse.ok) throw new Error("GOOGLE_ACCESS_TOKEN_FAILED");
  const tokenBody = (await tokenResponse.json()) as { access_token?: string };
  if (!tokenBody.access_token) throw new Error("GOOGLE_ACCESS_TOKEN_FAILED");

  const identityResponse = await fetch(
    `https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/${encodeURIComponent(serviceAccount.client_email)}:generateIdToken`,
    {
      method: "POST",
      headers: {
        authorization: `Bearer ${tokenBody.access_token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ audience, includeEmail: true }),
    },
  );
  if (!identityResponse.ok) throw new Error("GOOGLE_ID_TOKEN_FAILED");
  const identityBody = (await identityResponse.json()) as { token?: string };
  if (!identityBody.token) throw new Error("GOOGLE_ID_TOKEN_FAILED");
  return identityBody.token;
}

async function getJob(env: Env, id: string) {
  return env.DB.prepare("SELECT * FROM jobs WHERE id = ?1").bind(id).first<JobRow>();
}

async function jobStatus(job: JobRow) {
  return {
    version: 1,
    jobId: job.id,
    state: job.state,
    expiresAt: job.expires_at,
    output: job.state === "completed"
      ? { name: job.output_name, bytes: job.output_size, href: `/v1/jobs/${job.id}/download` }
      : null,
    error: job.error_code ? { code: job.error_code } : null,
  };
}

async function markFailed(env: Env, job: JobRow, code: string, computeSeconds = 0) {
  const now = Math.floor(Date.now() / 1000);
  const changed = await env.DB.prepare(
    "UPDATE jobs SET state = 'failed', error_code = ?2, actual_compute_seconds = ?3, updated_at = ?4 WHERE id = ?1 AND state NOT IN ('completed', 'deleted', 'cleanup_pending')",
  ).bind(job.id, code, computeSeconds, now).run();
  if (changed.meta.changes !== 1) return;
  await env.JOBS.delete([
    job.input_key,
    ...(job.output_key ? [job.output_key] : []),
    ...(job.tool === "protect-pdf" ? [passwordKeyForJob(job.id)] : []),
  ]).catch(() => undefined);
  await gateCall(env, "reconcile", {
    jobId: job.id,
    actualComputeSeconds: computeSeconds,
    actualEgressBytes: 0,
  });
}

async function createJob(request: Request, env: Env): Promise<Response> {
  if (!env.JOB_TOKEN_SECRET || env.JOB_TOKEN_SECRET.length < 32) {
    return json({ error: { code: "GATEWAY_NOT_CONFIGURED" } }, 503);
  }
  const idempotencyKey = request.headers.get("idempotency-key") ?? "";
  if (idempotencyKey.length < 16 || idempotencyKey.length > 128) {
    return json({ error: { code: "IDEMPOTENCY_KEY_REQUIRED" } }, 400);
  }

  const raw = await readJson(request);
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return json({ error: { code: "INVALID_REQUEST" } }, 400);
  const body = raw as Record<string, unknown>;
  const tool = typeof body.tool === "string" ? body.tool : "";
  const stagingProbe = String(env.STAGE_PROBE_ENABLED) === "true" &&
    Boolean(env.PROBE_TOKEN) &&
    await constantTimeSecretEqual(request.headers.get("x-kovert-probe-token") ?? "", env.PROBE_TOKEN ?? "");
  const office = PHASE7_TOOLS.get(tool);
  const media = PHASE8_TOOLS.get(tool);
  if (!PHASE6_TOOLS.has(tool) && !(office && String(env.OFFICE_TO_PDF_ENABLED) === "true") &&
      !(media && mediaToolEnabled(env, tool)) && !(tool === "pipeline-probe" && stagingProbe)) {
    return json({ error: { code: "TOOL_UNAVAILABLE" } }, 422);
  }
  const options = validOptions(tool, body.options ?? {}, stagingProbe);
  if (!options) return json({ error: { code: "INVALID_OPTIONS" } }, 422);
  const password = tool === "protect-pdf" && typeof body.password === "string" ? body.password : "";
  if (tool === "protect-pdf" && (!password || new TextEncoder().encode(password).length > 127)) {
    return json({ error: { code: "INVALID_OPTIONS" } }, 422);
  }
  if (tool === "protect-pdf" && (!env.PASSWORD_ENCRYPTION_SECRET || env.PASSWORD_ENCRYPTION_SECRET.length < 32)) {
    return json({ error: { code: "GATEWAY_NOT_CONFIGURED" } }, 503);
  }
  const size = body.size;
  if (typeof size !== "number" || !Number.isSafeInteger(size) || size <= 0 || size > inputLimit(tool)) {
    return json({ error: { code: "INPUT_TOO_LARGE" } }, 413);
  }
  const filename = safeFilename(body.filename);
  const mime = office ? office.mime : media ? (typeof body.mimeType === "string" && body.mimeType.startsWith("video/") ? body.mimeType : "") : body.mimeType === "application/pdf" ? "application/pdf" : "application/octet-stream";
  if (office && (!filename.toLowerCase().endsWith(office.extension) || body.mimeType !== office.mime)) {
    return json({ error: { code: "UNSUPPORTED_MEDIA_TYPE" } }, 415);
  }
  if (media && (!media.extensions.includes(filename.toLowerCase().slice(filename.lastIndexOf("."))) || !mime)) {
    return json({ error: { code: "UNSUPPORTED_MEDIA_TYPE" } }, 415);
  }
  if (!office && !media && tool !== "pipeline-probe" && mime !== "application/pdf") {
    return json({ error: { code: "UNSUPPORTED_MEDIA_TYPE" } }, 415);
  }
  const idempotencyHash = await sha256(idempotencyKey);
  const existing = await env.DB.prepare("SELECT * FROM jobs WHERE idempotency_hash = ?1")
    .bind(idempotencyHash).first<JobRow>();
  if (existing) {
    const tokens = await deriveJobTokens(env.JOB_TOKEN_SECRET, existing.id, idempotencyKey);
    return json({ ...(await jobStatus(existing)), ...tokens }, 200);
  }

  const id = crypto.randomUUID();
  const tokens = await deriveJobTokens(env.JOB_TOKEN_SECRET, id, idempotencyKey);
  const now = Math.floor(Date.now() / 1000);
  const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
  const ipHash = await hmac(env.JOB_TOKEN_SECRET, `ip\n${ip}`);
  try {
    await gateCall(env, "reserve", {
      jobId: id,
      ipHash,
      computeSeconds: media ? MEDIA_ESTIMATED_COMPUTE_SECONDS : ESTIMATED_COMPUTE_SECONDS,
      egressBytes: MAX_FILE_BYTES,
    });
  } catch (error) {
    const code = error instanceof Error ? error.message : "ADMISSION_UNAVAILABLE";
    const status = ["ADMISSION_REJECTED", "ADMISSIONS_DISABLED", "IP_RATE_LIMITED", "QUOTA_EXCEEDED"].includes(code)
      ? 429
      : 503;
    return json({ error: { code } }, status);
  }
  try {
    await env.DB.prepare(
      `INSERT INTO jobs (
        id, contract_version, tool, state, filename, input_mime, input_size, input_key,
        options_json, idempotency_hash, upload_token_hash, access_token_hash,
        created_at, updated_at, expires_at, estimated_compute_seconds, estimated_egress_bytes
      ) VALUES (?1, 1, ?2, 'created', ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?11, ?12, ?13, ?14)`,
    ).bind(
      id,
      tool,
      filename,
      mime,
      size,
      `jobs/${id}/input`,
      JSON.stringify(options),
      idempotencyHash,
      await tokenHash(tokens.uploadToken),
      await tokenHash(tokens.accessToken),
      now,
      now + JOB_TTL_SECONDS,
      media ? MEDIA_ESTIMATED_COMPUTE_SECONDS : ESTIMATED_COMPUTE_SECONDS,
      MAX_FILE_BYTES,
    ).run();
  } catch {
    await gateCall(env, "release", { jobId: id }).catch(() => undefined);
    return json({ error: { code: "JOB_CREATE_FAILED" } }, 503);
  }

  if (tool === "protect-pdf") {
    try {
      const encrypted = await encryptPassword(env.PASSWORD_ENCRYPTION_SECRET!, password);
      await env.JOBS.put(passwordKeyForJob(id), encrypted, {
        httpMetadata: { contentType: "application/octet-stream" },
      });
    } catch {
      await env.DB.prepare("UPDATE jobs SET state='deleted', error_code='PASSWORD_STORE_FAILED' WHERE id=?1").bind(id).run();
      await gateCall(env, "release", { jobId: id }).catch(() => undefined);
      return json({ error: { code: "JOB_CREATE_FAILED" } }, 503);
    }
  }

  return json({
    version: 1,
    jobId: id,
    state: "created",
    expiresAt: now + JOB_TTL_SECONDS,
    uploadToken: tokens.uploadToken,
    accessToken: tokens.accessToken,
    uploadHref: `/v1/jobs/${id}/input`,
    statusHref: `/v1/jobs/${id}`,
  }, 201);
}

async function uploadInput(request: Request, env: Env, id: string): Promise<Response> {
  const job = await getJob(env, id);
  if (!job) return json({ error: { code: "JOB_NOT_FOUND" } }, 404);
  if (!(await authorizedJob(request, env, job, "upload_token_hash"))) {
    return json({ error: { code: "JOB_ACCESS_DENIED" } }, 403);
  }
  if (job.state !== "created") return json({ error: { code: "JOB_STATE_CONFLICT" } }, 409);
  const contentLength = request.headers.get("content-length");
  const declaredSize = Number(contentLength);
  if (!contentLength || !Number.isSafeInteger(declaredSize) || declaredSize !== Number(request.headers.get("x-kovert-file-size"))) {
    return json({ error: { code: "CONTENT_LENGTH_REQUIRED" } }, 411);
  }
  if (declaredSize <= 0 || declaredSize > inputLimit(job.tool)) {
    return json({ error: { code: "INPUT_TOO_LARGE" } }, 413);
  }
  if (!request.body) return json({ error: { code: "UPLOAD_EMPTY" } }, 400);

  const now = Math.floor(Date.now() / 1000);
  const claim = await env.DB.prepare(
    "UPDATE jobs SET state = 'uploading', updated_at = ?2 WHERE id = ?1 AND state = 'created'",
  ).bind(id, now).run();
  if (claim.meta.changes !== 1) return json({ error: { code: "JOB_STATE_CONFLICT" } }, 409);

  const fixed = new FixedLengthStream(declaredSize);
  const storePromise = env.JOBS.put(job.input_key, fixed.readable, {
    httpMetadata: { contentType: job.input_mime },
    customMetadata: { jobId: id, contractVersion: "1" },
  });
  try {
    await request.body.pipeTo(fixed.writable);
    const object = await storePromise;
    const expectedSize = Number(job.input_size);
    if (!object || object.size !== declaredSize || object.size !== expectedSize) {
      await env.JOBS.delete(job.input_key);
      await env.DB.prepare("UPDATE jobs SET state='created', input_size=?3, updated_at=?2 WHERE id=?1")
        .bind(id, Math.floor(Date.now() / 1000), declaredSize).run();
      return json({ error: { code: "CONTENT_LENGTH_MISMATCH" } }, 400);
    }
    if (job.tool !== "pipeline-probe" && !PHASE7_TOOLS.has(job.tool) && !PHASE8_TOOLS.has(job.tool)) {
      const prefixObject = await env.JOBS.get(job.input_key, { range: { offset: 0, length: 5 } });
      const prefix = prefixObject ? await prefixObject.text() : "";
      if (!prefix.startsWith("%PDF-")) {
        await env.JOBS.delete(job.input_key);
        await env.DB.prepare("UPDATE jobs SET state='created', updated_at=?2 WHERE id=?1")
          .bind(id, Math.floor(Date.now() / 1000)).run();
        return json({ error: { code: "FILE_CONTENT_MISMATCH" } }, 415);
      }
    } else if (PHASE7_TOOLS.has(job.tool)) {
      const prefixObject = await env.JOBS.get(job.input_key, { range: { offset: 0, length: 4 } });
      const prefix = prefixObject ? new Uint8Array(await prefixObject.arrayBuffer()) : new Uint8Array();
      if (prefix.length !== 4 || prefix[0] !== 0x50 || prefix[1] !== 0x4b || prefix[2] !== 0x03 || prefix[3] !== 0x04) {
        await env.JOBS.delete(job.input_key);
        await env.DB.prepare("UPDATE jobs SET state='created', updated_at=?2 WHERE id=?1")
          .bind(id, Math.floor(Date.now() / 1000)).run();
        return json({ error: { code: "FILE_CONTENT_MISMATCH" } }, 415);
      }
    }
    await env.DB.prepare(
      "UPDATE jobs SET state='uploaded', input_size=?2, updated_at=?3 WHERE id=?1 AND state='uploading'",
    ).bind(id, object.size, Math.floor(Date.now() / 1000)).run();
    return json({ version: 1, jobId: id, state: "uploaded", bytes: object.size });
  } catch {
    await storePromise.catch(() => undefined);
    await env.JOBS.delete(job.input_key).catch(() => undefined);
    await env.DB.prepare("UPDATE jobs SET state='created', updated_at=?2 WHERE id=?1 AND state='uploading'")
      .bind(id, Math.floor(Date.now() / 1000)).run();
    return json({ error: { code: "UPLOAD_FAILED" } }, 400);
  }
}

async function submitJob(request: Request, env: Env, id: string): Promise<Response> {
  const job = await getJob(env, id);
  if (!job) return json({ error: { code: "JOB_NOT_FOUND" } }, 404);
  if (!(await authorizedJob(request, env, job, "access_token_hash"))) {
    return json({ error: { code: "JOB_ACCESS_DENIED" } }, 403);
  }
  if (job.state !== "uploaded") return json(await jobStatus(job), job.state === "queued" || job.state === "processing" ? 202 : 200);

  const now = Math.floor(Date.now() / 1000);
  const changed = await env.DB.prepare(
    "UPDATE jobs SET state='queued', updated_at=?2 WHERE id=?1 AND state='uploaded'",
  ).bind(id, now).run();
  if (changed.meta.changes !== 1) {
    const latest = await getJob(env, id);
    return latest ? json(await jobStatus(latest), 202) : json({ error: { code: "JOB_NOT_FOUND" } }, 404);
  }
  try {
    await env.PROCESSING_QUEUE.send({ version: 1, jobId: id } satisfies JobMessage);
  } catch {
    await env.DB.prepare("UPDATE jobs SET state='uploaded', updated_at=?2 WHERE id=?1 AND state='queued'")
      .bind(id, Math.floor(Date.now() / 1000)).run();
    return json({ error: { code: "QUEUE_UNAVAILABLE" } }, 503);
  }
  return json({ version: 1, jobId: id, state: "queued", expiresAt: job.expires_at }, 202);
}

async function downloadJob(request: Request, env: Env, job: JobRow): Promise<Response> {
  if (!(await authorizedJob(request, env, job, "access_token_hash"))) {
    return json({ error: { code: "JOB_ACCESS_DENIED" } }, 403);
  }
  if (job.expires_at <= Math.floor(Date.now() / 1000)) {
    return json({ error: { code: "OUTPUT_EXPIRED" } }, 410);
  }
  if (job.state !== "completed" || !job.output_key) {
    return json({ error: { code: "OUTPUT_NOT_READY" } }, 409);
  }
  const object = await env.JOBS.get(job.output_key);
  if (!object) return json({ error: { code: "OUTPUT_EXPIRED" } }, 410);
  const filename = (job.output_name ?? "converted.pdf").replace(/["\\\r\n]/gu, "_");
  return new Response(object.body, {
    headers: {
      "content-type": object.httpMetadata?.contentType ?? "application/octet-stream",
      "content-length": String(object.size),
      "content-disposition": `attachment; filename="${filename}"`,
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}

async function deleteJob(env: Env, job: JobRow): Promise<Response> {
  try {
    await env.JOBS.delete([
      job.input_key,
      ...(job.output_key ? [job.output_key] : []),
      ...(job.tool === "protect-pdf" ? [passwordKeyForJob(job.id)] : []),
    ]);
    await env.DB.prepare("UPDATE jobs SET state='deleted', updated_at=?2, error_code=NULL WHERE id=?1")
      .bind(job.id, Math.floor(Date.now() / 1000)).run();
    await gateCall(env, "release", { jobId: job.id });
    return json({ version: 1, jobId: job.id, state: "deleted" });
  } catch {
    await env.DB.prepare("UPDATE jobs SET state='cleanup_pending', updated_at=?2, error_code=NULL WHERE id=?1")
      .bind(job.id, Math.floor(Date.now() / 1000)).run();
    return json({ error: { code: "CLEANUP_PENDING" } }, 202);
  }
}

async function route(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  if (request.method === "OPTIONS") return new Response(null, { status: 204 });
  if (request.method === "GET" && url.pathname === "/healthz") {
    return json({ ok: true, contractVersion: 1 });
  }
  if (request.method === "POST" && url.pathname === "/v1/jobs") {
    return createJob(request, env);
  }
  if (request.method === "POST" && url.pathname === "/v1/admin/admissions") {
    if (!env.ADMIN_TOKEN || env.ADMIN_TOKEN.length < 32) {
      return json({ error: { code: "GATEWAY_NOT_CONFIGURED" } }, 503);
    }
    if (!(await constantTimeSecretEqual(request.headers.get("x-kovert-admin-token") ?? "", env.ADMIN_TOKEN))) {
      return json({ error: { code: "ADMIN_ACCESS_DENIED" } }, 403);
    }
    const body = await readJson(request, 1024) as { enabled?: unknown };
    if (typeof body.enabled !== "boolean") return json({ error: { code: "INVALID_REQUEST" } }, 400);
    await gateCall(env, "set-enabled", { enabled: body.enabled });
    return json({ version: 1, admissionsEnabled: body.enabled });
  }

  const match = /^\/v1\/jobs\/([0-9a-f-]{36})(?:\/(input|submit|download))?$/u.exec(url.pathname);
  if (!match) return json({ error: { code: "NOT_FOUND" } }, 404);
  const [, id, action] = match;
  if (action === "input" && request.method === "PUT") return uploadInput(request, env, id);

  const job = await getJob(env, id);
  if (!job) return json({ error: { code: "JOB_NOT_FOUND" } }, 404);
  if (action === "submit" && request.method === "POST") return submitJob(request, env, id);
  if (action === "download" && request.method === "GET") return downloadJob(request, env, job);
  if (!action && request.method === "GET") {
    if (!(await authorizedJob(request, env, job, "access_token_hash"))) {
      return json({ error: { code: "JOB_ACCESS_DENIED" } }, 403);
    }
    return json(await jobStatus(job));
  }
  if (!action && request.method === "DELETE") {
    if (!(await authorizedJob(request, env, job, "access_token_hash"))) {
      return json({ error: { code: "JOB_ACCESS_DENIED" } }, 403);
    }
    return deleteJob(env, job);
  }
  return json({ error: { code: "METHOD_NOT_ALLOWED" } }, 405, { allow: "GET,POST,PUT,DELETE,OPTIONS" });
}

async function processMessage(env: Env, message: JobMessage): Promise<void> {
  if (message.version !== 1 || !/^[0-9a-f-]{36}$/u.test(message.jobId)) throw new Error("INVALID_QUEUE_MESSAGE");
  const job = await getJob(env, message.jobId);
  if (!job || ["completed", "failed", "deleted", "cleanup_pending"].includes(job.state)) return;
  if (!job.input_size) throw new Error("JOB_INPUT_MISSING");
  const now = Math.floor(Date.now() / 1000);
  await env.DB.prepare(
    "UPDATE jobs SET state='processing', attempt_count=attempt_count+1, updated_at=?2 WHERE id=?1 AND state IN ('queued','processing')",
  ).bind(job.id, now).run();

  const outputKey = `jobs/${job.id}/output`;
  const existingOutput = await env.JOBS.head(outputKey);
  if (existingOutput) {
    const computeSeconds = Math.min(120, Math.max(0, Number(existingOutput.customMetadata?.computeSeconds) || 0));
    const outputName = safeFilename(existingOutput.customMetadata?.outputName ?? "converted.bin");
    await gateCall(env, "reconcile", {
      jobId: job.id,
      actualComputeSeconds: computeSeconds,
      actualEgressBytes: existingOutput.size,
    });
    await env.DB.prepare(
      `UPDATE jobs SET state='completed', output_key=?2, output_name=?3, output_size=?4,
        actual_compute_seconds=?5, actual_egress_bytes=?4, updated_at=?6, error_code=NULL WHERE id=?1`,
    ).bind(job.id, outputKey, outputName, existingOutput.size, computeSeconds, now).run();
    try {
      await env.JOBS.delete(job.input_key);
    } catch {
      await env.DB.prepare("UPDATE jobs SET error_code='INPUT_CLEANUP_PENDING', updated_at=?2 WHERE id=?1")
        .bind(job.id, Math.floor(Date.now() / 1000)).run();
    }
    if (job.tool === "protect-pdf") await env.JOBS.delete(passwordKeyForJob(job.id));
    return;
  }

  const input = await env.JOBS.get(job.input_key);
  if (!input || input.size !== job.input_size || input.size > inputLimit(job.tool)) {
    await markFailed(env, job, "INPUT_UNAVAILABLE");
    return;
  }
  const localProcessor = env.LOCAL_PROCESSOR_MODE === "true";
  const serviceUrl = localProcessor ? localProcessorUrl(env) : cloudRunUrl(env.CLOUD_RUN_SERVICE_URL);
  const idToken = localProcessor ? "local-development-only" : await googleIdToken(env, serviceUrl);
  let pdfPassword: string | undefined;
  if (job.tool === "protect-pdf") {
    if (!env.PASSWORD_ENCRYPTION_SECRET) {
      await markFailed(env, job, "PASSWORD_SECRET_UNAVAILABLE");
      return;
    }
    const encryptedPassword = await env.JOBS.get(passwordKeyForJob(job.id));
    if (!encryptedPassword) {
      await markFailed(env, job, "PASSWORD_UNAVAILABLE");
      return;
    }
    try {
      pdfPassword = await decryptPassword(env.PASSWORD_ENCRYPTION_SECRET, new Uint8Array(await encryptedPassword.arrayBuffer()));
    } catch {
      await markFailed(env, job, "PASSWORD_DECRYPT_FAILED");
      return;
    }
  }
  const envelope = toBase64Url(new TextEncoder().encode(JSON.stringify({
    version: 1,
    jobId: job.id,
    tool: job.tool,
    filename: job.filename,
    options: JSON.parse(job.options_json) as Record<string, unknown>,
  })));
  let response: Response;
  const started = Date.now();
  try {
    response = await fetch(`${serviceUrl}/v1/process`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${idToken}`,
        "content-type": job.input_mime,
        "content-length": String(input.size),
        "x-kovert-contract-version": "1",
        "x-kovert-job": envelope,
        ...(pdfPassword ? { "x-kovert-pdf-password": pdfPassword } : {}),
      },
      body: input.body,
      signal: AbortSignal.timeout(120_000),
    });
  } catch (error) {
    throw error;
  }

  if (!response.ok) {
    const computeSeconds = Math.min(120, Math.ceil((Date.now() - started) / 1000));
    if (RETRYABLE_STATUS.has(response.status)) throw new Error("CLOUD_RUN_RETRYABLE");
    let code = "PROCESSING_FAILED";
    try {
      const body = await response.json() as { error?: { code?: string } };
      if (typeof body.error?.code === "string") code = body.error.code;
    } catch {
      // Keep stable generic code; response body is not stored or logged.
    }
    await markFailed(env, job, code, computeSeconds);
    return;
  }

  const contentLength = Number(response.headers.get("content-length"));
  if (!response.body || !Number.isSafeInteger(contentLength) || contentLength <= 0 || contentLength > MAX_FILE_BYTES) {
    await markFailed(env, job, "OUTPUT_TOO_LARGE", Math.min(120, Math.ceil((Date.now() - started) / 1000)));
    return;
  }
  const outputName = safeFilename(response.headers.get("x-kovert-output-name") ?? "converted.bin");
  const computeMs = Number(response.headers.get("x-kovert-compute-ms"));
  const computeSeconds = Number.isFinite(computeMs) && computeMs >= 0
    ? Math.min(120, Math.ceil(computeMs / 1000))
    : Math.min(120, Math.ceil((Date.now() - started) / 1000));
  const fixed = new FixedLengthStream(contentLength);
  let output;
  const storePromise = env.JOBS.put(outputKey, fixed.readable, {
    httpMetadata: { contentType: response.headers.get("content-type") ?? "application/octet-stream" },
    customMetadata: {
      jobId: job.id,
      contractVersion: "1",
      outputName,
      computeSeconds: String(computeSeconds),
    },
  });
  try {
    await response.body.pipeTo(fixed.writable);
    output = await storePromise;
  } catch {
    await storePromise.catch(() => undefined);
    throw new Error("OUTPUT_STORE_FAILED");
  }
  if (!output || output.size !== contentLength) throw new Error("OUTPUT_SIZE_MISMATCH");

  await gateCall(env, "reconcile", {
    jobId: job.id,
    actualComputeSeconds: computeSeconds,
    actualEgressBytes: output.size,
  });
  await env.DB.prepare(
    `UPDATE jobs SET state='completed', output_key=?2, output_name=?3, output_size=?4,
      actual_compute_seconds=?5, actual_egress_bytes=?4, updated_at=?6, error_code=NULL WHERE id=?1`,
  ).bind(job.id, outputKey, outputName, output.size, computeSeconds, Math.floor(Date.now() / 1000)).run();
  try {
    await env.JOBS.delete(job.input_key);
  } catch {
    await env.DB.prepare("UPDATE jobs SET error_code='INPUT_CLEANUP_PENDING', updated_at=?2 WHERE id=?1")
      .bind(job.id, Math.floor(Date.now() / 1000)).run();
  }
  if (job.tool === "protect-pdf") await env.JOBS.delete(passwordKeyForJob(job.id));
}

async function processDeadLetter(env: Env, message: JobMessage) {
  if (message.version !== 1 || !/^[0-9a-f-]{36}$/u.test(message.jobId)) return;
  const job = await getJob(env, message.jobId);
  if (!job || ["completed", "deleted", "cleanup_pending"].includes(job.state)) return;
  await markFailed(env, job, "RETRY_EXHAUSTED", job.actual_compute_seconds);
}

async function cleanupExpired(env: Env) {
  const now = Math.floor(Date.now() / 1000);
  const result = await env.DB.prepare(
    `SELECT * FROM jobs WHERE expires_at <= ?1 OR state IN ('cleanup_pending', 'failed')
      OR (state='completed' AND error_code='INPUT_CLEANUP_PENDING')
      OR (state='processing' AND updated_at < ?2) LIMIT 50`,
  ).bind(now, now - 600).all<JobRow>();
  for (const job of result.results) {
    try {
      if (job.state === "failed" && job.expires_at > now) {
        await env.JOBS.delete([
          job.input_key,
          ...(job.output_key ? [job.output_key] : []),
          ...(job.tool === "protect-pdf" ? [passwordKeyForJob(job.id)] : []),
        ]);
        continue;
      }
      if (job.state === "completed" && job.error_code === "INPUT_CLEANUP_PENDING" && job.expires_at > now) {
        await env.JOBS.delete(job.input_key);
        await env.DB.prepare("UPDATE jobs SET error_code=NULL, updated_at=?2 WHERE id=?1")
          .bind(job.id, now).run();
        continue;
      }
      await env.JOBS.delete([job.input_key, ...(job.output_key ? [job.output_key] : []), ...(job.tool === "protect-pdf" ? [passwordKeyForJob(job.id)] : [])]);
      await env.DB.prepare("UPDATE jobs SET state='deleted', updated_at=?2 WHERE id=?1")
        .bind(job.id, now).run();
      await gateCall(env, "release", { jobId: job.id });
    } catch {
      if (job.state === "failed" && job.expires_at > now) continue;
      await env.DB.prepare("UPDATE jobs SET state='cleanup_pending', updated_at=?2 WHERE id=?1")
        .bind(job.id, now).run();
    }
  }
}

export class AdmissionGate extends DurableObject<Env> {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== "POST") return json({ ok: false }, 405);
    let body: Record<string, unknown>;
    try {
      body = await request.json() as Record<string, unknown>;
    } catch {
      return json({ ok: false }, 400);
    }
    const action = new URL(request.url).pathname.slice(1);
    if (action === "set-enabled" && typeof body.enabled === "boolean") {
      await this.ctx.storage.put("admissions_enabled", body.enabled);
      return json({ ok: true, enabled: body.enabled });
    }
    if (action === "reserve") return this.reserve(body);
    if (action === "release") return this.reconcile(body, 0, 0);
    if (action === "reconcile") {
      return this.reconcile(body, Number(body.actualComputeSeconds) || 0, Number(body.actualEgressBytes) || 0);
    }
    return json({ ok: false }, 404);
  }

  private async reserve(body: Record<string, unknown>): Promise<Response> {
    const jobId = String(body.jobId ?? "");
    const ipHash = String(body.ipHash ?? "");
    const computeSeconds = Number(body.computeSeconds);
    const egressBytes = Number(body.egressBytes);
    if (!jobId || !ipHash || !Number.isSafeInteger(computeSeconds) || !Number.isSafeInteger(egressBytes)) {
      return json({ ok: false }, 400);
    }
    const now = Math.floor(Date.now() / 1000);
    const date = new Date(now * 1000);
    const day = date.toISOString().slice(0, 10);
    const month = day.slice(0, 7);
    const outcome = await this.ctx.storage.transaction(async (transaction) => {
      const existing = await transaction.get<Reservation>(`reservation:${jobId}`);
      if (existing) return { ok: true, duplicate: true };
      if (!(await transaction.get<boolean>("admissions_enabled") ?? true)) return { ok: false, code: "ADMISSIONS_DISABLED" };

      const rateKey = `rate:${ipHash}`;
      const rate = (await transaction.get<number[]>(rateKey) ?? []).filter((stamp) => stamp > now - 3600);
      if (rate.length >= 3) return { ok: false, code: "IP_RATE_LIMITED" };
      const daily = await transaction.get<GateUsage>(`usage:day:${day}`) ?? emptyUsage();
      const monthly = await transaction.get<GateUsage>(`usage:month:${month}`) ?? emptyUsage();
      if (daily.reservedJobs + daily.usedJobs >= 4 || monthly.reservedJobs + monthly.usedJobs >= 16 ||
          daily.reservedComputeSeconds + daily.usedComputeSeconds + computeSeconds > 300 ||
          monthly.reservedComputeSeconds + monthly.usedComputeSeconds + computeSeconds > 1200 ||
          daily.reservedEgressBytes + daily.usedEgressBytes + egressBytes > 100 * 1024 * 1024 ||
          monthly.reservedEgressBytes + monthly.usedEgressBytes + egressBytes > 400 * 1024 * 1024) {
        return { ok: false, code: "QUOTA_EXCEEDED" };
      }
      rate.push(now);
      daily.reservedJobs += 1;
      daily.reservedComputeSeconds += computeSeconds;
      daily.reservedEgressBytes += egressBytes;
      monthly.reservedJobs += 1;
      monthly.reservedComputeSeconds += computeSeconds;
      monthly.reservedEgressBytes += egressBytes;
      await transaction.put(rateKey, rate);
      await transaction.put(`usage:day:${day}`, daily);
      await transaction.put(`usage:month:${month}`, monthly);
      await transaction.put(`reservation:${jobId}`, { day, month, computeSeconds, egressBytes, ipHash } satisfies Reservation);
      return { ok: true, duplicate: false };
    });
    return json(outcome, outcome.ok ? 200 : outcome.code === "IP_RATE_LIMITED" || outcome.code === "QUOTA_EXCEEDED" ? 429 : 503);
  }

  private async reconcile(body: Record<string, unknown>, actualComputeSeconds: number, actualEgressBytes: number): Promise<Response> {
    const jobId = String(body.jobId ?? "");
    if (!jobId) return json({ ok: false }, 400);
    const outcome = await this.ctx.storage.transaction(async (transaction) => {
      const reservation = await transaction.get<Reservation>(`reservation:${jobId}`);
      if (!reservation) return { ok: true, duplicate: true };
      const dayKey = `usage:day:${reservation.day}`;
      const monthKey = `usage:month:${reservation.month}`;
      const daily = await transaction.get<GateUsage>(dayKey) ?? emptyUsage();
      const monthly = await transaction.get<GateUsage>(monthKey) ?? emptyUsage();
      const compute = Math.max(0, Math.min(120, Math.ceil(actualComputeSeconds)));
      const egress = Math.max(0, Math.min(MAX_FILE_BYTES, Math.ceil(actualEgressBytes)));
      daily.reservedJobs = Math.max(0, daily.reservedJobs - 1);
      daily.reservedComputeSeconds = Math.max(0, daily.reservedComputeSeconds - reservation.computeSeconds);
      daily.reservedEgressBytes = Math.max(0, daily.reservedEgressBytes - reservation.egressBytes);
      daily.usedJobs += compute > 0 || egress > 0 ? 1 : 0;
      daily.usedComputeSeconds += compute;
      daily.usedEgressBytes += egress;
      monthly.reservedJobs = Math.max(0, monthly.reservedJobs - 1);
      monthly.reservedComputeSeconds = Math.max(0, monthly.reservedComputeSeconds - reservation.computeSeconds);
      monthly.reservedEgressBytes = Math.max(0, monthly.reservedEgressBytes - reservation.egressBytes);
      monthly.usedJobs += compute > 0 || egress > 0 ? 1 : 0;
      monthly.usedComputeSeconds += compute;
      monthly.usedEgressBytes += egress;
      await transaction.put(dayKey, daily);
      await transaction.put(monthKey, monthly);
      await transaction.delete(`reservation:${jobId}`);
      return { ok: true, duplicate: false };
    });
    return json(outcome);
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    try {
      const response = await route(request, env);
      return responseWithCors(request, env, response);
    } catch (error) {
      const code = error instanceof Error ? error.message : "INTERNAL_ERROR";
      const status = code === "ADMISSION_REJECTED" ? 429 : code === "BODY_TOO_LARGE" ? 413 : code === "INVALID_JSON" ? 400 : 503;
      return responseWithCors(request, env, json({ error: { code } }, status));
    }
  },

  async queue(batch: MessageBatch<JobMessage>, env: Env): Promise<void> {
    for (const message of batch.messages) {
      if (batch.queue.endsWith("-dlq")) {
        await processDeadLetter(env, message.body);
      } else {
        await processMessage(env, message.body);
      }
    }
  },

  async scheduled(_controller: ScheduledController, env: Env): Promise<void> {
    await cleanupExpired(env);
  },
} satisfies ExportedHandler<Env, JobMessage>;
