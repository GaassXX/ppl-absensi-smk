"use client";

// Form generik untuk Server Action. Field di dalamnya (TextField, SelectField, ...) membaca
// pesan error dan nilai sebelumnya lewat context, jadi halaman cukup menyusun field-nya saja.
import { createContext, startTransition, use, useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { CheckCircle2, TriangleAlert } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { initialFormState, type FormState } from "@/lib/forms";

type Action = (state: FormState, formData: FormData) => Promise<FormState>;

const FormContext = createContext<{ state: FormState; pending: boolean; idPrefix?: string }>({
  state: initialFormState,
  pending: false,
});

export function useFormContext() {
  return use(FormContext);
}

export function ActionForm({
  action,
  submitLabel = "Simpan",
  pendingLabel = "Menyimpan...",
  confirm,
  idPrefix,
  children,
  className,
}: {
  action: Action;
  submitLabel?: string;
  pendingLabel?: string;
  /**
   * Awalan `id` isian, untuk form yang berbagi halaman dengan form lain yang nama isiannya sama
   * (misalnya dua isian `date`), agar setiap label tetap menunjuk ke isiannya sendiri.
   */
  idPrefix?: string;
  /**
   * Untuk aksi yang sulit dibatalkan (prinsip UI/UX 7): kalimat akibat yang ditampilkan sebelum form
   * dikirim, dihitung dari isian. `null` berarti langsung dikirim.
   */
  confirm?: (formData: FormData) => string | null;
  children: ReactNode;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(action, initialFormState);
  const formRef = useRef<HTMLFormElement>(null);
  const [confirming, setConfirming] = useState<{ message: string; formData: FormData } | null>(null);

  // Saat gagal isian dipertahankan; saat berhasil (tanpa pindah halaman) form dikosongkan
  // agar pengguna tahu datanya sudah terkirim dan tidak mengirim ulang.
  useEffect(() => {
    if (state.success) formRef.current?.reset();
  }, [state]);

  return (
    <FormContext value={{ state, pending, idPrefix }}>
      <form
        ref={formRef}
        action={formAction}
        // Tanpa ini React mengosongkan form setelah action selesai, sehingga isian hilang saat gagal.
        onSubmit={(event) => {
          event.preventDefault();
          const formData = new FormData(event.currentTarget);
          const message = confirm?.(formData);
          if (message) {
            setConfirming({ message, formData });
            return;
          }
          startTransition(() => formAction(formData));
        }}
        // Isian berubah setelah konfirmasi muncul: konfirmasi lama tidak berlaku lagi.
        onChange={() => setConfirming(null)}
        noValidate
        className={className ?? "flex max-w-xl flex-col gap-5"}
      >
        {state.message && (
          <Alert variant={state.success ? "default" : "destructive"} aria-live="polite">
            {state.success && <CheckCircle2 aria-hidden />}
            <AlertDescription className="whitespace-pre-line">{state.message}</AlertDescription>
          </Alert>
        )}
        {children}
        {confirming ? (
          <div role="alertdialog" aria-labelledby="confirm-message" className="flex flex-col gap-3 rounded-xl border border-warning/50 bg-warning/10 p-4">
            <p id="confirm-message" className="flex gap-2 text-base">
              <TriangleAlert className="mt-1 size-5 shrink-0 text-[color-mix(in_oklch,var(--warning),black_25%)]" aria-hidden />
              <span className="whitespace-pre-line">{confirming.message}</span>
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                autoFocus
                onClick={() => {
                  const { formData } = confirming;
                  setConfirming(null);
                  startTransition(() => formAction(formData));
                }}
              >
                Ya, lanjutkan
              </Button>
              <Button type="button" variant="ghost" onClick={() => setConfirming(null)}>
                Batal
              </Button>
            </div>
          </div>
        ) : (
          <div>
            <Button type="submit" disabled={pending}>
              {pending ? pendingLabel : submitLabel}
            </Button>
          </div>
        )}
      </form>
    </FormContext>
  );
}
