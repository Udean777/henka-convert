<script lang="ts">
  import { ArrowRight, LoaderCircle, ShieldCheck } from "@lucide/svelte";
  import type { ConverterKind, FileJob } from "../shared/types";
  import {
    getFormatsForKind,
    type WorkspaceText,
  } from "../application/workspace.svelte";

  interface Props {
    jobs: FileJob[];
    finishedOutputCount: number;
    quality: number;
    svgOutputWidth: number;
    busy: boolean;
    canConvert: boolean;
    text: WorkspaceText;
    onBatchTargetChange: (kind: ConverterKind, target: string) => void;
    onQualityChange: (value: number) => void;
    onSvgOutputWidthChange: (value: number) => void;
    onConvert: () => void;
    onViewDownloads: () => void;
  }

  let {
    jobs,
    finishedOutputCount,
    quality,
    svgOutputWidth,
    busy,
    canConvert,
    text,
    onBatchTargetChange,
    onQualityChange,
    onSvgOutputWidthChange,
    onConvert,
    onViewDownloads,
  }: Props = $props();

  const distinctKinds = $derived(
    Array.from(new Set(jobs.map((job) => job.kind))),
  );

  const singleKind = $derived(
    distinctKinds.length === 1 ? distinctKinds[0] : null,
  );

  const sharedTargetForKind = (kind: ConverterKind) => {
    const kindJobs = jobs.filter((job) => job.kind === kind);
    if (!kindJobs.length) return "";
    const first = kindJobs[0].target;
    return kindJobs.every((job) => job.target === first) ? first : "";
  };

  function kindLabel(kind: ConverterKind): string {
    switch (kind) {
      case "image":
        return text.featureImage;
      case "pdf":
        return text.featurePdf;
      case "docx":
        return text.featureDocx;
      case "data":
        return text.featureData;
      case "audio":
        return text.featureAudio;
      case "video":
        return text.featureVideo;
    }
  }

  const hasQualitySetting = $derived(
    jobs.some(
      (job) =>
        job.kind === "image" &&
        ["image/jpeg", "image/webp", "image/avif", "image/jxl"].includes(
          job.target,
        ),
    ),
  );

  const hasSvgWidthSetting = $derived(
    jobs.some(
      (job) =>
        job.kind === "image" &&
        job.target !== "image/svg+xml" &&
        (/\.svg$/i.test(job.file.name) || job.file.type === "image/svg+xml"),
    ),
  );

  const notes = $derived.by(() => {
    const items: string[] = [];
    const add = (note: string) => {
      if (!items.includes(note)) items.push(note);
    };

    for (const job of jobs) {
      if (job.kind === "pdf" && job.target === "text/plain") {
        add(text.pdfTextNote);
      } else if (job.kind === "pdf") {
        add(text.pdfOutput);
      } else if (job.kind === "image") {
        const isSvg =
          /\.svg$/i.test(job.file.name) || job.file.type === "image/svg+xml";
        if (job.target === "image/svg+xml" && !isSvg) add(text.svgOutputNote);
        if (job.target === "application/pdf") add(text.imagePdfNote);
        if (["image/jpeg", "image/bmp", "image/gif"].includes(job.target)) {
          add(text.transparencyNote);
        }
        if (/\.tiff?$/i.test(job.file.name)) add(text.tiffFirstPageNote);
      } else if (job.kind === "docx") {
        add(text.docxNote);
      } else if (job.kind === "video") {
        add(text.videoLimitsNote);
      } else if (job.kind === "audio") {
        add(text.audioLimitsNote);
        if (job.target === "audio/wav") add(text.audioWavNote);
      } else if (job.kind === "data") {
        add(`${text.dataLimitsNote} ${text.dataStructureNote}`);
      }
    }

    return items;
  });
</script>

<aside
  class="flex w-full shrink-0 flex-col border-t border-border bg-surface lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] lg:w-[350px] lg:border-t-0 lg:border-l xl:w-[370px]"
  aria-label={text.optionsHeading}
>
  <div class="flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">
    <div>
      <h2 class="m-0 text-base font-bold text-text-primary">
        {text.optionsHeading}
      </h2>
    </div>

    {#if singleKind}
      {@const formats = getFormatsForKind(singleKind)}
      {@const currentTarget = sharedTargetForKind(singleKind)}
      <div class="space-y-2.5">
        <p class="m-0 text-xs font-semibold tracking-wide text-text-muted uppercase">
          {text.convertTo}
        </p>
        <div
          class="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2"
          role="group"
          aria-label={text.convertTo}
        >
          {#each formats as format (format.value)}
            {@const selected = currentTarget === format.value}
            <button
              type="button"
              disabled={busy}
              aria-pressed={selected}
              onclick={() => onBatchTargetChange(singleKind, format.value)}
              class="min-h-10 cursor-pointer rounded-lg border px-3 py-2 text-left text-xs font-semibold transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-55 {selected
                ? 'border-primary bg-primary-soft font-bold text-primary-hover'
                : 'border-border bg-surface-subtle text-text-primary hover:border-primary/40'}"
            >
              {format.label}
            </button>
          {/each}
        </div>
      </div>
    {:else}
      <div class="space-y-3">
        <p class="m-0 text-xs font-semibold tracking-wide text-text-muted uppercase">
          {text.allTo}
        </p>
        {#each distinctKinds as kind (kind)}
          <label class="flex flex-col gap-1.5 text-xs font-semibold text-text-primary">
            <span>{kindLabel(kind)}</span>
            <select
              class="min-h-10 w-full rounded-lg border border-border bg-surface-subtle px-3 py-2 text-xs font-semibold text-text-primary"
              value={sharedTargetForKind(kind)}
              disabled={busy}
              onchange={(event) => {
                if (event.currentTarget.value) {
                  onBatchTargetChange(kind, event.currentTarget.value);
                }
              }}
            >
              {#if !sharedTargetForKind(kind)}
                <option value="" disabled>—</option>
              {/if}
              {#each getFormatsForKind(kind) as format (format.value)}
                <option value={format.value}>{format.label}</option>
              {/each}
            </select>
          </label>
        {/each}
      </div>
    {/if}

    {#if hasQualitySetting || hasSvgWidthSetting}
      <div class="space-y-4 border-t border-border pt-5">
        <p class="m-0 text-xs font-semibold tracking-wide text-text-muted uppercase">
          {text.advancedSettings}
        </p>

        {#if hasQualitySetting}
          <label class="flex flex-col gap-2 text-xs font-semibold text-text-primary">
            <span class="flex items-center justify-between gap-2">
              <span>{text.quality}</span>
              <span class="font-bold text-primary-hover tabular-nums"
                >{Math.round(quality * 100)}%</span
              >
            </span>
            <input
              class="w-full accent-primary"
              type="range"
              min="0.5"
              max="1"
              step="0.05"
              value={quality}
              disabled={busy}
              oninput={(event) =>
                onQualityChange(Number(event.currentTarget.value))}
            />
          </label>
        {/if}

        {#if hasSvgWidthSetting}
          <label class="flex flex-col gap-1.5 text-xs font-semibold text-text-primary">
            <span>{text.svgWidth}</span>
            <span class="flex items-center gap-2">
              <input
                class="min-h-10 w-28 rounded-lg border border-border bg-surface-subtle px-3 py-1.5 text-sm font-medium text-text-primary tabular-nums"
                type="number"
                min="1"
                max="4096"
                step="1"
                value={svgOutputWidth}
                disabled={busy}
                oninput={(event) =>
                  onSvgOutputWidthChange(Number(event.currentTarget.value))}
              />
              <span class="text-xs font-medium text-text-muted">px</span>
            </span>
            <span class="text-xs font-normal leading-5 text-text-muted"
              >{text.svgWidthHint}</span
            >
          </label>
        {/if}
      </div>
    {/if}

    {#if notes.length > 0}
      <div
        class="space-y-2 rounded-xl border border-border bg-surface-subtle p-3.5"
      >
        {#each notes as note (note)}
          <p class="m-0 text-xs leading-5 text-text-muted">{note}</p>
        {/each}
      </div>
    {/if}

    <p
      class="m-0 flex items-center gap-2 text-xs font-medium text-text-muted"
    >
      <ShieldCheck size={15} class="shrink-0 text-primary" aria-hidden="true" />
      <span>{text.localBadge}</span>
    </p>
  </div>

  <div class="border-t border-border bg-surface p-5">
    {#if !busy && !canConvert && finishedOutputCount > 0}
      <button
        type="button"
        onclick={onViewDownloads}
        class="inline-flex min-h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-base font-bold text-primary-foreground shadow-[0_4px_14px_rgba(2,132,199,0.28)] transition-colors duration-150 hover:bg-primary-hover"
      >
        <span class="tabular-nums">
          {text.viewDownloads} ({finishedOutputCount})
        </span>
        <ArrowRight size={18} aria-hidden="true" />
      </button>
    {:else}
      <button
        type="button"
        disabled={busy || !canConvert}
        onclick={onConvert}
        class="inline-flex min-h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-base font-bold text-primary-foreground shadow-[0_4px_14px_rgba(2,132,199,0.28)] transition-colors duration-150 hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-55 disabled:shadow-none"
      >
        {#if busy}
          <LoaderCircle size={18} class="animate-spin" aria-hidden="true" />
          <span>{text.converting}</span>
        {:else}
          <span class="tabular-nums">
            {text.convert} ({jobs.length})
          </span>
          <ArrowRight size={18} aria-hidden="true" />
        {/if}
      </button>
    {/if}
  </div>
</aside>
