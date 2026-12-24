<script lang="ts">
  import { page } from "$app/state";
  import { getContext } from "svelte";
  import { ArrowLeft } from "@lucide/svelte";
  import {
    PREFERENCES_CONTEXT,
    type Preferences,
  } from "$lib/features/preferences/preferences-context";

  const preferences = getContext<Preferences>(PREFERENCES_CONTEXT);
  const isId = $derived(preferences.language === "id");
  const status = $derived(page.status);
</script>

<main
  class="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-16 text-center sm:px-6"
>
  <p
    class="m-0 rounded-full bg-primary-soft px-3.5 py-1 text-xs font-bold text-primary-hover tabular-nums"
  >
    {status}
  </p>
  <h1
    class="mt-4 mb-0 text-2xl font-extrabold tracking-[-0.025em] text-text-primary sm:text-3xl"
  >
    {#if status === 404}
      {isId ? "Halaman tidak ditemukan" : "Page not found"}
    {:else}
      {isId ? "Terjadi kesalahan" : "Something went wrong"}
    {/if}
  </h1>
  <p class="mt-2.5 mb-0 text-sm leading-6 text-text-muted sm:text-base">
    {#if status === 404}
      {isId
        ? "Alat atau halaman yang Anda cari tidak tersedia."
        : "The tool or page you are looking for does not exist."}
    {:else}
      {page.error?.message ??
        (isId
          ? "Silakan kembali ke halaman utama dan coba lagi."
          : "Please return to the home page and try again.")}
    {/if}
  </p>
  <a
    href="/"
    class="mt-7 inline-flex min-h-12 items-center gap-2 rounded-xl bg-primary-control px-6 py-3 text-sm font-bold text-primary-foreground no-underline transition-colors duration-150 hover:bg-primary"
  >
    <ArrowLeft size={16} aria-hidden="true" />
    <span>{isId ? "Kembali ke semua alat" : "Back to all tools"}</span>
  </a>
</main>
