<script lang="ts">
  // Pesan error untuk isian yang tidak memakai komponen field (misalnya daftar checkbox).
  import { fieldState, getFormContext } from "./context.js";

  let { name }: { name: string } = $props();

  const form = getFormContext();
  const field = $derived(fieldState(form, name));
</script>

{#if field.error}
  <p id={field.errorId} class="text-sm text-destructive">{field.error}</p>
{/if}
