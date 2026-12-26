<script lang="ts">
  import { getContext } from "svelte";
  import { PREFERENCES_CONTEXT, type Preferences } from "$lib/features/preferences/preferences-context";

  const API = import.meta.env.VITE_GATEWAY_URL?.replace(/\/$/u, "") ?? "";
  const preferences = getContext<Preferences>(PREFERENCES_CONTEXT);
  const isId = $derived(preferences.language === "id");
  let file = $state<File | null>(null);
  let password = $state("");
  let busy = $state(false);
  let error = $state("");
  let downloadUrl = $state("");
  let outputName = $state("protected.pdf");
  let status = $state("");

  const copy = $derived(isId ? {
    select: "Pilih PDF", password: "Password untuk membuka PDF", run: "Lindungi PDF", processing: "Memproses…",
    privacy: "File diproses di server. Akses unduhan berakhir dalam 15 menit dan file dibersihkan otomatis.", download: "Unduh PDF terlindungi", missing: "Pilih file PDF dan masukkan password.", unavailable: "Layanan server belum dikonfigurasi.", failed: "PDF tidak dapat diproses. Periksa file dan coba lagi.",
  } : {
    select: "Choose PDF", password: "Password to open the PDF", run: "Protect PDF", processing: "Processing…",
    privacy: "Your file is processed on the server. Download access expires after 15 minutes and files are automatically cleaned up.", download: "Download protected PDF", missing: "Choose a PDF and enter a password.", unavailable: "The server service is not configured.", failed: "The PDF could not be processed. Check the file and try again.",
  });

  async function protect() {
    if (!file || !password || busy) { error = copy.missing; return; }
    if (!API) { error = copy.unavailable; return; }
    if (file.size > 25 * 1024 * 1024) { error = copy.failed; return; }
    busy = true; error = ""; status = copy.processing; downloadUrl = "";
    let objectUrl = "";
    try {
      const key = crypto.randomUUID();
      const createdResponse = await fetch(`${API}/v1/jobs`, {
        method: "POST", headers: { "content-type": "application/json", "idempotency-key": key },
        body: JSON.stringify({ tool: "protect-pdf", filename: file.name, mimeType: "application/pdf", size: file.size, options: {}, password }),
      });
      const job = await createdResponse.json();
      if (!createdResponse.ok) throw new Error(job?.error?.code ?? "create failed");
      const uploaded = await fetch(`${API}${job.uploadHref}`, { method: "PUT", headers: { authorization: `Bearer ${job.uploadToken}`, "x-kovert-file-size": String(file.size), "content-type": "application/pdf" }, body: file });
      if (!uploaded.ok) throw new Error("upload failed");
      const submitted = await fetch(`${API}/v1/jobs/${job.jobId}/submit`, { method: "POST", headers: { authorization: `Bearer ${job.accessToken}` } });
      if (!submitted.ok) throw new Error("submit failed");
      let result: any;
      for (let attempt = 0; attempt < 120; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        const response = await fetch(`${API}${job.statusHref}`, { headers: { authorization: `Bearer ${job.accessToken}` } });
        result = await response.json();
        if (result.state === "completed" || result.state === "failed") break;
      }
      if (result?.state !== "completed" || !result.output?.href) throw new Error("processing failed");
      const downloaded = await fetch(`${API}${result.output.href}`, { headers: { authorization: `Bearer ${job.accessToken}` } });
      if (!downloaded.ok) throw new Error("download failed");
      objectUrl = URL.createObjectURL(await downloaded.blob());
      downloadUrl = objectUrl;
      outputName = result.output.name || "protected.pdf";
      status = "";
      password = "";
    } catch {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      error = copy.failed;
      status = "";
    } finally { busy = false; }
  }

  $effect(() => () => { if (downloadUrl) URL.revokeObjectURL(downloadUrl); });
</script>

<section class="mx-auto w-full max-w-2xl px-4 py-10 sm:px-6" aria-labelledby="protect-pdf-title">
  <div class="rounded-2xl border border-border bg-surface p-6 shadow-sm sm:p-8">
    <h1 id="protect-pdf-title" class="text-2xl font-semibold">{isId ? "Lindungi PDF dengan password" : "Protect PDF with a password"}</h1>
    <p class="mt-2 text-sm text-muted">{copy.privacy}</p>
    <label class="mt-6 block text-sm font-medium" for="protect-file">{copy.select}</label>
    <input id="protect-file" class="mt-2 block w-full rounded-lg border border-border p-3" type="file" accept="application/pdf,.pdf" onchange={(event) => { file = event.currentTarget.files?.[0] ?? null; error = ""; }} />
    <label class="mt-5 block text-sm font-medium" for="protect-password">{copy.password}</label>
    <input id="protect-password" class="mt-2 block w-full rounded-lg border border-border bg-surface p-3" type="password" autocomplete="new-password" maxlength="127" bind:value={password} />
    <button class="mt-6 w-full rounded-lg bg-primary px-5 py-3 font-semibold text-white disabled:opacity-50" disabled={busy || !file || !password} onclick={protect}>{busy ? copy.processing : copy.run}</button>
    {#if status}<p class="mt-3 text-sm text-muted" role="status">{status}</p>{/if}
    {#if error}<p class="mt-3 text-sm text-danger" role="alert">{error}</p>{/if}
    {#if downloadUrl}<a class="mt-5 inline-flex rounded-lg bg-primary px-5 py-3 font-semibold text-white" href={downloadUrl} download={outputName}>{copy.download}</a>{/if}
  </div>
</section>
