<script lang="ts">
  import { getContext } from "svelte";
  import { ArrowRight } from "@lucide/svelte";
  import SeoHead from "$lib/components/SeoHead.svelte";
  import PageIntro from "$lib/features/marketing/ui/PageIntro.svelte";
  import FormatIcon from "$lib/features/marketing/ui/FormatIcon.svelte";
  import type { FormatIconKind } from "$lib/features/marketing/content";
  import { marketingCopy } from "$lib/features/marketing/content";
  import {
    PREFERENCES_CONTEXT,
    type Preferences,
  } from "$lib/features/preferences/preferences-context";

  const preferences = getContext<Preferences>(PREFERENCES_CONTEXT);
  const text = $derived(marketingCopy[preferences.language].formats);

  function toolSlugForIcon(icon?: string): string {
    switch (icon) {
      case "image":
        return "/tool/image-converter";
      case "pdf":
        return "/tool/pdf-converter";
      case "document":
        return "/tool/document-converter";
      case "table":
        return "/tool/data-converter";
      case "audio":
        return "/tool/audio-converter";
      case "video":
        return "/tool/video-converter";
      default:
        return "/";
    }
  }
</script>

<SeoHead
  title={text.metaTitle}
  description={text.metaDescription}
  path="/formats"
  language={preferences.language}
/>

<main class="mx-auto w-full max-w-4xl flex-1 px-4 pb-16 sm:px-6 sm:pb-20">
  <PageIntro
    eyebrow={text.eyebrow}
    title={text.title}
    description={text.description}
  />

  <div class="grid gap-4">
    {#each text.groups as group (group.title)}
      {@const href = toolSlugForIcon(group.icon)}
      <article
        class="rounded-xl border border-border bg-surface p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_4px_12px_rgba(0,0,0,0.03)] sm:p-6"
      >
        <div
          class="flex flex-col justify-between gap-4 border-b border-border pb-4 sm:flex-row sm:items-start"
        >
          <div class="flex items-start gap-3.5">
            {#if group.icon}
              <FormatIcon kind={group.icon as FormatIconKind} />
            {/if}
            <div>
              <p
                class="m-0 text-xs font-bold tracking-wider text-primary-hover uppercase"
              >
                {group.eyebrow}
              </p>
              <h2 class="mt-1 mb-0 text-lg font-bold text-text-primary sm:text-xl">
                {group.title}
              </h2>
              <p class="mt-1.5 mb-0 text-sm leading-relaxed text-text-muted">
                {group.description}
              </p>
            </div>
          </div>

          <a
            {href}
            class="inline-flex min-h-10 shrink-0 items-center gap-1.5 self-start rounded-lg border border-border bg-surface-subtle px-3.5 text-xs font-semibold text-text-primary no-underline transition-colors duration-150 hover:border-primary/50 hover:text-primary-hover"
          >
            <span>{preferences.language === "id" ? "Buka alat" : "Open tool"}</span>
            <ArrowRight size={14} aria-hidden="true" />
          </a>
        </div>

        <div class="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div class="rounded-lg bg-surface-subtle p-3.5">
            <h3
              class="m-0 text-xs font-bold tracking-wide text-text-muted uppercase"
            >
              {preferences.language === "id" ? "Masukan" : "Input"}
            </h3>
            <p class="mt-2 mb-0 text-sm leading-relaxed text-text-primary">
              {group.input}
            </p>
          </div>
          <div class="rounded-lg bg-surface-subtle p-3.5">
            <h3
              class="m-0 text-xs font-bold tracking-wide text-text-muted uppercase"
            >
              {preferences.language === "id" ? "Keluaran" : "Output"}
            </h3>
            <p class="mt-2 mb-0 text-sm leading-relaxed text-text-primary">
              {group.output}
            </p>
          </div>
        </div>
      </article>
    {/each}
  </div>

  <div class="mt-8">
    <a
      class="inline-flex min-h-12 items-center gap-2 rounded-xl bg-primary-control px-6 py-3 text-sm font-bold text-primary-foreground no-underline shadow-[0_4px_14px_rgba(2,132,199,0.28)] transition-colors duration-150 hover:bg-primary"
      href="/"
    >
      <span>{text.action}</span>
      <ArrowRight size={16} aria-hidden="true" />
    </a>
  </div>
</main>
