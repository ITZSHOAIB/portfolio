// The site's keyboard shortcuts: whether the single keys are on, and what the page being
// read can do with them. Shortcuts.svelte, in the layout, listens for the keys.

const STORE = "shortcuts";

export const keys = $state({
  /** Single keys can clash with a screen reader or voice control, so they can be turned
   * off. Ctrl or ⌘ + K always works. */
  on: true,
  help: false,
});

export function readKeys() {
  try {
    keys.on = localStorage.getItem(STORE) !== "off";
  } catch {
    // Storage blocked: they stay on for this visit.
  }
}
export function setKeys(on: boolean) {
  keys.on = on;
  try {
    if (on) localStorage.removeItem(STORE);
    else localStorage.setItem(STORE, "off");
  } catch {
    // As above.
  }
}

type Page = {
  search?: () => void;
  canvas?: () => void;
  section?: (id: string) => void;
};
let page: Page = {};
let anywhere: Page = {};

/** What this page does itself; call the result when leaving it. */
export function provide(own: Page) {
  page = own;
  return () => {
    // The next page may have come in before this one left.
    if (page === own) page = {};
  };
}
/** What happens on pages that don't say. */
export function fallBackTo(own: Page) {
  anywhere = own;
}
export const can = (what: keyof Page) => !!(page[what] ?? anywhere[what]);
export const search = () => (page.search ?? anywhere.search)?.();
export const canvas = () => (page.canvas ?? anywhere.canvas)?.();
export const section = (id: string) => (page.section ?? anywhere.section)?.(id);

export const isMac = () => /mac|iphone|ipad/i.test(navigator.platform);
