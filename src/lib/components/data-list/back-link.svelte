<script lang="ts">
  import ChevronLeft from "@lucide/svelte/icons/chevron-left";

  let { href, label }: { href: string; label: string } = $props();
</script>

<a
  {href}
  class="mb-4 inline-flex min-h-11 items-center gap-1 rounded-md text-sm font-medium text-muted-foreground transition-colors hover:text-primary md:mb-2 md:min-h-8"
>
  <ChevronLeft class="size-4" aria-hidden="true" />
  {label}
</a>
