// Doodles draw in once they are actually on screen.

export function whenReady(el: Element, go: () => void) {
    const io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) {
            io.disconnect();
            go();
        }
    });
    io.observe(el);
    return () => io.disconnect();
}
