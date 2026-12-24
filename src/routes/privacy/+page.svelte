<script lang="ts">
  import { getContext } from "svelte";
  import { Info } from "@lucide/svelte";
  import SeoHead from "$lib/components/SeoHead.svelte";
  import PageIntro from "$lib/features/marketing/ui/PageIntro.svelte";
  import InfoCards from "$lib/features/marketing/ui/InfoCards.svelte";
  import { marketingCopy } from "$lib/features/marketing/content";
  import {
    PREFERENCES_CONTEXT,
    type Preferences,
  } from "$lib/features/preferences/preferences-context";

  const preferences = getContext<Preferences>(PREFERENCES_CONTEXT);
  const text = $derived(marketingCopy[preferences.language].privacy);
</script>

<SeoHead
  title={text.metaTitle}
  description={text.metaDescription}
  path="/privacy"
  language={preferences.language}
/>

<main class="mx-auto w-full max-w-4xl flex-1 px-4 pb-16 sm:px-6 sm:pb-20">
  <PageIntro
    eyebrow={text.eyebrow}
    title={text.title}
    description={text.description}
  />

  <InfoCards cards={text.points} />

  <aside
    class="mt-8 flex items-start gap-4 rounded-xl border border-border bg-surface p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-6"
  >
    <span
      class="grid size-10 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary-hover"
      aria-hidden="true"
    >
      <Info size={20} />
    </span>
    <div>
      <h2 class="m-0 text-base font-bold text-text-primary sm:text-lg">
        {text.noteTitle}
      </h2>
      <p class="mt-2 mb-0 text-sm leading-relaxed text-text-muted sm:text-base">
        {text.noteDescription}
      </p>
    </div>
  </aside>
</main>
