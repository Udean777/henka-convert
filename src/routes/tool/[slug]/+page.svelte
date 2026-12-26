<script lang="ts">
  import { getContext } from "svelte";
  import SeoHead from "$lib/components/SeoHead.svelte";
  import ConverterWorkspace from "$lib/features/converter/ui/ConverterWorkspace.svelte";
  import PdfOperationWorkspace from "$lib/features/converter/ui/PdfOperationWorkspace.svelte";
  import MediaShortcutWorkspace from "$lib/features/converter/ui/MediaShortcutWorkspace.svelte";
  import ProtectPdfWorkspace from "$lib/features/converter/ui/ProtectPdfWorkspace.svelte";
  import CompressPdfWorkspace from "$lib/features/converter/ui/CompressPdfWorkspace.svelte";
  import OfficeToPdfWorkspace from "$lib/features/converter/ui/OfficeToPdfWorkspace.svelte";
  import ServerMediaWorkspace from "$lib/features/converter/ui/ServerMediaWorkspace.svelte";
  import { TOOL_CATEGORY_MAP } from "$lib/features/converter/catalog";
  import { messages } from "$lib/i18n/messages";
  import {
    PREFERENCES_CONTEXT,
    type Preferences,
  } from "$lib/features/preferences/preferences-context";
  import type { PageData } from "./$types";

  let { data }: { data: PageData } = $props();

  const preferences = getContext<Preferences>(PREFERENCES_CONTEXT);
  const text = $derived(messages[preferences.language]);
  const tool = $derived(data.tool);
  const category = $derived(TOOL_CATEGORY_MAP[tool.category]);
  const copy = $derived(tool.copy[preferences.language]);
  const acceptedSummary = $derived(tool.acceptedSummary[preferences.language]);
</script>

<SeoHead
  title={copy.seoTitle}
  description={copy.seoDescription}
  path={`/tool/${tool.slug}`}
  language={preferences.language}
/>

<main class="flex flex-1 flex-col">
  {#key tool.slug}
    {#if tool.processingMode === "server" && (tool.operation === "extract-audio" || tool.operation === "video-to-gif" || tool.operation === "compress-video")}
      <ServerMediaWorkspace operation={tool.operation} title={copy.title} />
    {:else if tool.operation === "extract-audio" || tool.operation === "video-to-gif"}
      <MediaShortcutWorkspace operation={tool.operation} title={copy.title} />
    {:else if tool.operation === "protect-pdf"}
      <ProtectPdfWorkspace />
    {:else if tool.operation === "compress-pdf"}
      <CompressPdfWorkspace />
    {:else if tool.operation === "docx-to-pdf" || tool.operation === "pptx-to-pdf" || tool.operation === "xlsx-to-pdf"}
      <OfficeToPdfWorkspace operation={tool.operation} />
    {:else if tool.operation === "merge-pdf" || tool.operation === "split-pdf" || tool.operation === "rotate-pdf"}
      <PdfOperationWorkspace operation={tool.operation} title={copy.title} />
    {:else}
    <ConverterWorkspace
      initialKind={tool.kind}
      defaultTarget={tool.defaultTarget}
      accept={tool.accept}
      {acceptedSummary}
      toolHeader={{
        title: copy.title,
        description: copy.description,
        categoryLabel: category.label[preferences.language],
        categoryBadgeClass: category.badgeClass,
        icon: tool.icon,
        backLabel: text.backToAllTools,
      }}
    />
    {/if}
  {/key}
</main>
