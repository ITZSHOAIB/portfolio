// Shared by the canvas prototype: what the agent has selected, so the properties panel
// can show it.
export const canvas = $state<{ selected: Element | null }>({ selected: null });
