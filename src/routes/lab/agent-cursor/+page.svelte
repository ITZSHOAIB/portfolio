<script lang="ts">
    import AgentCursor from "$lib/components/AgentCursor.svelte";
    import Home from "../../+page.svelte";
    import type { PageData } from "../../$types";

    let { data }: { data: PageData } = $props();
</script>

<svelte:head>
    <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<Home {data} />
<AgentCursor
    openToWorkText={data.site.features.openToWork ? data.site.openToWorkText : undefined}
/>
