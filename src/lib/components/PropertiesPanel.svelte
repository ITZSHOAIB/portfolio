<script lang="ts">
    import { ArrowDownToLine, BookOpen, Eye, Mail, Sparkles } from "@lucide/svelte";
    import IconMark from "$lib/components/IconMark.svelte";
    import ThemeMenu from "$lib/components/ThemeMenu.svelte";
    import { describe } from "$lib/canvas/describe";
    import { canvas } from "$lib/canvas/state.svelte";
    import { socialIcons } from "$lib/icons/portfolioIcons";
    import type { Profile } from "$lib/types/portfolio";
    import { site } from "$content/site";

    // The sidebar as a design tool's properties panel: the person's properties first, then
    // whatever is selected on the canvas, by the reader (Inspect) or by the agent.

    let {
        profile,
        experienceText,
        openToWorkText,
        hasBlog = false,
        onAskAi,
    }: {
        profile: Profile;
        onAskAi?: () => void;
        experienceText: string;
        openToWorkText?: string;
        hasBlog?: boolean;
    } = $props();

    const shown = $derived(canvas.selected ?? canvas.hovered);
    const selection = $derived(shown ? describe(shown) : null);
</script>

<aside
    class="panel border-b border-ink-9 bg-page lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto lg:border-b-0 lg:border-r"
>
    <div
        class="hidden min-h-16 items-center justify-between gap-2 border-b border-ink-9 px-6 lg:flex xl:px-8 short:min-h-12"
    >
        <a class="font-semibold tracking-tight" href="#top">{profile.domain}</a>
        <div class="flex items-center gap-2">
            <button
                type="button"
                class="inspect"
                aria-pressed={canvas.inspect}
                title="Inspect (I)"
                onclick={() => {
                    canvas.inspect = !canvas.inspect;
                    if (!canvas.inspect) canvas.hovered = null;
                }}
            >
                <span class="switch" aria-hidden="true"></span>
                Inspect
            </button>
            <ThemeMenu />
            {#if onAskAi}
                <button
                    type="button"
                    class="ask-ai inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-semibold text-ink-17"
                    onclick={onAskAi}
                    aria-haspopup="dialog"
                >
                    <Sparkles class="size-3.5" />
                    Ask AI
                </button>
            {/if}
        </div>
    </div>

    <section class="px-4 pt-10 pb-6 sm:px-6 lg:pt-8 xl:px-8 short:pt-6" aria-labelledby="intro-title">
        <div class="flex items-center gap-4">
            <img
                class="size-16 rounded-lg object-cover xl:size-18"
                src={site.profileImage.path}
                alt={`Portrait of ${profile.name}`}
            />
            <h1
                id="intro-title"
                class="text-5xl font-semibold leading-[0.92] tracking-tight xl:text-6xl short:text-5xl"
            >
                {profile.name}
            </h1>
        </div>
        <p class="mt-5 text-lg font-semibold leading-7 tracking-tight text-ink-17">{profile.focus}</p>

        <h2 class="group-label">Profile</h2>
        <dl class="rows">
            <div><dt>role</dt><dd>{profile.role}</dd></div>
            <div><dt>experience</dt><dd>{experienceText} years</dd></div>
            <div><dt>company</dt><dd>{profile.company}</dd></div>
            {#if profile.location}
                <div><dt>location</dt><dd>{profile.location}</dd></div>
            {/if}
            {#if openToWorkText}
                <div>
                    <dt>status</dt>
                    <dd><span class="dot" aria-hidden="true"></span>{openToWorkText}</dd>
                </div>
            {/if}
        </dl>

        <div class="mt-5 flex flex-wrap gap-2">
            <a
                class="inline-flex items-center gap-2 rounded-md bg-ink-17 px-3 py-2 text-sm! font-bold text-ink-0 transition hover:bg-ink-16"
                href={`mailto:${profile.email}`}
            >
                <Mail class="size-4" />
                Get in touch
            </a>
            <a
                class="inline-flex items-center gap-2 rounded-md border border-ink-9 px-3 py-2 text-sm! font-bold text-ink-16 transition hover:border-ink-11 hover:bg-control"
                href="/resume.pdf"
                target="_blank"
                rel="noopener noreferrer"
            >
                <Eye class="size-4" />
                Resume
            </a>
            <a
                class="inline-flex items-center justify-center rounded-md border border-ink-9 px-3 py-2 text-ink-16 transition hover:border-ink-11 hover:bg-control"
                href="/resume.pdf"
                download
                aria-label="Download resume"
                title="Download resume"
            >
                <ArrowDownToLine class="size-4" />
            </a>
            {#if hasBlog}
                <a
                    class="inline-flex items-center gap-2 rounded-md border border-ink-9 px-3 py-2 text-sm! font-bold text-ink-16 transition hover:border-ink-11 hover:bg-control"
                    href="/blog"
                >
                    <BookOpen class="size-4" />
                    Blog
                </a>
            {/if}
        </div>
        <div class="mt-3 flex flex-wrap gap-1.5">
            {#each profile.links as link}
                <a
                    class="inline-flex size-9 items-center justify-center rounded-md border border-ink-9 bg-control transition hover:border-ink-11 hover:bg-control-hover"
                    href={link.href}
                    target={link.href.startsWith("http") ? "_blank" : undefined}
                    rel={link.href.startsWith("http") ? "me noopener noreferrer" : undefined}
                    aria-label={`${link.label}: ${link.username}`}
                    title={`${link.label}: ${link.username}`}
                >
                    <IconMark
                        icon={socialIcons[link.label]}
                        label={link.label}
                        fallback={link.label === "LinkedIn" ? "in" : undefined}
                        class="size-4"
                    />
                </a>
            {/each}
        </div>

        <!-- Desktop only: on phones the panel scrolls away, so there is nothing to follow. -->
        <div class="selection hidden lg:block">
            <h2 class="group-label">
                Selection
                {#if selection}
                    <span class="kind">{selection.kind}</span>
                    {#if canvas.selected && canvas.by === "agent"}
                        <span class="by">by the agent</span>
                    {/if}
                {/if}
            </h2>
            {#if selection}
                <p class="sel-title">{selection.title}</p>
                <dl class="rows">
                    {#each selection.rows as row}
                        <div>
                            <dt>{row.k}</dt>
                            <dd>
                                {#if row.ok}<span class="dot" aria-hidden="true"></span>{/if}{row.v}
                            </dd>
                        </div>
                    {/each}
                    <div><dt>source</dt><dd class="mono">{selection.source}</dd></div>
                </dl>
                {#if selection.note}
                    <p class="note">{selection.note}</p>
                {/if}
            {:else}
                <p class="empty">
                    Nothing selected. Turn on <strong>Inspect</strong> and point at anything on the
                    page, or ask the agent.
                </p>
            {/if}
        </div>
    </section>
</aside>

<style>
    .panel {
        --mono: ui-monospace, "SF Mono", "Cascadia Code", Menlo, monospace;
    }
    .group-label {
        display: flex;
        align-items: center;
        gap: 0.4rem;
        margin: 1.75rem 0 0.6rem;
        padding-top: 1.25rem;
        border-top: 1px solid var(--color-ink-9);
        font-family: var(--mono);
        font-size: 0.75rem;
        font-weight: 500;
        color: var(--color-ink-13);
    }
    .group-label::before {
        content: "#";
        color: var(--color-ink-11);
    }
    .kind {
        padding: 0.05rem 0.4rem;
        border: 1px solid var(--color-ink-9);
        border-radius: 0.3rem;
        color: var(--accent-ink);
    }
    .by {
        color: var(--color-ink-12);
    }
    .rows {
        display: grid;
        gap: 0.15rem;
        margin: 0;
    }
    .rows > div {
        display: grid;
        grid-template-columns: 6.5rem minmax(0, 1fr);
        gap: 0.75rem;
        padding: 0.3rem 0;
        font-size: 0.875rem;
        line-height: 1.45;
    }
    .rows dt {
        font-family: var(--mono);
        font-size: 0.75rem;
        line-height: 1.7;
        color: var(--color-ink-13);
    }
    .rows dd {
        margin: 0;
        color: var(--color-ink-16);
    }
    .mono {
        font-family: var(--mono);
        font-size: 0.75rem;
        overflow-wrap: anywhere;
    }
    .dot {
        display: inline-block;
        width: 0.5rem;
        height: 0.5rem;
        margin-right: 0.45rem;
        border-radius: 50%;
        background: var(--color-ok);
        vertical-align: 0.05rem;
    }
    .selection {
        min-height: 15rem;
    }
    .sel-title {
        margin: 0 0 0.4rem;
        font-weight: 600;
        color: var(--color-ink-17);
    }
    .note,
    .empty {
        margin: 0.6rem 0 0;
        font-size: 0.8125rem;
        line-height: 1.5;
        color: var(--color-ink-13);
    }
    .empty strong {
        color: var(--color-ink-16);
        font-weight: 600;
    }
    .inspect {
        display: inline-flex;
        align-items: center;
        gap: 0.45rem;
        cursor: pointer;
        border: 1px solid var(--color-ink-9);
        border-radius: 0.375rem;
        background: transparent;
        padding: 0.3rem 0.55rem;
        color: var(--color-ink-15);
        font-size: 0.8125rem;
        font-weight: 600;
    }
    .inspect:hover {
        border-color: var(--color-ink-11);
    }
    .inspect:focus-visible {
        outline: 2px solid var(--accent-ink);
        outline-offset: 2px;
    }
    .switch {
        position: relative;
        width: 1.5rem;
        height: 0.875rem;
        border-radius: 999px;
        background: var(--color-ink-9);
        transition: background-color 150ms;
    }
    .switch::after {
        content: "";
        position: absolute;
        top: 2px;
        left: 2px;
        width: 0.625rem;
        height: 0.625rem;
        border-radius: 50%;
        background: var(--color-ink-15);
        transition: translate 150ms;
    }
    .inspect[aria-pressed="true"] {
        border-color: var(--accent-ink);
        color: var(--color-ink-17);
    }
    .inspect[aria-pressed="true"] .switch {
        background: var(--accent);
    }
    .inspect[aria-pressed="true"] .switch::after {
        translate: 0.625rem 0;
        background: #06141b;
    }
    @media (prefers-reduced-motion: reduce) {
        .switch,
        .switch::after {
            transition: none;
        }
    }
</style>
