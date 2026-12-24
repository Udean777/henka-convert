<script lang="ts">
  import { ArrowLeft, ShieldCheck, Upload } from "@lucide/svelte";
  import { ALL_FILE_ACCEPT } from "../shared/files";
  import type { ToolIconId } from "../catalog";
  import ToolIcon from "./ToolIcon.svelte";

  let {
    disabled = false,
    accept = ALL_FILE_ACCEPT,
    dragging = false,
    toolHeader,
    labels,
    onFiles,
  }: {
    disabled?: boolean;
    accept?: string;
    dragging?: boolean;
    toolHeader?: {
      title: string;
      description: string;
      categoryLabel: string;
      categoryBadgeClass: string;
      icon: ToolIconId;
      backLabel: string;
    };
    labels: {
      choose: string;
      orDrop: string;
      formats: string;
      region: string;
      localBadge: string;
    };
    onFiles: (files: File[]) => void;
  } = $props();

  function receive(files: FileList | null) {
    if (files?.length) onFiles(Array.from(files));
  }
</script>

<div
  class="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-12 text-center sm:px-6 sm:py-16"
  role="region"
  aria-label={labels.region}
>
  {#if toolHeader}
    <div class="mb-6">
      <a
        href="/"
        class="inline-flex items-center gap-1.5 rounded-lg text-xs font-semibold text-text-muted no-underline transition-colors duration-150 hover:text-text-primary"
      >
        <ArrowLeft size={14} aria-hidden="true" />
        <span>{toolHeader.backLabel}</span>
      </a>
    </div>

    <div class="mb-3 flex justify-center">
      <span
        class="inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-semibold {toolHeader.categoryBadgeClass}"
      >
        <ToolIcon icon={toolHeader.icon} size={14} />
        <span>{toolHeader.categoryLabel}</span>
      </span>
    </div>

    <h1
      id="tool-title"
      class="m-0 text-[clamp(1.75rem,3.5vw,2.5rem)] font-extrabold leading-[1.15] tracking-[-0.025em] text-text-primary"
    >
      {toolHeader.title}
    </h1>
    <p
      class="mt-3 mb-0 max-w-lg text-sm leading-6 text-text-muted sm:text-base"
    >
      {toolHeader.description}
    </p>
  {/if}

  <div
    class="mt-8 flex w-full flex-col items-center rounded-2xl border-2 border-dashed p-8 transition-colors duration-150 sm:p-10 {dragging
      ? 'border-primary bg-primary-soft'
      : 'border-border bg-surface shadow-[0_1px_2px_rgba(0,0,0,0.04),0_4px_12px_rgba(0,0,0,0.03)]'} {disabled
      ? 'cursor-not-allowed opacity-65'
      : ''}"
  >
    <label
      class="inline-flex min-h-14 cursor-pointer items-center justify-center gap-2.5 rounded-xl bg-primary px-8 py-3.5 text-base font-bold text-primary-foreground shadow-[0_4px_14px_rgba(2,132,199,0.28)] transition-colors duration-150 hover:bg-primary-hover has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-55"
    >
      <Upload size={20} aria-hidden="true" />
      <span>{labels.choose}</span>
      <input
        class="sr-only"
        type="file"
        {accept}
        multiple
        {disabled}
        onchange={(event) => {
          receive(event.currentTarget.files);
          event.currentTarget.value = "";
        }}
      />
    </label>

    <p class="mt-4 mb-0 text-sm font-medium text-text-muted">
      {labels.orDrop}
    </p>
    <p class="mt-2 mb-0 text-xs leading-5 text-text-muted">
      {labels.formats}
    </p>
  </div>

  <p
    class="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-text-muted"
  >
    <ShieldCheck size={14} class="text-primary" aria-hidden="true" />
    <span>{labels.localBadge}</span>
  </p>
</div>
