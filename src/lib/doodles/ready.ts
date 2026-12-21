// Doodles draw in once the screen is ready: after the generated intro finishes (if it
// runs), and once the doodle is actually on screen.

export function whenReady(el: Element, go: () => void) {
    let stopped = false;
    let io: IntersectionObserver | undefined;
    const watch = () => {
        if (stopped) return;
        io = new IntersectionObserver((entries) => {
            if (entries.some((e) => e.isIntersecting)) {
                io?.disconnect();
                go();
            }
        });
        io.observe(el);
    };
    const onIntro = (e: Event) => {
        if ((e as CustomEvent<{ type: string }>).detail?.type !== "done") return;
        removeEventListener("agent-intro", onIntro);
        // Let the page settle into its final layout first.
        setTimeout(watch, 250);
    };
    if (document.documentElement.classList.contains("agent-streaming")) addEventListener("agent-intro", onIntro);
    else watch();
    return () => {
        stopped = true;
        io?.disconnect();
        removeEventListener("agent-intro", onIntro);
    };
}
