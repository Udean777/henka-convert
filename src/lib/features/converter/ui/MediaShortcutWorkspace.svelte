<script lang="ts">
  import { Download, FileVideo2 } from "@lucide/svelte";
  import { getContext } from "svelte";
  import {
    PREFERENCES_CONTEXT,
    type Preferences,
  } from "$lib/features/preferences/preferences-context";
  import { convertMediaInWorker } from "../media/worker-client";

  let {
    operation,
    title,
  }: { operation: "extract-audio" | "video-to-gif"; title: string } = $props();
  const preferences = getContext<Preferences>(PREFERENCES_CONTEXT);
  const id = $derived(preferences.language === "id");
  let file = $state<File>();
  let busy = $state(false);
  let error = $state("");
  let output = $state<Blob>();
  let progress = $state(0);
  let start = $state(0);
  let duration = $state(10);
  let width = $state(480);
  let fps = $state(12);
  const isGif = $derived(operation === "video-to-gif");

  async function convert() {
    if (!file || busy) return;
    busy = true;
    error = "";
    try {
      output = await convertMediaInWorker(
        "video",
        file,
        (isGif ? "video/gif" : "audio/mpeg") as never,
        (value) => {
          progress = value;
        },
        operation,
        { start, duration, width, fps },
      );
    } catch {
      error = id
        ? "File tidak dapat dikonversi. Coba video dengan audio dan durasi maksimal 30 detik."
        : "Could not convert this file. Try a video with audio and a duration under 30 seconds.";
    } finally {
      busy = false;
    }
  }

  function download() {
    if (!output) return;
    const url = URL.createObjectURL(output);
    const link = document.createElement("a");
    link.href = url;
    link.download = isGif ? "converted.gif" : "audio.mp3";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }
</script>

<section class="mx-auto w-full max-w-3xl px-4 py-8 text-text-primary">
  <h1 class="mb-6 text-2xl font-bold">{title}</h1>
  {#if output}
    <p class="mb-4">{id ? "Konversi selesai" : "Conversion complete"}</p>
    <button
      class="inline-flex items-center gap-2 rounded-lg bg-primary-control px-5 py-3 font-semibold text-primary-foreground"
      onclick={download}
      ><Download size={18} />{id ? "Unduh" : "Download"}</button
    >
  {:else}
    <label
      class="mb-5 flex min-h-32 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-surface p-6"
      ><FileVideo2 size={20} />{file?.name ??
        (id ? "Pilih file video" : "Select a video file")}<input
        class="sr-only"
        type="file"
        accept="video/*,.mp4,.mov,.mkv,.webm"
        onchange={(event) => {
          file = event.currentTarget.files?.[0];
          error = "";
        }}
      /></label
    >
    {#if isGif}
      <div class="mb-4 grid gap-3 sm:grid-cols-2">
        <label class="text-sm"
          >{id ? "Mulai (detik)" : "Start (seconds)"}<input
            class="mt-1 w-full rounded border border-border bg-surface p-2"
            type="number"
            min="0"
            step="0.1"
            bind:value={start}
          /></label
        >
        <label class="text-sm"
          >{id ? "Durasi (maks. 30 detik)" : "Duration (max 30 seconds)"}<input
            class="mt-1 w-full rounded border border-border bg-surface p-2"
            type="number"
            min="1"
            max="30"
            bind:value={duration}
          /></label
        >
        <label class="text-sm"
          >{id ? "Lebar (320–640 px)" : "Width (320–640 px)"}<input
            class="mt-1 w-full rounded border border-border bg-surface p-2"
            type="number"
            min="320"
            max="640"
            step="10"
            bind:value={width}
          /></label
        >
        <label class="text-sm"
          >{id ? "Frame rate (5–15 fps)" : "Frame rate (5–15 fps)"}<input
            class="mt-1 w-full rounded border border-border bg-surface p-2"
            type="number"
            min="5"
            max="15"
            bind:value={fps}
          /></label
        >
      </div>
    {/if}
    {#if busy}<progress class="mb-4 w-full" max="100" value={progress}
        >{progress}%</progress
      >{/if}
    {#if error}<p class="mb-4 text-sm text-danger" role="alert">{error}</p>{/if}
    <button
      class="rounded-lg bg-primary-control px-5 py-3 font-semibold text-primary-foreground disabled:opacity-50"
      disabled={!file || busy}
      onclick={convert}
      >{busy
        ? id
          ? "Mengonversi…"
          : "Converting…"
        : id
          ? "Konversi"
          : "Convert"}</button
    >
  {/if}
</section>
