import { ActionForm } from "@/components/form/action-form";
import { TextField } from "@/components/form/fields";
import type { FormState } from "@/lib/forms";

export function MajorForm({
  action,
  major,
  className,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  major?: { code: string; name: string };
  className?: string;
}) {
  return (
    <ActionForm action={action} submitLabel={major ? "Simpan perubahan" : "Tambah jurusan"} className={className}>
      <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
        <TextField name="code" label="Kode" defaultValue={major?.code} placeholder="RPL" maxLength={10} autoCapitalize="characters" required />
        <TextField name="name" label="Nama jurusan" defaultValue={major?.name} placeholder="Rekayasa Perangkat Lunak" maxLength={100} required />
      </div>
      <p className="-mt-2 text-sm text-muted-foreground">Kode dipakai di nama kelas, misalnya XI RPL 1.</p>
    </ActionForm>
  );
}
