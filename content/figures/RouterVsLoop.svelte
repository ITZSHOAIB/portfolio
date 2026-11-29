<script lang="ts">
  import { onMount } from "svelte";
  import KitchenScene from "./parts/KitchenScene.svelte";
  import { kitchen, SPOT, stepThrough, type Actor, type Frame, type Stepper } from "./parts/kitchen";

  let { paused = false, stepper = { step: 0, total: 0 } }: { paused?: boolean; stepper?: Stepper } = $props();

  // The same order three times: a steak and a salad, like a message with two intents.
  const at = ([x, y]: readonly number[]) => ({ x, y });
  const hiddenAt = (food: Actor["food"], [x, y]: readonly number[]): Actor => ({ kind: "plate", food, x, y, hidden: true });
  const ticket: Actor = { kind: "ticket", x: SPOT.ticketAtTable[0], y: SPOT.ticketAtTable[1], hidden: true };
  const order = { x: 48, y: 104, text: "steak + salad" };
  const front = (text: string) => ({ x: 165, y: 62, text });
  const you = (text: string, tone?: "bad" | "good") => ({ x: 48, y: 104, text, tone });

  // On the rail, one ticket per dish hangs under the heat lamp.
  const RAIL = [[140, 76], [190, 76]] as const;

  const acts: { name: string; tab: string; note: { text: string; tone?: "bad" }; legend: [string, string][]; cast: Record<string, Actor>; frames: Frame[] }[] = [
    {
      name: "The waiter",
      tab: "Waiter",
      note: { text: "1 guess · no way back", tone: "bad" },
      legend: [["waiter", "router"], ["2 dishes", "2 intents"]],
      cast: { ...kitchen({ look: "waiter", label: "waiter" }), ticket, steak: hiddenAt("steak", SPOT.station.grill) },
      frames: [
        { say: "You order two dishes: a steak and a salad.", set: { ticket: { hidden: false } }, bubbles: [order] },
        { say: "The waiter picks one station and sends the whole ticket to the grill.", set: { ticket: { x: 250, y: 30 }, front: { tone: "lit" }, grill: { tone: "lit" } }, bubbles: [front("grill order!")] },
        { say: "The grill cooks the steak.", set: { ticket: { hidden: true }, steak: { hidden: false } } },
        { say: "It goes straight to your table. The waiter never checks back.", set: { steak: at(SPOT.table[0]) } },
        { say: "✗ The salad never comes. One guess, made before any cooking.", tone: "bad", set: { salad: { tone: "bad" } }, bubbles: [you("my salad?", "bad")] },
      ],
    },
    {
      name: "The ticket rail",
      tab: "Ticket rail",
      note: { text: "every ticket runs · nobody checks", tone: "bad" },
      legend: [["ticket rail", "job queue"], ["1 ticket", "1 job"]],
      cast: {
        ...kitchen({ look: "waiter", label: "ticket rail" }),
        first: { kind: "tag", text: "grill", x: RAIL[0][0], y: RAIL[0][1], hidden: true },
        second: { kind: "tag", text: "salad", x: RAIL[1][0], y: RAIL[1][1], hidden: true },
        burnt: hiddenAt("burnt", SPOT.station.grill),
        side: hiddenAt("salad", SPOT.station.salad),
      },
      frames: [
        { say: "Same order. This time each dish gets its own ticket, pinned on a rail.", set: { first: { hidden: false }, second: { hidden: false } }, bubbles: [order] },
        { say: "The rail sends the first ticket to the grill.", set: { first: { x: 236, y: 30 }, grill: { tone: "lit" } } },
        { say: "✗ The steak burns, and the grill calls it done.", tone: "bad", set: { first: { hidden: true }, burnt: { hidden: false }, grill: { tone: "bad" } }, bubbles: [{ x: 290, y: 4, text: "done!" }] },
        { say: "It comes back to the rail. Nobody looks at it.", set: { burnt: at(SPOT.pass[0]) } },
        { say: "Out it goes, and the rail sends the next ticket.", set: { burnt: at(SPOT.table[0]), second: { x: 236, y: 84 }, salad: { tone: "lit" } } },
        { say: "The salad station makes the salad.", set: { second: { hidden: true }, side: { hidden: false } } },
        { say: "✗ Both dishes arrive, and the steak is burnt. Every job ran; no result was checked.", tone: "bad", set: { side: at(SPOT.table[1]), burnt: { tone: "bad" } }, bubbles: [you("it's burnt!", "bad")] },
      ],
    },
    {
      name: "The head chef",
      tab: "Head chef",
      note: { text: "every plate comes back" },
      legend: [["head chef", "main agent"], ["the pass", "the loop"]],
      cast: {
        ...kitchen({ look: "chef", label: "head chef" }),
        ticket,
        burnt: hiddenAt("burnt", SPOT.station.grill),
        steak: hiddenAt("steak", SPOT.station.grill),
        side: hiddenAt("salad", SPOT.station.salad),
      },
      frames: [
        { say: "Same order. The head chef reads the whole ticket at the pass.", set: { ticket: { ...at(SPOT.ticketAtPass), hidden: false }, front: { tone: "lit" } }, bubbles: [order] },
        { say: "The chef calls the grill for the steak.", set: { grill: { tone: "lit" }, burnt: { hidden: false } }, bubbles: [front("grill: steak!")] },
        { say: "✗ It comes back burnt. The chef sees it at the pass, before you do.", tone: "bad", set: { burnt: { ...at(SPOT.pass[0]), tone: "bad" } } },
        { say: "So the chef sends it back, and the grill fires a new one.", set: { burnt: { hidden: true }, grill: { tone: "lit" }, steak: { hidden: false } }, bubbles: [front("re-fire it!")] },
        { say: "The new steak comes back right. Then the chef calls the salad.", set: { steak: at(SPOT.pass[0]), salad: { tone: "lit" }, side: { hidden: false } }, bubbles: [front("salad: one!")] },
        { say: "The salad comes back to the pass too.", set: { side: at(SPOT.pass[1]) } },
        { say: "✓ Both plates go out, and both are right. Every result came back to the chef.", tone: "good", set: { steak: at(SPOT.table[0]), side: at(SPOT.table[1]), ticket: { hidden: true } }, bubbles: [you("all here", "good")] },
      ],
    },
  ];

  // One step counter runs through the three acts in turn.
  const starts = acts.map((_, i) => acts.slice(0, i).reduce((n, a) => n + a.frames.length, 0));
  const TOTAL = acts.reduce((n, a) => n + a.frames.length, 0);
  const current = $derived(starts.findLastIndex((start) => stepper.step >= start));

  let still = $state(false);
  let root: HTMLDivElement;

  onMount(() => {
    const stop = stepThrough(root, stepper, TOTAL, 1700, () => paused, 1);
    still = !stop;
    return stop ?? undefined;
  });
</script>

<div class="rvl" bind:this={root}>
  {#if still}
    <div class="rvl-stack">
      {#each acts as a, i}
        <KitchenScene title={`${i + 1} · ${a.name}`} note={a.note} cast={a.cast} frames={a.frames} step={0} still legend={a.legend} />
      {/each}
    </div>
  {:else}
    {@const a = acts[current]}
    <ol class="rvl-tabs">
      {#each acts as tab, i}
        <li class:on={i === current}>{tab.tab}</li>
      {/each}
    </ol>
    {#key current}
      <KitchenScene
        title={`${current + 1} · ${a.name}`}
        note={a.note}
        cast={a.cast}
        frames={a.frames}
        step={stepper.step - starts[current]}
        {still}
        legend={a.legend}
      />
    {/key}
  {/if}
</div>

<style>
  /* One scene at a time, so keep it near phone size instead of filling a wide column. */
  .rvl { max-width: 26rem; margin-inline: auto; }
  /* Tabs like the footer tabs on the blog covers: hairline cells, the current one filled. */
  .rvl-tabs {
    display: flex;
    margin: 0 0 0.75rem;
    padding: 0;
    list-style: none;
    border: 1px solid #232928;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.68rem;
  }
  .rvl-tabs li {
    flex: 1;
    margin: 0;
    padding: 0.4rem 0.3rem;
    text-align: center;
    color: #8b9693;
    transition: background-color 300ms, color 300ms;
  }
  .rvl-tabs li + li { border-left: 1px solid #232928; }
  .rvl-tabs li.on { background: #62bfa8; color: #04140f; }
  .rvl-stack { display: grid; gap: 1rem; }
  @media (prefers-reduced-motion: reduce) {
    .rvl-tabs li { transition: none; }
  }
</style>
