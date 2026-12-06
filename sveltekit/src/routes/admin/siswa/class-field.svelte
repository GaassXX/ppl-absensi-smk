<script lang="ts" module>
  export type ClassChoice = {
    id: number;
    name: string;
    yearName: string;
    joinDate: string;
    yearStart: string;
    yearEnd: string;
  };
  export type ClassChoiceGroup = { label: string; options: ClassChoice[] };

  /** Pilihan kelas untuk SelectField, tetap dikelompokkan per tahun ajaran dan tingkat. */
  export function classSelectGroups(groups: ClassChoiceGroup[]) {
    return groups.map((g) => ({ label: g.label, options: g.options.map((c) => ({ value: c.id, label: c.name })) }));
  }
</script>

<script lang="ts">
  // Pilihan kelas saat menambah siswa (I4-05). Setelah itu kelas diubah lewat "Pindah kelas" agar riwayat tetap
  // utuh. Petunjuknya menyebut sejak kapan siswa tercatat di kelas yang dipilih.
  import { untrack } from "svelte";
  import { formatDay } from "#lib/academic.js";
  import { getFormContext } from "#lib/components/form/context.js";
  import { FormSection, SelectField } from "#lib/components/form/index.js";

  let { groups, defaultClassId }: { groups: ClassChoiceGroup[]; defaultClassId?: number } = $props();

  const form = getFormContext();
  // Nilai awal saja, seperti useState di versi React: kelas dari kiriman yang gagal, atau dari filter daftar siswa.
  let classId = $state(untrack(() => form.state.values?.classId ?? (defaultClassId ? String(defaultClassId) : "")));
  const chosen = $derived(groups.flatMap((g) => g.options).find((c) => String(c.id) === classId));
</script>

<FormSection title="Kelas">
  {#if groups.length === 0}
    <p class="text-base text-destructive">
      Belum ada kelas di tahun ajaran berjalan. Tambahkan kelas lebih dulu di menu <strong>Kelas</strong>.
    </p>
  {:else}
    <SelectField
      name="classId"
      label="Kelas"
      placeholder="Pilih kelas"
      groups={classSelectGroups(groups)}
      defaultValue={defaultClassId}
      onChange={(value) => (classId = value)}
      hint={chosen
        ? `Siswa tercatat di ${chosen.name} (tahun ajaran ${chosen.yearName}) mulai ${formatDay(chosen.joinDate, { withWeekday: true })}.`
        : "Pindah kelas nanti dilakukan dari halaman siswa, supaya riwayat kelas tetap tercatat."}
    />
  {/if}
</FormSection>
