<script lang="ts">
  import { AlertCircle, CheckCircle2, Plus, Trash2, X } from "@lucide/svelte";
  import {
    ALL_FILE_ACCEPT,
    detectFileKinds,
    formatBytes,
    getFileExtensionLabel,
  } from "../shared/files";
  import type { ConverterKind, FileJob } from "../shared/types";
  import { TOOL_CATEGORY_MAP, type ToolCategoryId } from "../catalog";
  import ToolIcon from "./ToolIcon.svelte";
  import {
    getFormatsForKind,
    type WorkspaceText,
  } from "../application/workspace.svelte";

  interface Props {
    jobs: FileJob[];
    title?: string;
    accept?: string;
    busy: boolean;
    text: WorkspaceText;
    statusLabel: (job: FileJob) => string;
    onAddFiles: (files: File[]) => void;
    onTargetChange: (id: string, target: string) => void;
    onKindChange: (id: string, kind: ConverterKind) => void;
    onClear: () => void;
    onRemove: (id: string) => void;
    onSelectWorksheet: (id: string, worksheetName: string) => void;
  }

  let {
    jobs,
    title,
    accept = ALL_FILE_ACCEPT,
    busy,
    text,
    statusLabel,
    onAddFiles,
    onTargetChange,
    onKindChange,
    onClear,
    onRemove,
    onSelectWorksheet,
  }: Props = $props();

  let failedPreviews = $state<Record<string, boolean>>({});

  const hasMixedKinds = $derived(
    jobs.length > 1 && !jobs.every((job) => job.kind === jobs[0].kind),
  );

  function categoryForKind(kind: ConverterKind) {
    const id: ToolCategoryId = kind === "docx" ? "document" : kind;
    return TOOL_CATEGORY_MAP[id];
  }
</script>

<div class="relative flex flex-1 flex-col p-4 pb-24 sm:p-6 sm:pb-24 lg:p-8 lg:pb-24">
  <div class="mb-5 flex flex-wrap items-center justify-between gap-3">
    <div class="flex flex-wrap items-baseline gap-2.5">
      {#if title}
        <h1 class="m-0 text-xl font-extrabold tracking-[-0.02em] text-text-primary sm:text-2xl">
          {title}
        </h1>
      {/if}
      <span
        class="inline-flex items-center rounded-full border border-border bg-surface px-2.5 py-0.5 text-xs font-semibold text-text-muted tabular-nums"
      >
        {jobs.length}
        {jobs.length === 1 ? text.file : text.files}
      </span>
    </div>

    <button
      type="button"
      disabled={busy}
      onclick={onClear}
      class="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-text-muted transition-colors duration-150 hover:border-danger/50 hover:text-danger disabled:cursor-not-allowed disabled:opacity-55"
    >
      <Trash2 size={14} aria-hidden="true" />
      <span>{text.clear}</span>
    </button>
  </div>

  <ul
    class="m-0 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-2 xl:grid-cols-3"
  >
    {#each jobs as job (job.id)}
      {@const category = categoryForKind(job.kind)}
      {@const possibleKinds = detectFileKinds(job.file)}
      {@const extLabel = getFileExtensionLabel(job.file.name)}
      {@const showImagePreview =
        Boolean(job.previewUrl) && !failedPreviews[job.id]}
      <li
        class="relative flex flex-col rounded-xl border bg-surface p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_4px_12px_rgba(0,0,0,0.03)] transition-colors duration-150 {job.status ===
        'error'
          ? 'border-danger/50'
          : job.status === 'done'
            ? 'border-success/50'
            : 'border-border'}"
      >
        <button
          type="button"
          disabled={busy}
          onclick={() => onRemove(job.id)}
          aria-label={`${text.remove} ${job.file.name}`}
          title={text.remove}
          class="absolute top-2.5 right-2.5 z-10 inline-flex size-8 cursor-pointer items-center justify-center rounded-full border border-border bg-surface/95 text-text-muted transition-colors duration-150 hover:border-danger/50 hover:bg-danger-soft hover:text-danger disabled:cursor-not-allowed disabled:opacity-45"
        >
          <X size={15} aria-hidden="true" />
        </button>

        <div
          class="relative flex h-32 w-full items-center justify-center overflow-hidden rounded-lg bg-surface-subtle"
        >
          {#if showImagePreview}
            <img
              src={job.previewUrl}
              alt={job.file.name}
              class="max-h-full max-w-full object-contain"
              onerror={() => {
                failedPreviews[job.id] = true;
              }}
            />
            <span
              class="absolute bottom-2 left-2 rounded-md border border-border bg-surface/95 px-1.5 py-0.5 text-[0.68rem] font-bold tracking-wide text-text-primary"
            >
              {extLabel}
            </span>
          {:else}
            <div class="flex flex-col items-center gap-2">
              <span
                class="grid size-12 place-items-center rounded-xl {category.badgeClass}"
              >
                <ToolIcon icon={category.icon} size={24} />
              </span>
              <span
                class="rounded-md border border-border bg-surface px-2 py-0.5 text-[0.7rem] font-bold tracking-wider text-text-primary"
              >
                {extLabel}
              </span>
            </div>
          {/if}
        </div>

        <div class="mt-3 flex flex-1 flex-col gap-2">
          <div class="min-w-0">
            <p
              class="m-0 truncate text-sm font-bold text-text-primary"
              title={job.file.name}
            >
              {job.file.name}
            </p>
            <div
              class="mt-1 flex items-center justify-between gap-2 text-xs text-text-muted"
            >
              <span class="font-medium tabular-nums"
                >{formatBytes(job.file.size)}</span
              >
              <span
                class="inline-flex items-center gap-1 font-semibold {job.status ===
                'ready'
                  ? 'text-text-muted'
                  : job.status === 'converting'
                    ? 'text-primary-hover'
                    : job.status === 'done'
                      ? 'text-success'
                      : 'text-danger'}"
              >
                {#if job.status === "done"}
                  <CheckCircle2 size={13} aria-hidden="true" />
                {:else if job.status === "error"}
                  <AlertCircle size={13} aria-hidden="true" />
                {/if}
                <span>{statusLabel(job)}</span>
              </span>
            </div>
          </div>

          {#if job.status === "converting"}
            <div class="space-y-1">
              <div
                class="h-1.5 w-full overflow-hidden rounded-full bg-border"
                role="progressbar"
                aria-valuenow={job.progress}
                aria-valuemin="0"
                aria-valuemax="100"
                aria-label={`${statusLabel(job)} ${job.file.name}`}
              >
                <div
                  class="h-full rounded-full bg-primary transition-[width] duration-150"
                  style={`width: ${Math.max(5, job.progress)}%`}
                ></div>
              </div>
              <p class="m-0 text-right text-[0.7rem] font-semibold text-text-muted tabular-nums">
                {Math.round(job.progress)}%
              </p>
            </div>
          {/if}

          {#if possibleKinds.length > 1}
            <div class="inline-flex items-center gap-1.5">
              {#each possibleKinds as kindOption (kindOption)}
                <button
                  type="button"
                  disabled={busy}
                  aria-pressed={job.kind === kindOption}
                  class="cursor-pointer rounded-md border px-2 py-1 text-xs font-semibold transition-colors duration-150 {job.kind ===
                  kindOption
                    ? 'border-primary-control bg-primary-control text-primary-foreground'
                    : 'border-border bg-surface-subtle text-text-muted hover:text-text-primary'}"
                  onclick={() => onKindChange(job.id, kindOption)}
                >
                  {kindOption === "docx"
                    ? text.treatAsDocument
                    : text.treatAsTable}
                </button>
              {/each}
            </div>
          {/if}

          {#if job.worksheetNamesLoading}
            <p class="m-0 text-xs text-text-muted" role="status">
              {text.dataWorksheetNamesLoading}
            </p>
          {:else if job.worksheetNames && job.worksheetNames.length > 1}
            <label class="flex flex-col gap-1 text-xs font-semibold text-text-primary">
              <span>{text.dataSelectWorksheet}</span>
              <select
                class="min-h-9 w-full rounded-lg border border-border bg-surface-subtle px-2.5 py-1.5 text-xs font-medium text-text-primary"
                value={job.selectedWorksheet ?? ""}
                disabled={busy}
                aria-label={`${text.dataSelectWorksheet}: ${job.file.name}`}
                onchange={(event) =>
                  onSelectWorksheet(job.id, event.currentTarget.value)}
              >
                <option value="" disabled>{text.dataSelectWorksheet}</option>
                {#each job.worksheetNames as worksheetName (worksheetName)}
                  <option value={worksheetName}>{worksheetName}</option>
                {/each}
              </select>
            </label>
          {/if}

          {#if hasMixedKinds || jobs.length > 1}
            <label
              class="mt-auto flex items-center justify-between gap-2 border-t border-border pt-2.5 text-xs font-semibold text-text-muted"
            >
              <span>{text.convertTo}</span>
              <select
                class="min-h-8 max-w-[9.5rem] rounded-lg border border-border bg-surface-subtle px-2 py-1 text-xs font-semibold text-text-primary"
                value={job.target}
                disabled={busy}
                aria-label={`${text.convertTo}: ${job.file.name}`}
                onchange={(event) =>
                  onTargetChange(job.id, event.currentTarget.value)}
              >
                {#each getFormatsForKind(job.kind) as format (format.value)}
                  <option value={format.value}>{format.label}</option>
                {/each}
              </select>
            </label>
          {/if}

          {#if job.error}
            <p
              class="m-0 rounded-lg border border-danger/30 bg-danger-soft px-2.5 py-2 text-xs leading-5 text-danger"
              role="alert"
            >
              {job.error}
            </p>
          {/if}
        </div>
      </li>
    {/each}
  </ul>

  <div class="sticky right-4 bottom-6 mt-6 flex justify-end pointer-events-none">
    <label
      title={text.addMoreFiles}
      aria-label={text.addMoreFiles}
      class="pointer-events-auto inline-flex size-14 cursor-pointer items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_6px_20px_rgba(2,132,199,0.35)] transition-colors duration-150 hover:bg-primary-hover has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-55"
    >
      <Plus size={24} aria-hidden="true" />
      <input
        class="sr-only"
        type="file"
        accept={accept || ALL_FILE_ACCEPT}
        multiple
        disabled={busy}
        onchange={(event) => {
          if (event.currentTarget.files?.length) {
            onAddFiles(Array.from(event.currentTarget.files));
          }
          event.currentTarget.value = "";
        }}
      />
    </label>
  </div>
</div>
