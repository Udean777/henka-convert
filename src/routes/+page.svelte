<script lang="ts">
  import { getContext } from "svelte";
  import { ArrowRight, ShieldCheck } from "@lucide/svelte";
  import SeoHead from "$lib/components/SeoHead.svelte";
  import ToolIcon from "$lib/features/converter/ui/ToolIcon.svelte";
  import {
    CORE_TOOLS,
    SHORTCUT_TOOLS,
    TOOL_CATEGORIES,
    TOOL_CATEGORY_MAP,
    getToolsByCategory,
    type ConverterTool,
    type ToolCategoryId,
  } from "$lib/features/converter/catalog";
  import { messages } from "$lib/i18n/messages";
  import {
    PREFERENCES_CONTEXT,
    type Preferences,
  } from "$lib/features/preferences/preferences-context";

  const preferences = getContext<Preferences>(PREFERENCES_CONTEXT);
  const text = $derived(messages[preferences.language]);

  let activeCategory = $state<ToolCategoryId | "all">("all");

  const filteredTools = $derived(getToolsByCategory(activeCategory));
</script>

<SeoHead
  title={text.seoTitle}
  description={text.seoDescription}
  path="/"
  language={preferences.language}
  website
/>

{#snippet toolCard(tool: ConverterTool)}
  {@const category = TOOL_CATEGORY_MAP[tool.category]}
  {@const copy = tool.copy[preferences.language]}
  <a
    href={`/tool/${tool.slug}`}
    class="group flex flex-col rounded-xl border border-border bg-surface p-5 text-left no-underline shadow-[0_1px_2px_rgba(0,0,0,0.04),0_4px_12px_rgba(0,0,0,0.03)] transition-colors duration-150 hover:border-primary/60"
  >
    <div class="flex items-start justify-between gap-3">
      <span
        class="grid size-11 shrink-0 place-items-center rounded-xl {category.badgeClass}"
      >
        <ToolIcon icon={tool.icon} size={22} />
      </span>
      <ArrowRight
        size={16}
        aria-hidden="true"
        class="mt-1 shrink-0 text-text-muted/50 transition-colors duration-150 group-hover:text-primary"
      />
    </div>
    <h3
      class="mt-4 mb-0 text-base font-bold text-text-primary transition-colors duration-150 group-hover:text-primary-hover"
    >
      {copy.title}
    </h3>
    <p class="mt-1.5 mb-0 text-sm leading-relaxed text-text-muted">
      {copy.description}
    </p>
  </a>
{/snippet}

<main
  class="mx-auto w-full max-w-6xl flex-1 px-4 pt-10 pb-16 sm:px-6 sm:pt-14 sm:pb-20"
>
  <header class="mx-auto max-w-3xl text-center" aria-labelledby="page-title">
    <div class="mb-4 flex justify-center">
      <span
        class="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-1 text-xs font-semibold text-text-muted"
      >
        <ShieldCheck size={14} class="text-primary" aria-hidden="true" />
        <span>{text.localBadge}</span>
      </span>
    </div>

    <h1
      id="page-title"
      class="m-0 text-[clamp(1.75rem,3.5vw,2.5rem)] font-extrabold leading-[1.15] tracking-[-0.025em] text-text-primary"
    >
      {text.directoryTitle}
    </h1>
    <p
      class="mx-auto mt-3 mb-0 max-w-2xl text-sm leading-6 text-text-muted sm:text-base"
    >
      {text.directorySubtitle}
    </p>
  </header>

  <div
    class="mt-8 flex flex-wrap items-center justify-center gap-2"
    role="group"
    aria-label={text.conversionType}
  >
    <button
      type="button"
      aria-pressed={activeCategory === "all"}
      onclick={() => (activeCategory = "all")}
      class="inline-flex min-h-10 cursor-pointer items-center rounded-full border px-4 text-sm font-semibold transition-colors duration-150 {activeCategory ===
      'all'
        ? 'border-primary-control bg-primary-control text-primary-foreground'
        : 'border-border bg-surface text-text-muted hover:border-primary/40 hover:text-text-primary'}"
    >
      {text.filterAll}
    </button>

    {#each TOOL_CATEGORIES as category (category.id)}
      <button
        type="button"
        aria-pressed={activeCategory === category.id}
        onclick={() => (activeCategory = category.id)}
        class="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors duration-150 {activeCategory ===
        category.id
          ? 'border-primary-control bg-primary-control text-primary-foreground'
          : 'border-border bg-surface text-text-muted hover:border-primary/40 hover:text-text-primary'}"
      >
        <ToolIcon icon={category.icon} size={15} />
        <span>{category.label[preferences.language]}</span>
      </button>
    {/each}
  </div>

  {#if activeCategory === "all"}
    <section class="mt-10" aria-labelledby="core-tools-heading">
      <h2
        id="core-tools-heading"
        class="mb-4 text-sm font-bold tracking-wide text-text-muted uppercase"
      >
        {text.coreConvertersHeading}
      </h2>
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {#each CORE_TOOLS as tool (tool.slug)}
          {@render toolCard(tool)}
        {/each}
      </div>
    </section>

    <section class="mt-12" aria-labelledby="shortcut-tools-heading">
      <h2
        id="shortcut-tools-heading"
        class="mb-4 text-sm font-bold tracking-wide text-text-muted uppercase"
      >
        {text.popularShortcutsHeading}
      </h2>
      <div
        class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      >
        {#each SHORTCUT_TOOLS as tool (tool.slug)}
          {@render toolCard(tool)}
        {/each}
      </div>
    </section>
  {:else}
    <section
      class="mt-10"
      aria-label={TOOL_CATEGORY_MAP[activeCategory].label[preferences.language]}
    >
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {#each filteredTools as tool (tool.slug)}
          {@render toolCard(tool)}
        {/each}
      </div>
    </section>
  {/if}
</main>
