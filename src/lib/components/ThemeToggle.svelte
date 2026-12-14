<script lang="ts">
  import { Moon, Sun } from "@lucide/svelte";
  import { onMount } from "svelte";

  let { class: className = "" }: { class?: string } = $props();

  // Unknown until mount: the server can't see the reader's system theme.
  let dark = $state<boolean>();

  const current = () =>
    document.documentElement.dataset.theme ??
    (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

  onMount(() => {
    dark = current() === "dark";
  });

  function toggle() {
    const next = current() === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    dark = next === "dark";
    try {
      localStorage.setItem("theme", next);
    } catch {}
  }
</script>

<button
  type="button"
  class={`inline-grid size-8 cursor-pointer place-items-center rounded-md text-ink-14 transition hover:bg-ink-6 hover:text-ink-17 ${className}`}
  aria-label="Dark theme"
  aria-pressed={dark}
  onclick={toggle}
>
  <Sun class="theme-when-light size-4" aria-hidden="true" />
  <Moon class="theme-when-dark size-4" aria-hidden="true" />
</button>
