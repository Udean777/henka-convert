<script lang="ts">
  import "@fontsource-variable/dm-sans";
  import { onMount, setContext } from "svelte";
  import "../app.css";
  import AppHeader from "$lib/components/AppHeader.svelte";
  import { siteChrome, marketingCopy } from "$lib/features/marketing/content";
  import { createPreferences } from "$lib/features/preferences/preferences.svelte";
  import { PREFERENCES_CONTEXT } from "$lib/features/preferences/preferences-context";

  let { children } = $props();
  const preferences = createPreferences();
  setContext(PREFERENCES_CONTEXT, preferences);
  const chrome = $derived(siteChrome[preferences.language]);
  const footerNote = $derived(
    marketingCopy[preferences.language].home.footerNote,
  );

  onMount(() => preferences.initialize());

  $effect(() => {
    document.documentElement.classList.toggle("dark", preferences.dark);
    document.documentElement.dataset.theme = preferences.dark
      ? "dark"
      : "light";
    const colorSchemeMeta = document.querySelector(
      'meta[name="color-scheme"]',
    );
    if (colorSchemeMeta) {
      colorSchemeMeta.setAttribute(
        "content",
        preferences.dark ? "only dark" : "only light",
      );
    }
  });
</script>

<svelte:head>
  <link rel="icon" type="image/svg+xml" href="/favicon.svg?v=2" />
  <link rel="icon" type="image/webp" sizes="32x32" href="/favicon-32.webp" />
  <link rel="icon" type="image/webp" sizes="512x512" href="/favicon.webp" />
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.webp" />
  <link rel="manifest" href="/site.webmanifest" />
  <meta name="theme-color" content={preferences.dark ? "#0B131B" : "#F4F7FA"} />
</svelte:head>

<div class="flex min-h-screen flex-col bg-canvas text-text-primary">
  <AppHeader />
  <div class="flex flex-1 flex-col">
    {@render children()}
  </div>
  <footer class="w-full border-t border-border bg-surface">
    <div
      class="mx-auto flex w-full max-w-6xl flex-col justify-between gap-3 px-4 py-6 text-xs text-text-muted sm:flex-row sm:items-center sm:gap-6 sm:px-6"
    >
      <div class="grid gap-1">
        <strong class="text-sm font-bold text-text-primary"
          >Henka Convert</strong
        >
        <span>{footerNote}</span>
      </div>
      <nav class="flex flex-wrap gap-x-5 gap-y-2" aria-label={chrome.navigation}>
        <a
          class="font-medium text-text-muted no-underline transition-colors duration-150 hover:text-text-primary"
          href="/formats">{chrome.formats}</a
        >
        <a
          class="font-medium text-text-muted no-underline transition-colors duration-150 hover:text-text-primary"
          href="/how-it-works">{chrome.howItWorks}</a
        >
        <a
          class="font-medium text-text-muted no-underline transition-colors duration-150 hover:text-text-primary"
          href="/help">{chrome.help}</a
        >
        <a
          class="font-medium text-text-muted no-underline transition-colors duration-150 hover:text-text-primary"
          href="/privacy">{chrome.privacy}</a
        >
        <a
          class="font-medium text-text-muted no-underline transition-colors duration-150 hover:text-text-primary"
          href="/about">{chrome.about}</a
        >
      </nav>
    </div>
  </footer>
</div>
