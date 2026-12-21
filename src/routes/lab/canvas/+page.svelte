<script lang="ts">
    import { Sparkles } from "@lucide/svelte";
    import AgentCursor from "$lib/components/AgentCursor.svelte";
    import AskAiDialog from "$lib/components/AskAiDialog.svelte";
    import BlogSection from "$lib/components/BlogSection.svelte";
    import ExperienceSection from "$lib/components/ExperienceSection.svelte";
    import ProjectsSection from "$lib/components/ProjectsSection.svelte";
    import PropertiesPanel from "$lib/components/PropertiesPanel.svelte";
    import SelectedWorkSection from "$lib/components/SelectedWorkSection.svelte";
    import SkillsSection from "$lib/components/SkillsSection.svelte";
    import ThemeMenu from "$lib/components/ThemeMenu.svelte";
    import Landing from "$lib/doodles/Landing.svelte";
    import MarginNote from "$lib/doodles/MarginNote.svelte";
    import Underline from "$lib/doodles/Underline.svelte";
    import { generateIntro } from "$lib/intro/stream";
    import { onMount } from "svelte";
    import type { PageData } from "../../$types";

    let { data }: { data: PageData } = $props();
    let askAi = $state<AskAiDialog>();
    const openToWorkText = $derived(data.site.features.openToWork ? data.site.openToWorkText : undefined);

    // Runs before the body paints: hides the first screen so it can be generated, once per
    // visit. Skipped with reduced motion, for links to a section, in a background tab
    // (timers are throttled there), and for crawlers and Lighthouse, so they always read
    // the finished page. ?intro=1 forces it. Shows everything after 5s whatever happens,
    // so a failed script can never leave the page blank.
    const introScript = `<script>(function(){try{var d=document.documentElement;
if(!/[?&]intro=1/.test(location.search)&&(sessionStorage.getItem("agent-intro")||location.hash||document.visibilityState==="hidden"||/bot|crawl|spider|slurp|lighthouse|pagespeed|inspectiontool|headless/i.test(navigator.userAgent)||matchMedia("(prefers-reduced-motion: reduce)").matches))return;
d.classList.add("agent-streaming");setTimeout(function(){d.classList.remove("agent-streaming")},5000)}catch(e){}})()</` + "script>";

    // The screen is generated in front of the reader: the profile, then the column.
    onMount(() => {
        if (!document.documentElement.classList.contains("agent-streaming")) return;
        sessionStorage.setItem("agent-intro", "seen");
        const panel = document.querySelector(".panel section");
        const column = document.querySelector("main > section.min-w-0");
        if (!panel || !column) return document.documentElement.classList.remove("agent-streaming");
        // Side by side, the column's canvas stays up while the panel is written. Stacked
        // (phones), it sits under the panel and would slide as it grows, so it waits.
        const stacked = column.getBoundingClientRect().top >= panel.getBoundingClientRect().bottom - 1;
        generateIntro([{ el: panel, hold: true }, { el: column, hold: stacked }], () =>
            dispatchEvent(new CustomEvent("agent-intro", { detail: { type: "done" } })),
        );
    });
</script>

<svelte:head>
    <title>Canvas (prototype) · {data.site.name}</title>
    <meta name="robots" content="noindex, nofollow" />
    {@html introScript}
</svelte:head>

<!-- The agent's vocabulary used across the page: the sidebar is a properties panel, the
     content column is a canvas, sections are named frames, and hovering a card draws the
     outline the agent uses to select. -->
<div class="canvas min-h-screen bg-page text-ink-17">
    <header class="sticky top-0 z-40 border-b border-ink-9 bg-page/88 backdrop-blur-xl lg:hidden">
        <div class="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-3 px-4">
            <a class="font-semibold tracking-tight" href="#top">{data.profile.name}</a>
            <div class="flex items-center gap-3">
                <ThemeMenu />
                {#if data.site.features.askAi}
                    <button
                        type="button"
                        class="ask-ai inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-2 text-sm! font-bold text-ink-17"
                        onclick={() => askAi?.open()}
                        aria-haspopup="dialog"
                    >
                        <Sparkles class="size-3.5" />
                        Ask AI
                    </button>
                {/if}
            </div>
        </div>
    </header>

    <main id="top" class="grid min-h-screen lg:grid-cols-[minmax(22rem,30vw)_minmax(0,1fr)]">
        <PropertiesPanel
            profile={data.profile}
            experienceText={data.experienceText}
            onAskAi={data.site.features.askAi ? () => askAi?.open() : undefined}
            hasBlog={data.blog.enabled}
            {openToWorkText}
        />

        <section class="min-w-0">
            <div class="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10 xl:px-14">
                <SelectedWorkSection work={data.selectedWork} />
                <ExperienceSection experience={data.experience} />
                <ProjectsSection projects={data.projects} />
                <SkillsSection skills={data.skillSummary} />
                {#if data.blog.enabled}
                    <BlogSection posts={data.blog.posts} />
                {/if}
                <Landing email={data.profile.email} />
            </div>
        </section>
    </main>

    {#if data.site.features.askAi}
        <AskAiDialog
            bind:this={askAi}
            siteUrl={data.site.url}
            name={data.profile.name}
            handle={data.site.handle}
            mcp={data.site.features.mcp}
        />
    {/if}

    <Underline target="#work h2" word="production." />
    <MarginNote section="experience" text="newest first" arrow />
    <MarginNote section="projects" text="all built in public" />
    <MarginNote section="skills" text="the daily toolbox" />
    <AgentCursor {openToWorkText} />
</div>

<style>
    /* Dark goes a touch warmer (stone, not zinc); light keeps the current values. */
    .canvas {
        --color-ink-0: light-dark(#ffffff, #0c0b0a);
        --color-ink-1: light-dark(#fcfcfc, #0f0e0d);
        --color-ink-2: light-dark(#fafafa, #11100f);
        --color-ink-3: light-dark(#f8f8f9, #151413);
        --color-ink-4: light-dark(#f4f4f5, #191716);
        --color-ink-5: light-dark(#f2f2f4, #1c1b19);
        --color-ink-6: light-dark(#ededf0, #201e1c);
        --color-ink-7: light-dark(#e9e9ec, #242220);
        --color-ink-8: light-dark(#e6e6e9, #282624);
        --color-ink-9: light-dark(#e4e4e7, #2e2b29);
        --color-ink-10: light-dark(#d4d4d8, #423e3b);
        --color-ink-11: light-dark(#a1a1aa, #56524e);
        --color-ink-12: light-dark(#71717a, #8b8580);
        --color-ink-13: light-dark(#63636b, #918b86);
        --color-ink-14: light-dark(#52525b, #a8a29d);
        --color-ink-15: light-dark(#3f3f46, #d7d3d0);
        --color-ink-16: light-dark(#27272a, #e8e5e2);
        --color-ink-17: light-dark(#09090b, #faf9f7);
        --color-ink-18: light-dark(#000000, #ffffff);
        /* The roles point at the ink steps, so they are restated here to pick up the new ones. */
        --color-page: var(--color-ink-0);
        --color-inset: var(--color-ink-1);
        --color-surface: var(--color-ink-3);
        --color-surface-hover: var(--color-ink-4);
        --color-control: var(--color-ink-5);
        --color-control-hover: var(--color-ink-7);
        --mono: ui-monospace, "SF Mono", "Cascadia Code", Menlo, monospace;
        --dot: light-dark(rgb(0 0 0 / 0.1), rgb(255 255 255 / 0.075));
    }

    /* Overscroll and the area outside the wrapper match the warmer page. */
    :global(html:has(.canvas)) {
        background: light-dark(#ffffff, #0c0b0a);
    }

    /* The canvas: a quiet dot grid behind the content column only. Cards keep their own
       surface, so they sit on it like objects. */
    .canvas :global(main > section.min-w-0) {
        background-image: radial-gradient(circle at 1px 1px, var(--dot) 1px, transparent 1.4px);
        background-size: 22px 22px;
    }

    /* Sections are named frames: the small all-caps eyebrow becomes a frame label. */
    .canvas :global(section[id] > div:first-child > p:first-child),
    .canvas :global(#blog > div > div:first-child > p:first-child) {
        display: flex;
        align-items: center;
        gap: 0.4rem;
        height: fit-content;
        font-family: var(--mono);
        font-size: 0.75rem;
        font-weight: 500;
        letter-spacing: 0;
        text-transform: none;
        color: var(--color-ink-13);
    }
    .canvas :global(section[id] > div:first-child > p:first-child::before),
    .canvas :global(#blog > div > div:first-child > p:first-child::before) {
        content: "#";
        color: var(--color-ink-11);
    }
    .canvas :global(section[id]:hover > div:first-child > p:first-child),
    .canvas :global(section[id]:hover > div:first-child > p:first-child::before) {
        color: var(--accent);
    }

    /* Hover draws the agent's selection outline, so the reader and the agent point at
       things the same way. */
    .canvas :global(main > section :is(a, article).rounded-lg),
    .canvas :global(#work article),
    .canvas :global(#experience summary) {
        outline: 1.5px solid transparent;
        outline-offset: 3px;
        transition:
            outline-color 160ms,
            border-color 160ms,
            background-color 160ms;
    }
    /* Rows inside a clipped list draw the outline inside themselves. */
    .canvas :global(#experience summary),
    .canvas :global(#work .divide-y > article) {
        outline-offset: -4px;
        border-radius: 0.6rem;
    }
    .canvas :global(main > section :is(a, article).rounded-lg:hover),
    .canvas :global(#work article:hover),
    .canvas :global(#experience summary:hover) {
        outline-color: var(--accent);
    }

    /* Figures read like measurements: the number, then a mono label on a short rule. */
    .canvas :global(#work dl dt) {
        display: flex;
        align-items: center;
        gap: 0.45rem;
        font-family: var(--mono);
        font-size: 0.6875rem;
        letter-spacing: 0;
        color: var(--color-ink-13);
    }
    .canvas :global(#work dl dt::before) {
        content: "";
        flex: none;
        width: 0.75rem;
        border-top: 1px solid var(--color-ink-11);
    }
    .canvas :global(#projects .text-xs.text-ink-12) {
        font-family: var(--mono);
        font-size: 0.6875rem;
    }

    /* The generated screen. Until the script has planned it, the content is invisible;
       after that, elements not yet generated are out of the layout. */
    :global(html.agent-streaming) .canvas :global(:is(.panel section, main > section.min-w-0 > div)) {
        visibility: hidden;
    }
    .canvas :global([data-gen]) {
        display: none !important;
    }
    .canvas :global(img.gen-fade) {
        animation: gen-fade 280ms ease-out;
    }
    @keyframes gen-fade {
        from {
            opacity: 0;
        }
    }
    /* Where the agent is writing: one dot at the end of the newest text. */
    .canvas :global(.gen-caret) {
        position: absolute;
        top: 0;
        left: 0;
        z-index: 60;
        width: 0.5625rem;
        height: 0.5625rem;
        margin: -0.28rem 0 0 -0.28rem;
        border-radius: 50%;
        background: var(--accent);
        box-shadow: 0 0 0 0.2rem color-mix(in oklab, var(--accent) 22%, transparent);
        pointer-events: none;
        animation:
            caret-in 200ms ease-out,
            caret-breathe 1s ease-in-out infinite;
        transition: opacity 200ms;
    }
    .canvas :global(.gen-caret.gone) {
        opacity: 0;
    }
    @keyframes caret-in {
        from {
            opacity: 0;
        }
    }
    @keyframes caret-breathe {
        50% {
            scale: 0.72;
        }
    }

    @media (prefers-reduced-motion: reduce) {
        .canvas :global(*) {
            transition: none !important;
        }
    }
</style>
