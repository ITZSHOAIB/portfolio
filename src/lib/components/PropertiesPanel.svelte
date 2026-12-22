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

    <section class="px-4 pt-10 pb-6 sm:px-6 lg:pt-8 xl:px-8 short:pt-6" aria-labelledby="intro-title">
        <!-- Smaller than the introduction beside it, which is the page's one large statement. -->
        <div class="me">
            <img
                src={site.profileImage.path}
                alt={`Portrait of ${profile.name}`}
                width="176"
                height="176"
            />
            <div class="who min-w-0">
                <h1 id="intro-title">{profile.name}</h1>
                <p>{profile.role}</p>
                {#if profile.logos?.length}
                    <p class="logos">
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
                    </p>
                {:else}
                    <p class="company">{profile.company}</p>
                {/if}
                <p class="facts">{[`${experienceText} years`, profile.location].filter(Boolean).join(" · ")}</p>
            </div>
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
        <!-- The reason to press the button below it, so it sits right on top of it. -->
        {#if openToWorkText}
            <p class="status"><span class="dot" aria-hidden="true"></span>{openToWorkText.replace(/\.$/, "")}</p>
        {/if}
        <div class={`${openToWorkText ? "mt-3" : "mt-5"} flex flex-wrap gap-1.5`}>
            <a
                class="inline-flex items-center gap-1.5 rounded-md bg-ink-17 px-2.5 py-2 text-sm! font-bold text-ink-0 transition hover:bg-ink-16"
                href={`mailto:${profile.email}`}
            >
                <Mail class="size-4" />
                Get in touch
            </a>
            <a
                class="inline-flex items-center gap-1.5 rounded-md border border-ink-9 px-2.5 py-2 text-sm! font-bold text-ink-16 transition hover:border-ink-11 hover:bg-control"
                href="/resume.pdf"
                target="_blank"
                rel="noopener noreferrer"
            >
                <Eye class="size-4" />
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
                    class="inline-flex items-center gap-1.5 rounded-md border border-ink-9 px-2.5 py-2 text-sm! font-bold text-ink-16 transition hover:border-ink-11 hover:bg-control"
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
        <div class="layers-dock mt-auto hidden bg-page px-6 pb-8 lg:sticky lg:bottom-0 lg:block xl:px-8 short:pb-4">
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
    .me {
        display: flex;
        align-items: center;
        gap: 1rem;
    }
    .me img {
        width: 5.5rem;
        height: 5.5rem;
        flex: none;
        border-radius: 0.75rem;
        object-fit: cover;
    }
    .logos {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        margin: 0.3rem 0;
    }
    /* A one-colour logo takes the text colour, so it suits both themes. */
    .logo {
        height: 1.0625rem;
        background: var(--color-ink-17);
        mask: var(--src) center / contain no-repeat;
    }
    @media (forced-colors: active) {
        .logo {
            forced-color-adjust: none;
            background: CanvasText;
        }
    }
    @media (max-width: 359px) {
        .logos {
            gap: 0.35rem;
        }
        .logo {
            height: 0.9375rem;
        }
    }
    .slash {
        color: var(--color-ink-11);
    }
    .who {
        color: var(--color-ink-16);
        font-size: 0.875rem;
        line-height: 1.5;
    }
    .who h1 {
        margin-bottom: 0.2rem;
        color: var(--color-ink-17);
        font-size: 1.625rem;
        font-weight: 600;
        line-height: 1.15;
        letter-spacing: -0.025em;
    }
    .company {
        font-weight: 600;
    }
    .facts {
        color: var(--color-ink-13);
        font-size: 0.8125rem;
    }
    /* With the height for it, the portrait stands above the name and grows with the window.
       On the canvas it stays beside it, leaving the room to the card being pointed at. The
       narrower sidebar needs more height, as its buttons take two rows. */
    @media (min-width: 1360px) and (min-height: 760px), (min-width: 1024px) and (min-height: 810px) {
        :global(html:not(.boarding)) .me {
            --rest: 48.5rem;
            flex-direction: column;
            align-items: flex-start;
            gap: 1.1rem;
        }
        :global(html:not(.boarding)) .me img {
            width: clamp(5.5rem, 100dvh - var(--rest), 13rem);
            height: auto;
            aspect-ratio: 1;
        }
        :global(html:not(.boarding)) .who {
            font-size: 0.9375rem;
        }
        :global(html:not(.boarding)) .who h1 {
            font-size: 2rem;
        }
        :global(html:not(.boarding)) .logos {
            margin: 0.55rem 0 0.5rem;
        }
        :global(html:not(.boarding)) .logo {
            height: 1.25rem;
        }
        :global(html:not(.boarding)) .facts {
            font-size: 0.875rem;
        }
    }
    @media (min-width: 1360px) {
        :global(html:not(.boarding)) .me {
            --rest: 45.5rem;
        }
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
