<script lang="ts">
  import { getContext } from "svelte";
  import { PREFERENCES_CONTEXT, type Preferences } from "$lib/features/preferences/preferences-context";

  type OfficeOperation = "docx-to-pdf" | "pptx-to-pdf" | "xlsx-to-pdf";
  let { operation }: { operation: OfficeOperation } = $props();

  const API = import.meta.env.VITE_GATEWAY_URL?.replace(/\/$/u, "") ?? "";
  const OFFICE_ENABLED = import.meta.env.VITE_OFFICE_TO_PDF_ENABLED === "true";
  const preferences = getContext<Preferences>(PREFERENCES_CONTEXT);
  const config = $derived({
    "docx-to-pdf": { extension: ".docx", mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", title: { en: "Word to PDF", id: "Word ke PDF" } },
    "pptx-to-pdf": { extension: ".pptx", mime: "application/vnd.openxmlformats-officedocument.presentationml.presentation", title: { en: "PowerPoint to PDF", id: "PowerPoint ke PDF" } },
    "xlsx-to-pdf": { extension: ".xlsx", mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", title: { en: "Excel to PDF", id: "Excel ke PDF" } },
  }[operation]);
  const isId = $derived(preferences.language === "id");
  let file = $state<File | null>(null);
  let busy = $state(false);
  let status = $state("");
  let error = $state("");
  let downloadUrl = $state("");
  let outputName = $state("converted.pdf");

  const copy = $derived(isId ? {
    description: "File diproses di server. Akses unduhan berakhir dalam 15 menit dan file dibersihkan otomatis.",
    select: "Pilih file", run: "Konversi ke PDF", processing: "Mengonversi…", download: "Unduh PDF",
    unavailable: "Layanan server belum tersedia.", rateLimited: "Batas pemrosesan sementara tercapai. Coba lagi setelah kuota pulih.",
    failed: "File tidak dapat dikonversi. Periksa file lalu coba lagi.",
    external: "Dokumen dengan resource eksternal belum didukung.", active: "Dokumen dengan macro atau konten aktif tidak didukung.",
    tooComplex: "Dokumen ini terlalu kompleks untuk diproses.",
  } : {
    description: "Your file is processed on the server. Download access expires after 15 minutes and files are automatically cleaned up.",
    select: "Choose file", run: "Convert to PDF", processing: "Converting…", download: "Download PDF",
    unavailable: "The server service is unavailable.", rateLimited: "The temporary processing limit has been reached. Try again after it resets.",
    failed: "The file could not be converted. Check the file and try again.",
    external: "Documents with external resources are not supported yet.", active: "Documents with macros or active content are not supported.",
    tooComplex: "This document is too complex to process.",
  });

  function errorMessage(code: string): string {
    if (code === "TOOL_UNAVAILABLE" || code === "ENGINE_NOT_READY") return copy.unavailable;
    if (code === "EXTERNAL_RESOURCES_UNSUPPORTED") return copy.external;
    if (code === "UNSUPPORTED_ACTIVE_CONTENT") return copy.active;
    if (code === "DOCUMENT_TOO_COMPLEX") return copy.tooComplex;
    return copy.failed;
  }

  async function convert() {
    if (!file || busy) return;
    if (!API || !OFFICE_ENABLED) { error = copy.unavailable; return; }
    if (file.size > 25 * 1024 * 1024 || !file.name.toLowerCase().endsWith(config.extension)) { error = copy.failed; return; }

    busy = true; error = ""; status = copy.processing; downloadUrl = "";
    let objectUrl = "";
    try {
      const createdResponse = await fetch(`${API}/v1/jobs`, {
        method: "POST",
        headers: { "content-type": "application/json", "idempotency-key": crypto.randomUUID() },
        body: JSON.stringify({ tool: operation, filename: file.name, mimeType: config.mime, size: file.size, options: {} }),
      });
      const created = await createdResponse.json();
      if (!createdResponse.ok) {
        if (createdResponse.status === 429) throw new Error("rate-limited");
        throw new Error(created?.error?.code ?? "create failed");
      }
      const uploaded = await fetch(`${API}${created.uploadHref}`, {
        method: "PUT",
        headers: { authorization: `Bearer ${created.uploadToken}`, "x-kovert-file-size": String(file.size), "content-type": config.mime },
        body: file,
      });
      if (!uploaded.ok) throw new Error("upload failed");
      const submitted = await fetch(`${API}/v1/jobs/${created.jobId}/submit`, {
        method: "POST", headers: { authorization: `Bearer ${created.accessToken}` },
      });
      if (!submitted.ok) throw new Error("submit failed");

      let result: any;
      for (let attempt = 0; attempt < 120; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 1_000));
        const response = await fetch(`${API}${created.statusHref}`, { headers: { authorization: `Bearer ${created.accessToken}` } });
        result = await response.json();
        if (result.state === "completed" || result.state === "failed") break;
      }
      if (result?.state !== "completed" || !result.output?.href) throw new Error(result?.error?.code ?? "processing failed");
      const downloaded = await fetch(`${API}${result.output.href}`, { headers: { authorization: `Bearer ${created.accessToken}` } });
      if (!downloaded.ok) throw new Error("download failed");
      objectUrl = URL.createObjectURL(await downloaded.blob());
      downloadUrl = objectUrl;
      outputName = result.output.name || `${file.name.replace(/\.[^.]+$/u, "")}.pdf`;
      status = "";
    } catch (cause) {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      error = cause instanceof Error && cause.message === "rate-limited" ? copy.rateLimited
        : errorMessage(cause instanceof Error ? cause.message : "");
      status = "";
    } finally { busy = false; }
  }

  $effect(() => () => { if (downloadUrl) URL.revokeObjectURL(downloadUrl); });
</script>

<section class="mx-auto w-full max-w-2xl px-4 py-10 sm:px-6" aria-labelledby="office-to-pdf-title">
  <div class="rounded-2xl border border-border bg-surface p-6 shadow-sm sm:p-8">
    <h1 id="office-to-pdf-title" class="text-2xl font-semibold">{config.title[preferences.language]}</h1>
    <p class="mt-2 text-sm text-muted">{copy.description}</p>
    <label class="mt-6 block text-sm font-medium" for="office-file">{copy.select} ({config.extension})</label>
    <input
      id="office-file"
      class="mt-2 block w-full rounded-lg border border-border p-3"
      type="file"
      accept={`${config.extension},${config.mime}`}
      onchange={(event) => { file = event.currentTarget.files?.[0] ?? null; error = ""; downloadUrl = ""; }}
    />
    {#if !OFFICE_ENABLED}<p class="mt-4 text-sm text-muted" role="status">{copy.unavailable}</p>{/if}
    <button class="mt-6 w-full rounded-lg bg-primary px-5 py-3 font-semibold text-white disabled:opacity-50" disabled={busy || !file || !OFFICE_ENABLED} onclick={convert}>
      {busy ? copy.processing : copy.run}
    </button>
    {#if status}<p class="mt-3 text-sm text-muted" role="status">{status}</p>{/if}
    {#if error}<p class="mt-3 text-sm text-danger" role="alert">{error}</p>{/if}
    {#if downloadUrl}<a class="mt-5 inline-flex rounded-lg bg-primary px-5 py-3 font-semibold text-white" href={downloadUrl} download={outputName}>{copy.download}</a>{/if}
  </div>
</section>
