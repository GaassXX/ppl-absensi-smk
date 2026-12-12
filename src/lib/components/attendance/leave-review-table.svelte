<script lang="ts">
  // Tab status dan tabel pengajuan izin/sakit (leave-review-table.tsx). Dipakai Admin TU dan wali kelas (MD-05).
  // Tombol Setujui dan Tolak mengirim action `review` di halaman yang memakainya, dengan id pengajuan dan
  // keputusannya sebagai isian tersembunyi (pengganti `review.bind(null, id, keputusan)`).
  import { EmptyRow } from "#lib/components/data-list/index.js";
  import ConfirmActionButton from "#lib/components/form/confirm-button.svelte";
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "#lib/components/ui/table/index.js";
  import { LEAVE_TABS, LEAVE_TYPE_LABEL, formatLeaveRange } from "#lib/attendance/labels.js";
  import type { LeaveStatus } from "#lib/enums.js";
  import type { LeaveQueueRow } from "#lib/server/queries/leave.js";
  import { cn } from "#lib/utils.js";
  import LeaveAttachment from "./leave-attachment.svelte";
  import LeaveStatusBadge from "./leave-status-badge.svelte";

  let {
    leaves,
    current,
    pendingCount,
    basePath,
    showHomeroom = false,
  }: {
    leaves: LeaveQueueRow[];
    current: LeaveStatus;
    pendingCount: number;
    basePath: string;
    /** Untuk Admin TU: kolom wali kelas, agar terlihat siapa yang seharusnya mengonfirmasi. */
    showHomeroom?: boolean;
  } = $props();

  const columns = $derived(showHomeroom ? 6 : 5);
</script>

<nav class="mb-4 flex gap-1" aria-label="Filter status">
  {#each LEAVE_TABS as t (t.value)}
    <a
      href="{basePath}?status={t.value}"
      aria-current={t.value === current ? "page" : undefined}
      class={cn(
        "inline-flex min-h-11 items-center rounded-md px-3 py-1.5 text-sm font-medium md:min-h-0",
        t.value === current ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted",
      )}
    >
      {t.label}{#if t.value === "PENDING" && pendingCount > 0}{` (${pendingCount})`}{/if}
    </a>
  {/each}
</nav>
<div class="surface overflow-x-auto">
  <!-- Di HP setiap pengajuan menjadi kartu, supaya alasan, lampiran, serta tombol Setujui dan Tolak terlihat tanpa
       menggeser tabel. -->
  <Table class="table-stack">
    <TableHeader>
      <TableRow>
        <TableHead>Siswa</TableHead>
        {#if showHomeroom}<TableHead>Wali kelas</TableHead>{/if}
        <TableHead>Jenis</TableHead>
        <TableHead>Tanggal</TableHead>
        <TableHead>Alasan</TableHead>
        <TableHead>{current === "PENDING" ? "Aksi" : "Status"}</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {#if leaves.length === 0}
        <EmptyRow colSpan={columns}>Tidak ada pengajuan.</EmptyRow>
      {/if}
      {#each leaves as l (l.id)}
        <TableRow>
          <TableCell data-half="start">
            <span class="font-medium">{l.student.name}</span>
            <span class="block text-sm text-muted-foreground">
              NIS {l.student.nis} · {l.student.className ?? "tidak terdaftar di kelas"}
            </span>
          </TableCell>
          {#if showHomeroom}
            <TableCell class="text-muted-foreground max-md:order-1" data-label="Wali kelas">
              {l.student.homeroomName ?? (l.student.className ? "Belum diatur" : "-")}
            </TableCell>
          {/if}
          <TableCell data-half="end" class="max-md:font-semibold">{LEAVE_TYPE_LABEL[l.type]}</TableCell>
          <TableCell class="whitespace-nowrap">
            {formatLeaveRange(l.dateFrom, l.dateTo)}
            <span class="block text-sm text-muted-foreground">
              diajukan {l.createdText}
            </span>
          </TableCell>
          <TableCell class="max-w-xs whitespace-normal max-md:max-w-none">
            <div class="flex flex-col gap-2">
              <span>{l.reason}</span>
              <LeaveAttachment attachment={l.attachment} />
              {#each l.concerns as c (c.teacherId)}
                <p class="rounded-md bg-warning/10 px-2 py-1 text-sm" data-testid="leave-concern">
                  Guru mapel <strong>{c.teacherName}</strong> menandai tidak jelas: {c.note}
                </p>
              {/each}
            </div>
          </TableCell>
          <TableCell class="max-md:order-2 max-md:pt-1">
            {#if current === "PENDING"}
              <div class="flex gap-2 max-md:flex-wrap md:flex-col">
                <ConfirmActionButton
                  action="?/review"
                  fields={{ leaveId: String(l.id), decision: "APPROVED" }}
                  label="Setujui"
                  variant="default"
                />
                <ConfirmActionButton
                  action="?/review"
                  fields={{ leaveId: String(l.id), decision: "REJECTED" }}
                  label="Tolak"
                  confirmLabel="Tolak pengajuan ini?"
                  variant="outline"
                />
              </div>
            {:else}
              <div class="flex flex-col gap-1">
                <LeaveStatusBadge status={l.status} />
                {#if l.reviewerName}<span class="text-sm text-muted-foreground">oleh {l.reviewerName}</span>{/if}
              </div>
            {/if}
          </TableCell>
        </TableRow>
      {/each}
    </TableBody>
  </Table>
</div>
