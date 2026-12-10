<script lang="ts">
  import type { SubmitFunction } from "$app/forms";
  import { enhance } from "$app/forms";
  import MapPin from "@lucide/svelte/icons/map-pin";
  import MonitorSmartphone from "@lucide/svelte/icons/monitor-smartphone";
  import QrCode from "@lucide/svelte/icons/qr-code";
  import BrandMark from "#lib/components/brand-mark.svelte";
  import Brand from "#lib/components/brand.svelte";
  import PasswordInput from "#lib/components/form/password-input.svelte";
  import { Alert, AlertDescription } from "#lib/components/ui/alert/index.js";
  import { Button } from "#lib/components/ui/button/index.js";
  import { Input } from "#lib/components/ui/input/index.js";
  import { Label } from "#lib/components/ui/label/index.js";
  import type { PageProps } from "./$types";

  let { form }: PageProps = $props();

  const FEATURES = [
    { icon: QrCode, title: "Scan QR Code", text: "Guru membuka sesi, siswa scan QR di kelas." },
    { icon: MapPin, title: "Validasi lokasi GPS", text: "Absensi hanya sah dari dalam area sekolah." },
    { icon: MonitorSmartphone, title: "Pantau langsung", text: "Sekolah dan orang tua melihat kehadiran terbaru." },
  ];

  let pending = $state(false);

  const submit: SubmitFunction = ({ cancel }) => {
    if (pending) return cancel();
    pending = true;
    return async ({ result, update, formElement }) => {
      await update();
      // Seperti aplikasi lama: setelah gagal, password dikosongkan dan username tetap terisi.
      if (result.type === "failure") {
        const password = formElement.elements.namedItem("password");
        if (password instanceof HTMLInputElement) password.value = "";
      }
      pending = false;
    };
  };
</script>

<main class="grid flex-1 lg:grid-cols-[1.1fr_1fr]">
  <section class="relative hidden overflow-hidden bg-primary p-12 text-primary-foreground lg:flex lg:flex-col lg:justify-between">
    <img
      src="/gedung-sekolah.jpg"
      alt=""
      aria-hidden="true"
      class="pointer-events-none absolute inset-0 size-full object-cover object-center"
    />
    <div
      class="pointer-events-none absolute inset-0 bg-linear-to-r from-primary/95 via-primary/65 to-primary/5"
      aria-hidden="true"
    ></div>
    <div
      class="pointer-events-none absolute inset-0 bg-linear-to-t from-primary/55 via-transparent to-primary/25"
      aria-hidden="true"
    ></div>
    <div class="relative flex items-center gap-3">
      <BrandMark class="size-10 drop-shadow-xs" />
      <div class="leading-tight drop-shadow-xs">
        <p class="font-bold">Absensi Digital</p>
        <p class="text-sm text-primary-foreground/85">SMK Putra Perdana Indonesia</p>
      </div>
    </div>

    <div class="relative flex max-w-md flex-col gap-8">
      <h2 class="text-4xl leading-tight font-bold drop-shadow-xs">Absensi kelas yang cepat, jujur, dan mudah dipantau.</h2>
      <ul class="flex flex-col gap-5">
        {#each FEATURES as { icon: Icon, title, text } (title)}
          <li class="flex gap-4">
            <span
              class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25 backdrop-blur-xs"
            >
              <Icon class="size-5" aria-hidden="true" />
            </span>
            <span class="drop-shadow-xs">
              <span class="block font-semibold">{title}</span>
              <span class="text-sm text-primary-foreground/85">{text}</span>
            </span>
          </li>
        {/each}
      </ul>
    </div>

    <p class="relative text-xs text-primary-foreground/80 drop-shadow-xs">Kelompok 7 · Sistem Absensi Digital Siswa</p>
  </section>

  <section class="flex items-center justify-center px-4 py-10 sm:px-8">
    <div class="flex w-full max-w-sm flex-col gap-8">
      <Brand class="lg:hidden" subtitle="SMK Putra Perdana Indonesia" />
      <div>
        <h1 class="text-2xl font-bold">Masuk ke akun Anda</h1>
        <p class="mt-1 text-sm text-muted-foreground">Gunakan akun yang diberikan sekolah.</p>
      </div>

      <form method="POST" use:enhance={submit} class="flex flex-col gap-4" novalidate>
        {#if form?.message}
          <Alert variant="destructive" aria-live="polite">
            <AlertDescription>{form.message}</AlertDescription>
          </Alert>
        {/if}

        <div class="flex flex-col gap-2">
          <Label for="username">Username</Label>
          <Input
            id="username"
            name="username"
            autocomplete="username"
            autocapitalize="none"
            value={form?.username ?? ""}
            aria-invalid={!!form?.fieldErrors?.username}
            aria-describedby="username-error"
            class="h-11"
            required
          />
          {#if form?.fieldErrors?.username}
            <p id="username-error" class="text-sm text-destructive">{form.fieldErrors.username[0]}</p>
          {/if}
          <p class="text-sm text-muted-foreground">Siswa memakai NIS sebagai username.</p>
        </div>

        <div class="flex flex-col gap-2">
          <Label for="password">Password</Label>
          <PasswordInput
            id="password"
            name="password"
            autocomplete="current-password"
            aria-invalid={!!form?.fieldErrors?.password}
            aria-describedby="password-error"
            class="h-11"
            required
          />
          {#if form?.fieldErrors?.password}
            <p id="password-error" class="text-sm text-destructive">{form.fieldErrors.password[0]}</p>
          {/if}
        </div>

        <Button type="submit" size="lg" disabled={pending} class="mt-2 w-full">
          {pending ? "Memproses..." : "Masuk"}
        </Button>
      </form>
    </div>
  </section>
</main>
