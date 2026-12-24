<script lang="ts">
  import { getContext, onDestroy } from "svelte";
  import { AlertCircle } from "@lucide/svelte";
  import FileDropzone from "./FileDropzone.svelte";
  import ConversionJobList from "./ConversionJobList.svelte";
  import ConversionOptions from "./ConversionOptions.svelte";
  import ConversionComplete from "./ConversionComplete.svelte";
  import {
    PREFERENCES_CONTEXT,
    type Preferences,
  } from "$lib/features/preferences/preferences-context";
  import { messages } from "$lib/i18n/messages";
  import { downloadBlob, downloadOutputs } from "../shared/download";
  import type {
    ConversionOutput,
    ConverterKind,
    FileJob,
  } from "../shared/types";
  import type { ToolIconId } from "../catalog";
  import { createConverterWorkspace } from "../application/workspace.svelte";

  let {
    initialKind,
    defaultTarget,
    accept,
    acceptedSummary,
    toolHeader,
  }: {
    initialKind?: ConverterKind;
    defaultTarget?: string;
    accept?: string;
    acceptedSummary?: string;
    toolHeader?: {
      title: string;
      description: string;
      categoryLabel: string;
      categoryBadgeClass: string;
      icon: ToolIconId;
      backLabel: string;
    };
  } = $props();

  const preferences = getContext<Preferences>(PREFERENCES_CONTEXT);
  const workspace = createConverterWorkspace(
    () => messages[preferences.language],
    () => preferences.language,
    () => ({
      kind: initialKind,
      defaultTarget,
    }),
  );
  const workspaceState = workspace.state;
  const text = $derived(messages[preferences.language]);
  const finishedOutputs = $derived(workspace.finishedOutputs());
  const busy = $derived(workspace.busy());
  const stage = $derived(workspace.stage());

  let dragDepth = $state(0);
  const dragging = $derived(dragDepth > 0);

  onDestroy(() => {
    workspace.destroy();
  });

  const canConvert = $derived(
    !workspaceState.jobs.some(
      (job) =>
        job.worksheetNamesLoading ||
        (job.worksheetNames !== undefined &&
          job.worksheetNames.length > 1 &&
          !job.selectedWorksheet),
    ) &&
      workspaceState.jobs.some(
        (job) => job.status === "ready" || job.status === "error",
      ),
  );

  function statusLabel(job: FileJob) {
    if (job.status === "ready") return text.ready;
    if (job.status === "converting") {
      return job.stage === "preparing" ? text.preparingEngine : text.converting;
    }
    if (job.status === "done") return text.complete;
    return text.failed;
  }

  function downloadAll() {
    if (!finishedOutputs.length) return;
    workspace.setDownloadError("");
    void downloadOutputs(finishedOutputs, "kovert-converted.zip").catch(() =>
      workspace.setDownloadError(text.errorPrefix),
    );
  }

  function handleDownload(output: ConversionOutput) {
    downloadBlob(output.blob, output.name);
  }

  function handleDragEnter(event: DragEvent) {
    if (busy || stage === "complete") return;
    if (!event.dataTransfer?.types.includes("Files")) return;
    event.preventDefault();
    dragDepth += 1;
  }

  function handleDragOver(event: DragEvent) {
    if (busy || stage === "complete") return;
    event.preventDefault();
  }

  function handleDragLeave() {
    if (dragDepth > 0) dragDepth -= 1;
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    dragDepth = 0;
    if (busy || stage === "complete") return;
    const files = event.dataTransfer?.files;
    if (files?.length) workspace.addFiles(Array.from(files));
  }
</script>

<section
  class="relative flex w-full flex-1 flex-col text-left text-text-primary"
  aria-label={toolHeader?.title ?? text.fileConverter}
  ondragenter={handleDragEnter}
  ondragover={handleDragOver}
  ondragleave={handleDragLeave}
  ondrop={handleDrop}
>
  {#if dragging && stage === "workspace"}
    <div
      class="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-primary/10 backdrop-blur-[1px]"
      aria-hidden="true"
    >
      <div
        class="rounded-2xl border-2 border-dashed border-primary bg-surface px-8 py-6 text-base font-bold text-primary-hover shadow-lg"
      >
        {text.addMoreFiles}
      </div>
    </div>
  {/if}

  {#if stage === "upload"}
    <FileDropzone
      disabled={busy}
      {accept}
      {dragging}
      {toolHeader}
      labels={{
        choose: text.selectFiles,
        orDrop: text.orDropAnywhere,
        formats: acceptedSummary ?? text.supportedSummary,
        region: text.dropFiles,
        localBadge: text.localBadge,
      }}
      onFiles={workspace.addFiles}
    />
  {:else if stage === "complete"}
    <ConversionComplete
      jobs={workspaceState.jobs}
      outputs={finishedOutputs}
      downloadError={workspaceState.downloadError}
      {text}
      onDownloadSingle={handleDownload}
      onDownloadAllZip={downloadAll}
      onBackToWorkspace={workspace.backToWorkspace}
      onConvertMore={workspace.resetToUpload}
    />
  {:else}
    <div class="flex flex-1 flex-col lg:flex-row">
      <ConversionJobList
        jobs={workspaceState.jobs}
        title={toolHeader?.title}
        {accept}
        {busy}
        {text}
        {statusLabel}
        onAddFiles={workspace.addFiles}
        onTargetChange={workspace.setJobTarget}
        onKindChange={workspace.setJobKind}
        onClear={workspace.clearJobs}
        onRemove={workspace.removeJob}
        onSelectWorksheet={workspace.selectWorksheet}
      />

      <ConversionOptions
        jobs={workspaceState.jobs}
        finishedOutputCount={finishedOutputs.length}
        quality={workspaceState.quality}
        svgOutputWidth={workspaceState.svgOutputWidth}
        {busy}
        {canConvert}
        {text}
        onBatchTargetChange={workspace.setTargetForKind}
        onQualityChange={workspace.setQuality}
        onSvgOutputWidthChange={workspace.setSvgOutputWidth}
        onConvert={workspace.convertAll}
        onViewDownloads={workspace.viewComplete}
      />
    </div>
  {/if}

  {#if workspaceState.invalidFiles}
    <div class="mx-auto mb-6 w-full max-w-xl px-4">
      <p
        class="m-0 flex items-center gap-2 rounded-xl border border-danger/30 bg-danger-soft px-4 py-3 text-xs font-medium text-danger"
        role="status"
      >
        <AlertCircle size={15} class="shrink-0" aria-hidden="true" />
        <span>{text.invalidFiles}</span>
      </p>
    </div>
  {/if}
</section>
