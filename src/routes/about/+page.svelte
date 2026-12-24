<script lang="ts">
  import { getContext } from "svelte";
  import { ArrowRight } from "@lucide/svelte";
  import SeoHead from "$lib/components/SeoHead.svelte";
  import PageIntro from "$lib/features/marketing/ui/PageIntro.svelte";
  import InfoCards from "$lib/features/marketing/ui/InfoCards.svelte";
  import { marketingCopy } from "$lib/features/marketing/content";
  import {
    PREFERENCES_CONTEXT,
    type Preferences,
  } from "$lib/features/preferences/preferences-context";

  const preferences = getContext<Preferences>(PREFERENCES_CONTEXT);
  const text = $derived(marketingCopy[preferences.language].about);
</script>

<SeoHead
  title={text.metaTitle}
  description={text.metaDescription}
  path="/about"
  language={preferences.language}
/>

<main class="mx-auto w-full max-w-4xl flex-1 px-4 pb-16 sm:px-6 sm:pb-20">
  <PageIntro
    eyebrow={text.eyebrow}
    title={text.title}
    description={text.description}
  />

  <InfoCards cards={text.principles} />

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
