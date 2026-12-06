<script lang="ts">
  import Plus from "@lucide/svelte/icons/plus";
  import { legacyButtonVariants } from "#lib/components/legacy-button-variants.js";

  let { href, label }: { href: string; label: string } = $props();
</script>

<a {href} class={legacyButtonVariants()}>
  <Plus aria-hidden="true" />
  {label}
</a>
