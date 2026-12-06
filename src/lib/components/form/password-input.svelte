<script lang="ts">
  // Input password dengan tombol mata untuk menampilkan/menyembunyikan isinya (PU-03).
  // Atribut lain (name, autocomplete, aria-*) diteruskan ke input, sehingga label dan isi otomatis
  // password manager tetap bekerja seperti input password biasa.
  import { flushSync } from "svelte";
  import type { HTMLInputAttributes } from "svelte/elements";
  import Eye from "@lucide/svelte/icons/eye";
  import EyeOff from "@lucide/svelte/icons/eye-off";
  import { Input } from "#lib/components/ui/input/index.js";
  import { cn } from "#lib/utils.js";

  let { class: className, ...rest }: Omit<HTMLInputAttributes, "type" | "value" | "files"> = $props();

  let visible = $state(false);
  let input = $state<HTMLInputElement | null>(null);

  // Sembunyikan lagi sebelum form dikirim, agar password manager mengenalinya sebagai password
  // dan password tidak tetap terlihat di layar setelah form diproses.
  $effect(() => {
    const form = input?.form;
    if (!form) return;
    const hide = () => flushSync(() => (visible = false));
    form.addEventListener("submit", hide, { capture: true });
    return () => form.removeEventListener("submit", hide, { capture: true });
  });
</script>

<div class="relative">
  <Input bind:ref={input} {...rest} type={visible ? "text" : "password"} class={cn("pr-11", className as string)} />
  <button
    type="button"
    onclick={() => (visible = !visible)}
    aria-label={visible ? "Sembunyikan password" : "Tampilkan password"}
    aria-controls={rest.id}
    class="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-lg text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
  >
    {#if visible}
      <EyeOff class="size-4" aria-hidden="true" />
    {:else}
      <Eye class="size-4" aria-hidden="true" />
    {/if}
  </button>
</div>
