<script lang="ts">
  import { onMount } from "svelte";
  import { ArrowLeft, ArrowUpRight, Check, ChevronDown, ChevronRight, Copy, Sparkles, X } from "@lucide/svelte";
  import { siClaude, siGooglegemini } from "simple-icons";
  import { copy as siteCopy } from "$content/copy";
  import { openAiPath } from "$lib/ai/links";

  // Puts a question about this site's owner to the reader's own assistant, with the portfolio
  // as context. The same bar as the page search, and every row acts at once: it opens the
  // chosen assistant with that question. "Fit for a role" first asks for the job posting.
  let {
    siteUrl,
    name,
    givenName = name,
    handle,
    mcp,
    onBack,
  }: {
    siteUrl: string;
    name: string;
    givenName?: string;
    handle: string;
    mcp: boolean;
    /** Returns to the page search, when this was opened from it. */
    onBack?: () => void;
  } = $props();

  // Prefilled chat links. Past this length some providers truncate or reject the URL.
  const MAX_LINK_PROMPT = 6000;
  // Longer than any question: a pasted job posting.
  const POSTING = 240;

  const mcpUrl = $derived(`${siteUrl}/mcp`);
  const command = $derived(`claude mcp add --transport http ${handle} ${mcpUrl}`);
  const questions = $derived(
    siteCopy.askAiQuestions.map((q) => ({ ...q, ask: q.ask.replaceAll("{name}", name) })),
  );

  // Claude and ChatGPT accept a prefilled prompt in the URL. Gemini does not, so there the
  // prompt is copied on the way, for the visitor to paste. Same for one too long for a link.
  const providers = [
    { id: "claude", name: "Claude", path: siClaude.path, color: `#${siClaude.hex}`, home: "https://claude.ai/new", prefills: true },
    { id: "chatgpt", name: "ChatGPT", path: openAiPath, color: "currentColor", home: "https://chatgpt.com/", prefills: true },
    { id: "gemini", name: "Gemini", path: siGooglegemini.path, color: `#${siGooglegemini.hex}`, home: "https://gemini.google.com/app", prefills: false },
  ];
  const REMEMBER = "ask-ai-in";

  let dialog: HTMLDialogElement;
  let field: HTMLTextAreaElement;
  // Where a question goes: an assistant's id, or "copy".
  let target = $state("claude");
  let fit = $state(false);
  let text = $state("");
  let copied = $state<string | null>(null);
  let room = $state(0);

  const typed = $derived(text.trim());
  const provider = $derived(providers.find((p) => p.id === target));
  const source = $derived(`Read ${siteUrl}/llms-full.txt (${name}'s portfolio)`);
  const short = (t: string) => (t.length > 60 ? `${t.slice(0, 59)}…` : t);

  type Row = { id: string; title: string; text?: string; prompt?: string };
  const fitQuestion = $derived(questions.find((q) => q.id === "fit"));
  const ready = $derived<Row[]>(
    questions.map((q) => ({
      id: q.id,
      title: q.label,
      text: q.ask,
      prompt: q.id === "fit" ? undefined : `${source} and ${q.ask}`,
    })),
  );
  // What was typed or pasted: the row Enter opens.
  const own = $derived<Row | undefined>(
    !typed
      ? undefined
      : fit
        ? { id: "own", title: "Check the fit", text: typed, prompt: `${source} and ${fitQuestion?.ask}\n\nJob posting:\n${typed}` }
        : { id: "own", title: `Ask “${short(typed)}”`, prompt: `${source}, then answer this about ${name}: ${typed}` },
  );
  const linkable = (prompt: string) => !!provider?.prefills && prompt.length <= MAX_LINK_PROMPT;
  const hrefFor = (prompt: string) =>
    linkable(prompt) ? `${provider!.home}?q=${encodeURIComponent(prompt)}` : provider!.home;

  async function copy(id: string, value: string, ms = 1600) {
    try {
      await navigator.clipboard.writeText(value);
      copied = id;
      setTimeout(() => {
        if (copied === id) copied = null;
      }, ms);
    } catch {
      copied = null;
    }
  }

  // <site>/?ask opens it directly, for sharing.
  onMount(() => {
    try {
      const last = localStorage.getItem(REMEMBER);
      if (last === "copy" || providers.some((p) => p.id === last)) target = last!;
    } catch {
      // Storage is blocked: Claude it is.
    }
    if (new URLSearchParams(location.search).has("ask")) open();
    const vv = window.visualViewport;
    vv?.addEventListener("resize", measure);
    return () => vv?.removeEventListener("resize", measure);
  });

  // The on-screen keyboard covers the page without resizing it, so size to what is left.
  function measure() {
    room = Math.round(window.visualViewport?.height ?? innerHeight);
  }

  export function open(given = "") {
    text = given;
    fit = given.length > POSTING;
    copied = null;
    measure();
    dialog.showModal();
    field.focus();
  }

  function back() {
    if (fit) {
      fit = false;
      text = "";
      field.focus();
      return;
    }
    dialog.close();
    onBack?.();
  }

  function aim(id: string) {
    target = id;
    copied = null;
    try {
      localStorage.setItem(REMEMBER, id);
    } catch {
      // Not remembered, still used.
    }
  }

  function askForPosting() {
    fit = true;
    text = "";
    field.focus();
  }

  function onInput() {
    copied = null;
    if (typed.length > POSTING) fit = true;
  }

  // Enter opens what was typed; the arrows walk the rows.
  function onKey(e: KeyboardEvent) {
    if (e.isComposing) return;
    const inField = e.target === field;
    if (inField && e.key === "Enter" && !e.shiftKey) {
      if (own) dialog.querySelector<HTMLElement>("[data-row='own']")?.click();
      e.preventDefault();
      return;
    }
    const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    // Inside a pasted posting the arrows move through its lines.
    if (!step || (inField && fit && typed)) return;
    const rows = [...dialog.querySelectorAll<HTMLElement>("[data-row]")];
    const at = rows.indexOf(document.activeElement as HTMLElement);
    if (!inField && at < 0) return;
    (rows[at + step] ?? (at + step < 0 ? field : rows[at]))?.focus();
    e.preventDefault();
  }
</script>

{#snippet row(item: Row)}
  {@const done = copied === item.id}
  {#snippet inside()}
    <span class="ask-title">{item.title}</span>
    {#if item.text}<span class="ask-text">{item.text}</span>{/if}
    <span class="ask-end">
      {#if done}
        {provider ? `Copied, paste it in ${provider.name}` : "Copied"}
        <Check size={15} aria-hidden="true" />
      {:else if !item.prompt}
        Paste job post
        <ChevronRight size={15} aria-hidden="true" />
      {:else if provider}
        <span class="sr-only">, opens {provider.name} in a new tab</span>
        <ArrowUpRight size={15} aria-hidden="true" />
      {:else}
        <span class="sr-only">, copies the prompt</span>
        <Copy size={14} aria-hidden="true" />
      {/if}
    </span>
  {/snippet}
  {#if item.prompt && provider}
    <a
      class="ask-row"
      class:on={item.id === "own"}
      data-row={item.id}
      href={hrefFor(item.prompt)}
      target="_blank"
      rel="noopener noreferrer"
      onclick={() => {
        if (!linkable(item.prompt!)) copy(item.id, item.prompt!, 8000);
      }}>{@render inside()}</a
    >
  {:else}
    <button
      type="button"
      class="ask-row"
      class:on={item.id === "own"}
      data-row={item.id}
      onclick={() => (item.prompt ? copy(item.id, item.prompt) : askForPosting())}>{@render inside()}</button
    >
  {/if}
{/snippet}

{#snippet copyButton(id: string, value: string, label: string)}
  <button type="button" class="ask-copy" onclick={() => copy(id, value)}>
    {#if copied === id}<Check size={14} aria-hidden="true" />{:else}<Copy size={14} aria-hidden="true" />{/if}
    {copied === id ? "Copied" : label}
  </button>
{/snippet}

<dialog
  bind:this={dialog}
  class="ask spot"
  aria-label={`Ask an AI assistant about ${givenName}`}
  style:--room={room ? `${room}px` : undefined}
  onclick={(e) => e.target === dialog && dialog.close()}
  onkeydown={onKey}
>
  <div class="spot-panel">
    <div class="ask-field">
      {#if onBack || fit}
        <button type="button" class="ask-back" aria-label={fit ? "Back to questions" : "Back to search"} onclick={back}>
          <ArrowLeft size={18} strokeWidth={1.75} aria-hidden="true" />
        </button>
      {:else}
        <Sparkles size={18} strokeWidth={1.75} aria-hidden="true" />
      {/if}
      <textarea
        bind:this={field}
        bind:value={text}
        oninput={onInput}
        rows="1"
        aria-label={fit ? "The job post" : `Your question about ${givenName}`}
        placeholder={fit ? "Paste the job post" : `Ask an AI anything about ${givenName}`}
      ></textarea>
      <button type="button" class="ask-close" onclick={() => dialog.close()}>
        <span class="sr-only">Close</span>
        <span class="keyed">esc</span>
        <X class="touched" size={16} aria-hidden="true" />
      </button>
    </div>

    <div class="ask-body">
      <fieldset class="ask-in">
        <legend class="sr-only">Open in</legend>
        <span aria-hidden="true">Open in</span>
        {#each [...providers, { id: "copy", name: "Copy", path: "", color: "" }] as p (p.id)}
          <label class:on={target === p.id}>
            <input
              class="sr-only"
              type="radio"
              name="ask-ai-in"
              value={p.id}
              checked={target === p.id}
              onchange={() => aim(p.id)}
            />
            {#if p.path}
              <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill={p.color} d={p.path}></path></svg>
            {:else}
              <Copy size={13} aria-hidden="true" />
            {/if}
            {p.name}
          </label>
        {/each}
      </fieldset>

      {#if own}{@render row(own)}{/if}
      {#if fit}
        {#if !own}<p class="ask-hint">Paste the job post above, then press Enter to check the fit.</p>{/if}
      {:else}
        <p class="ask-label">{own ? "Or ask" : "Ready questions"}</p>
        {#each ready as item (item.id)}{@render row(item)}{/each}
      {/if}
      <p class="sr-only" aria-live="polite">
        {copied && copied !== "command" ? (provider ? `Prompt copied. Paste it in ${provider.name}.` : "Prompt copied.") : ""}
      </p>

      {#if mcp}
        <details>
          <summary>
            Connect your own agent
            <span>MCP server, llms.txt</span>
            <ChevronDown size={14} aria-hidden="true" />
          </summary>
          <div class="ask-dev">
            <p>
              This site is also a read-only MCP server. Add it to Claude Code, and your agent can
              search the portfolio or compare it with a job post.
            </p>
            <div class="ask-command">
              <code>{command}</code>
              {@render copyButton("command", command, "Copy")}
            </div>
            <p>
              Other clients: <code>{mcpUrl}</code> (Streamable HTTP). Plain text:
              <a href="/llms.txt">llms.txt</a>, <a href="/llms-full.txt">llms-full.txt</a>.
            </p>
          </div>
        </details>
      {/if}
    </div>

  </div>
</dialog>

<style>
  .ask-field {
    display: flex;
    flex: none;
    align-items: flex-start;
    gap: 0.8rem;
    padding: 0 0.8rem 0 1.15rem;
    border-bottom: 1px solid var(--line);
    color: var(--t3);
  }
  .ask-field > :global(svg) {
    flex: none;
    margin-top: 1.2rem;
  }
  .ask-back {
    display: grid;
    width: 1.75rem;
    height: 1.75rem;
    flex: none;
    place-items: center;
    cursor: pointer;
    margin: 0.875rem -0.3125rem 0;
    border-radius: var(--radius-md);
    color: var(--t2);
  }
  .ask-back:hover {
    background: var(--on);
    color: var(--t1);
  }
  /* Grows with a pasted posting, up to a point. */
  textarea {
    min-width: 0;
    max-height: 9.5rem;
    flex: 1;
    resize: none;
    padding: 0.95rem 0;
    border: 0;
    outline: none;
    background: transparent;
    color: var(--t1);
    caret-color: var(--accent-ink);
    field-sizing: content;
    font-size: 1.0625rem;
    line-height: 1.5;
  }
  textarea::placeholder {
    color: var(--t3);
    opacity: 1;
  }
  .ask-close {
    height: 1.5rem;
    flex: none;
    cursor: pointer;
    margin-top: 1rem;
    padding: 0 0.4rem;
    border-radius: var(--radius-md);
    background: var(--on);
    color: var(--t2);
    font-size: 0.75rem;
  }
  .ask-close :global(.touched) {
    display: none;
  }
  @media (hover: none) {
    .ask-close {
      display: grid;
      width: 2.25rem;
      height: 2.25rem;
      place-items: center;
      margin-top: 0.6rem;
    }
    .ask-close .keyed {
      display: none;
    }
    .ask-close :global(.touched) {
      display: block;
    }
  }
  .ask-close:hover {
    color: var(--t1);
  }
  .ask-body {
    min-height: 0;
    flex: 1;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 0.5rem;
  }
  .ask-in {
    display: flex;
    align-items: center;
    gap: 0.15rem;
    margin-bottom: 0.4rem;
    border-bottom: 1px solid var(--line);
    padding: 0 0.65rem 0.5rem;
    color: var(--t2);
    font-size: 0.75rem;
  }
  .ask-in > span {
    margin-right: 0.5rem;
  }
  .ask-in label {
    display: inline-flex;
    height: 1.75rem;
    align-items: center;
    gap: 0.35rem;
    cursor: pointer;
    padding: 0 0.6rem;
    border-radius: var(--radius-md);
  }
  .ask-in label:hover {
    color: var(--t1);
  }
  .ask-in label.on {
    background: var(--on);
    color: var(--t1);
  }
  .ask-label,
  .ask-hint {
    margin: 0;
    padding: 0.35rem 0.65rem 0.4rem;
    color: var(--t2);
    font-size: 0.75rem;
  }
  .ask-hint {
    padding-block: 0.9rem;
    font-size: 0.8125rem;
  }
  .ask-row {
    display: flex;
    width: 100%;
    min-height: 2.6rem;
    align-items: center;
    gap: 0.75rem;
    cursor: pointer;
    padding: 0.4rem 0.65rem;
    border-radius: var(--radius-lg);
    text-align: left;
  }
  .ask-row:hover,
  .ask-row.on {
    background: var(--on);
  }
  .ask-title {
    min-width: 7.5rem;
    flex: none;
    max-width: 100%;
    overflow: hidden;
    font-size: 0.875rem;
    font-weight: 450;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .ask-title:not(:has(+ .ask-text)) {
    flex: 1;
    min-width: 0;
  }
  .ask-text {
    min-width: 0;
    flex: 1;
    overflow: hidden;
    color: var(--t2);
    font-size: 0.8125rem;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .ask-text::first-letter {
    text-transform: uppercase;
  }
  .ask-end {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: 0.35rem;
    color: var(--t2);
    font-size: 0.75rem;
  }
  .ask-row:is(:hover, :focus-visible, .on) .ask-end {
    color: var(--t1);
  }
  details {
    margin-top: 0.4rem;
    border-top: 1px solid var(--line);
    padding-top: 0.4rem;
  }
  summary {
    display: flex;
    min-height: 2.6rem;
    align-items: center;
    gap: 0.75rem;
    cursor: pointer;
    list-style: none;
    padding: 0.4rem 0.65rem;
    border-radius: var(--radius-lg);
    font-size: 0.875rem;
  }
  summary::-webkit-details-marker {
    display: none;
  }
  summary:hover {
    background: color-mix(in oklab, var(--on) 60%, transparent);
  }
  summary span {
    margin-left: auto;
    color: var(--t2);
    font-size: 0.75rem;
  }
  summary > :global(svg) {
    color: var(--t2);
    transition: rotate 160ms;
  }
  details[open] summary > :global(svg) {
    rotate: 180deg;
  }
  .ask-dev {
    display: grid;
    gap: 0.75rem;
    padding: 0.35rem 0.65rem 0.6rem;
    color: var(--t2);
    font-size: 0.8125rem;
    line-height: 1.55;
  }
  .ask-dev p {
    margin: 0;
  }
  .ask-dev a {
    color: var(--t1);
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  code {
    color: var(--t1);
    font-family: var(--mono);
    font-size: 0.75rem;
    overflow-wrap: anywhere;
  }
  .ask-command {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 0.4rem 0.4rem 0.4rem 0.75rem;
    border-radius: var(--radius-lg);
    background: var(--on);
  }
  .ask-copy {
    display: inline-flex;
    height: 2rem;
    flex: none;
    align-items: center;
    gap: 0.4rem;
    cursor: pointer;
    padding: 0 0.7rem;
    border-radius: var(--radius-lg);
    color: var(--t2);
    font-size: 0.8125rem;
    font-weight: 500;
  }
  .ask-copy:hover {
    background: var(--on);
    color: var(--t1);
  }
  :is(button, a, summary):focus-visible,
  .ask-in label:has(:focus-visible) {
    outline: 2px solid var(--accent-ink);
    outline-offset: 1px;
  }
  .ask-row:focus-visible,
  summary:focus-visible {
    outline-offset: -2px;
  }
  @media (max-width: 40rem) {
    .ask-in {
      padding-inline: 0.15rem;
    }
    .ask-in > span {
      display: none;
    }
    .ask-in label {
      height: 2.25rem;
      flex: 1;
      justify-content: center;
      padding: 0 0.3rem;
    }
    .ask-row {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 0 0.75rem;
    }
    .ask-text {
      grid-row: 2;
    }
    .ask-end {
      grid-column: 2;
      grid-row: 1 / span 2;
    }
  }
</style>
