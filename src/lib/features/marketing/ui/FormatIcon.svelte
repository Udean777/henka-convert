<script lang="ts">
  import {
    FileSpreadsheet,
    FileText,
    FileType,
    Film,
    Image,
    Layers,
    Music,
  } from "@lucide/svelte";
  import type { FormatIconKind } from "../content";

  let { kind, size = 22 }: { kind: FormatIconKind; size?: number } = $props();

  const badgeClass = $derived.by(() => {
    switch (kind) {
      case "image":
        return "bg-cat-image-bg text-cat-image-fg";
      case "pdf":
        return "bg-cat-pdf-bg text-cat-pdf-fg";
      case "document":
        return "bg-cat-document-bg text-cat-document-fg";
      case "table":
        return "bg-cat-data-bg text-cat-data-fg";
      case "audio":
        return "bg-cat-audio-bg text-cat-audio-fg";
      case "video":
        return "bg-cat-video-bg text-cat-video-fg";
      default:
        return "bg-primary-soft text-primary-hover";
    }
  });
</script>

<span
  class="grid size-11 shrink-0 place-items-center rounded-xl {badgeClass}"
  aria-hidden="true"
>
  {#if kind === "image"}
    <Image {size} />
  {:else if kind === "pdf"}
    <FileText {size} />
  {:else if kind === "document"}
    <FileType {size} />
  {:else if kind === "table"}
    <FileSpreadsheet {size} />
  {:else if kind === "audio"}
    <Music {size} />
  {:else if kind === "video"}
    <Film {size} />
  {:else}
    <Layers {size} />
  {/if}
</span>
