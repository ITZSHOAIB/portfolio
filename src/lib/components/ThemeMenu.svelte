<script lang="ts">
  import { Check, Monitor, Moon, Sun } from "@lucide/svelte";
  import { onMount, tick } from "svelte";

  let { class: className = "" }: { class?: string } = $props();

  type Theme = "system" | "light" | "dark";
  const options = [
    { value: "system", label: "System", icon: Monitor },
    { value: "light", label: "Light", icon: Sun },
    { value: "dark", label: "Dark", icon: Moon },
  ] as const;

  let theme = $state<Theme>("system");
  let open = $state(false);
  let root: HTMLSpanElement;
  let button: HTMLButtonElement;
  const items: HTMLButtonElement[] = [];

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
    close();
  }

  async function show(focus: "current" | "first" | "last" = "current") {
    open = true;
    await tick();
    const current = options.findIndex((o) => o.value === theme);
    items[focus === "first" ? 0 : focus === "last" ? items.length - 1 : current]?.focus();
  }

  function close(returnFocus = true) {
    if (!open) return;
    open = false;
    if (returnFocus) button?.focus();
  }

  function onButtonKey(event: KeyboardEvent) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      show(event.key === "ArrowDown" ? "first" : "last");
    }
  }

  function onMenuKey(event: KeyboardEvent) {
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    const move = (to: number) => {
      event.preventDefault();
      items[(to + items.length) % items.length]?.focus();
    };
    if (event.key === "ArrowDown") move(i + 1);
    else if (event.key === "ArrowUp") move(i - 1);
    else if (event.key === "Home") move(0);
    else if (event.key === "End") move(items.length - 1);
    else if (event.key === "Escape") {
      event.preventDefault();
      close();
    } else if (event.key === "Tab") close(false);
  }

  function onWindowPointer(event: PointerEvent) {
    if (open && !root.contains(event.target as Node)) close(false);
  }
</script>

<svelte:window onpointerdown={onWindowPointer} />

<!-- The button's icon is picked in CSS (styles.css), so it is right before hydration. -->
<span bind:this={root} class={`theme-menu relative inline-block ${className}`}>
  <button
    bind:this={button}
    type="button"
    class="grid size-8 cursor-pointer place-items-center rounded-md text-ink-14 transition hover:bg-control hover:text-ink-17 aria-expanded:bg-control aria-expanded:text-ink-17"
    title="Theme"
    aria-label="Theme"
    aria-haspopup="menu"
    aria-expanded={open}
    onclick={() => (open ? close() : show())}
    onkeydown={onButtonKey}
  >
    <Monitor class="theme-icon-system size-4" aria-hidden="true" />
    <Sun class="theme-icon-light size-4" aria-hidden="true" />
    <Moon class="theme-icon-dark size-4" aria-hidden="true" />
  </button>

  {#if open}
    <div
      class="theme-list absolute right-0 top-full z-50 mt-1.5 w-36 rounded-lg border border-ink-9 bg-surface p-1 text-sm"
      role="menu"
      aria-label="Theme"
      tabindex="-1"
      onkeydown={onMenuKey}
    >
      {#each options as option, i (option.value)}
        {@const Icon = option.icon}
        <button
          bind:this={items[i]}
          type="button"
          role="menuitemradio"
          aria-checked={theme === option.value}
          class="flex w-full cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-ink-15 outline-none transition hover:bg-control hover:text-ink-17 focus-visible:bg-control focus-visible:text-ink-17 aria-checked:text-ink-17"
          onclick={() => choose(option.value)}
        >
          <Icon class="size-4 text-ink-12" aria-hidden="true" />
          <span class="flex-1">{option.label}</span>
          {#if theme === option.value}<Check class="size-3.5 text-accent" aria-hidden="true" />{/if}
        </button>
      {/each}
    </div>
  {/if}
</span>
