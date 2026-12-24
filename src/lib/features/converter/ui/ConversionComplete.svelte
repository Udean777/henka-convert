<script lang="ts">
  import {
    AlertCircle,
    ArrowLeft,
    CheckCircle2,
    Download,
    RotateCcw,
  } from "@lucide/svelte";
  import { formatBytes } from "../shared/files";
  import type { ConversionOutput, FileJob } from "../shared/types";
  import type { WorkspaceText } from "../application/workspace.svelte";

  interface Props {
    jobs: FileJob[];
    outputs: ConversionOutput[];
    downloadError: string;
    text: WorkspaceText;
    onDownloadSingle: (output: ConversionOutput) => void;
    onDownloadAllZip: () => void;
    onBackToWorkspace: () => void;
    onConvertMore: () => void;
  }

  let {
    jobs,
    outputs,
    downloadError,
    text,
    onDownloadSingle,
    onDownloadAllZip,
    onBackToWorkspace,
    onConvertMore,
  }: Props = $props();

  const failedJobs = $derived(jobs.filter((job) => job.status === "error"));
  const singleOutput = $derived(outputs.length === 1 ? outputs[0] : null);
</script>

<div
  class="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-12 text-center sm:px-6 sm:py-16"
>
  <span
    class="grid size-16 place-items-center rounded-full bg-success-soft text-success"
  >
    <CheckCircle2 size={34} aria-hidden="true" />
  </span>

  <h1
    class="mt-5 mb-0 text-[clamp(1.6rem,3vw,2.2rem)] font-extrabold leading-tight tracking-[-0.025em] text-text-primary"
  >
    {text.conversionDoneTitle}
  </h1>
  <p class="mt-2 mb-0 text-sm leading-6 text-text-muted sm:text-base">
    {text.conversionDoneSummary}
  </p>

  <div class="mt-8 flex w-full flex-col items-center justify-center gap-3 sm:flex-row">
    {#if singleOutput}
      <button
        type="button"
        onclick={() => onDownloadSingle(singleOutput)}
        class="inline-flex min-h-14 w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl bg-primary px-8 py-3.5 text-base font-bold text-primary-foreground shadow-[0_4px_14px_rgba(2,132,199,0.28)] transition-colors duration-150 hover:bg-primary-hover sm:w-auto"
      >
        <Download size={20} aria-hidden="true" />
        <span>{text.download}</span>
      </button>
    {:else if outputs.length > 1}
      <button
        type="button"
        onclick={onDownloadAllZip}
        class="inline-flex min-h-14 w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl bg-primary px-8 py-3.5 text-base font-bold text-primary-foreground shadow-[0_4px_14px_rgba(2,132,199,0.28)] transition-colors duration-150 hover:bg-primary-hover sm:w-auto"
      >
        <Download size={20} aria-hidden="true" />
        <span class="tabular-nums">
          {text.downloadZip} ({outputs.length})
        </span>
      </button>
    {/if}

    <button
      type="button"
      onclick={onConvertMore}
      class="inline-flex min-h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-border bg-surface px-5 py-3 text-sm font-semibold text-text-primary transition-colors duration-150 hover:bg-surface-subtle sm:w-auto"
    >
      <ArrowLeft size={16} aria-hidden="true" />
      <span>{text.convertMore}</span>
    </button>
  </div>

  <button
    type="button"
    onclick={onBackToWorkspace}
    class="mt-4 inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-text-muted transition-colors duration-150 hover:text-text-primary"
  >
    <RotateCcw size={13} aria-hidden="true" />
    <span>{text.backToWorkspace}</span>
  </button>

  {#if downloadError}
    <p
      class="mt-6 w-full rounded-xl border border-danger/30 bg-danger-soft px-4 py-3 text-left text-xs font-medium text-danger"
      role="alert"
    >
      {downloadError}
    </p>
  {/if}

  {#if failedJobs.length > 0}
    <div
      class="mt-6 w-full rounded-xl border border-danger/30 bg-danger-soft p-4 text-left"
      role="alert"
    >
      <p class="m-0 flex items-center gap-2 text-xs font-bold text-danger">
        <AlertCircle size={15} aria-hidden="true" />
        <span>{text.someFilesFailed}</span>
      </p>
      <ul class="mt-2 mb-0 list-disc space-y-1 pl-5 text-xs text-danger">
        {#each failedJobs as job (job.id)}
          <li>
            <strong>{job.file.name}</strong>: {job.error ?? text.errorPrefix}
          </li>
        {/each}
      </ul>
    </div>
  {/if}

  {#if outputs.length > 0}
    <section
      class="mt-8 w-full overflow-hidden rounded-xl border border-border bg-surface text-left shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
      aria-label={text.convertedFiles}
    >
      <ul class="m-0 list-none divide-y divide-border p-0">
        {#each outputs as output, index (`${output.name}-${index}`)}
          <li class="flex items-center justify-between gap-3 px-4 py-3">
            <div class="min-w-0 flex-1">
              <p
                class="m-0 truncate text-sm font-semibold text-text-primary"
                title={output.name}
              >
                {output.name}
              </p>
              <p class="mt-0.5 mb-0 text-xs font-medium text-text-muted tabular-nums">
                {formatBytes(output.blob.size)}
              </p>
              {#if output.note}
                <p class="mt-1 mb-0 text-xs leading-5 text-text-muted">
                  {output.note}
                </p>
              {/if}
            </div>
            <button
              type="button"
              onclick={() => onDownloadSingle(output)}
              class="inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-3 text-xs font-semibold text-text-primary transition-colors duration-150 hover:border-primary/50 hover:text-primary-hover"
            >
              <Download size={14} aria-hidden="true" />
              <span>{text.download}</span>
            </button>
          </li>
        {/each}
      </ul>
    </section>
  {/if}
</div>
