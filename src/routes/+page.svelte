<script lang="ts">
    import { Sparkles } from "@lucide/svelte";
    import { agent } from "$content/agent";
    import { copy } from "$content/copy";
    import AgentLaunch from "$lib/components/AgentLaunch.svelte";
    import AgentCursor from "$lib/components/AgentCursor.svelte";
    import AskAiDialog from "$lib/components/AskAiDialog.svelte";
    import Board from "$lib/components/Board.svelte";
    import CanvasButton from "$lib/components/CanvasButton.svelte";
    import Intro from "$lib/components/Intro.svelte";
    import { preview } from "$lib/content/connections";
    import { linked } from "$lib/content/intro";
    import ExperienceSection from "$lib/components/ExperienceSection.svelte";
    import PropertiesPanel from "$lib/components/PropertiesPanel.svelte";
    import ProjectsSection from "$lib/components/ProjectsSection.svelte";
    import SelectedWorkSection from "$lib/components/SelectedWorkSection.svelte";
    import SkillsSection from "$lib/components/SkillsSection.svelte";
    import ThemeMenu from "$lib/components/ThemeMenu.svelte";
    import BlogSection from "$lib/components/BlogSection.svelte";
    import Landing from "$lib/doodles/Landing.svelte";
    import MarginNote from "$lib/doodles/MarginNote.svelte";
    import Highlight from "$lib/doodles/Highlight.svelte";
    import { onMount } from "svelte";
    import { CANVAS_ROOM } from "$lib/content/board";
    import { helpCommand, sectionCommands, type Command } from "$lib/agent/commands";
    import { LATEST_POSTS, SECTIONS } from "$lib/content/home";
    import { keys, provide } from "$lib/shortcuts.svelte";
    import type { PageData } from "./$types";

    let { data }: { data: PageData } = $props();
    let askAi = $state<AskAiDialog>();
    let agentCursor = $state<AgentCursor>();
    // With the agent on, it is the page's one way in to AI (its command bar opens the dialog), so
    // the header buttons step aside.
    const openAskAi = $derived(data.site.features.askAi ? (text?: string) => askAi?.open(text) : undefined);
    const headerAskAi = $derived(data.site.features.agent ? undefined : openAskAi);
    const openToWorkText = $derived(data.site.features.openToWork ? data.site.openToWorkText : undefined);

    // The hand-drawn extras in content/copy.ts are optional, so read them loosely.
    const extra = (section: object, key: "mark" | "note") => {
        const value = (section as Record<string, unknown>)[key];
        return typeof value === "string" && value ? value : undefined;
    };
    // Each heading's claim, highlighted.
    const marks = (["work", "experience", "projects", "skills"] as const).flatMap((id) => {
        const phrase = extra(copy[id === "work" ? "selectedWork" : id], "mark");
        return phrase ? [{ id, phrase }] : [];
    });
    const notes = (["experience", "projects", "skills"] as const).flatMap((id) => {
        const text = extra(copy[id], "note");
        return text ? [{ id, text }] : [];
    });
    // The sections as layers in the panel.
    const layers = $derived(SECTIONS.filter((s) => s.id !== "blog" || data.blog.enabled));

    // The section being read, named in the small screens' header, which has no layers list.
    let reading = $state<string>();

    // The introduction is optional too.
    const intro = (copy as { intro?: { lead: string; more?: string } }).intro;
    const named = (text: string) => text.replaceAll("{name}", data.profile.givenName);

    // What the search and the sidebar draw on.
    const onPage = $derived({
        work: data.selectedWork,
        experience: data.experience,
        projects: data.projects,
        skillGroups: data.skillSummary.groups,
        posts: data.blog.posts,
        postsOnPage: LATEST_POSTS,
    });
    let board = $state<Board>();
    let zoomedOut = $state(false);
    const readingLabel = $derived(zoomedOut ? undefined : layers.find((s) => s.id === reading)?.label);
    // The card under the pointer there.
    let over = $state<string | null>(null);
    const overCard = $derived(over ? preview(over, onPage) : null);
    // From the keyboard: to a section, on the page or flying in from the canvas.
    async function goTo(id: string) {
        const el = document.getElementById(id);
        if (!el) return;
        if (zoomedOut) await board?.flyTo(id);
        else el.scrollIntoView();
        // Tab carries on from there.
        el.tabIndex = -1;
        el.focus({ preventScroll: true });
    }
    let commands = $state.raw<Command[]>([]);
    onMount(() => {
        const canvas = () => board?.toggle();
        commands = [
            { id: "canvas", label: "Page or canvas view", words: "board zoom map", icon: "canvas", keys: "C", quiet: !matchMedia(CANVAS_ROOM).matches, run: canvas },
            ...sectionCommands(layers, goTo),
            helpCommand(() => (keys.help = true)),
        ];
        return provide({ search: data.site.features.agent ? () => agentCursor?.toggle() : undefined, canvas, section: goTo });
    });
    // From the board, a section's link flies there.
    function onPanelClick(e: MouseEvent) {
        const id = (e.target as Element).closest?.('a[href^="#"]')?.getAttribute("href")?.slice(1);
        if (!zoomedOut || !id) return;
        e.preventDefault();
        void (id === "top" ? board?.back() : board?.flyTo(id));
    }

    const canonicalUrl = $derived(`${data.site.url}/`);
    const socialImageUrl = $derived(`${data.site.url}${data.site.image.path}`);
    const profileImageUrl = $derived(
        `${data.site.url}${data.site.profileImage.path}`,
    );
    const sameAsLinks = $derived(
        data.profile.links
            .filter((link) => link.href.startsWith("http"))
            .map((link) => link.href),
    );
    const allSkills = $derived([
        ...data.skillSummary.primary,
        ...data.skillSummary.secondary,
    ]);
    const latestProjectDate = $derived(
        data.projects
            .map((project) => project.updated)
            .filter((updated) => updated && /^\d{4}-\d{2}-\d{2}$/.test(updated))
            .sort()
            .at(-1) ?? data.site.modifiedDate,
    );
    const dateModified = $derived(
        latestProjectDate > data.site.modifiedDate
            ? latestProjectDate
            : data.site.modifiedDate,
    );
    const projectSchemaItems = $derived(
        data.projects.map((project, index) => ({
            "@type": "ListItem",
            position: index + 1,
            item: {
                "@type": project.href.includes("github.com")
                    ? "SoftwareSourceCode"
                    : "SoftwareApplication",
                name: project.name,
                description: project.description,
                url: project.href,
                ...(project.language && { programmingLanguage: project.language }),
                keywords: project.topics,
                ...(project.image
                    ? {
                          image: {
                              "@type": "ImageObject",
                              url: `${data.site.url}${project.image.src}`,
                              width: project.image.width,
                              height: project.image.height,
                              caption: project.image.alt,
                          },
                      }
                    : {}),
                ...(project.href.includes("github.com")
                    ? { codeRepository: project.href }
                    : { applicationCategory: "DeveloperApplication" }),
                author: {
                    "@id": `${canonicalUrl}#person`,
                },
            },
        })),
    );
    const jsonLd = $derived({
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "Person",
                "@id": `${canonicalUrl}#person`,
                name: data.profile.name,
                givenName: data.profile.givenName,
                familyName: data.profile.familyName,
                url: canonicalUrl,
                image: {
                    "@type": "ImageObject",
                    "@id": `${canonicalUrl}#profile-image`,
                    url: profileImageUrl,
                    width: data.site.profileImage.width,
                    height: data.site.profileImage.height,
                    caption: data.site.profileImage.alt,
                },
                jobTitle: data.profile.role,
                email: data.profile.email,
                description: data.site.shortDescription,
                knowsAbout: allSkills,
                sameAs: sameAsLinks,
                knowsLanguage: ["en"],
                hasOccupation: {
                    "@type": "Occupation",
                    name: data.profile.role,
                    skills: allSkills.join(", "),
                    occupationLocation: {
                        "@type": "Country",
                        name: "India",
                    },
                },
                worksFor: {
                    "@type": "Organization",
                    name: data.profile.company,
                },
            },
            {
                "@type": "WebSite",
                "@id": `${canonicalUrl}#website`,
                name: data.site.name,
                url: canonicalUrl,
                inLanguage: data.site.language,
                description: data.site.description,
                image: socialImageUrl,
                publisher: {
                    "@id": `${canonicalUrl}#person`,
                },
            },
            {
                "@type": ["WebPage", "ProfilePage"],
                "@id": `${canonicalUrl}#profile-page`,
                name: data.site.title,
                url: canonicalUrl,
                inLanguage: data.site.language,
                description: data.site.description,
                datePublished: data.site.publishedDate,
                dateModified,
                isPartOf: {
                    "@id": `${canonicalUrl}#website`,
                },
                primaryImageOfPage: {
                    "@type": "ImageObject",
                    url: socialImageUrl,
                    width: data.site.image.width,
                    height: data.site.image.height,
                    caption: data.site.image.alt,
                },
                mainEntity: {
                    "@id": `${canonicalUrl}#person`,
                },
                breadcrumb: {
                    "@id": `${canonicalUrl}#breadcrumb`,
                },
            },
            {
                "@type": "BreadcrumbList",
                "@id": `${canonicalUrl}#breadcrumb`,
                itemListElement: [
                    {
                        "@type": "ListItem",
                        position: 1,
                        name: data.profile.name,
                        item: canonicalUrl,
                    },
                ],
            },
            {
                "@type": "ItemList",
                "@id": `${canonicalUrl}#selected-projects`,
                name: `Selected projects by ${data.profile.name}`,
                itemListElement: projectSchemaItems,
            },
        ],
    });
    const jsonLdScript = $derived(
        `<script type="application/ld+json">${JSON.stringify(jsonLd).replaceAll(
            "<",
            "\\u003c",
        )}</` + "script>",
    );
</script>

<svelte:head>
    <title>{data.site.title}</title>
    <meta name="description" content={data.site.description} />
    <meta name="author" content={data.profile.name} />
    <meta name="keywords" content={data.site.keywords.join(", ")} />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <meta name="googlebot" content="index, follow, max-image-preview:large" />
    <meta name="referrer" content="strict-origin-when-cross-origin" />
    <meta name="application-name" content={data.site.name} />
    <meta name="apple-mobile-web-app-title" content={data.site.name} />
    <meta name="format-detection" content="telephone=no" />
    <link rel="canonical" href={canonicalUrl} />
    <link rel="manifest" href="/site.webmanifest" />
    {#if data.blog.enabled}
        <link
            rel="alternate"
            type="application/rss+xml"
            title={`${data.site.name} blog`}
            href="/rss.xml"
        />
    {/if}
    <link rel="me" href={`mailto:${data.profile.email}`} />
    {#each data.profile.links.filter( (link) => link.href.startsWith("http") ) as link}
        <link rel="me" href={link.href} />
    {/each}
    <meta property="og:title" content={data.site.title} />
    <meta property="og:description" content={data.site.description} />
    <meta property="og:type" content="website" />
    <meta property="og:url" content={canonicalUrl} />
    <meta property="og:site_name" content={data.site.name} />
    <meta property="og:locale" content={data.site.locale} />
    <meta property="og:updated_time" content={dateModified} />
    <meta property="og:image" content={socialImageUrl} />
    <meta property="og:image:secure_url" content={socialImageUrl} />
    <meta property="og:image:type" content={data.site.image.type} />
    <meta property="og:image:width" content={String(data.site.image.width)} />
    <meta property="og:image:height" content={String(data.site.image.height)} />
    <meta property="og:image:alt" content={data.site.image.alt} />
    <meta name="twitter:card" content="summary_large_image" />
    {#if data.site.twitterHandle}
    <meta name="twitter:site" content={data.site.twitterHandle} />
    <meta name="twitter:creator" content={data.site.twitterHandle} />
    {/if}
    <meta name="twitter:title" content={data.site.title} />
    <meta name="twitter:description" content={data.site.description} />
    <meta name="twitter:image" content={socialImageUrl} />
    <meta name="twitter:image:alt" content={data.site.image.alt} />
    <meta name="twitter:image:width" content={String(data.site.image.width)} />
    <meta name="twitter:image:height" content={String(data.site.image.height)} />
    <meta name="theme-color" media="(prefers-color-scheme: dark)" content={data.site.themeColor} />
    <meta name="theme-color" media="(prefers-color-scheme: light)" content="#ffffff" />
    <meta name="color-scheme" content="light dark" />
    {@html jsonLdScript}
    {#if data.site.analyticsToken}
        <script
            defer
            src="https://static.cloudflareinsights.com/beacon.min.js"
            data-cf-beacon={JSON.stringify({ token: data.site.analyticsToken })}
        ></script>
    {/if}
</svelte:head>

<svelte:window onclickcapture={onPanelClick} />

{#snippet view()}
    <CanvasButton open={zoomedOut} onToggle={() => board?.toggle()} onNear={() => board?.prepare()} />
{/snippet}

<!-- The sidebar is a properties panel and the content column a canvas of named frames;
     hovering a card draws the same outline the agent uses when it selects something. -->
<div class="home min-h-screen bg-page text-ink-17">
    <header
        class="sticky top-0 z-40 border-b border-ink-9 bg-page/88 backdrop-blur-xl lg:hidden"
        data-page-bar
    >
        <div
            class="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-1 px-4"
        >
            <div class="min-w-0 whitespace-nowrap leading-tight tracking-tight">
                <a class={`block font-semibold ${readingLabel ? "text-xs! text-ink-13!" : ""}`} href="#top">{data.profile.name}</a>
                {#if readingLabel}<span class="reading block truncate text-sm font-semibold">{readingLabel}</span>{/if}
            </div>
            <div class="flex items-center gap-1 min-[360px]:gap-2.5">
                <CanvasButton icon open={zoomedOut} onToggle={() => board?.toggle()} onNear={() => board?.prepare()} />
                <ThemeMenu />
                {#if data.site.features.agent}
                    <AgentLaunch label="Ask" rest="the agent" onOpen={() => agentCursor?.open()} />
                {/if}
                {#if headerAskAi}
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

    <main
        id="top"
        class="grid min-h-screen lg:grid-cols-[minmax(22rem,30vw)_minmax(0,1fr)]"
    >
        <PropertiesPanel
            profile={data.profile}
            focus={!intro}
            experienceText={data.experienceText}
            onAskAi={headerAskAi}
            hasBlog={data.blog.enabled}
            {openToWorkText}
            {layers}
            preview={overCard}
            bind:reading
            {view}
        />

        <section class="canvas min-w-0">
            <div class="board-dots" aria-hidden="true"><div></div></div>
            {#if data.site.features.agent}
                <!-- On wide screens the agent's search field stays at the top of the canvas,
                     level with the panel's own header. -->
                <div class="sticky top-0 z-35 hidden border-b border-ink-9 bg-page/88 backdrop-blur-xl lg:block" data-page-bar>
                    <div class="mx-auto flex h-16 max-w-5xl items-center px-10 xl:px-14 short:h-12">
                        <AgentLaunch
                            field
                            label={agent.placeholder.replaceAll("{name}", data.profile.givenName)}
                            onOpen={() => agentCursor?.open()}
                        />
                    </div>
                </div>
            {/if}
            <div
                class={`mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-10 lg:pb-10 xl:px-14 ${data.site.features.agent ? "lg:pt-0" : "lg:pt-10"}`}
            >
                {#if intro}<Intro lead={linked(named(intro.lead), onPage)} more={intro.more ? linked(named(intro.more), onPage) : []} />{/if}
                <SelectedWorkSection work={data.selectedWork} />
                <ExperienceSection experience={data.experience} />
                <ProjectsSection projects={data.projects} />
                <SkillsSection skills={data.skillSummary} />

                {#if data.blog.enabled}
                    <BlogSection posts={data.blog.posts} />
                {/if}
                <div data-off-board>
                <Landing email={data.profile.email} />
                </div>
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
            givenName={data.profile.givenName}
            onBack={data.site.features.agent ? () => agentCursor?.open() : undefined}
        />
    {/if}

    <Board bind:this={board} bind:out={zoomedOut} bind:over sections={layers} onLeavePage={() => agentCursor?.rest()} />

    {#each marks as m (m.id)}
        <Highlight target={`#${m.id} h2`} phrase={m.phrase} />
    {/each}
    {#each notes as note (note.id)}
        <MarginNote section={note.id} text={note.text} arrow={note.id === "experience"} />
    {/each}
    {#if data.site.features.agent}
        <AgentCursor
            bind:this={agentCursor}
            {commands}
            content={agent}
            page={onPage}
            approach={(el) => (zoomedOut ? board?.flyToElement(el) : undefined)}
            name={data.profile.givenName}
            {openToWorkText}
            onAskAi={openAskAi}
        />
    {/if}
</div>

<style>
    /* The canvas: a quiet dot grid behind the content column only. Cards keep their own
       surface, so they sit on it like objects. */
    .canvas {
        background-image: radial-gradient(circle at 1px 1px, var(--dot) 1px, transparent 1.4px);
        background-size: 22px 22px;
    }

    /* Hover draws the agent's selection outline, so the reader and the agent point at
       things the same way. */
    .canvas :global(:is(a, article).rounded-lg),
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
        border-radius: var(--radius-lg);
    }
    .canvas :global(:is(a, article).rounded-lg:hover),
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

    @media (prefers-reduced-motion: reduce) {
        .canvas :global(*) {
            transition: none !important;
        }
    }
</style>
