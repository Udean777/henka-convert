<script lang="ts">
  import { getContext } from "svelte";
  import {
    PREFERENCES_CONTEXT,
    type Preferences,
  } from "$lib/features/preferences/preferences-context";

  type MediaOperation = "extract-audio" | "video-to-gif" | "compress-video";
  let { operation, title }: { operation: MediaOperation; title: string } =
    $props();
  const API = import.meta.env.VITE_GATEWAY_URL?.replace(/\/$/u, "") ?? "";
  const ENABLED = import.meta.env.VITE_MEDIA_FFMPEG_ENABLED === "true";
  const preferences = getContext<Preferences>(PREFERENCES_CONTEXT);
  const id = $derived(preferences.language === "id");
  const maxBytes = 100 * 1024 * 1024;
  let file = $state<File | null>(null);
  let busy = $state(false);
  let status = $state("");
  let error = $state("");
  let downloadUrl = $state("");
  let outputName = $state("");
  let start = $state(0);
  let duration = $state(10);
  let width = $state(480);
  let fps = $state(12);
  let preset = $state("balanced");

  const copy = $derived(
    id
      ? {
          description:
            "File diproses di server dan dibersihkan otomatis setelah masa akses berakhir. Maksimum 100 MB dan durasi sumber 10 menit.",
          choose: "Pilih video",
          selected: "File dipilih",
          run:
            operation === "video-to-gif"
              ? "Buat GIF"
              : operation === "compress-video"
                ? "Kompres video"
                : "Ekstrak MP3",
    processing: "Memproses video… Proses dapat memerlukan waktu hingga 2 menit; biarkan halaman ini terbuka.",
          download: "Unduh hasil",
          unavailable: "Layanan server media belum tersedia.",
          rate: "Batas pemrosesan sementara tercapai. Coba lagi setelah kuota pulih.",
          failed:
            "Video tidak dapat diproses. Periksa format, durasi, dan track audio/video.",
          tooLong: "Durasi video melebihi batas 10 menit.",
          noAudio: "File ini tidak memiliki track audio.",
          tooLarge: "Hasil melebihi batas ukuran 25 MB.",
          unsupported: "Container atau codec video ini belum didukung.",
        }
      : {
          description:
            "Your file is processed on the server and automatically cleaned up after access expires. Maximum input is 100 MB and source duration is 10 minutes.",
          choose: "Choose video",
          selected: "Selected file",
          run:
            operation === "video-to-gif"
              ? "Create GIF"
              : operation === "compress-video"
                ? "Compress video"
                : "Extract MP3",
    processing: "Processing video… This may take up to 2 minutes; keep this page open.",
          download: "Download result",
          unavailable: "The server media service is unavailable.",
          rate: "The temporary processing limit has been reached. Try again after it resets.",
          failed:
            "The video could not be processed. Check its format, duration, and audio/video tracks.",
          tooLong: "The video exceeds the 10-minute duration limit.",
          noAudio: "This file does not contain an audio track.",
          tooLarge: "The output exceeds the 25 MB size limit.",
          unsupported: "This video container or codec is not supported yet.",
        },
  );

  function mimeFor(name: string): string {
    const extension = name.toLowerCase().split(".").at(-1);
    return (
      (
        {
          mp4: "video/mp4",
          mov: "video/quicktime",
          m4v: "video/x-m4v",
          webm: "video/webm",
          mkv: "video/x-matroska",
          avi: "video/x-msvideo",
        } as Record<string, string>
      )[extension ?? ""] ?? "application/octet-stream"
    );
  }

  function errorMessage(code: string): string {
    if (code === "TOOL_UNAVAILABLE" || code === "ENGINE_NOT_READY")
      return copy.unavailable;
    if (code === "MEDIA_TOO_LONG") return copy.tooLong;
    if (code === "AUDIO_TRACK_REQUIRED") return copy.noAudio;
    if (code === "OUTPUT_TOO_LARGE" || code === "INPUT_TOO_LARGE")
      return copy.tooLarge;
    if (code === "UNSUPPORTED_CODEC" || code === "UNSUPPORTED_FILE_TYPE")
      return copy.unsupported;
    return copy.failed;
  }

  function clearDownload() {
    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    downloadUrl = "";
  }

  async function process() {
    if (!file || busy) return;
    if (!API || !ENABLED) {
      error = copy.unavailable;
      return;
    }
    if (file.size <= 0 || file.size > maxBytes) {
      error = copy.tooLarge;
      return;
    }
    busy = true;
    error = "";
    status = copy.processing;
    clearDownload();
    let objectUrl = "";
    const options =
      operation === "video-to-gif"
        ? {
            start: Number(start),
            duration: Number(duration),
            width: Number(width),
            fps: Number(fps),
          }
        : operation === "compress-video"
          ? { preset }
          : {};
    try {
      const createdResponse = await fetch(`${API}/v1/jobs`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "idempotency-key": crypto.randomUUID(),
        },
        body: JSON.stringify({
          tool: operation,
          filename: file.name,
          mimeType: mimeFor(file.name),
          size: file.size,
          options,
        }),
      });
      const created = await createdResponse.json();
      if (!createdResponse.ok)
        throw new Error(
          createdResponse.status === 429
            ? "rate-limited"
            : (created?.error?.code ?? "create failed"),
        );
      const uploaded = await fetch(`${API}${created.uploadHref}`, {
        method: "PUT",
        headers: {
          authorization: `Bearer ${created.uploadToken}`,
          "x-kovert-file-size": String(file.size),
          "content-type": mimeFor(file.name),
        },
        body: file,
      });
      if (!uploaded.ok) throw new Error("upload failed");
      const submitted = await fetch(`${API}/v1/jobs/${created.jobId}/submit`, {
        method: "POST",
        headers: { authorization: `Bearer ${created.accessToken}` },
      });
      if (!submitted.ok) throw new Error("submit failed");
      let result: any;
      for (let attempt = 0; attempt < 120; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 1_000));
        const response = await fetch(`${API}${created.statusHref}`, {
          headers: { authorization: `Bearer ${created.accessToken}` },
        });
        result = await response.json();
        if (result.state === "completed" || result.state === "failed") break;
      }
      if (result?.state !== "completed" || !result.output?.href)
        throw new Error(result?.error?.code ?? "processing failed");
      const downloaded = await fetch(`${API}${result.output.href}`, {
        headers: { authorization: `Bearer ${created.accessToken}` },
      });
      if (!downloaded.ok) throw new Error("download failed");
      objectUrl = URL.createObjectURL(await downloaded.blob());
      downloadUrl = objectUrl;
      outputName = result.output.name ?? "converted-media";
      status = "";
    } catch (cause) {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      const message = cause instanceof Error ? cause.message : "";
      error = message === "rate-limited" ? copy.rate : errorMessage(message);
      status = "";
    } finally {
      busy = false;
    }
  }

  $effect(() => () => {
    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
  });
</script>

<section
  class="mx-auto w-full max-w-2xl px-4 py-10 sm:px-6"
  aria-labelledby="server-media-title"
>
  <div class="rounded-2xl border border-border bg-surface p-6 shadow-sm sm:p-8">
    <h1 id="server-media-title" class="text-2xl font-semibold">{title}</h1>
    <p class="mt-2 text-sm text-muted">{copy.description}</p>
    <label class="mt-6 block text-sm font-medium" for="media-file"
      >{copy.choose} (.mp4, .mov, .m4v, .webm, .mkv, .avi)</label
    >
    <input
      id="media-file"
      class="mt-2 block w-full rounded-lg border border-border p-3"
      type="file"
      accept=".mp4,.mov,.m4v,.webm,.mkv,.avi,video/*"
      onchange={(event) => {
        file = event.currentTarget.files?.[0] ?? null;
        error = "";
        clearDownload();
      }}
    />
    {#if file}
      <p class="mt-2 break-all text-sm text-muted" role="status">
        {copy.selected}: <span class="font-medium text-text-primary">{file.name}</span>
      </p>
    {/if}
    {#if operation === "video-to-gif"}
      <div class="mt-5 grid grid-cols-2 gap-3">
        <label class="text-sm"
          >{id ? "Mulai (detik)" : "Start (seconds)"}<input
            class="mt-1 w-full rounded border border-border bg-surface p-2"
            type="number"
            min="0"
            max="590"
            step="0.1"
            bind:value={start}
          /></label
        >
        <label class="text-sm"
          >{id ? "Durasi (1–30 detik)" : "Duration (1–30 seconds)"}<input
            class="mt-1 w-full rounded border border-border bg-surface p-2"
            type="number"
            min="1"
            max="30"
            step="0.1"
            bind:value={duration}
          /></label
        >
        <label class="text-sm"
          >{id ? "Lebar" : "Width"}<select
            class="mt-1 w-full rounded border border-border bg-surface p-2"
            bind:value={width}
            ><option value={320}>320 px</option><option value={480}
              >480 px</option
            ><option value={640}>640 px</option></select
          ></label
        >
        <label class="text-sm"
          >FPS<select
            class="mt-1 w-full rounded border border-border bg-surface p-2"
            bind:value={fps}
            ><option value={5}>5</option><option value={8}>8</option><option
              value={10}>10</option
            ><option value={12}>12</option><option value={15}>15</option
            ></select
          ></label
        >
      </div>
    {:else if operation === "compress-video"}
      <label class="mt-5 block text-sm"
        >{id ? "Preset kompresi" : "Compression preset"}<select
          class="mt-1 w-full rounded border border-border bg-surface p-2"
          bind:value={preset}
          ><option value="balanced">{id ? "Seimbang" : "Balanced"}</option
          ><option value="smaller"
            >{id ? "Ukuran lebih kecil" : "Smaller file"}</option
          ></select
        ></label
      >
    {/if}
    <button
      class="mt-6 w-full rounded-lg bg-primary px-5 py-3 font-semibold text-white disabled:opacity-50"
      disabled={busy || !file || !ENABLED}
      onclick={process}>{busy ? copy.processing : copy.run}</button
    >
    {#if status}<p class="mt-3 text-sm text-muted" role="status">
        {status}
      </p>{/if}
    {#if error}<p class="mt-3 text-sm text-danger" role="alert">{error}</p>{/if}
    {#if downloadUrl}<a
        class="mt-5 inline-flex rounded-lg bg-primary px-5 py-3 font-semibold text-white"
        href={downloadUrl}
        download={outputName}>{copy.download}</a
      >{/if}
  </div>
</section>
