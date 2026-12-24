<script lang="ts">
  import { getContext } from "svelte";
  import { ArrowRight, ShieldCheck } from "@lucide/svelte";
  import SeoHead from "$lib/components/SeoHead.svelte";
  import PageIntro from "$lib/features/marketing/ui/PageIntro.svelte";
  import InfoCards from "$lib/features/marketing/ui/InfoCards.svelte";
  import { marketingCopy } from "$lib/features/marketing/content";
  import {
    PREFERENCES_CONTEXT,
    type Preferences,
  } from "$lib/features/preferences/preferences-context";

  const preferences = getContext<Preferences>(PREFERENCES_CONTEXT);
  const text = $derived(marketingCopy[preferences.language].howItWorks);
</script>

<SeoHead
  title={text.metaTitle}
  description={text.metaDescription}
  path="/how-it-works"
  language={preferences.language}
/>

<main class="mx-auto w-full max-w-4xl flex-1 px-4 pb-16 sm:px-6 sm:pb-20">
  <PageIntro
    eyebrow={text.eyebrow}
    title={text.title}
    description={text.description}
  />

  <InfoCards cards={text.steps} />

  <section
    class="mt-8 rounded-xl border border-border bg-surface p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_4px_12px_rgba(0,0,0,0.03)] sm:p-8"
  >
    <div class="flex flex-col gap-4 sm:flex-row sm:items-start">
      <span
        class="grid size-12 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary-hover"
        aria-hidden="true"
      >
        <ShieldCheck size={24} />
      </span>
      <div class="flex-1">
        <p
          class="m-0 text-xs font-bold tracking-wider text-primary-hover uppercase"
        >
          {preferences.language === "id"
            ? "DI PERANGKAT ANDA"
            : "ON YOUR DEVICE"}
        </p>
        <h2
          class="mt-1.5 mb-0 text-xl font-bold tracking-[-0.02em] text-text-primary sm:text-2xl"
        >
          {text.localTitle}
        </h2>
        <p class="mt-2.5 mb-0 text-sm leading-6 text-text-muted sm:text-base">
          {text.localDescription}
        </p>
        <div class="mt-6 flex flex-wrap items-center gap-3">
          <a
            class="inline-flex min-h-12 items-center gap-2 rounded-xl bg-primary-control px-6 py-3 text-sm font-bold text-primary-foreground no-underline shadow-[0_4px_14px_rgba(2,132,199,0.28)] transition-colors duration-150 hover:bg-primary"
            href="/"
          >
            <span>{text.convertAction}</span>
            <ArrowRight size={16} aria-hidden="true" />
          </a>
          <a
            class="inline-flex min-h-12 items-center rounded-xl border border-border bg-surface-subtle px-5 py-3 text-sm font-semibold text-text-primary no-underline transition-colors duration-150 hover:border-primary/40"
            href="/privacy">{text.privacyAction}</a
          >
        </div>
      </div>
    </div>
  </section>
</main>
