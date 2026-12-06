<script lang="ts">
  import { formatDay } from "#lib/academic.js";
  import AccountStatusCard from "#lib/components/account-status-card.svelte";
  import { BackLink } from "#lib/components/data-list/index.js";
  import { ConfirmActionButton } from "#lib/components/form/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import { Badge } from "#lib/components/ui/badge/index.js";
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "#lib/components/ui/table/index.js";
  import { STUDENT_STATUS_LABEL } from "#lib/validation/master-data.js";
  import ExitForm from "../exit-form.svelte";
  import MoveClassForm from "../move-class-form.svelte";
  import StudentForm from "../student-form.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  const student = $derived(data.student);
  const active = $derived(student.status === "AKTIF");
  const classText = $derived(
    data.current ? data.current.name : active ? "belum terdaftar di kelas" : STUDENT_STATUS_LABEL[student.status],
  );
</script>

<BackLink
  href={data.current ? `/admin/siswa?kelas=${encodeURIComponent(data.current.name)}` : "/admin/siswa"}
  label="Data siswa"
/>
<PageHeader title={student.name}>
  {#snippet description()}
    <span class="flex flex-wrap items-center gap-2">
      NIS {student.nis}{student.nisn ? ` · NISN ${student.nisn}` : ""} · {classText}
      {#if !active}<Badge variant="outline">{STUDENT_STATUS_LABEL[student.status]}</Badge>{/if}
    </span>
  {/snippet}
</PageHeader>

<div class="grid gap-8 xl:grid-cols-[minmax(0,36rem)_1fr]">
  <div class="flex flex-col gap-6">
    <StudentForm action="?/update" {student} parentOptions={data.parentOptions} />
    <AccountStatusCard action="?/setActive" username={data.user.username} isActive={data.user.isActive} />
  </div>

  <div class="flex flex-col gap-6">
    <section class="flex flex-col gap-3" aria-labelledby="class-history">
      <h2 id="class-history" class="text-lg font-semibold">Riwayat kelas</h2>
      <div class="surface overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Kelas</TableHead>
              <TableHead>Tahun ajaran</TableHead>
              <TableHead>Mulai</TableHead>
              <TableHead>Sampai</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {#if data.history.length === 0}
              <TableRow>
                <TableCell colspan={4} class="py-8 text-center text-muted-foreground">Belum pernah terdaftar di kelas.</TableCell>
              </TableRow>
            {/if}
            {#each data.history as e (e.id)}
              {@const upcoming = e.joinedAt > data.today}
              <TableRow>
                <TableCell class="font-medium">
                  <span class="flex flex-wrap items-center gap-2">
                    {e.className}
                    {#if e.isCurrent}<Badge variant="success">Sekarang</Badge>{/if}
                    {#if upcoming}<Badge variant="outline">Akan datang</Badge>{/if}
                  </span>
                </TableCell>
                <TableCell>{e.yearName}</TableCell>
                <TableCell class="whitespace-nowrap">{formatDay(e.joinedAt)}</TableCell>
                <!-- Kelas yang baru dimulai besok belum berlaku "sekarang". -->
                <TableCell class="whitespace-nowrap">
                  {e.leftAt ? formatDay(e.leftAt) : upcoming ? "seterusnya" : "sekarang"}
                </TableCell>
              </TableRow>
            {/each}
          </TableBody>
        </Table>
      </div>
    </section>

    {#if active}
      <section class="flex flex-col gap-3" aria-labelledby="move-class">
        <h2 id="move-class" class="text-lg font-semibold">{data.current ? "Pindah kelas" : "Daftarkan ke kelas"}</h2>
        <MoveClassForm studentName={student.name} current={data.current} groups={data.classGroups} today={data.today} />
      </section>
      <section class="flex flex-col gap-3" aria-labelledby="exit">
        <h2 id="exit" class="text-lg font-semibold">Pindah sekolah, keluar, atau lulus</h2>
        <p class="text-sm text-muted-foreground">
          Untuk kelas XII di akhir tahun ajaran, kelulusan satu kelas sekaligus lebih cepat lewat menu Kelas → Kenaikan kelas.
        </p>
        <ExitForm studentName={student.name} currentClass={data.current?.name ?? null} today={data.today} />
      </section>
    {:else}
      <section class="surface flex flex-col gap-3 p-5" aria-labelledby="inactive">
        <h2 id="inactive" class="text-lg font-semibold">Status: {STUDENT_STATUS_LABEL[student.status]}</h2>
        <p class="text-muted-foreground">
          Siswa ini tidak lagi dihitung di daftar hadir. Riwayat kehadirannya tetap tersimpan. Jika status ini salah input,
          kembalikan ke Aktif lalu daftarkan lagi ke kelasnya.
        </p>
        <ConfirmActionButton
          action="?/reactivate"
          label="Kembalikan status Aktif"
          confirmLabel="Kembalikan {student.name} ke status Aktif dan aktifkan akun loginnya?"
          variant="outline"
        />
      </section>
    {/if}
  </div>
</div>
