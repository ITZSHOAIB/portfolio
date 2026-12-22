<script lang="ts">
    import { goto } from "$app/navigation";
    import { page } from "$app/state";
    import { agent } from "$content/agent";
    import { experience } from "$content/experience";
    import { githubProjects } from "$content/github-projects";
    import { profile } from "$content/profile";
    import { selectedWork } from "$content/selected-work";
    import { site } from "$content/site";
    import { skillGroups } from "$content/skills";
    import AskAiDialog from "$lib/components/AskAiDialog.svelte";
    import CommandBar from "$lib/components/CommandBar.svelte";
    import { fill, helpCommand, leave, linkCommands, questionCommands, sectionCommands, type Errand } from "$lib/agent/commands";
    import { createFinder, passagesOf } from "$lib/agent/find";
    import { blogPosts } from "$lib/content/blog";
    import { keys, section } from "$lib/shortcuts.svelte";

    // The home page's search on every other page. A post opens where it is; anything else is
    // on the home page, so it goes there and the agent points it out. Loaded when first used.
    let { sections }: { sections: { id: string; label: string }[] } = $props();

    let bar = $state<CommandBar>();
    let askAi = $state<AskAiDialog>();
    export function open(typed: string) {
        bar?.open(typed);
    }
    export function toggle() {
        bar?.toggle();
    }

    const name = profile.givenName;
    // A reader among the posts is most likely after another one, so those come first there.
    const amongPosts = $derived(/^\/(blog|tags)(\/|$)/.test(page.url.pathname));
    const finder = $derived(
        createFinder(
            passagesOf({
                work: selectedWork,
                experience,
                projects: githubProjects,
                skillGroups,
                posts: site.features.blog ? blogPosts : [],
                postsOnPage: 0,
            }),
            { aliases: agent.aliases, ignore: [name], weight: amongPosts ? { post: 2 } : undefined },
        ),
    );
    const show = (errand: Errand) => {
        leave(errand);
        void goto("/");
    };
    const onAskAi = site.features.askAi ? (text?: string) => askAi?.open(text) : undefined;
</script>

<CommandBar
    bind:this={bar}
    where="this site"
    placeholder={amongPosts ? "Search posts and work" : fill(agent.placeholder, name)}
    {finder}
    questions={questionCommands(agent, name, (_, question) => show({ question }))}
    actions={[
        ...linkCommands(name, onAskAi && (() => onAskAi())),
        ...sectionCommands(sections, section),
        helpCommand(() => (keys.help = true)),
    ]}
    onHit={(hits, index, asked) => {
        const { target } = hits[index].passage;
        if (target.kind === "post") void goto(`/blog/${target.slug}`);
        else show({ hits, index, asked });
    }}
    onAsk={onAskAi}
/>
{#if site.features.askAi}
    <AskAiDialog
        bind:this={askAi}
        siteUrl={site.url}
        name={profile.name}
        handle={site.handle}
        mcp={site.features.mcp}
        givenName={name}
        onBack={() => bar?.open()}
    />
{/if}
