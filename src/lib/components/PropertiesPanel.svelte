<script lang="ts">
    import { ArrowDownToLine, BookOpen, Eye, Globe, Mail, Sparkles } from "@lucide/svelte";
    import IconMark from "$lib/components/IconMark.svelte";
    import Inspector from "$lib/components/Inspector.svelte";
    import Layers from "$lib/components/Layers.svelte";
    import ThemeMenu from "$lib/components/ThemeMenu.svelte";
    import { socialIcons } from "$lib/icons/portfolioIcons";
    import type { Snippet } from "svelte";
    import type { Preview } from "$lib/content/connections";
    import type { Profile } from "$lib/types/portfolio";
    import { site } from "$content/site";

    // The sidebar as a design tool's properties panel: who this is in a few lines, then actions and links, then the page's sections as layers (wide screens, where
    // the panel stays on screen and so can be the page's navigation).

    let {
        profile,
        experienceText,
        openToWorkText,
        hasBlog = false,
        focus = false,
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
        /** Show the one-line focus too, for a page with no introduction to say it. */
        focus?: boolean;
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

    <section class="profile px-4 pt-10 pb-6 sm:px-6 lg:pt-8 xl:px-8 short:pt-6" aria-labelledby="intro-title">
        <!-- Smaller than the introduction beside it, which is the page's one large statement. -->
        <div class="me">
            <img
                src={site.profileImage.path}
                alt={`Portrait of ${profile.name}`}
                width="176"
                height="176"
            />
            <h1 id="intro-title">{profile.name}</h1>
        </div>
        {#if focus}
            <p class="mt-5 text-lg font-semibold leading-7 tracking-tight text-ink-17">{profile.focus}</p>
        {/if}

        {#if preview}
            {#key preview.title}
                <Inspector item={preview} />
            {/key}
        {/if}
        <div hidden={!!preview}>
        <dl class="rows">
            <div><dt>role</dt><dd>{profile.role}</dd></div>
            <div><dt>experience</dt><dd>{experienceText} years</dd></div>
            <div>
                <dt>company</dt>
                {#if profile.logos?.length}
                    <dd class="logos">
                        {#each profile.logos as logo, i (logo.name)}
                            {#if i}<span class="slash" aria-hidden="true">/</span>{/if}
                            <span
                                class="logo"
                                role="img"
                                aria-label={logo.name}
                                style:--src={`url("${logo.src}")`}
                                style:aspect-ratio={logo.width / logo.height}
                            ></span>
                        {/each}
                    </dd>
                {:else}
                    <dd>{profile.company}</dd>
                {/if}
            </div>
            {#if profile.location}
                <div><dt>location</dt><dd>{profile.location}</dd></div>
            {/if}
        </dl>

        <!-- The reason to press the button below it, so it sits right on top of it. -->
        {#if openToWorkText}
            <p class="status"><span class="dot" aria-hidden="true"></span>{openToWorkText.replace(/\.$/, "")}</p>
        {/if}
        <div class={`${openToWorkText ? "mt-3" : "mt-5"} actions flex flex-wrap gap-1.5`}>
            <a
                class="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-ink-17 px-2.5 py-2 text-sm! font-bold text-ink-0 transition hover:bg-ink-16"
                href={`mailto:${profile.email}`}
            >
                <Mail class="size-4" />
                Get in touch
            </a>
            <a
                class="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-ink-9 px-2.5 py-2 text-sm! font-bold text-ink-16 transition hover:border-ink-11 hover:bg-control"
                href="/resume.pdf"
                target="_blank"
                rel="noopener noreferrer"
            >
                <Eye class="glyph size-4" />
                Resume
            </a>
            <a
                class="inline-flex items-center justify-center rounded-md border border-ink-9 px-2.5 py-2 text-ink-16 transition hover:border-ink-11 hover:bg-control"
                href="/resume.pdf"
                download
                aria-label="Download resume"
                title="Download resume"
            >
                <ArrowDownToLine class="size-4" />
            </a>
            {#if hasBlog}
                <a
                    class="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-ink-9 px-2.5 py-2 text-sm! font-bold text-ink-16 transition hover:border-ink-11 hover:bg-control"
                    href="/blog"
                >
                    <BookOpen class="glyph size-4" />
                    Blog
                </a>
            {/if}
        </div>
        <div class="links -ml-2.5 mt-4 flex flex-wrap gap-0.5">
            {#each profile.links as link}
                <a
                    class="inline-flex size-9 items-center justify-center rounded-md text-ink-14 transition hover:bg-control hover:text-ink-17"
                    href={link.href}
                    target={link.href.startsWith("http") ? "_blank" : undefined}
                    rel={link.href.startsWith("http") ? "me noopener noreferrer" : undefined}
                    aria-label={`${link.label}: ${link.username}`}
                    title={`${link.label}: ${link.username}`}
                >
                    {#if link.label in socialIcons}
                        <IconMark
                            icon={socialIcons[link.label]}
                            label={link.label}
                            fallback={link.label === "LinkedIn" ? "in" : undefined}
                            class="size-4"
                        />
                    {:else}
                        <Globe class="size-4" />
                    {/if}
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
    /* The photo and name are sized by the sidebar's own width. */
    .profile {
        container-type: inline-size;
    }
    .me {
        display: flex;
        align-items: center;
        gap: clamp(1rem, 5cqi, 1.5rem);
    }
    .me img {
        width: clamp(5rem, 25cqi, 6.5rem);
        flex: none;
        aspect-ratio: 1;
        border-radius: var(--radius-lg);
        object-fit: cover;
    }
    h1 {
        min-width: 0;
        color: var(--color-ink-17);
        font-size: clamp(1.75rem, 10.5cqi, 2.75rem);
        font-weight: 600;
        line-height: 1.05;
        letter-spacing: -0.035em;
    }
    /* The introduction is smaller on short screens, and the name stays below it. */
    @media (min-width: 1024px) and (max-height: 860px) {
        h1 {
            font-size: clamp(1.75rem, 10.5cqi, 2.25rem);
        }
    }
    .rows {
        display: grid;
        gap: 0.15rem;
        margin: 1.5rem 0 0;
    }
    .rows > div {
        display: grid;
        grid-template-columns: 6.5rem minmax(0, 1fr);
        gap: 0.75rem;
        align-items: center;
        padding: 0.3rem 0;
        font-size: 0.875rem;
        line-height: 1.45;
    }
    .rows dt {
        font-family: var(--mono);
        font-size: 0.75rem;
        color: var(--color-ink-13);
    }
    .rows dd {
        margin: 0;
        color: var(--color-ink-16);
    }
    .logos {
        display: flex;
        align-items: center;
        gap: 0.5rem;
    }
    /* A one-colour logo takes the text colour, so it suits both themes. */
    .logo {
        height: 0.8125rem;
        background: var(--color-ink-15);
        mask: var(--src) center / contain no-repeat;
    }
    @media (forced-colors: active) {
        .logo {
            forced-color-adjust: none;
            background: CanvasText;
        }
    }
    .slash {
        color: var(--color-ink-11);
    }
    /* The narrowest sidebar and phones: the buttons go without their icons, to keep to one row. A font
       with wider letters than most still wraps them. */
    @container (max-width: 21.5rem) {
        .actions :global(.glyph) {
            display: none;
        }
    }
    .status {
        display: flex;
        align-items: baseline;
        gap: 0.6rem;
        margin: 1.75rem 0 0;
        color: var(--color-ink-17);
        font-size: 0.9375rem;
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
    /* Very short screens: closer together, so nothing slips under the layers. */
    @media (min-width: 1024px) and (max-height: 700px) {
        .me img {
            width: 4rem;
        }
        .rows {
            gap: 0;
            margin-top: 1rem;
        }
        .rows > div {
            padding: 0.15rem 0;
        }
        .status {
            margin-top: 1.25rem;
        }
    }
</style>
