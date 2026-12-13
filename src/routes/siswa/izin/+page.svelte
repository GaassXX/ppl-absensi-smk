<script lang="ts">
  // FR-11: siswa mengajukan izin/sakit dan melihat status pengajuannya (src/app/siswa/izin/page.tsx).
  // I4-16: lampiran surat bisa dikirim bersama pengajuan, atau disusulkan dan diganti selama belum dikonfirmasi.
  import { LEAVE_TYPE_LABEL, formatLeaveRange } from "#lib/attendance/labels.js";
  import LeaveAttachment from "#lib/components/attendance/leave-attachment.svelte";
  import LeaveStatusBadge from "#lib/components/attendance/leave-status-badge.svelte";
  import { ActionForm, AttachmentField, ConfirmActionButton, SelectField, TextField } from "#lib/components/form/index.js";
  import { Button } from "#lib/components/ui/button/index.js";
  import ReasonField from "./reason-field.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  const TYPE_OPTIONS = [
    { value: "SAKIT", label: "Sakit" },
    { value: "IZIN", label: "Izin" },
  ];

  /** Pengajuan yang form lampirannya sedang dibuka. */
  let attaching = $state<number | null>(null);
</script>

{#snippet attachmentHint()}
  <ul class="flex list-disc flex-col gap-1 pl-5">
    <li>Foto (JPG/PNG) atau PDF, paling besar 2 MB. Foto dari kamera dikecilkan otomatis.</li>
    <li>
      Sakit: surat dokter, <strong>wajib</strong> jika sakit {data.sickNoteMinDays} hari sekolah atau lebih{data.sickNoteMinDays ===
      5
        ? " (misalnya Senin sampai Jumat)"
        : ""}.
    </li>
    <li>Izin: surat dari orang tua.</li>
    <li>Sabtu, Minggu, dan hari libur tidak dihitung.</li>
  </ul>
{/snippet}

<div class="flex flex-col gap-6">
  <div>
    <h1 class="text-2xl font-bold">Izin / Sakit</h1>
    <p class="text-sm text-muted-foreground">
      {data.homeroom?.isActive
        ? `Pengajuan dikonfirmasi oleh wali kelas Anda, ${data.homeroom.name}.`
        : "Pengajuan dikonfirmasi oleh Admin TU."}
    </p>
  </div>

  <ActionForm
    action="?/create"
    submitLabel="Kirim pengajuan"
    submitClass="w-full"
    enctype="multipart/form-data"
    class="surface flex flex-col gap-4 p-4"
  >
    <SelectField name="type" label="Jenis" placeholder="Pilih jenis" options={TYPE_OPTIONS} />
    <div class="grid grid-cols-2 gap-3">
      <TextField name="dateFrom" label="Dari tanggal" type="date" defaultValue={data.today} required />
      <TextField name="dateTo" label="Sampai tanggal" type="date" defaultValue={data.today} required />
    </div>
    <ReasonField />
    <AttachmentField label="Lampiran surat (opsional)" hint={attachmentHint} />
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
            <LeaveStatusBadge status={l.status} type={l.type} />
          </div>
          <p class="text-muted-foreground">{l.type === "PKL" ? `Tempat PKL: ${l.reason}` : l.reason}</p>
          <LeaveAttachment attachment={l.attachment} />
          {#if l.status === "PENDING"}
            {#if attaching === l.id}
              <ActionForm
                action="?/attach"
                submitLabel="Kirim lampiran"
                enctype="multipart/form-data"
                idPrefix="lampiran-{l.id}"
                class="flex flex-col gap-3 rounded-lg border p-3"
              >
                <input type="hidden" name="leaveId" value={l.id} />
                <AttachmentField
                  label={l.attachment && !l.attachment.deletedAt ? "Ganti lampiran" : "Lampiran surat"}
                  hint="Foto (JPG/PNG) atau PDF, paling besar 2 MB."
                />
              </ActionForm>
              <div><Button type="button" variant="ghost" onclick={() => (attaching = null)}>Tutup</Button></div>
            {/if}
            <!-- Tombol lampiran dan Batalkan sebaris, supaya kartu pengajuan tidak memanjang. -->
            <div class="flex flex-wrap items-start gap-2">
              {#if attaching !== l.id}
                <Button type="button" variant="outline" onclick={() => (attaching = l.id)}>
                  {l.attachment && !l.attachment.deletedAt ? "Ganti lampiran" : "Tambah lampiran"}
                </Button>
              {/if}
              <ConfirmActionButton
                action="?/cancel"
                fields={{ leaveId: String(l.id) }}
                label="Batalkan"
                confirmLabel="Batalkan pengajuan ini?"
              />
            </div>
          {/if}
        </li>
      {/each}
    </ul>
  </section>
</div>
