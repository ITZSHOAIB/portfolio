<script lang="ts">
  import { onMount } from "svelte";
  import { stepThrough, type Stepper } from "./parts/kitchen";

  let { paused = false, stepper = { step: 0, total: 0 } }: { paused?: boolean; stepper?: Stepper } = $props();

  // One round trip of an MCP App: the host (the AI chat) sits between the view it renders
  // in a sandboxed iframe and your MCP server. Every message goes through the host.
  type Wire = { text: string; dir: "out" | "back" };
  type Frame = { say: string; wire?: Wire; post?: string; lit?: string[]; view?: "board" | "drag" | "saved" };
  const frames: Frame[] = [
    { say: "You ask Claude to show your sprint." },
    { say: "The model picks your show_sprint tool by its description and calls it.", wire: { text: "call show_sprint", dir: "out" }, lit: ["show"] },
    { say: "Your server returns the sprint as data. The tool's _meta.ui.resourceUri points at its view.", wire: { text: "sprint data + ui:// link", dir: "back" }, lit: ["show", "ui"] },
    { say: "The host fetches the view, one HTML file, and renders it in a sandboxed iframe with the data.", wire: { text: "the view's HTML", dir: "back" }, lit: ["ui"], view: "board" },
    { say: "You drag \"Fix login\" to Review. The view can't reach your API, so it asks the host over postMessage.", post: "call move_issue", view: "drag" },
    { say: "The host forwards the call over its own connection. Your server checks the user can do it, then moves the issue.", wire: { text: "call move_issue", dir: "out" }, lit: ["move"], view: "drag" },
    { say: "The new sprint comes back the same way and the board re-renders. Nobody typed a prompt for the drag.", wire: { text: "updated sprint", dir: "back" }, lit: ["move"], view: "saved" },
  ];

  const server = [
    { id: "show", kind: "tool", name: "show_sprint" },
    { id: "move", kind: "tool", name: "move_issue", note: "view only" },
    { id: "ui", kind: "view", name: "ui://tasklane/sprint.html" },
  ];

  let still = $state(false);
  let root: HTMLDivElement;
  const frame = $derived(still ? frames[frames.length - 1] : frames[stepper.step] ?? frames[0]);
  const view = $derived(frame.view);

  onMount(() => {
    const stop = stepThrough(root, stepper, frames.length, 2600, () => paused);
    still = !stop;
    return stop ?? undefined;
  });
</script>

<div class="rt" class:paused bind:this={root}>
  <div class="rt-stage">
    <section class="rt-box rt-host">
      <p class="rt-title">AI chat <span>the host</span></p>
      <p class="rt-you">Show my sprint</p>
      <div class="rt-frame" class:on={view}>
        <span class="rt-frame-label">sandboxed iframe · your view</span>
        {#if view}
          <div class="rt-board">
            <div><b>To do</b>
              {#if view === "drag"}<span class="rt-slot"><span class="rt-card">Fix login</span><span class="rt-card lifted">Fix login</span></span>
              {:else if view === "board"}<span class="rt-card">Fix login</span>{/if}
              <span class="rt-card">CSV export</span>
            </div>
            <div><b>Doing</b><span class="rt-card">Onboarding</span></div>
            <div><b>Review</b><span class="rt-card">Invites</span>
              {#if view === "saved"}<span class="rt-card saved">Fix login</span>{/if}
            </div>
          </div>
        {:else}
          <p class="rt-empty">Nothing yet</p>
        {/if}
        {#if frame.post}
          {#key stepper.step}<span class="rt-post">postMessage to host: {frame.post}</span>{/key}
        {/if}
      </div>
    </section>

    <div class="rt-wire" aria-hidden={frame.wire ? undefined : "true"}>
      {#if frame.wire}
        {#key stepper.step}
          <span class="rt-msg {frame.wire.dir}">
            <i class="h">{frame.wire.dir === "out" ? "→" : "←"}</i><i class="v">{frame.wire.dir === "out" ? "↓" : "↑"}</i>
            {frame.wire.text}
          </span>
        {/key}
      {/if}
    </div>

    <section class="rt-box rt-server">
      <p class="rt-title">Your MCP server</p>
      <ul>
        {#each server as row}
          <li class:lit={frame.lit?.includes(row.id)}>
            <small>{row.kind}</small><code>{row.name}</code>{#if row.note}<em>{row.note}</em>{/if}
          </li>
        {/each}
      </ul>
    </section>
  </div>

  {#if still}
    <ol class="rt-list">
      {#each frames as f, i}<li><strong>{i + 1}.</strong> {f.say}</li>{/each}
    </ol>
  {:else}
    <div class="rt-say">{#key stepper.step}<p><strong>{stepper.step + 1}.</strong> {frame.say}</p>{/key}</div>
  {/if}
</div>

<style>
  .rt { --tl: #f0634f; }
  .rt-stage { display: grid; grid-template-columns: 1fr; gap: 0.5rem; }
  .rt-box { border: 1px solid var(--color-ink-9); border-radius: 0.75rem; background: var(--color-surface); padding: 0.75rem; }
  .rt-title { margin: 0 0 0.6rem; font-size: 0.8rem; font-weight: 650; color: var(--color-ink-17); }
  .rt-title span { margin-left: 0.3rem; font-weight: 400; color: var(--color-ink-13); }

  .rt-you { width: fit-content; margin: 0 0 0.6rem auto; border-radius: 0.75rem; background: var(--color-control); padding: 0.35rem 0.7rem; font-size: 0.8rem; color: var(--color-ink-16); }
  .rt-frame { position: relative; min-height: 6.5rem; border: 1.5px dashed var(--color-ink-10); border-radius: 0.6rem; padding: 1.3rem 0.5rem 0.5rem; transition: border-color 300ms; }
  .rt-frame.on { border-color: var(--tl); }
  .rt-frame-label { position: absolute; top: 0.3rem; left: 0.5rem; font-size: 0.68rem; color: var(--color-ink-13); }
  .rt-empty { margin: 1.2rem 0 0; text-align: center; font-size: 0.75rem; color: var(--color-ink-12); }

  .rt-board { --g: 0.3rem; display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--g); animation: rt-in 400ms ease-out; }
  .rt-board > div { display: flex; flex-direction: column; gap: var(--g); min-width: 0; }
  .rt-board b { font-size: 0.62rem; font-weight: 600; letter-spacing: 0.05em; text-transform: uppercase; color: var(--color-ink-13); }
  .rt-card { display: block; overflow: hidden; border: 1px solid var(--color-ink-9); border-radius: 0.35rem; background: var(--color-inset); padding: 0.25rem 0.35rem; font-size: 0.7rem; white-space: nowrap; text-overflow: ellipsis; color: var(--color-ink-16); }
  .rt-slot { position: relative; display: block; border: 1px dashed var(--color-ink-10); border-radius: 0.35rem; }
  .rt-slot .rt-card { visibility: hidden; }
  .rt-card.lifted { position: absolute; inset: -1px; visibility: visible; border-color: var(--tl); box-shadow: 0 6px 14px rgb(0 0 0 / 0.18); animation: rt-drag 1100ms ease-in-out forwards; }
  .rt-card.saved { border-color: var(--tl); animation: rt-in 400ms ease-out; }
  .rt-post { position: absolute; right: 0.4rem; bottom: -0.75rem; border-radius: 999px; background: var(--tl); padding: 0.1rem 0.5rem; font-size: 0.66rem; font-weight: 600; color: #fff; animation: rt-in 400ms ease-out; }

  .rt-wire { display: grid; place-items: center; min-height: 2.2rem; }
  .rt-msg { display: inline-flex; align-items: center; gap: 0.35rem; border: 1px solid var(--accent-ink); border-radius: 999px; background: color-mix(in srgb, var(--accent-ink) 10%, var(--color-surface)); padding: 0.2rem 0.65rem; font-family: var(--font-mono, ui-monospace, monospace); font-size: 0.7rem; color: var(--color-ink-17); animation: rt-down 500ms ease-out; }
  .rt-msg.back { animation-name: rt-up; }
  .rt-msg i { font-style: normal; color: var(--accent-ink); }
  .rt-msg .h { display: none; }

  .rt-server ul { display: grid; gap: 0.35rem; margin: 0; padding: 0; list-style: none; }
  .rt-server li { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.4rem; border: 1px solid var(--color-ink-9); border-radius: 0.45rem; background: var(--color-inset); padding: 0.35rem 0.5rem; transition: border-color 300ms, background-color 300ms; }
  .rt-server li.lit { border-color: var(--accent-ink); background: color-mix(in srgb, var(--accent-ink) 8%, var(--color-inset)); }
  .rt-server small { width: 2.2rem; font-size: 0.62rem; letter-spacing: 0.05em; text-transform: uppercase; color: var(--color-ink-13); }
  .rt-server code { font-size: 0.72rem; color: var(--color-ink-16); overflow-wrap: anywhere; }
  .rt-server em { border-radius: 999px; background: var(--color-control); padding: 0 0.4rem; font-size: 0.62rem; font-style: normal; color: var(--color-ink-14); }

  .rt-say { min-height: 3.4rem; margin-top: 0.75rem; border-top: 1px solid var(--color-ink-9); padding-top: 0.8rem; font-size: 0.9rem; line-height: 1.6; color: var(--color-ink-15); }
  .rt-say p { margin: 0; animation: rt-in 300ms ease-out; }
  .rt-say strong, .rt-list strong { color: var(--color-ink-17); }
  .rt-list { display: grid; gap: 0.35rem; margin: 0.75rem 0 0; border-top: 1px solid var(--color-ink-9); padding: 0.8rem 0 0; list-style: none; font-size: 0.88rem; line-height: 1.55; color: var(--color-ink-14); }

  /* Wide enough: host, wire and server side by side. */
  @media (min-width: 600px) {
    .rt-stage { grid-template-columns: 1.25fr 9.5rem 1fr; align-items: center; gap: 0; }
    .rt-wire { align-self: stretch; background: linear-gradient(var(--color-ink-10), var(--color-ink-10)) center / 100% 1px no-repeat; }
    .rt-msg { max-width: 9rem; animation-name: rt-right; }
    .rt-msg.back { animation-name: rt-left; }
    .rt-msg .h { display: inline; }
    .rt-msg .v { display: none; }
  }

  @keyframes rt-in { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
  @keyframes rt-down { from { opacity: 0; transform: translateY(-8px); } to { opacity: 1; transform: none; } }
  @keyframes rt-up { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
  @keyframes rt-right { from { opacity: 0; transform: translateX(-24px); } to { opacity: 1; transform: none; } }
  @keyframes rt-left { from { opacity: 0; transform: translateX(24px); } to { opacity: 1; transform: none; } }
  /* From the first To do slot to the second Review slot. */
  @keyframes rt-drag {
    from { transform: none; }
    to { transform: translate(calc(200% + 2 * var(--g)), calc(100% + var(--g))) rotate(-3deg); }
  }
  /* Paused (or stepped by hand): show each step as it ends, not its first frame. */
  .rt.paused :global(*) { animation-delay: -60s !important; }
  @media (prefers-reduced-motion: reduce) {
    .rt-board, .rt-card, .rt-post, .rt-msg, .rt-say p { animation: none; }
    .rt-frame, .rt-server li { transition: none; }
  }
</style>
