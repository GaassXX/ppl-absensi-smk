<script lang="ts">
  // MD-10: catatan tindak lanjut BK (counseling-notes.tsx). Hanya ditampilkan untuk Guru BK dan wali kelas siswa.
  // Tombol ubah status mengirim action `setStatus` di halaman siswa Guru BK, dengan id catatan dan status barunya
  // sebagai isian tersembunyi (pengganti `setStatus.bind(null, id, status)`).
  import { COUNSELING_STATUS_LABEL, formatLeaveRange } from "#lib/attendance/labels.js";
  import ConfirmActionButton from "#lib/components/form/confirm-button.svelte";
  import { Badge } from "#lib/components/ui/badge/index.js";
  import type { CounselingStatus } from "#lib/enums.js";

  type Note = { id: number; date: Date; note: string; status: CounselingStatus; counselor: { name: string } };

  let {
    notes,
    canSetStatus = false,
  }: {
    notes: Note[];
    /** Hanya untuk Guru BK: tombol mengubah status catatan. */
    canSetStatus?: boolean;
  } = $props();
</script>

{#if notes.length === 0}
  <p class="text-sm text-muted-foreground">Belum ada catatan tindak lanjut BK.</p>
{:else}
  <ul class="flex flex-col gap-2" data-testid="counseling-notes">
    {#each notes as n (n.id)}
      <li class="surface flex flex-col gap-2 p-3 text-sm">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="font-medium">{formatLeaveRange(n.date, n.date)} · {n.counselor.name}</span>
          <Badge variant={n.status === "SELESAI" ? "success" : "warning"}>{COUNSELING_STATUS_LABEL[n.status]}</Badge>
        </div>
        <p class="whitespace-pre-line">{n.note}</p>
        {#if canSetStatus}
          <ConfirmActionButton
            action="?/setStatus"
            fields={{ noteId: String(n.id), status: n.status === "SELESAI" ? "DIPROSES" : "SELESAI" }}
            label={n.status === "SELESAI" ? "Buka kembali" : "Tandai selesai"}
          />
        {/if}
      </li>
    {/each}
  </ul>
{/if}
