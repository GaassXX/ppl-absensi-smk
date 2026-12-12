<script lang="ts">
  // Ringkasan dan tabel daftar hadir satu sesi (FR-13), dari roster-view.tsx. Dipakai guru dan Admin TU.
  // Halaman yang memakainya menyediakan action `manual` dan `cancelManual` (#lib/server/attendance/manual.ts).
  import { resolve } from "$app/paths";
  import MapPinOff from "@lucide/svelte/icons/map-pin-off";
  import TriangleAlert from "@lucide/svelte/icons/triangle-alert";
  import { ConfirmActionButton } from "#lib/components/form/index.js";
  import { LEAVE_REASON_LABEL, LEAVE_TYPE_LABEL } from "#lib/attendance/labels.js";
  import { Badge } from "#lib/components/ui/badge/index.js";
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "#lib/components/ui/table/index.js";
  import type { SessionPageData } from "#lib/server/attendance/session-page.js";
  import AttendanceBadge from "./attendance-badge.svelte";
  import LeaveAttachment from "./leave-attachment.svelte";
  import LeaveConcernForm from "./leave-concern-form.svelte";
  import ManualAttendanceForm from "./manual-attendance-form.svelte";

  let {
    roster,
    open,
    className,
    checkoutOpensAt,
    manual,
    showClass = false,
    daily = false,
  }: {
    roster: SessionPageData["roster"];
    open: boolean;
    className: string;
    /** Jam absen selesai dibuka, sudah diformat ("08:20"). */
    checkoutOpensAt: string;
    /** MD-01: jika diisi, guru/admin bisa menandai kehadiran secara manual di sesi ini. */
    manual: SessionPageData["manual"];
    /** Tampilkan kelas siswa (untuk sesi kegiatan yang diikuti beberapa kelas). */
    showClass?: boolean;
    /** D-28: absen harian. Absen selesai disebut absen pulang. */
    daily?: boolean;
  } = $props();

  const summary = $derived(roster.summary);
  const checkoutName = $derived(daily ? "absen pulang" : "absen selesai");
  const checkoutTitle = $derived(daily ? "Absen pulang" : "Absen selesai");
</script>

{#snippet chip(dot: string, label: string, value: string | number)}
  <span class="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 shadow-xs">
    <span class="size-2 rounded-full {dot}" aria-hidden="true"></span>
    <span>{label}: <strong>{value}</strong></span>
  </span>
{/snippet}

<section class="flex flex-col gap-3">
  <div class="flex flex-wrap items-center gap-2 text-sm" aria-label="Ringkasan kehadiran" data-testid="roster-summary">
    {@render chip("bg-success", "Hadir", summary.hadir)}
    {@render chip("bg-warning", "Terlambat", summary.terlambat)}
    {@render chip("bg-info", "Izin/Sakit", summary.izin)}
    {#if summary.dispensasi > 0}{@render chip("bg-info", "Dispensasi", summary.dispensasi)}{/if}
    {#if summary.pkl > 0}{@render chip("bg-info", "PKL", summary.pkl)}{/if}
    {#if summary.menunggu > 0}{@render chip("bg-warning/60", "Izin menunggu", summary.menunggu)}{/if}
    {@render chip(open ? "bg-muted-foreground/50" : "bg-destructive", open ? "Belum absen" : "Tidak hadir", summary.belum)}
    {@render chip("bg-primary", checkoutTitle, `${summary.sudahSelesai}/${summary.qrPresent}`)}
    {#if summary.manual > 0}{@render chip("bg-muted-foreground", "Manual", summary.manual)}{/if}
    <span class="px-1 text-muted-foreground">dari {summary.total} siswa</span>
  </div>
  {#if summary.tidakSelesai > 0}
    <p
      class="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
      data-testid="checkout-alert"
    >
      <TriangleAlert class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>
        <strong>{summary.tidakSelesai}</strong> siswa hadir tetapi tidak {checkoutName}. Kemungkinan meninggalkan
        {daily ? "sekolah sebelum jam pulang" : "kelas sebelum pelajaran berakhir"}.
      </span>
    </p>
  {/if}
  {#if summary.lokasiDicek > 0}
    <p class="flex items-start gap-2 rounded-xl border border-warning/40 bg-warning/5 p-3 text-sm" data-testid="location-alert">
      <MapPinOff class="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
      <span>
        Lokasi absen <strong>{summary.lokasiDicek}</strong> siswa perlu dicek: data GPS-nya tidak wajar, kemungkinan memakai
        aplikasi pemalsu lokasi. Pastikan siswa yang ditandai <strong>Lokasi perlu dicek</strong> benar-benar ada di kelas.
      </span>
    </p>
  {/if}
  {#if open}
    <p class="text-sm text-muted-foreground">
      {checkoutTitle} dibuka pukul {checkoutOpensAt}. Daftar diperbarui otomatis setiap 10 detik.
    </p>
  {/if}
  {#if manual}
    <p class="text-sm text-muted-foreground">
      QR Code, kamera, atau GPS siswa bermasalah? Gunakan <strong>Absen manual</strong> pada baris siswa (hanya hari ini). Setiap absen
      manual dicatat beserta alasannya dan ditandai "Manual" di laporan.
    </p>
  {/if}
  <div class="surface overflow-x-auto">
    <!-- Di HP setiap siswa menjadi kartu: nama dan status, jam masuk dan selesai, lalu tombol absen manual. -->
    <Table class="table-stack">
      <TableHeader>
        <TableRow>
          <TableHead>Nama</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>{daily ? "Pagi" : "Masuk"}</TableHead>
          <TableHead>{daily ? "Pulang" : "Selesai"}</TableHead>
          {#if manual}<TableHead>Aksi</TableHead>{/if}
        </TableRow>
      </TableHeader>
      <TableBody>
        {#if roster.rows.length === 0}
          <TableRow>
            <TableCell colspan={manual ? 5 : 4} class="py-8 text-center text-muted-foreground">
              Belum ada siswa aktif di kelas {className}.
            </TableCell>
          </TableRow>
        {/if}
        {#each roster.rows as r (r.studentId)}
          <TableRow>
            <TableCell data-half="start">
              <span class="font-semibold">{r.name}</span>
              <span class="block font-mono text-sm text-muted-foreground">{r.nis}{showClass ? ` · ${r.className}` : ""}</span>
            </TableCell>
            <TableCell data-half="end">
              <div class="flex flex-wrap gap-1 max-md:justify-end">
                <AttendanceBadge status={r.status} ended={!open} />
                {#if r.manual}<Badge variant="outline">Manual</Badge>{/if}
                {#if r.checkoutMissing}<Badge variant="destructive">Tidak {checkoutName}</Badge>{/if}
                {#if r.locationFlags.length > 0}<Badge variant="warning">Lokasi perlu dicek</Badge>{/if}
                {#if r.approvedLeave}
                  <Badge variant="warning">
                    {r.approvedLeave === "PKL" ? "Sedang PKL" : `${LEAVE_TYPE_LABEL[r.approvedLeave]} disetujui`}
                  </Badge>
                {/if}
              </div>
              {#if r.approvedLeave}
                <p class="mt-1 max-w-64 text-sm whitespace-normal text-muted-foreground">
                  Hari ini tercatat {r.approvedLeave === "PKL" ? "PKL" : LEAVE_TYPE_LABEL[r.approvedLeave].toLowerCase()}, tetapi
                  siswa absen sendiri. Ia dihitung hadir {daily ? "hari ini" : "di pelajaran ini"}. Pastikan ia benar-benar ada di
                  kelas.
                </p>
              {/if}
              {#if r.leave}
                <!-- D-25: alasan izin, lampiran, dan catatan guru mapel, supaya guru tahu kenapa siswanya tidak hadir. -->
                <div
                  class="mt-1 flex max-w-72 flex-col gap-1 text-sm whitespace-normal max-md:ml-auto max-md:items-end"
                  data-testid="roster-leave"
                >
                  <p class="text-muted-foreground">
                    {LEAVE_REASON_LABEL[r.leave.type]}: {r.leave.reason}
                  </p>
                  <LeaveAttachment attachment={r.leave.attachment} />
                  {#each r.leave.concerns as c (c.teacherId)}
                    <p class="rounded-md bg-warning/10 px-2 py-1" data-testid="leave-concern">
                      Ditandai tidak jelas oleh <strong>{c.teacherName}</strong>: {c.note}
                    </p>
                  {/each}
                  {#if r.concern?.kind === "homeroom" && r.leave.status === "PENDING"}
                    <p class="text-muted-foreground">
                      Anda wali kelasnya. Setujui atau tolak di menu
                      <a href={resolve("/guru/izin")} class="font-medium text-primary underline-offset-4 hover:underline">
                        Izin
                      </a>.
                    </p>
                  {:else if r.concern?.kind === "teacher"}
                    <LeaveConcernForm leaveId={r.leave.id} studentName={r.name} myNote={r.concern.myNote} />
                  {/if}
                </div>
              {/if}
              {#each r.locationFlags as flag (flag)}
                <p class="mt-1 max-w-64 text-sm whitespace-normal text-muted-foreground">{flag}</p>
              {/each}
              {#if r.manualReason}
                <p class="mt-1 max-w-56 text-sm whitespace-normal text-muted-foreground">Alasan: {r.manualReason}</p>
              {/if}
            </TableCell>
            <TableCell class="tabular-nums" data-half="start" data-label={daily ? "Pagi" : "Masuk"}>{r.checkIn ?? "-"}</TableCell>
            <TableCell class="tabular-nums" data-half="end" data-label="Selesai">{r.checkOut ?? "-"}</TableCell>
            {#if manual}
              <!-- Sel kosong disembunyikan di HP, supaya kartu siswa yang sudah absen tidak punya ruang kosong. -->
              <TableCell class={!r.attendanceId || r.manual ? "max-md:pt-1" : "max-md:hidden"}>
                {#if !r.attendanceId}
                  <ManualAttendanceForm studentId={r.studentId} studentName={r.name} defaultStatus={manual.defaultStatus} />
                {:else if r.manual}
                  <ConfirmActionButton
                    action="?/cancelManual"
                    fields={{ attendanceId: String(r.attendanceId) }}
                    label="Batalkan manual"
                    confirmLabel="Batalkan absen manual ini?"
                  />
                {/if}
              </TableCell>
            {/if}
          </TableRow>
        {/each}
      </TableBody>
    </Table>
  </div>
</section>
