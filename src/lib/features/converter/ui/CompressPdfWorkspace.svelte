<script lang="ts">
  import { getContext } from "svelte";
  import { PREFERENCES_CONTEXT, type Preferences } from "$lib/features/preferences/preferences-context";

  const API = import.meta.env.VITE_GATEWAY_URL?.replace(/\/$/u, "") ?? "";
  const preferences = getContext<Preferences>(PREFERENCES_CONTEXT);
  const isId = $derived(preferences.language === "id");
  let file = $state<File | null>(null);
  let preset = $state<"screen" | "ebook" | "printer">("ebook");
  let busy = $state(false);
  let error = $state("");
  let status = $state("");
  let resultMessage = $state("");
  let downloadUrl = $state("");
  let outputName = $state("compressed.pdf");

  const copy = $derived(isId ? {
    title: "Kompres PDF",
    description: "Pilih preset untuk mengurangi ukuran PDF. File diproses di server dan dibersihkan otomatis.",
    select: "Pilih PDF",
    preset: "Preset kualitas",
    screen: "Layar — ukuran paling kecil",
    ebook: "Ebook — seimbang",
    printer: "Cetak — kualitas tinggi",
    run: "Kompres PDF",
    processing: "Memproses…",
    missing: "Pilih file PDF terlebih dahulu.",
    unavailable: "Layanan server belum dikonfigurasi.",
    rateLimited: "Batas pemrosesan staging tercapai. Coba lagi setelah batasnya pulih.",
    failed: "PDF tidak dapat dikompres. Periksa file dan coba lagi.",
    compact: "File ini sudah ringkas. File asli dipertahankan agar kualitas tidak berkurang.",
    reduced: (percent: number) => `Ukuran file berkurang ${percent}%.`,
    download: "Unduh PDF",
  } : {
    title: "Compress PDF",
    description: "Choose a preset to reduce the PDF size. Files are processed on the server and cleaned up automatically.",
    select: "Choose PDF",
    preset: "Quality preset",
    screen: "Screen — smallest file",
    ebook: "Ebook — balanced",
    printer: "Printer — high quality",
    run: "Compress PDF",
    processing: "Processing…",
    missing: "Choose a PDF file first.",
    unavailable: "The server service is not configured.",
    rateLimited: "The staging processing limit has been reached. Try again after it resets.",
    failed: "The PDF could not be compressed. Check the file and try again.",
    compact: "This file is already compact. The original was kept to avoid reducing quality.",
    reduced: (percent: number) => `File size reduced by ${percent}%.`,
    download: "Download compressed PDF",
  });

  async function compress() {
    if (!file || busy) { error = copy.missing; return; }
    if (!API) { error = copy.unavailable; return; }
    if (file.size > 25 * 1024 * 1024) { error = copy.failed; return; }
    busy = true;
    error = "";
    status = copy.processing;
    resultMessage = "";
    downloadUrl = "";
    let objectUrl = "";

    try {
      const key = crypto.randomUUID();
      const createdResponse = await fetch(`${API}/v1/jobs`, {
        method: "POST",
        headers: { "content-type": "application/json", "idempotency-key": key },
        body: JSON.stringify({
          tool: "compress-pdf",
          filename: file.name,
          mimeType: "application/pdf",
          size: file.size,
          options: { preset },
        }),
      });
      const job = await createdResponse.json();
      if (!createdResponse.ok) {
        throw new Error(createdResponse.status === 429 ? "rate-limited" : "create failed");
      }

      const uploaded = await fetch(`${API}${job.uploadHref}`, {
        method: "PUT",
        headers: {
          authorization: `Bearer ${job.uploadToken}`,
          "x-kovert-file-size": String(file.size),
          "content-type": "application/pdf",
        },
        body: file,
      });
      if (!uploaded.ok) throw new Error("upload failed");

      const submitted = await fetch(`${API}/v1/jobs/${job.jobId}/submit`, {
        method: "POST",
        headers: { authorization: `Bearer ${job.accessToken}` },
      });
      if (!submitted.ok) throw new Error("submit failed");

      let result: any;
      for (let attempt = 0; attempt < 120; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 1_000));
        const response = await fetch(`${API}${job.statusHref}`, {
          headers: { authorization: `Bearer ${job.accessToken}` },
        });
        result = await response.json();
        if (result.state === "completed" || result.state === "failed") break;
      }
      if (result?.state !== "completed" || !result.output?.href) throw new Error("processing failed");

      const downloaded = await fetch(`${API}${result.output.href}`, {
        headers: { authorization: `Bearer ${job.accessToken}` },
      });
      if (!downloaded.ok) throw new Error("download failed");
      const blob = await downloaded.blob();
      objectUrl = URL.createObjectURL(blob);
      downloadUrl = objectUrl;
      outputName = result.output.name || "compressed.pdf";
      const outputBytes = Number(result.output.bytes ?? blob.size);
      resultMessage = outputBytes >= file.size
        ? copy.compact
        : copy.reduced(Math.max(1, Math.round((1 - outputBytes / file.size) * 100)));
      status = "";
    } catch (cause) {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      error = cause instanceof Error && cause.message === "rate-limited" ? copy.rateLimited : copy.failed;
      status = "";
    } finally {
      busy = false;
    }
  }

  $effect(() => () => { if (downloadUrl) URL.revokeObjectURL(downloadUrl); });
</script>

<section class="mx-auto w-full max-w-2xl px-4 py-10 sm:px-6" aria-labelledby="compress-pdf-title">
  <div class="rounded-2xl border border-border bg-surface p-6 shadow-sm sm:p-8">
    <h1 id="compress-pdf-title" class="text-2xl font-semibold">{copy.title}</h1>
    <p class="mt-2 text-sm text-muted">{copy.description}</p>

    <label class="mt-6 block text-sm font-medium" for="compress-file">{copy.select}</label>
    <input
      id="compress-file"
      class="mt-2 block w-full rounded-lg border border-border p-3"
      type="file"
      accept="application/pdf,.pdf"
      onchange={(event) => {
        file = event.currentTarget.files?.[0] ?? null;
        error = "";
        resultMessage = "";
        downloadUrl = "";
      }}
    />

    <label class="mt-5 block text-sm font-medium" for="compress-preset">{copy.preset}</label>
    <select id="compress-preset" class="mt-2 block w-full rounded-lg border border-border bg-surface p-3" bind:value={preset}>
      <option value="screen">{copy.screen}</option>
      <option value="ebook">{copy.ebook}</option>
      <option value="printer">{copy.printer}</option>
    </select>

    <button
      class="mt-6 w-full rounded-lg bg-primary px-5 py-3 font-semibold text-white disabled:opacity-50"
      disabled={busy || !file}
      onclick={compress}
    >{busy ? copy.processing : copy.run}</button>
    {#if status}<p class="mt-3 text-sm text-muted" role="status">{status}</p>{/if}
    {#if resultMessage}<p class="mt-3 text-sm text-muted" role="status">{resultMessage}</p>{/if}
    {#if error}<p class="mt-3 text-sm text-danger" role="alert">{error}</p>{/if}
    {#if downloadUrl}
      <a class="mt-5 inline-flex rounded-lg bg-primary px-5 py-3 font-semibold text-white" href={downloadUrl} download={outputName}>{copy.download}</a>
    {/if}
  </div>
</section>
