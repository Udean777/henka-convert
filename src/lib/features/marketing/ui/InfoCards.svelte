<script lang="ts">
  import type { MarketingCard } from "../content";
  import FormatIcon from "./FormatIcon.svelte";

  let { cards }: { cards: MarketingCard[] } = $props();
</script>

<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
  {#each cards as card (card.title)}
    <article
      class="flex flex-col rounded-xl border border-border bg-surface p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_4px_12px_rgba(0,0,0,0.03)]"
    >
      {#if card.icon}
        <div class="mb-4"><FormatIcon kind={card.icon} /></div>
      {/if}
      <p
        class="mb-2 text-xs font-bold tracking-wider text-primary-hover uppercase"
      >
        {card.eyebrow}
      </p>
      <h3 class="m-0 text-base font-bold text-text-primary">
        {card.title}
      </h3>
      <p class="mt-2 mb-0 text-sm leading-relaxed text-text-muted">
        {card.description}
      </p>
    </article>
  {/each}
</div>
