<script lang="ts">
    import { ArrowDownToLine, BookOpen, Eye, Mail, Sparkles } from "@lucide/svelte";
    import IconMark from "$lib/components/IconMark.svelte";
    import ThemeMenu from "$lib/components/ThemeMenu.svelte";
    import { socialIcons } from "$lib/icons/portfolioIcons";
    import type { Profile } from "$lib/types/portfolio";
    import { site } from "$content/site";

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
</script>

<aside
    class="border-b border-ink-9 bg-page lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto [scrollbar-color:var(--color-ink-9)_transparent] [scrollbar-width:thin] lg:border-b-0 lg:border-r"
>
    <div class="flex h-full flex-col justify-between">
        <div>
            <div
                class="hidden min-h-16 items-center justify-between border-b border-ink-9 px-8 lg:flex xl:px-12 short:min-h-12"
            >
                <a class="font-semibold tracking-tight" href="#top"
                    >{profile.domain}</a
                >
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

            <section
                class="px-4 py-12 sm:px-6 lg:px-8 lg:py-10 xl:px-12 xl:py-12 short:py-6"
                aria-labelledby="intro-title"
            >
                <h1
                    id="intro-title"
                    class="text-5xl font-semibold leading-[0.92] tracking-tight sm:text-6xl xl:text-7xl 2xl:text-8xl short:text-5xl"
                >
                    {profile.name}
                </h1>
                <div
                    class="mt-7 flex items-center gap-4 border-t border-ink-9 pt-7 short:mt-5 short:pt-5"
                >
                    <img
                        class="size-26 rounded-lg object-cover short:size-20"
                        src={site.profileImage.path}
                        alt={`Portrait of ${profile.name}`}
                    />
                    <div class="min-w-0">
                        <p
                            class="flex flex-wrap items-center gap-x-2 gap-y-1 text-base font-semibold tracking-tight text-ink-17"
                        >
                            <span>{profile.role}</span>
                            <span
                                class="rounded-md border border-ink-9 px-1.5 py-0.5 text-xs text-ink-15"
                            >
                                {experienceText} Years
                            </span>
                        </p>
                        <p class="mt-1 text-sm leading-6 text-ink-14">
                            {profile.company}
                        </p>
                        {#if profile.location}
                            <p class="mt-1 text-sm leading-6 text-ink-14">
                                {profile.location}
                            </p>
                        {/if}
                    </div>
                </div>

                {#if openToWorkText}
                    <p
                        class="mt-7 short:mt-5 inline-flex items-center gap-2 rounded-md border border-ink-9 bg-control px-3 py-2 text-sm font-medium text-ink-16"
                    >
                        <span
                            class="size-2 rounded-full bg-ok"
                            aria-hidden="true"
                        ></span>
                        {openToWorkText}
                    </p>
                {/if}

                <div
                    class="mt-4 flex flex-wrap gap-2 sm:gap-2.5 xl:gap-3"
                >
                    <a
                        class="inline-flex items-center gap-2 rounded-md bg-ink-17 px-3 py-2.5 text-sm! font-bold text-ink-0 transition hover:bg-ink-16"
                        href={`mailto:${profile.email}`}
                    >
                        <Mail class="size-4" />
                        Get in touch
                    </a>
                    <a
                        class="inline-flex items-center gap-2 rounded-md border border-ink-9 px-3 py-2.5 text-sm! font-bold text-ink-16 transition hover:border-ink-11 hover:bg-control"
                        href="/resume.pdf"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        <Eye class="size-4" />
                        Resume
                    </a>
                    <a
                        class="inline-flex items-center justify-center rounded-md border border-ink-9 px-3 py-2.5 text-ink-16 transition hover:border-ink-11 hover:bg-control"
                        href="/resume.pdf"
                        download
                        aria-label="Download resume"
                        title="Download resume"
                    >
                        <ArrowDownToLine class="size-4" />
                    </a>
                    {#if hasBlog}
                        <a
                            class="inline-flex items-center gap-2 rounded-md border border-ink-9 px-3 py-2.5 text-sm! font-bold text-ink-16 transition hover:border-ink-11 hover:bg-control"
                            href="/blog"
                        >
                            <BookOpen class="size-4" />
                            Blog
                        </a>
                    {/if}
                </div>

                <div class="mt-7 border-t border-ink-9 pt-7 short:mt-5 short:pt-5">
                    <p
                        class="text-xs font-bold uppercase tracking-[0.14em] text-ink-15"
                    >
                        Focus
                    </p>
                    <p
                        class="mt-3 text-lg font-semibold leading-7 tracking-tight text-ink-17 sm:text-xl"
                    >
                        {profile.focus}
                    </p>
                    <div class="mt-3 space-y-2 text-sm leading-6 text-ink-14">
                        <p>{profile.current}</p>
                        <p>{profile.previous}</p>
                    </div>
                </div>

                <div
                    class="mt-7 flex flex-wrap gap-2 border-t border-ink-9 pt-6 short:mt-5 short:pt-5"
                >
                    {#each profile.links as link}
                        <a
                            class="inline-flex size-10 items-center justify-center rounded-md border border-ink-9 bg-control transition hover:border-ink-11 hover:bg-control-hover"
                            href={link.href}
                            target={link.href.startsWith("http")
                                ? "_blank"
                                : undefined}
                            rel={link.href.startsWith("http")
                                ? "me noopener noreferrer"
                                : undefined}
                            aria-label={`${link.label}: ${link.username}`}
                            title={`${link.label}: ${link.username}`}
                        >
                            <IconMark
                                icon={socialIcons[link.label]}
                                label={link.label}
                                fallback={link.label === "LinkedIn"
                                    ? "in"
                                    : undefined}
                                fallbackColor={link.label === "LinkedIn"
                                    ? "#0A66C2"
                                    : undefined}
                                brandColor={link.label !== "LinkedIn"}
                                class="size-4"
                            />
                        </a>
                    {/each}
                </div>
            </section>
        </div>
    </div>
</aside>
