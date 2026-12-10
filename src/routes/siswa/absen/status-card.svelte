<script lang="ts" module>
  const STYLES = {
    success: { card: "border-success/30", icon: "bg-success/10 text-success ring-success/15" },
    warning: {
      card: "border-warning/40",
      icon: "bg-warning/15 text-[color-mix(in_oklch,var(--warning),black_18%)] ring-warning/20 dark:text-warning",
    },
    error: { card: "border-destructive/30", icon: "bg-destructive/10 text-destructive ring-destructive/15" },
    none: { card: "", icon: "bg-accent text-primary ring-primary/10" },
  };
</script>

<script lang="ts">
  // Kartu status absen (StatusCard di attendance-flow.tsx).
  import type { Snippet } from "svelte";
  import type CircleCheck from "@lucide/svelte/icons/circle-check";

  let {
    icon: Icon,
    spin = false,
    title,
    tone,
    children,
  }: {
    icon: typeof CircleCheck;
    /** Ikon berputar (sedang memproses). */
    spin?: boolean;
    title: string;
    tone?: "success" | "warning" | "error";
    children?: Snippet;
  } = $props();

  const styles = $derived(STYLES[tone ?? "none"]);
</script>

<section class="surface flex flex-col items-center gap-3 px-5 py-8 text-center {styles.card}" data-testid="attendance-status">
  <span class="mb-1 flex size-20 items-center justify-center rounded-full ring-8 {styles.icon}" aria-hidden="true">
    <Icon class={spin ? "size-9 animate-spin" : "size-9"} />
  </span>
  <h2 class="text-xl font-bold">{title}</h2>
  <!-- Isi kartu disusun ke bawah, jadi setiap kalimat dibungkus <p> di attendance-flow.svelte. Teks tanpa <p> akan
       terpecah: setiap potongan teks dan setiap <strong> menjadi baris sendiri (bug lama MG-13). -->
  <div class="flex max-w-sm flex-col items-center gap-4 text-sm text-muted-foreground [&_strong]:text-foreground">
    {@render children?.()}
  </div>
</section>
