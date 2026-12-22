import type { Card } from "$lib/content/connections";

// The card the sidebar is describing. `picked` stays until changed; `over` is only while the
// pointer is on a card of the zoomed-out board. `pointed`: the agent picked it and is already
// drawing round it. Set in the browser only.
export const inspecting = $state<{ picked: Card | null; over: Card | null; pointed: boolean }>({ picked: null, over: null, pointed: false });
