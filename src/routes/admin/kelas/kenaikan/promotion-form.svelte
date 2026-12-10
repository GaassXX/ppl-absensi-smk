<script lang="ts">
  // Form kenaikan satu kelas (I4-06): semua siswa tercentang naik; yang dilepas centangnya dipilihkan kelas
  // setingkat di tahun ajaran tujuan. Ringkasan diperbarui saat isian berubah.
  import { untrack } from "svelte";
  import { SvelteSet } from "svelte/reactivity";
  import { ActionForm, FieldError, SelectField, type SelectOption } from "#lib/components/form/index.js";
  import { Badge } from "#lib/components/ui/badge/index.js";
  import { promotionSummary } from "#lib/promotion.js";
  import { selectClassName } from "#lib/styles.js";
  import { cn } from "#lib/utils.js";

  const LIST_LIMIT = 5;

  let {
    targetYearId,
    sourceName,
    targetYearName,
    targetOptions,
    canGraduate,
    defaultTarget,
    repeatOptions,
    defaultRepeat,
    students,
    closeOn,
    startOn,
  }: {
    targetYearId: number;
    sourceName: string;
    targetYearName: string;
    targetOptions: SelectOption[];
    canGraduate: boolean;
    /** "LULUS", id kelas, atau "" jika belum ada usulan. */
    defaultTarget: string;
    repeatOptions: SelectOption[];
    defaultRepeat: number | null;
    students: { id: number; name: string; nis: string }[];
    closeOn: string;
    startOn: string;
  } = $props();

  // Nilai awal saja, seperti useState di versi React.
  let target = $state(untrack(() => defaultTarget));
  /** Siswa yang tinggal kelas. SvelteSet: Set yang perubahannya (add/delete) diketahui Svelte. */
  const stay = new SvelteSet<number>();

  const graduating = $derived(target === "LULUS");
  const targetName = $derived(graduating ? null : (targetOptions.find((o) => String(o.value) === target)?.label ?? null));
  const promoted = $derived(students.length - stay.size);
  const summary = $derived(
    target ? promotionSummary(sourceName, targetName, promoted, stay.size) : "Pilih kelas tujuan lebih dulu.",
  );
  // Lulus semua: tidak ada kelas baru yang perlu disebut.
  const datesNote = $derived(
    graduating && stay.size === 0
      ? `Siswa tetap tercatat di ${sourceName} sampai ${closeOn}.`
      : `Kelas ${sourceName} untuk siswa ini berakhir ${closeOn}; kelas barunya berlaku mulai ${startOn}.`,
  );

  function toggle(id: number, promote: boolean) {
    if (promote) stay.delete(id);
    else stay.add(id);
  }

  const repeatName = (formData: FormData, id: number) =>
    repeatOptions.find((o) => String(o.value) === formData.get(`tinggal_${id}`))?.label ?? "kelas yang belum dipilih";

  function confirm(formData: FormData) {
    if (!target) return null;
    const stayers = students.filter((s) => stay.has(s.id));
    const lines = [`Simpan kenaikan ${sourceName} ke tahun ajaran ${targetYearName}?`];
    if (promoted > 0) {
      lines.push(
        graduating ? `• ${promoted} siswa lulus. Akun login mereka dinonaktifkan.` : `• ${promoted} siswa naik ke ${targetName}.`,
      );
    }
    for (const s of stayers.slice(0, LIST_LIMIT)) lines.push(`• ${s.name} tinggal di ${repeatName(formData, s.id)}.`);
    if (stayers.length > LIST_LIMIT) lines.push(`• dan ${stayers.length - LIST_LIMIT} siswa lain tinggal kelas.`);
    lines.push(datesNote);
    return lines.join("\n");
  }
</script>

<ActionForm action="?/promote" submitLabel="Simpan kenaikan {sourceName}" class="flex max-w-3xl flex-col gap-5" {confirm}>
  <!-- Alamat action (`?/promote`) menggantikan `?ke=...` di alamat halaman, jadi tahun tujuan dikirim lewat isian. -->
  <input type="hidden" name="targetYearId" value={targetYearId} />
  <SelectField
    name="target"
    label="Kelas tujuan untuk siswa yang naik"
    placeholder={defaultTarget ? undefined : "Pilih kelas tujuan"}
    defaultValue={defaultTarget}
    options={[...(canGraduate ? [{ value: "LULUS", label: "Lulus (tidak ada kelas tujuan)" }] : []), ...targetOptions]}
    onChange={(value) => (target = value)}
    hint="Usulan otomatis: tingkat berikutnya dengan jurusan dan nomor rombel yang sama."
  />

  <fieldset class="flex flex-col gap-2">
    <legend class="text-base font-semibold">Siswa {sourceName} ({students.length})</legend>
    <p class="text-sm text-muted-foreground">
      Semua siswa tercentang {graduating ? "lulus" : "naik"}. Lepas centang siswa yang tinggal kelas, lalu pilih kelasnya di tahun
      ajaran {targetYearName}.
    </p>
    <ul class="surface divide-y" data-testid="promotion-students">
      {#each students as s (s.id)}
        {@const staying = stay.has(s.id)}
        <li class="flex flex-col gap-2 px-4 py-2 sm:flex-row sm:items-center sm:justify-between">
          <input type="hidden" name="students" value={s.id} />
          <label class="flex min-h-11 items-center gap-3">
            <input
              type="checkbox"
              name="naik"
              value={s.id}
              checked={!staying}
              onchange={(event) => toggle(s.id, event.currentTarget.checked)}
              class="size-5 shrink-0 accent-primary"
            />
            <span>
              <span class="sr-only">{graduating ? "Lulus" : "Naik"}: </span>
              <span class="font-medium">{s.name}</span>
              <span class="text-sm text-muted-foreground">NIS {s.nis}</span>
            </span>
          </label>
          {#if staying}
            <div class="flex flex-col gap-1 pl-8 sm:items-end sm:pl-0">
              <div class="flex flex-wrap items-center gap-2">
                <Badge variant="warning">Tinggal kelas</Badge>
                <label for="tinggal_{s.id}" class="sr-only">Kelas {s.name} di tahun ajaran {targetYearName}</label>
                {#if repeatOptions.length === 0}
                  <span class="text-sm text-destructive">
                    Belum ada kelas setingkat di {targetYearName}. Tambahkan kelasnya dulu.
                  </span>
                {:else}
                  <select
                    id="tinggal_{s.id}"
                    name="tinggal_{s.id}"
                    value={defaultRepeat === null ? undefined : String(defaultRepeat)}
                    class={cn(selectClassName, "w-auto min-w-36")}
                  >
                    {#each repeatOptions as o (o.value)}
                      <option value={String(o.value)}>{o.label}</option>
                    {/each}
                  </select>
                {/if}
              </div>
              <FieldError name="tinggal_{s.id}" />
            </div>
          {:else}
            <span class="pl-8 text-sm text-muted-foreground sm:pl-0">
              {graduating ? "Lulus" : targetName ? `Naik ke ${targetName}` : "Naik"}
            </span>
          {/if}
        </li>
      {/each}
    </ul>
  </fieldset>

  <div class="rounded-lg border bg-muted/40 p-4" aria-live="polite" data-testid="promotion-preview">
    <p class="text-base font-semibold">{summary}</p>
    <p class="text-sm text-muted-foreground">{datesNote} Rekap tahun ajaran ini tidak berubah.</p>
  </div>
</ActionForm>
