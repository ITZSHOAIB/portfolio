<script lang="ts">
  import { Monitor, Moon, Sun } from "@lucide/svelte";
  import { onMount } from "svelte";

  let { class: className = "" }: { class?: string } = $props();

  type Theme = "system" | "light" | "dark";
  let theme = $state<Theme>("system");

  // The server can't know the stored pick, so read it once mounted.
  onMount(() => {
    const stored = document.documentElement.dataset.theme;
    if (stored === "light" || stored === "dark") theme = stored;
  });

  function choose(next: Theme) {
    theme = next;
    try {
      if (next === "system") {
        delete document.documentElement.dataset.theme;
        localStorage.removeItem("theme");
      } else {
        document.documentElement.dataset.theme = next;
        localStorage.setItem("theme", next);
      }
    } catch {}
  }
</script>

<!-- An icon with a native select laid over it: phones get their own picker, and the
     icon is picked in CSS (styles.css) so it is right before hydration. -->
<span
  class={`theme-menu relative inline-grid size-8 place-items-center rounded-md text-ink-14 transition hover:bg-control hover:text-ink-17 ${className}`}
  title="Theme"
>
  <Monitor class="theme-icon-system size-4" aria-hidden="true" />
  <Sun class="theme-icon-light size-4" aria-hidden="true" />
  <Moon class="theme-icon-dark size-4" aria-hidden="true" />
  <select
    class="absolute inset-0 cursor-pointer appearance-none opacity-0"
    aria-label="Theme"
    value={theme}
    onchange={(event) => choose(event.currentTarget.value as Theme)}
  >
    <option value="system">System</option>
    <option value="light">Light</option>
    <option value="dark">Dark</option>
  </select>
</span>
