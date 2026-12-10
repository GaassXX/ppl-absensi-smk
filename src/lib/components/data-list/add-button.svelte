<script lang="ts">
  import Plus from "@lucide/svelte/icons/plus";
  import { buttonVariants } from "#lib/components/ui/button/index.js";

  let { href, label }: { href: string; label: string } = $props();
</script>

<a {href} class={buttonVariants()}>
  <Plus aria-hidden="true" />
  {label}
</a>
