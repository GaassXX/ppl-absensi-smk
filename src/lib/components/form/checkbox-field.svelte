<script lang="ts">
  import type { Snippet } from "svelte";
  import { getFormContext } from "./context.js";

  let { name, label, hint, defaultChecked }: { name: string; label: string; hint?: string | Snippet; defaultChecked?: boolean } =
    $props();

  const form = getFormContext();
  // Setelah gagal, ikuti nilai yang terakhir dikirim (kotak yang tidak dicentang tidak ikut terkirim).
  const checked = $derived(form.state.values ? form.state.values[name] === "on" : !!defaultChecked);
</script>

<div class="flex flex-col gap-1">
  <label class="flex min-h-11 items-center gap-3 text-base font-medium md:min-h-0">
    <input type="checkbox" {name} {checked} defaultChecked={checked} class="size-5 shrink-0 accent-primary" />
    {label}
  </label>
  {#if hint}
    <p class="pl-8 text-sm text-muted-foreground">
      {#if typeof hint === "string"}{hint}{:else}{@render hint()}{/if}
    </p>
  {/if}
</div>
