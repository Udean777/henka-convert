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
    d="M9.5 8H13.3V24H9.5V8ZM13.3 15.8L19.6 8H24L17.4 15.9L24.2 24H19.6L13.3 16.2V15.8Z"
    fill="var(--primary-foreground)"
  />
</svg>
