<script lang="ts">
  import { ActionForm, CheckboxField, TextField } from "#lib/components/form/index.js";

  let {
    action,
    location,
  }: {
    action?: string;
    location?: { name: string; latitude: string; longitude: string; radiusM: number; isActive: boolean };
  } = $props();
</script>

<ActionForm {action} submitLabel={location ? "Simpan perubahan" : "Tambah lokasi"}>
  <TextField name="name" label="Nama lokasi" defaultValue={location?.name} placeholder="Gedung utama" required />
  <div class="grid gap-4 sm:grid-cols-2">
    <TextField
      name="latitude"
      label="Latitude"
      inputmode="decimal"
      defaultValue={location?.latitude}
      placeholder="-6.1751100"
      required
    />
    <TextField
      name="longitude"
      label="Longitude"
      inputmode="decimal"
      defaultValue={location?.longitude}
      placeholder="106.8650390"
      required
    />
  </div>
  <p class="-mt-2 text-sm text-muted-foreground">
    Cara mendapatkan koordinat: buka Google Maps, klik kanan titik tengah sekolah, lalu klik angka koordinat yang muncul untuk
    menyalinnya. Angka pertama latitude, angka kedua longitude.
  </p>
  <TextField
    name="radiusM"
    label="Radius (meter)"
    type="number"
    inputmode="numeric"
    min={20}
    max={2000}
    defaultValue={location?.radiusM ?? 100}
    hint="Jarak maksimal dari titik di atas agar absensi diterima. Jangan terlalu kecil karena GPS di dalam gedung kurang akurat."
    required
  />
  <CheckboxField
    name="isActive"
    label="Jadikan lokasi aktif"
    defaultChecked={location?.isActive ?? true}
    hint="Hanya satu lokasi yang aktif. Lokasi aktif sebelumnya otomatis dinonaktifkan."
  />
</ActionForm>
