// Shared by the canvas prototype: what is selected, what the reader is inspecting, and who
// made the selection. The agent writes here too, so the properties panel follows it.
export const canvas = $state<{
    selected: Element | null;
    by: "you" | "agent";
    hovered: Element | null;
    inspect: boolean;
}>({ selected: null, by: "you", hovered: null, inspect: false });
