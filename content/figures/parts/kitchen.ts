import { autoplay } from "$lib/utils/autoplay";

// A small scene engine for the kitchen figures. A figure lists its actors (people,
// stations, plates, tickets) and a list of frames. Each frame changes some actors and
// says one sentence; changes carry forward, except tone, which lasts one frame.

export type Tone = "lit" | "bad" | "good" | "dim";

export type Actor = {
  kind: "person" | "station" | "pass" | "table" | "ticket" | "plate" | "tag";
  x: number;
  y: number;
  label?: string;
  look?: "diner" | "chef" | "waiter" | "cook" | "hardhat";
  icon?: "grill" | "salad" | "pastry" | "bar" | "wiring" | "pipes" | "paint" | "chair";
  food?: "steak" | "salad" | "cake" | "burnt" | "nuts";
  text?: string;
  hidden?: boolean;
  tone?: Tone;
  // A tag that is shown and moved in one frame travels from where it was, instead of
  // fading in at its new spot.
  fly?: boolean;
  // A tag that carries a result back, drawn outlined instead of filled.
  reply?: "ok" | "bad";
};

// A speech bubble whose tail points at x/y.
export type Bubble = { x: number; y: number; text: string; tone?: "bad" | "good" };

export type Frame = {
  say: string;
  tone?: "bad" | "good";
  set?: Record<string, Partial<Actor>>;
  bubbles?: Bubble[];
};

export type Shot = {
  actors: Record<string, Actor & { appear: boolean }>;
  bubbles: Bubble[];
  say: string;
  tone?: "bad" | "good";
};

// Folds the frames into one complete picture per step.
export function play(cast: Record<string, Actor>, frames: Frame[]): Shot[] {
  const shots: Shot[] = [];
  let carried: Record<string, Actor> = structuredClone(cast);
  for (const frame of frames) {
    const before = carried;
    carried = Object.fromEntries(
      Object.entries(before).map(([id, actor]) => {
        const { tone: _, ...change } = frame.set?.[id] ?? {};
        return [id, { ...actor, ...change }];
      }),
    );
    const actors = Object.fromEntries(
      Object.entries(carried).map(([id, actor]) => [
        id,
        {
          ...actor,
          tone: frame.set?.[id]?.tone ?? cast[id].tone,
          // Something that was hidden fades in where it is, instead of flying there.
          appear: !!before[id].hidden && !actor.hidden && !actor.fly,
        },
      ]),
    );
    shots.push({ actors, bubbles: frame.bubbles ?? [], say: frame.say, tone: frame.tone });
  }
  return shots;
}

// Shared by the figures and the frame around them: autoplay advances `step`, and the
// Back and Next buttons set it directly.
export type Stepper = { step: number; total: number };

// Plays a figure's steps in a loop while it's on screen, holding the last one for `hold`
// extra ticks. Returns null under reduced motion, like autoplay, and the figure then shows
// its still version. Back and Next change stepper.step directly; playing resumes from there.
export function stepThrough(node: Element, stepper: Stepper, total: number, everyMs: number, isPaused: () => boolean, hold = 2) {
  stepper.total = total;
  let t = stepper.step;
  return autoplay(
    node,
    everyMs,
    () => {
      if (stepper.step !== Math.min(t, total - 1)) t = stepper.step;
      t = (t + 1) % (total + hold);
      stepper.step = Math.min(t, total - 1);
    },
    isPaused,
  );
}

// The standard kitchen, 340 by 210: your table on the left, the pass in the middle with
// whoever runs it, three stations stacked on the right. Spots are where plates can sit.
export const SPOT = {
  table: [[32, 142], [64, 142]],
  pass: [[146, 138], [184, 138]],
  station: { grill: [290, 20], salad: [290, 74], pastry: [290, 128] },
  ticketAtTable: [86, 124],
  ticketAtPass: [126, 112],
} as const;

export function kitchen(front: { look: "chef" | "waiter"; label: string }): Record<string, Actor> {
  return {
    diner: { kind: "person", look: "diner", x: 48, y: 138 },
    table: { kind: "table", x: 48, y: 152, label: "you" },
    front: { kind: "person", look: front.look, x: 165, y: 128 },
    pass: { kind: "pass", x: 165, y: 162, label: front.label },
    grill: { kind: "station", icon: "grill", label: "grill", x: 290, y: 44 },
    salad: { kind: "station", icon: "salad", label: "salad", x: 290, y: 98 },
    pastry: { kind: "station", icon: "pastry", label: "pastry", x: 290, y: 152 },
  };
}
