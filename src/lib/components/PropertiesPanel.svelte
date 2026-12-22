<script lang="ts">
    import { ArrowDownToLine, BookOpen, Eye, Mail, Sparkles } from "@lucide/svelte";
    import IconMark from "$lib/components/IconMark.svelte";
    import Inspector from "$lib/components/Inspector.svelte";
    import Layers from "$lib/components/Layers.svelte";
    import ThemeMenu from "$lib/components/ThemeMenu.svelte";
    import { socialIcons } from "$lib/icons/portfolioIcons";
    import type { Snippet } from "svelte";
    import type { Preview } from "$lib/content/connections";
    import type { Profile } from "$lib/types/portfolio";
    import { site } from "$content/site";

    // The sidebar as a design tool's properties panel: the person's properties as labelled
    // rows, then actions and links, then the page's sections as layers (wide screens, where
    // the panel stays on screen and so can be the page's navigation).

    let {
        profile,
        experienceText,
        openToWorkText,
        hasBlog = false,
        onAskAi,
        layers = [],
        preview = null,
        view,
        reading = $bindable(),
    }: {
        /** The section being read. */
        reading?: string;
        /** The card being pointed at on the canvas, shown in place of the profile. */
        preview?: Preview | null;
        /** The canvas button, beside the layers. */
        view?: Snippet;
        profile: Profile;
        layers?: { id: string; label: string }[];
        onAskAi?: () => void;
        experienceText: string;
        openToWorkText?: string;
        hasBlog?: boolean;
    } = $props();

</script>

<aside
    class="panel border-b border-ink-9 bg-page lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:overflow-y-auto lg:border-b-0 lg:border-r"
>
    <div
        class="hidden min-h-16 items-center justify-between gap-2 border-b border-ink-9 px-6 lg:flex xl:px-8 short:min-h-12"
    >
        <a class="font-semibold tracking-tight" href="#top">{profile.domain}</a>
        <div class="flex items-center gap-2">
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
            <div class="min-w-0">
                <h1
                    id="intro-title"
                    class="text-[2.5rem] font-semibold leading-[0.92] tracking-tight min-[360px]:text-5xl xl:text-6xl short:text-5xl"
                >
                    {profile.name}
                </h1>
            </div>
        </div>
        <p class="mt-5 text-lg font-semibold leading-7 tracking-tight text-ink-17">{profile.focus}</p>

        {#if preview}
            {#key preview.title}
                <Inspector item={preview} />
            {/key}
        {/if}
        <div hidden={!!preview}>
        <h2 class="group-label">Profile</h2>
        <dl class="rows">
            <div><dt>role</dt><dd>{profile.role}</dd></div>
            <div><dt>experience</dt><dd>{experienceText} years</dd></div>
            <div><dt>company</dt><dd>{profile.company}</dd></div>
            {#if profile.location}
                <div><dt>location</dt><dd>{profile.location}</dd></div>
            {/if}
        </dl>

        <!-- The reason to press the button below it, so it sits right on top of it. -->
        {#if openToWorkText}
            <p class="status"><span class="dot" aria-hidden="true"></span>{openToWorkText.replace(/\.$/, "")}</p>
        {/if}
        <div class={`${openToWorkText ? "mt-3" : "mt-5"} flex flex-wrap gap-2`}>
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
        </div>
    </section>

    <!-- Pinned to the panel's foot: on a short laptop screen the profile scrolls under it,
         so the page's navigation never drops out of view. -->
    {#if layers.length}
        <div class="layers-dock hidden bg-page px-6 pb-8 lg:sticky lg:bottom-0 lg:block xl:px-8 short:pb-4">
            <Layers {layers} control={view} bind:reading />
        </div>
    {/if}
</aside>

<style>
    .panel {
        --mono: ui-monospace, "SF Mono", "Cascadia Code", Menlo, monospace;
    }
    :global(.panel .group-label) {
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
    :global(.panel .group-label::before) {
        content: "#";
        color: var(--color-ink-11);
    }
    /* Whatever scrolls under the pinned layers fades out instead of being cut. */
    .layers-dock::before {
        content: "";
        position: absolute;
        inset: -1.5rem 0 100% 0;
        background: linear-gradient(transparent, var(--color-page));
        pointer-events: none;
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
    .status {
        display: flex;
        align-items: baseline;
        gap: 0.6rem;
        margin: 1.25rem 0 0;
        color: var(--color-ink-17);
        font-size: 1rem;
        font-weight: 600;
        line-height: 1.5;
        letter-spacing: -0.005em;
    }
    .dot {
        width: 0.5rem;
        height: 0.5rem;
        flex: none;
        border-radius: 50%;
        background: var(--color-ok);
        translate: 0 -0.08rem;
    }
</style>
