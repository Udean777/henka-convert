<script lang="ts">
  import { getContext } from "svelte";
  import { ArrowRight, ChevronDown } from "@lucide/svelte";
  import SeoHead from "$lib/components/SeoHead.svelte";
  import PageIntro from "$lib/features/marketing/ui/PageIntro.svelte";
  import { marketingCopy } from "$lib/features/marketing/content";
  import {
    PREFERENCES_CONTEXT,
    type Preferences,
  } from "$lib/features/preferences/preferences-context";

  const preferences = getContext<Preferences>(PREFERENCES_CONTEXT);
  const text = $derived(marketingCopy[preferences.language].help);
</script>

<SeoHead
  title={text.metaTitle}
  description={text.metaDescription}
  path="/help"
  language={preferences.language}
/>

<main class="mx-auto w-full max-w-4xl flex-1 px-4 pb-16 sm:px-6 sm:pb-20">
  <PageIntro
    eyebrow={text.eyebrow}
    title={text.title}
    description={text.description}
  />

  <section
    class="overflow-hidden rounded-xl border border-border bg-surface shadow-[0_1px_2px_rgba(0,0,0,0.04),0_4px_12px_rgba(0,0,0,0.03)]"
    aria-label={text.eyebrow}
  >
    <div class="divide-y divide-border">
      {#each text.questions as question, index (question.title)}
        <details class="group" open={index === 0}>
          <summary
            class="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-base font-bold text-text-primary transition-colors duration-150 hover:bg-surface-subtle marker:hidden sm:px-6 sm:py-5"
          >
            <span>{question.title}</span>
            <span
              class="grid size-8 shrink-0 place-items-center rounded-lg bg-surface-subtle text-text-muted transition-transform duration-150 group-open:rotate-180 group-open:bg-primary-soft group-open:text-primary-hover"
              aria-hidden="true"
            >
              <ChevronDown size={16} />
            </span>
          </summary>
          <p
            class="m-0 px-5 pt-0 pb-5 text-sm leading-relaxed text-text-muted sm:px-6 sm:text-base sm:leading-7"
          >
            {question.answer}
          </p>
        </details>
      {/each}
    </div>
  </section>

  <aside
    class="mt-8 flex flex-col justify-between gap-6 rounded-xl border border-border bg-surface p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_4px_12px_rgba(0,0,0,0.03)] sm:flex-row sm:items-center sm:p-8"
  >
    <div>
      <p
        class="m-0 text-xs font-bold tracking-wider text-primary-hover uppercase"
      >
        {text.contactLabel}
      </p>
      <h2
        class="mt-1.5 mb-0 text-xl font-bold tracking-[-0.02em] text-text-primary"
      >
        {text.contactTitle}
      </h2>
      <p class="mt-2 mb-0 max-w-xl text-sm leading-6 text-text-muted">
        {text.contactDescription}
      </p>
    </div>
    <a
      class="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary-control px-6 py-3 text-sm font-bold text-primary-foreground no-underline shadow-[0_4px_14px_rgba(2,132,199,0.28)] transition-colors duration-150 hover:bg-primary"
      href="/"
    >
      <span>
        {preferences.language === "id" ? "Buka konverter" : "Open converter"}
      </span>
      <ArrowRight size={16} aria-hidden="true" />
    </a>
  </aside>
</main>

<style>
  summary::-webkit-details-marker {
    display: none;
  }
</style>
