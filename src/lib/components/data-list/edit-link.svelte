<script lang="ts">
  import Pencil from "@lucide/svelte/icons/pencil";
  import { buttonVariants } from "#lib/components/ui/button/index.js";

  let { href }: { href: string } = $props();
</script>

<a {href} class={buttonVariants({ variant: "outline", size: "sm" })}>
  <Pencil aria-hidden="true" />
  Ubah
</a>
