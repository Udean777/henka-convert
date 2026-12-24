<script lang="ts">
  let {
    eyebrow,
    title,
    description,
  }: { eyebrow: string; title: string; description: string } = $props();
</script>

<header class="max-w-2xl pt-10 pb-8 sm:pt-14 sm:pb-10">
  <p
    class="mb-2.5 text-xs font-bold tracking-wider text-primary-hover uppercase"
  >
    {eyebrow}
  </p>
  <h1
    class="m-0 text-[clamp(1.75rem,3.5vw,2.5rem)] font-extrabold leading-[1.15] tracking-[-0.025em] text-text-primary"
  >
    {title}
  </h1>
  <p
    class="mt-3 mb-0 text-sm leading-6 text-text-muted sm:text-base sm:leading-7"
  >
    {description}
  </p>
</header>
