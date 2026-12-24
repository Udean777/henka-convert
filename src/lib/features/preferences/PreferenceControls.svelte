<script lang="ts">
  import { getContext } from "svelte";
  import { Monitor, Moon, Sun } from "@lucide/svelte";
  import { messages } from "$lib/i18n/messages";
  import type { ThemePreference } from "./preferences.svelte";
  import { PREFERENCES_CONTEXT, type Preferences } from "./preferences-context";

  const preferences = getContext<Preferences>(PREFERENCES_CONTEXT);
  const text = $derived(messages[preferences.language]);

  const themeOptions = $derived<
    { value: ThemePreference; label: string; icon: typeof Sun }[]
  >([
    { value: "light", label: text.themeLight, icon: Sun },
    { value: "dark", label: text.themeDark, icon: Moon },
    { value: "system", label: text.themeSystem, icon: Monitor },
  ]);
</script>

<div class="flex items-center gap-2">
  <div
    class="inline-flex items-center rounded-full border border-border bg-surface-subtle p-0.5"
    role="group"
    aria-label={text.languageLabel}
  >
    <button
      type="button"
      class="inline-flex min-h-8 min-w-9 cursor-pointer items-center justify-center rounded-full px-2.5 text-xs font-semibold transition-colors duration-150 {preferences.language ===
      'en'
        ? 'bg-primary-control text-primary-foreground'
        : 'text-text-muted hover:text-text-primary'}"
      aria-pressed={preferences.language === "en"}
      onclick={() => preferences.setLanguage("en")}>EN</button
    >
    <button
      type="button"
      class="inline-flex min-h-8 min-w-9 cursor-pointer items-center justify-center rounded-full px-2.5 text-xs font-semibold transition-colors duration-150 {preferences.language ===
      'id'
        ? 'bg-primary-control text-primary-foreground'
        : 'text-text-muted hover:text-text-primary'}"
      aria-pressed={preferences.language === "id"}
      onclick={() => preferences.setLanguage("id")}>ID</button
    >
  </div>

  <div
    class="inline-flex items-center rounded-full border border-border bg-surface-subtle p-0.5"
    role="group"
    aria-label={text.themeLabel}
  >
    {#each themeOptions as option (option.value)}
      {@const Icon = option.icon}
      {@const active = preferences.theme === option.value}
      <button
        type="button"
        class="inline-flex size-8 cursor-pointer items-center justify-center rounded-full transition-colors duration-150 {active
          ? 'bg-primary-control text-primary-foreground'
          : 'text-text-muted hover:text-text-primary'}"
        aria-label={option.label}
        aria-pressed={active}
        title={option.label}
        onclick={() => preferences.setTheme(option.value)}
      >
        <Icon size={15} aria-hidden="true" />
      </button>
    {/each}
  </div>
</div>
