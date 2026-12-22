<script lang="ts">
  import { onMount, tick } from "svelte";
  import { ArrowLeft, ArrowUpRight, Check, ChevronDown, Copy, Sparkles, X } from "@lucide/svelte";
  import { siClaude, siGooglegemini } from "simple-icons";
  import { copy as siteCopy } from "$content/copy";
  import { openAiPath } from "$lib/ai/links";

  // Puts a question about this site's owner to the reader's own assistant, with the portfolio
  // as context. The same bar as the page search: one field, a few ready questions, and the
  // assistants to open it in. A pasted job posting goes in the same field.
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

  // Claude and ChatGPT accept a prefilled prompt in the URL. Gemini does not,
  // so its button copies the prompt first and the visitor pastes it.
  const providers = [
    {
      name: "Claude",
      path: siClaude.path,
      color: `#${siClaude.hex}`,
      href: (q: string) => `https://claude.ai/new?q=${encodeURIComponent(q)}`,
      prefills: true,
    },
    {
      name: "ChatGPT",
      path: openAiPath,
      color: "currentColor",
      href: (q: string) => `https://chatgpt.com/?q=${encodeURIComponent(q)}`,
      prefills: true,
    },
    {
      name: "Gemini",
      path: siGooglegemini.path,
      color: `#${siGooglegemini.hex}`,
      href: () => "https://gemini.google.com/app",
      prefills: false,
    },
  ];

  let dialog: HTMLDialogElement;
  let field: HTMLTextAreaElement;
  let first = $state<HTMLAnchorElement>();
  let selected = $state("summary");
  let text = $state("");
  let copied = $state<string | null>(null);
  let room = $state(0);

  const typed = $derived(text.trim());
  const fit = $derived(selected === "fit");
  // Typing asks that instead of the picked question, except for a job posting, which belongs
  // to "Fit for a role".
  const own = $derived(!!typed && !fit);
  const question = $derived(questions.find((q) => q.id === selected) ?? questions[0]);
  const prompt = $derived(
    own
      ? `Read ${siteUrl}/llms-full.txt (${name}'s portfolio), then answer this about ${name}: ${typed}`
      : `Read ${siteUrl}/llms-full.txt (${name}'s portfolio) and ${question.ask}` +
          (fit && typed ? `\n\nJob posting:\n${typed}` : ""),
  );
  const needsPosting = $derived(fit && !typed);
  const tooLongForLink = $derived(prompt.length > MAX_LINK_PROMPT);
  const isDisabled = (prefills: boolean) => needsPosting || (prefills && tooLongForLink);
  const status = $derived(
    needsPosting
      ? "Paste the job post above first."
      : copied === "Gemini"
        ? "Prompt copied. Paste it into Gemini."
        : tooLongForLink
          ? "Too long for a link. Copy the prompt and paste it instead."
          : `Includes ${givenName}'s portfolio.`,
  );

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
    selected = given.length > POSTING ? "fit" : "summary";
    measure();
    dialog.showModal();
    field.focus();
  }

  function back() {
    dialog.close();
    onBack?.();
  }

  async function pick(id: string) {
    selected = id;
    if (!fit && !own) return;
    // A picked question replaces what was typed; "Fit for a role" waits for the posting.
    if (typed.length <= POSTING) text = "";
    await tick();
    if (id === "fit") field.focus();
  }

  function onInput() {
    if (typed.length > POSTING) selected = "fit";
  }

  function onKey(e: KeyboardEvent) {
    if (e.isComposing) return;
    const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (step && !typed) {
      const at = questions.findIndex((q) => q.id === selected);
      selected = questions[(at + step + questions.length) % questions.length].id;
    } else if (e.key === "Enter" && !e.shiftKey) {
      if (!isDisabled(true)) first?.click();
    } else return;
    e.preventDefault();
  }
</script>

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
>
  <div class="spot-panel">
    <div class="ask-field">
      {#if onBack}
        <button type="button" class="ask-back" aria-label="Back to search" onclick={back}>
          <ArrowLeft size={18} strokeWidth={1.75} aria-hidden="true" />
        </button>
      {:else}
        <Sparkles size={18} strokeWidth={1.75} aria-hidden="true" />
      {/if}
      <textarea
        bind:this={field}
        bind:value={text}
        oninput={onInput}
        onkeydown={onKey}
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
      <fieldset class:dim={own}>
        <legend>{own ? "Or ask" : "Ready questions"}</legend>
        {#each questions as q (q.id)}
          <label class="ask-row" class:on={!own && selected === q.id}>
            <input
              class="sr-only"
              type="radio"
              name="ask-ai-question"
              value={q.id}
              checked={!own && selected === q.id}
              onchange={() => pick(q.id)}
              onclick={() => pick(q.id)}
            />
            <span class="ask-title">{q.label}</span>
            <span class="ask-text">{q.ask}</span>
          </label>
        {/each}
      </fieldset>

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

    <div class="ask-foot">
      <p aria-live="polite">{status}</p>
      <div class="ask-open">
        {@render copyButton("prompt", prompt, "Copy prompt")}
        {#each providers as provider, i (provider.name)}
          {@const disabled = isDisabled(provider.prefills)}
          <a
            bind:this={() => (i ? undefined : first), (el) => i || (first = el ?? undefined)}
            class="ask-go"
            class:main={i === 0}
            href={disabled ? undefined : provider.href(prompt)}
            role={disabled ? "link" : undefined}
            aria-disabled={disabled || undefined}
            target="_blank"
            rel="noopener noreferrer"
            onclick={() => {
              if (!provider.prefills && !disabled) copy(provider.name, prompt, 8000);
            }}
          >
            <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
              <path fill={i === 0 ? "currentColor" : provider.color} d={provider.path}></path>
            </svg>
            {provider.name}
            {#if i === 0}<ArrowUpRight size={14} aria-hidden="true" />{/if}
          </a>
        {/each}
      </div>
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
    border-radius: 0.375rem;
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
    border-radius: 0.375rem;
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
  legend {
    padding: 0.35rem 0.65rem 0.4rem;
    color: var(--t2);
    font-size: 0.75rem;
  }
  .ask-row {
    display: grid;
    grid-template-columns: 8.5rem minmax(0, 1fr);
    min-height: 2.6rem;
    align-items: center;
    gap: 0.75rem;
    cursor: pointer;
    padding: 0.4rem 0.65rem;
    border-radius: 0.5rem;
  }
  .ask-row:hover {
    background: color-mix(in oklab, var(--on) 60%, transparent);
  }
  .ask-row.on {
    background: var(--on);
  }
  .ask-title {
    font-size: 0.875rem;
    font-weight: 450;
  }
  .ask-text {
    overflow: hidden;
    color: var(--t2);
    font-size: 0.8125rem;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .ask-text::first-letter {
    text-transform: uppercase;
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
    border-radius: 0.5rem;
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
    border-radius: 0.5rem;
    background: var(--on);
  }
  .ask-foot {
    display: flex;
    flex: none;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.6rem 1rem;
    padding: 0.65rem 0.75rem 0.65rem 1.15rem;
    border-top: 1px solid var(--line);
  }
  .ask-foot p {
    margin: 0;
    color: var(--t2);
    font-size: 0.75rem;
  }
  .ask-open {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
  }
  .ask-go,
  .ask-copy {
    display: inline-flex;
    height: 2rem;
    flex: none;
    align-items: center;
    gap: 0.4rem;
    cursor: pointer;
    padding: 0 0.7rem;
    border-radius: 0.5rem;
    color: var(--t1);
    font-size: 0.8125rem;
    font-weight: 500;
  }
  .ask-copy {
    color: var(--t2);
  }
  .ask-go {
    background: var(--on);
  }
  .ask-go.main {
    background: var(--t1);
    color: var(--bg);
  }
  .ask-copy:hover,
  .ask-go:not(.main, [aria-disabled]):hover {
    background: light-dark(rgb(0 0 0 / 0.09), rgb(255 255 255 / 0.13));
    color: var(--t1);
  }
  .ask-go.main:not([aria-disabled]):hover {
    background: color-mix(in oklab, var(--t1) 88%, var(--bg));
  }
  .ask-go[aria-disabled] {
    cursor: not-allowed;
    opacity: 0.45;
  }
  :is(button, a, summary):focus-visible,
  .ask-row:has(:focus-visible) {
    outline: 2px solid var(--accent-ink);
    outline-offset: 1px;
  }
  .ask-row:has(:focus-visible),
  summary:focus-visible {
    outline-offset: -2px;
  }
  @media (max-width: 40rem) {
    .ask-row {
      grid-template-columns: minmax(0, 1fr);
      gap: 0;
    }
    .ask-foot {
      padding-left: 0.75rem;
    }
    .ask-open {
      width: 100%;
    }
    .ask-go {
      flex: 1;
      justify-content: center;
    }
    .ask-open .ask-copy {
      order: 2;
      width: 100%;
      justify-content: center;
    }
  }
</style>
