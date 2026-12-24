<script lang="ts">
  import { page } from "$app/state";
  import { getContext } from "svelte";
  import { Popover } from "bits-ui";
  import { ChevronDown } from "@lucide/svelte";
  import BrandMark from "$lib/components/BrandMark.svelte";
  import PreferenceControls from "$lib/features/preferences/PreferenceControls.svelte";
  import ToolIcon from "$lib/features/converter/ui/ToolIcon.svelte";
  import {
    CONVERTER_TOOLS,
    TOOL_CATEGORIES,
  } from "$lib/features/converter/catalog";
  import { messages } from "$lib/i18n/messages";
  import { siteChrome } from "$lib/features/marketing/content";
  import {
    PREFERENCES_CONTEXT,
    type Preferences,
  } from "$lib/features/preferences/preferences-context";

  const preferences = getContext<Preferences>(PREFERENCES_CONTEXT);
  const text = $derived(messages[preferences.language]);
  const chrome = $derived(siteChrome[preferences.language]);
  const currentPath = $derived(page.url.pathname);

  let toolsOpen = $state(false);

  const navigation = $derived([
    { href: "/formats", label: chrome.formats },
    { href: "/help", label: chrome.help },
  ]);

  const groupedTools = $derived(
    TOOL_CATEGORIES.map((category) => ({
      category,
      tools: CONVERTER_TOOLS.filter((tool) => tool.category === category.id),
    })),
  );
</script>

<header
  class="sticky top-0 z-40 w-full border-b border-border bg-surface/95 backdrop-blur-xs"
>
  <div
    class="mx-auto flex min-h-16 w-full max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-2.5 sm:px-6"
  >
    <div class="flex items-center gap-6">
      <a
        class="inline-flex items-center gap-2.5 rounded-lg text-text-primary no-underline"
        href="/"
        aria-label={text.homeLabel}
      >
        <BrandMark size={32} />
        <span class="text-base font-extrabold tracking-[-0.025em] sm:text-lg"
          >Henka Convert</span
        >
      </a>

      <nav
        class="hidden items-center gap-1 md:flex"
        aria-label={chrome.navigation}
      >
        <Popover.Root bind:open={toolsOpen}>
          <Popover.Trigger
            class="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition-colors duration-150 {toolsOpen ||
            currentPath.startsWith('/tool/')
              ? 'bg-primary-soft text-primary-hover'
              : 'text-text-muted hover:bg-surface-subtle hover:text-text-primary'}"
          >
            <span>{chrome.allTools}</span>
            <ChevronDown
              size={16}
              aria-hidden="true"
              class="transition-transform duration-150 {toolsOpen
                ? 'rotate-180'
                : ''}"
            />
          </Popover.Trigger>

          <Popover.Portal>
            <Popover.Content
              align="start"
              sideOffset={10}
              class="z-50 max-h-[80vh] w-[min(94vw,44rem)] overflow-y-auto rounded-xl border border-border bg-surface p-4 shadow-[0_8px_28px_rgba(15,23,42,0.12)]"
            >
              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {#each groupedTools as { category, tools } (category.id)}
                  <div>
                    <div class="mb-2 flex items-center gap-2 px-2">
                      <span
                        class="grid size-6 shrink-0 place-items-center rounded-md {category.badgeClass}"
                      >
                        <ToolIcon icon={category.icon} size={14} />
                      </span>
                      <span
                        class="text-xs font-bold tracking-wide text-text-muted uppercase"
                      >
                        {category.label[preferences.language]}
                      </span>
                    </div>
                    <ul class="m-0 list-none space-y-0.5 p-0">
                      {#each tools as tool (tool.slug)}
                        {@const active = currentPath === `/tool/${tool.slug}`}
                        <li>
                          <a
                            href={`/tool/${tool.slug}`}
                            onclick={() => (toolsOpen = false)}
                            aria-current={active ? "page" : undefined}
                            class="block rounded-lg px-2 py-1.5 text-sm font-medium no-underline transition-colors duration-150 {active
                              ? 'bg-primary-soft font-semibold text-primary-hover'
                              : 'text-text-primary hover:bg-surface-subtle'}"
                          >
                            {tool.copy[preferences.language].title}
                          </a>
                        </li>
                      {/each}
                    </ul>
                  </div>
                {/each}
              </div>

              <div
                class="mt-4 flex items-center justify-between border-t border-border pt-3 px-1"
              >
                <span class="text-xs font-medium text-text-muted"
                  >{text.privacy}</span
                >
                <a
                  href="/formats"
                  onclick={() => (toolsOpen = false)}
                  class="text-xs font-semibold text-primary-hover no-underline hover:underline"
                >
                  {chrome.formats} →
                </a>
              </div>
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>

        {#each navigation as item (item.href)}
          {@const active =
            currentPath === item.href ||
            currentPath.startsWith(`${item.href}/`)}
          <a
            href={item.href}
            aria-current={active ? "page" : undefined}
            class="inline-flex min-h-10 items-center rounded-lg px-3 py-2 text-sm font-semibold no-underline transition-colors duration-150 {active
              ? 'bg-primary-soft text-primary-hover'
              : 'text-text-muted hover:bg-surface-subtle hover:text-text-primary'}"
            >{item.label}</a
          >
        {/each}
      </nav>
    </div>

    <PreferenceControls />

    <nav
      class="flex w-full items-center gap-1 border-t border-border pt-2 md:hidden"
      aria-label={chrome.navigation}
    >
      <a
        href="/"
        aria-current={currentPath === "/" ? "page" : undefined}
        class="inline-flex min-h-9 items-center rounded-lg px-2.5 py-1.5 text-sm font-semibold no-underline transition-colors duration-150 {currentPath ===
        '/'
          ? 'bg-primary-soft text-primary-hover'
          : 'text-text-muted hover:bg-surface-subtle hover:text-text-primary'}"
        >{chrome.allTools}</a
      >
      {#each navigation as item (item.href)}
        {@const active =
          currentPath === item.href || currentPath.startsWith(`${item.href}/`)}
        <a
          href={item.href}
          aria-current={active ? "page" : undefined}
          class="inline-flex min-h-9 items-center rounded-lg px-2.5 py-1.5 text-sm font-semibold no-underline transition-colors duration-150 {active
            ? 'bg-primary-soft text-primary-hover'
            : 'text-text-muted hover:bg-surface-subtle hover:text-text-primary'}"
          >{item.label}</a
        >
      {/each}
    </nav>
  </div>
</header>
