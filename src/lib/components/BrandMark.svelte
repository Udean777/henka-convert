<script lang="ts">
  let {
    size = 32,
    class: className = "",
  }: {
    size?: number;
    class?: string;
  } = $props();
</script>

<svg
  width={size}
  height={size}
  viewBox="0 0 32 32"
  fill="none"
  xmlns="http://www.w3.org/2000/svg"
  aria-hidden="true"
  class="shrink-0 {className}"
>
  <rect width="32" height="32" rx="8" fill="var(--primary)" />
  <path
    d="M9.5 8.5H13.5V14.25H18.5V8.5H22.5V23.5H18.5V17.75H13.5V23.5H9.5V8.5Z"
    fill="var(--primary-foreground)"
  />
</svg>
