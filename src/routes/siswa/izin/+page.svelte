<script lang="ts">
  // FR-11: siswa mengajukan izin/sakit dan melihat status pengajuannya (src/app/siswa/izin/page.tsx).
  import { LEAVE_TYPE_LABEL, formatLeaveRange } from "#lib/attendance/labels.js";
  import LeaveStatusBadge from "#lib/components/attendance/leave-status-badge.svelte";
  import { ActionForm, ConfirmActionButton, SelectField, TextField } from "#lib/components/form/index.js";
  import ReasonField from "./reason-field.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  const TYPE_OPTIONS = [
    { value: "SAKIT", label: "Sakit" },
    { value: "IZIN", label: "Izin" },
  ];
</script>

<div class="flex flex-col gap-6">
  <div>
    <h1 class="text-2xl font-bold">Izin / Sakit</h1>
    <p class="text-sm text-muted-foreground">
      {data.homeroom?.isActive
        ? `Pengajuan dikonfirmasi oleh wali kelas Anda, ${data.homeroom.name}.`
        : "Pengajuan dikonfirmasi oleh Admin TU."}
    </p>
  </div>

  <ActionForm action="?/create" submitLabel="Kirim pengajuan" class="surface flex flex-col gap-4 p-4">
    <SelectField name="type" label="Jenis" placeholder="Pilih jenis" options={TYPE_OPTIONS} />
    <div class="grid grid-cols-2 gap-3">
      <TextField name="dateFrom" label="Dari tanggal" type="date" defaultValue={data.today} required />
      <TextField name="dateTo" label="Sampai tanggal" type="date" defaultValue={data.today} required />
    </div>
    <ReasonField />
  </ActionForm>

  <section class="flex flex-col gap-2">
    <h2 class="font-semibold">Pengajuan saya</h2>
    {#if data.leaves.length === 0}
      <p class="text-sm text-muted-foreground">Belum ada pengajuan.</p>
    {/if}
    <ul class="flex flex-col gap-2">
      {#each data.leaves as l (l.id)}
        <li class="surface flex flex-col gap-2 p-4 text-sm" data-testid="leave-item">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="font-medium">{LEAVE_TYPE_LABEL[l.type]} · {formatLeaveRange(l.dateFrom, l.dateTo)}</span>
            <LeaveStatusBadge status={l.status} />
          </div>
          <p class="text-muted-foreground">{l.reason}</p>
          {#if l.status === "PENDING"}
            <ConfirmActionButton
              action="?/cancel"
              fields={{ leaveId: String(l.id) }}
              label="Batalkan"
              confirmLabel="Batalkan pengajuan ini?"
            />
          {/if}
        </li>
      {/each}
    </ul>
  </section>
</div>
