<script lang="ts">
  // Input jam jadwal (PU-13): jam dan menit dipilih dari dropdown (menit per 5), lalu tombol 1 JP, 2 JP, ...
  // mengisi jam selesai otomatis. Nilai dikirim sebagai startTime/endTime "HH:MM", jadi validasi dan
  // pengecekan bentrok di action tidak berubah.
  import { untrack } from "svelte";
  import { getFormContext } from "#lib/components/form/context.js";
  import { legacyButtonVariants } from "#lib/components/legacy-button-variants.js";
  import { LESSON_COUNTS, addMinutes, lessonCount, minuteOptions, parseHhmm } from "#lib/schedule-time.js";
  import TimeSelect from "./time-select.svelte";

  let { defaultStart, defaultEnd, lessonMinutes }: { defaultStart?: string; defaultEnd?: string; lessonMinutes: number } =
    $props();

  const form = getFormContext();
  // Nilai awal saja: setelah gagal, nilai yang terakhir dikirim; selain itu nilai dari database.
  let start = $state(untrack(() => form.state.values?.startTime ?? defaultStart ?? ""));
  let end = $state(untrack(() => form.state.values?.endTime ?? defaultEnd ?? ""));
  const minutes = $derived(minuteOptions(start, end));
  const selected = $derived(lessonCount(start, end, lessonMinutes));
  const groupId = $props.id();

  // Mengubah jam mulai ikut menggeser jam selesai, sehingga lama pelajaran tetap.
  function changeStart(next: string) {
    const oldStart = parseHhmm(start);
    const oldEnd = parseHhmm(end);
    start = next;
    if (next && oldStart !== null && oldEnd !== null && oldEnd > oldStart) {
      const shifted = addMinutes(next, oldEnd - oldStart);
      if (shifted) end = shifted;
    }
  }
</script>

<div class="flex flex-col gap-4">
  <div class="grid grid-cols-2 gap-4">
    <TimeSelect name="startTime" label="Jam mulai" value={start} onChange={changeStart} {minutes} />
    <TimeSelect name="endTime" label="Jam selesai" value={end} onChange={(v) => (end = v)} {minutes} />
  </div>

  <div class="flex flex-col gap-2">
    <p id="{groupId}-label" class="text-sm font-medium">Lama pelajaran</p>
    <div role="group" aria-labelledby="{groupId}-label" aria-describedby="{groupId}-hint" class="flex flex-wrap gap-2">
      {#each LESSON_COUNTS as n (n)}
        {@const target = start ? addMinutes(start, n * lessonMinutes) : null}
        <button
          type="button"
          aria-pressed={selected === n}
          disabled={!target}
          title={target ? `${n * lessonMinutes} menit, selesai ${target}` : "Pilih jam mulai dulu"}
          onclick={() => {
            if (target) end = target;
          }}
          class={legacyButtonVariants({ variant: selected === n ? "default" : "outline", size: "sm" })}
        >
          {n} JP
        </button>
      {/each}
    </div>
    <p id="{groupId}-hint" class="text-sm text-muted-foreground">
      1 JP = {lessonMinutes} menit (diatur di menu Pengaturan). Tombol JP mengisi jam selesai, dan jam selesai tetap bisa diubah. Mengubah
      jam mulai ikut menggeser jam selesai.
    </p>
  </div>
</div>
