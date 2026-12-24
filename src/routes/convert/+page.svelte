<script lang="ts">
  import { getContext } from "svelte";
  import { messages } from "$lib/i18n/messages";
  import {
    PREFERENCES_CONTEXT,
    type Preferences,
  } from "$lib/features/preferences/preferences-context";

  const preferences = getContext<Preferences>(PREFERENCES_CONTEXT);
  const text = $derived(messages[preferences.language]);
</script>

<main class="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6">
  <p class="text-sm text-text-muted">
    <a class="font-semibold text-primary-hover underline" href="/"
      >{text.title}</a
    >
  </p>
</main>
