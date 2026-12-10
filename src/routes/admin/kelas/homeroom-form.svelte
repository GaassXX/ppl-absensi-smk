<script lang="ts">
  // Pilihan wali kelas untuk satu kelas, langsung di daftar kelas (I4-03).
  import type { SubmitFunction } from "$app/forms";
  import { enhance } from "$app/forms";
  import { page } from "$app/state";
  import ChevronDown from "@lucide/svelte/icons/chevron-down";
  import { Button } from "#lib/components/ui/button/index.js";
  import type { FormState } from "#lib/forms.js";
  import { selectClassName } from "#lib/styles.js";
  import { cn } from "#lib/utils.js";

  let {
    classId,
    className,
    teacherId,
    options,
  }: { classId: number; className: string; teacherId: number | null; options: { value: number; label: string }[] } = $props();

  const saved = $derived(teacherId === null ? "" : String(teacherId));
  // Writable $derived: mengikuti nilai tersimpan dari server dan tetap bisa diubah lewat select.
  let selected = $derived(saved);

  const dirty = $derived(selected !== saved);
  const selectedName = $derived.by(() => {
    const match = options.find((o) => String(o.value) === selected);
    return match ? match.label.replace(/\s*\([^)]*\)$/, "") : "Belum ada wali kelas";
  });

  /** Hasil kiriman terakhir dari baris ini. Setiap baris punya hasil sendiri, seperti useActionState. */
  let outcome = $state<FormState>();
  let pending = $state(false);
  // Jika dikirim sebelum JavaScript siap, hasilnya ada di `page.form` beserta id kelasnya.
  const shown = $derived<FormState>(outcome ?? (page.form?.classId === classId ? page.form : {}));

  const submit: SubmitFunction = ({ cancel }) => {
    if (pending) return cancel();
    pending = true;
    return async ({ result, update }) => {
      if (result.type === "success" || result.type === "failure") outcome = (result.data ?? {}) as FormState;
      // Pilihan tidak dikembalikan: setelah data dimuat ulang, pilihan sudah sama dengan yang tersimpan.
      // `navigate: false`: tetap di alamat daftar kelas beserta filternya (penjelasan di action-form.svelte).
      await update({ reset: false, navigate: false });
      pending = false;
    };
  };
</script>

<form method="POST" action="?/setHomeroom" use:enhance={submit} class="flex flex-col gap-1">
  <input type="hidden" name="classId" value={classId} />
  <div class="flex flex-wrap items-center gap-2">
    <!-- Kotak tertutup hanya menampilkan nama guru (tanpa NIP 18 digit), sedangkan daftar opsi bawaan browser tetap
         memuat "Nama (NIP)" agar mudah membedakan guru yang namanya sama. -->
    <div class="relative w-52 max-w-full">
      <select
        name="teacherId"
        bind:value={selected}
        onchange={() => (outcome = undefined)}
        aria-label="Wali kelas {className}"
        class={cn(selectClassName, "w-full appearance-none pr-8 text-transparent")}
      >
        <option value="" class="bg-popover text-popover-foreground">Belum ada wali kelas</option>
        {#each options as o (o.value)}
          <option value={String(o.value)} class="bg-popover text-popover-foreground">{o.label}</option>
        {/each}
      </select>
      <span
        class={cn(
          "pointer-events-none absolute inset-y-0 right-8 left-3 flex items-center truncate text-sm",
          selected ? "text-foreground" : "text-muted-foreground",
        )}
        aria-hidden="true"
      >
        {selectedName}
      </span>
      <ChevronDown
        class="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
    </div>
    {#if dirty || pending}
      <Button type="submit" size="sm" disabled={pending}>{pending ? "Menyimpan..." : "Simpan"}</Button>
    {/if}
  </div>
  {#if shown.message}
    <p class={shown.success ? "text-sm text-muted-foreground" : "text-sm text-destructive"} aria-live="polite">{shown.message}</p>
  {/if}
</form>
