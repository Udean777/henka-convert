<script lang="ts">
  import {
    FileSpreadsheet,
    FileText,
    FileType,
    Film,
    Image,
    Music,
  } from "@lucide/svelte";
  import type { ToolIconId } from "../catalog";

  let {
    icon,
    size = 20,
    class: className = "",
  }: {
    icon: ToolIconId;
    size?: number;
    class?: string;
  } = $props();
</script>

{#if icon === "image"}
  <Image {size} class={className} aria-hidden="true" />
{:else if icon === "file-text"}
  <FileText {size} class={className} aria-hidden="true" />
{:else if icon === "file-type"}
  <FileType {size} class={className} aria-hidden="true" />
{:else if icon === "file-spreadsheet"}
  <FileSpreadsheet {size} class={className} aria-hidden="true" />
{:else if icon === "music"}
  <Music {size} class={className} aria-hidden="true" />
{:else}
  <Film {size} class={className} aria-hidden="true" />
{/if}
