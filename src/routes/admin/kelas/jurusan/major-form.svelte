<script lang="ts">
  import { ActionForm, TextField } from "#lib/components/form/index.js";

  let { action, major, class: className }: { action?: string; major?: { code: string; name: string }; class?: string } = $props();
</script>

<ActionForm {action} submitLabel={major ? "Simpan perubahan" : "Tambah jurusan"} class={className}>
  <div class="grid gap-4 sm:grid-cols-[10rem_1fr]">
    <TextField
      name="code"
      label="Kode"
      defaultValue={major?.code}
      placeholder="RPL"
      maxlength={10}
      autocapitalize="characters"
      required
    />
    <TextField
      name="name"
      label="Nama jurusan"
      defaultValue={major?.name}
      placeholder="Rekayasa Perangkat Lunak"
      maxlength={100}
      required
    />
  </div>
  <p class="-mt-2 text-sm text-muted-foreground">Kode dipakai di nama kelas, misalnya XI RPL 1.</p>
</ActionForm>
