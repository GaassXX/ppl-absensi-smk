"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";
import { flushSync } from "react-dom";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * Input password dengan tombol mata untuk menampilkan/menyembunyikan isinya (PU-03).
 * Atribut lain (name, autoComplete, aria-*) diteruskan ke input, sehingga label dan
 * isi otomatis password manager tetap bekerja seperti input password biasa.
 */
export function PasswordInput({ className, ...props }: Omit<ComponentProps<"input">, "type">) {
  const [visible, setVisible] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Sembunyikan lagi sebelum form dikirim, agar password manager mengenalinya sebagai password
  // dan password tidak tetap terlihat di layar setelah form diproses.
  useEffect(() => {
    const form = inputRef.current?.form;
    if (!form) return;
    const hide = () => flushSync(() => setVisible(false));
    form.addEventListener("submit", hide, { capture: true });
    return () => form.removeEventListener("submit", hide, { capture: true });
  }, []);

  return (
    <div className="relative">
      <Input ref={inputRef} {...props} type={visible ? "text" : "password"} className={cn("pr-11", className)} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Sembunyikan password" : "Tampilkan password"}
        aria-controls={props.id}
        className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-lg text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {visible ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
      </button>
    </div>
  );
}
