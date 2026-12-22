<script lang="ts">
    import Handwritten from "$lib/doodles/Handwritten.svelte";
    import type { Piece } from "$lib/content/intro";

    // Who this is, said by the person, before the work. Not a section: it has no heading or
    // number key, and the canvas leaves it out.
    let { lead, more = [] }: { lead: string; more?: Piece[] } = $props();

    // *These words* are handwritten: every second piece between the stars. Each has its own
    // size and angle, as if added by hand.
    const HANDS = [
        { scale: 1.75, tilt: -9 },
        { scale: 1.5, tilt: -6 },
        { scale: 1.6, tilt: 5 },
    ];
    const pieces = $derived(lead.split("*"));
    let wobble = $state(false);

    // The link being pointed at or focused, and where its peek goes: under the
    // text, so the other links stay in reach, and inside the column.
    const WIDTH = 336;
    let open = $state<{ i: number; x: number; y: number } | null>(null);
    let text = $state<HTMLElement>();
    // It opens under the pointer, then leans a little after it: the card, and its pictures more
    // the nearer they are. It never chases it, so it can be read and reached.
    const LEAN = 16;
    let from = 0;
    let lean = $state(0);
    let closing: ReturnType<typeof setTimeout> | undefined;
    const peek = $derived(open ? more[open.i]?.peek : undefined);

    function show(i: number, link: HTMLElement, pointer?: number) {
        clearTimeout(closing);
        if (!text || open?.i === i) return;
        const host = text.getBoundingClientRect();
        const at = link.getClientRects()[0];
        const room = text.parentElement!.clientWidth - WIDTH;
        const x = (pointer === undefined ? at.left - 12 : pointer - WIDTH / 2) - host.left;
        open = { i, x: Math.max(0, Math.min(x, room)), y: host.height };
        from = pointer ?? 0;
        lean = 0;
    }
    function follow(e: PointerEvent, i: number) {
        if (e.pointerType !== "mouse" || open?.i !== i || !from || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        // Eases towards its limit, however long the link is.
        lean = LEAN * Math.tanh((e.clientX - from) / 110);
    }
    // A moment to move from the link onto its peek.
    const leave = () => {
        clearTimeout(closing);
        closing = setTimeout(() => (open = null), 220);
    };
    function go(e: MouseEvent, piece: Piece) {
        open = null;
        const card = piece.card && document.querySelector<HTMLElement>(`[data-card="${CSS.escape(piece.card)}"]`);
        if (!card || e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        card.scrollIntoView({ block: "center" });
        card.querySelector<HTMLElement>("summary, a")?.focus({ preventScroll: true });
    }
</script>

<svelte:window onkeydown={(e) => e.key === "Escape" && (open = null)} />

<div class="intro border-b border-ink-9 pb-12 pt-10 lg:pb-14 short:pb-8 short:pt-6" data-off-board>
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <p class="lead" onpointerenter={(e) => (wobble = e.pointerType === "mouse")} onpointerleave={() => (wobble = false)}
        >{#each pieces as piece, i}{#if i % 2}<Handwritten text={piece} {...HANDS[((i - 1) / 2) % HANDS.length]} boil={wobble} />{:else}{piece}{/if}{/each}</p
    >
    {#if more.length}
        <div class="about">
            <p class="more" bind:this={text}
                >{#each more as piece, i}{#if piece.href}<a
                            href={piece.href}
                            onpointerenter={(e) => e.pointerType === "mouse" && show(i, e.currentTarget, e.clientX)}
                            onpointermove={(e) => follow(e, i)}
                            onpointerleave={leave}
                            onfocus={(e) => e.currentTarget.matches(":focus-visible") && show(i, e.currentTarget)}
                            onblur={leave}
                            onclick={(e) => go(e, piece)}>{piece.text}</a
                        >{:else}{piece.text}{/if}{/each}</p
            >
            {#if open && peek}
                {#key open.i}
                    <!-- What the link leads to, already on the page: a picture of it for the eye only. -->
                    <!-- svelte-ignore a11y_no_static_element_interactions -->
                    <div class="peek" aria-hidden="true" style:left={`${open.x}px`} style:top={`${open.y}px`} style:width={`${WIDTH}px`} style:--lean={`${lean.toFixed(1)}px`} onpointerenter={() => clearTimeout(closing)} onpointerleave={leave}>
                        <div class="card">
                        {#if peek.pictures.length}
                            <div class="fan">
                                {#each peek.pictures as src, n (src)}<img {src} alt="" style:--n={n - (peek.pictures.length - 1) / 2} style:--near={n} />{/each}
                            </div>
                        {/if}
                        <p class="slip">{peek.title}</p>
                        {#if peek.text}<p class="about-it">{peek.text}</p>{/if}
                        </div>
                    </div>
                {/key}
            {/if}
        </div>
    {/if}
</div>

<style>
    .lead {
        color: var(--color-ink-17);
        font-size: clamp(2.125rem, 1.35rem + 2.4vw, 3.5rem);
        font-weight: 600;
        line-height: 1.5;
        letter-spacing: -0.035em;
        text-wrap: balance;
    }
    .about {
        position: relative;
        margin-top: 1.25rem;
    }
    .more {
        max-width: 38rem;
        color: var(--color-ink-14);
        font-size: 1rem;
        line-height: 1.75;
        text-wrap: pretty;
    }
    .more a {
        color: var(--color-ink-17);
        text-decoration: underline;
        text-decoration-color: var(--accent-ink);
        text-decoration-thickness: 1.5px;
        text-underline-offset: 5px;
    }
    .more a:focus-visible {
        border-radius: 0.2rem;
        outline: 2px solid var(--accent-ink);
        outline-offset: 3px;
    }

    .peek {
        position: absolute;
        z-index: 20;
        padding-top: 0.75rem;
        translate: var(--lean) 0;
        transition: translate 420ms cubic-bezier(0.2, 0.8, 0.3, 1);
    }
    .fan {
        position: relative;
        z-index: 1;
        display: grid;
        place-items: center;
        height: 8.5rem;
        margin-top: -1.1rem;
        margin-bottom: 0.35rem;
    }
    .fan img {
        grid-area: 1 / 1;
        width: 9.5rem;
        height: 6.35rem;
        border: 1px solid var(--color-ink-10);
        border-radius: 0.6rem;
        object-fit: cover;
        object-position: top;
        background: var(--color-surface);
        box-shadow: 0 14px 28px -10px rgb(0 0 0 / 0.55);
        transform: translate(calc(var(--n) * 4.6rem), calc(var(--n) * var(--n) * 0.5rem)) rotate(calc(var(--n) * 8deg));
        translate: calc(var(--lean) * var(--near) * 0.3) 0;
        transition: translate 520ms cubic-bezier(0.2, 0.8, 0.3, 1);
        animation: fan 320ms cubic-bezier(0.2, 1.2, 0.35, 1) backwards;
    }
    @keyframes fan {
        from {
            opacity: 0;
            transform: translateY(1rem) scale(0.86);
        }
    }
    .card {
        padding: 0.7rem 0.9rem 0.75rem;
        border: 1px solid var(--color-ink-10);
        border-radius: 0.75rem;
        background: var(--color-surface);
        box-shadow: 0 22px 44px -16px rgb(0 0 0 / 0.55);
        animation: slip 180ms ease-out backwards;
    }
    .slip {
        color: var(--color-ink-17);
        font-size: 0.8125rem;
        font-weight: 550;
        line-height: 1.45;
    }
    .about-it {
        margin-top: 0.25rem;
        color: var(--color-ink-14);
        font-size: 0.8125rem;
        line-height: 1.5;
    }
    @keyframes slip {
        from {
            opacity: 0;
            translate: 0 6px;
        }
    }
    @media (prefers-reduced-motion: reduce) {
        .fan img,
        .card {
            animation: none;
        }
    }
    /* Short laptop screens: the work still starts on the first one. */
    @media (min-width: 1024px) and (max-height: 860px) {
        .lead {
            font-size: 2.5rem;
        }
        .about {
            margin-top: 1.1rem;
        }
    }
</style>
