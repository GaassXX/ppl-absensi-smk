<script lang="ts">
  import Pencil from "@lucide/svelte/icons/pencil";
  import { legacyButtonVariants } from "#lib/components/legacy-button-variants.js";

  let { href }: { href: string } = $props();
</script>

<a {href} class={legacyButtonVariants({ variant: "outline", size: "sm" })}>
  <Pencil aria-hidden="true" />
  Ubah
</a>
