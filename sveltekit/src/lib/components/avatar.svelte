<script lang="ts" module>
  /** Inisial nama untuk avatar, misalnya "Rizky Wijaya" menjadi "RW". */
  export function initials(name: string) {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "?";
  }
</script>

<script lang="ts">
  import { cn } from "#lib/utils.js";

  let { name, class: className }: { name: string; class?: string } = $props();
</script>

<span
  class={cn(
    "inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-foreground",
    className,
  )}
  aria-hidden="true"
>
  {initials(name)}
</span>
