<script lang="ts">
  // Pilihan wali kelas untuk satu kelas, langsung di daftar kelas (I4-03).
  import type { SubmitFunction } from "$app/forms";
  import { enhance } from "$app/forms";
  import { page } from "$app/state";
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
    <select
      name="teacherId"
      value={teacherId === null ? "" : String(teacherId)}
      aria-label="Wali kelas {className}"
      class={cn(selectClassName, "w-auto min-w-56")}
    >
      <option value="">Belum ada wali kelas</option>
      {#each options as o (o.value)}
        <option value={String(o.value)}>{o.label}</option>
      {/each}
    </select>
    <Button type="submit" variant="outline" disabled={pending}>{pending ? "Menyimpan..." : "Simpan"}</Button>
  </div>
  {#if shown.message}
    <p class={shown.success ? "text-sm text-muted-foreground" : "text-sm text-destructive"} aria-live="polite">{shown.message}</p>
  {/if}
</form>
