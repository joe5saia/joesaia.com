// Symmetry Breaker's physics: one scalar field, drawn as a ball, rolling in a
// potential V(phi). Each stage is a different field with the same rule: bring
// the field to rest at the flag. Nothing here touches the DOM, so tests can
// play a stage by calling step() in a loop.

export interface FieldState {
  /** The field's value: the ball's horizontal position. */
  phi: number;
  velocity: number;
  /** Seconds played in this attempt. */
  time: number;
  /** Higgs and Goldstone: the side the flag appears on. */
  target: -1 | 1;
  /** Inflaton: e-folds of expansion so far. */
  eFolds: number;
  /** Inflaton: the field has left the plateau. It can swing back past the exit. */
  inflationOver: boolean;
  /** Seconds the field has rested at the flag without a break. */
  held: number;
  /** Flags raised in this attempt. */
  raised: number;
}

/**
 * What a step did: raised a flag with more to come, cleared the stage by
 * raising its last flag, or failed the attempt.
 */
export type Outcome =
  | { result: "flag" }
  | { result: "clear" }
  | { result: "fail"; message: string };

/**
 * The stage's readout: a bar filled to `level` (0 to 1). `target` is the part
 * of the bar to stop in.
 */
export interface Gauge {
  label: string;
  level: number;
  target?: readonly [from: number, to: number];
}

/** Seconds the field must rest at a flag to raise it. */
export const HOLD = 0.4;

export interface Stage {
  name: string;
  /** One line shown while the stage is played. */
  hint: string;
  /** The physics the player just did, shown once the stage is cleared. */
  fact(state: FieldState): string;
  /** The range of phi on screen. The field stops at either end. */
  min: number;
  max: number;
  /** phi is an angle: the field leaves one end and enters at the other. */
  periodic?: boolean;
  /** The range of V on screen. */
  floor: number;
  ceiling: number;
  start: number;
  friction: number;
  /** The force of the player's push. */
  push: number;
  /** A value of phi drawn as a dashed line. */
  marker?: number;
  /** Space is expanding exponentially: the stars fly apart. */
  inflating?(state: FieldState): boolean;
  /** Flags to raise, one after another. Default: one. */
  flags?: number;
  potential(phi: number, state: FieldState): number;
  slope(phi: number, state: FieldState): number;
  /** Strength of the random kicks on the field. */
  noise(state: FieldState): number;
  /** Where the flag stands, once there is one. */
  goal(state: FieldState): number | undefined;
  gauge(state: FieldState): Gauge;
  /** The field is at rest at the flag. Held for HOLD seconds, it raises it. */
  settled(state: FieldState): boolean;
  /**
   * Called after each step, to advance the stage's own clocks. Returns why the
   * attempt failed, once it has.
   */
  check?(state: FieldState, dt: number): string | undefined;
}

const energy = (stage: Stage, state: FieldState) =>
  stage.potential(state.phi, state) + 0.5 * state.velocity ** 2;

// Higgs: V = m²(T) phi² + phi⁴. The mass term is positive while the universe is
// hot (one well at zero) and negative once it cools (a hill at zero, two vacua).
// The flag appears as the hill does: nobody knows the vacuum before then.
const COOLING_SECONDS = 3;
const CRITICAL_TEMPERATURE = 1.6 / 2.8;
const HIGGS_VACUUM = Math.sqrt(0.8);
const temperature = (state: FieldState) =>
  Math.max(0, 1 - state.time / COOLING_SECONDS);
const higgsMass = (state: FieldState) => -1.6 + 2.8 * temperature(state);
const higgs: Stage = {
  name: "Higgs",
  hint: "The universe is cooling. Its neighbors are about to choose a vacuum.",
  fact: () =>
    "Symmetry broken. The field has a vacuum expectation value v, and the W and Z bosons get masses proportional to it.",
  min: -1.7,
  max: 1.7,
  floor: -0.8,
  ceiling: 1.9,
  start: 0,
  friction: 1.2,
  // More than the cold hill's steepest slope, 1.1: a field that froze in the
  // wrong vacuum can still climb back over, slowly.
  push: 1.25,
  potential: (phi, state) => higgsMass(state) * phi ** 2 + phi ** 4,
  slope: (phi, state) => 2 * higgsMass(state) * phi + 4 * phi ** 3,
  noise: (state) => 0.35 * temperature(state) + 0.02,
  goal: (state) =>
    temperature(state) > CRITICAL_TEMPERATURE
      ? undefined
      : state.target * HIGGS_VACUUM,
  gauge: (state) => ({ label: "Temp", level: temperature(state) }),
  settled: (state) =>
    temperature(state) === 0 &&
    state.phi * state.target > 0.4 &&
    energy(higgs, state) < -0.3,
};

// Goldstone: V = 0. A broken continuous symmetry leaves a ring of vacua, and
// phi is the angle around it. Nothing pulls the field back. Every angle is as
// good a vacuum as any other, so the flag moves: the second and third stand
// across the edge of the screen from the one before, a short way around the
// ring and a long way across the screen.
const GOLDSTONE_GOALS = [2.2, -2.4, 2.6];
/** The shortest way around the ring from angle `b` to angle `a`. */
const turn = (a: number, b: number) =>
  ((((a - b + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) -
  Math.PI;
const goldstoneGoal = (state: FieldState) =>
  state.target *
  GOLDSTONE_GOALS[Math.min(state.raised, GOLDSTONE_GOALS.length - 1)];

const goldstone: Stage = {
  name: "Goldstone",
  hint: "A ring of vacua, all alike. Nothing slows the field but you.",
  fact: () =>
    "Parked. Excitations along the flat direction cost no energy at zero momentum. Goldstone's theorem: one massless boson per broken generator.",
  min: -Math.PI,
  max: Math.PI,
  periodic: true,
  floor: -0.6,
  ceiling: 2,
  start: 0,
  friction: 0.15,
  push: 1.8,
  flags: GOLDSTONE_GOALS.length,
  potential: () => 0,
  slope: () => 0,
  noise: () => 0,
  goal: goldstoneGoal,
  gauge: (state) => ({
    label: "Speed",
    level: Math.abs(state.velocity) / 2.5,
  }),
  settled: (state) =>
    Math.abs(turn(state.phi, goldstoneGoal(state))) < 0.2 &&
    Math.abs(state.velocity) < 0.25,
};

// Axion: V = 4 (1 - cos phi). The strong force tilts the Goldstone valley into
// one hill and one vacuum per turn, and the field starts wherever it happened
// to be when the hill appeared.
const AXION_START = 2.8;
const axionPotential = (phi: number) => 4 * (1 - Math.cos(phi));

const axion: Stage = {
  name: "Axion",
  hint: "The ring has tilted into one hill. Push against the swing.",
  fact: () =>
    "The axion relaxed to theta = 0, which cancels the CP-violating term of QCD: the Peccei-Quinn mechanism. In the real universe the leftover oscillation is cold dark matter.",
  min: -Math.PI,
  max: Math.PI,
  periodic: true,
  floor: -1.2,
  ceiling: 9,
  start: AXION_START,
  friction: 0.03,
  push: 1,
  potential: axionPotential,
  slope: (phi) => 4 * Math.sin(phi),
  noise: () => 0,
  goal: () => 0,
  gauge: (state) => ({
    label: "Swing",
    level: energy(axion, state) / axionPotential(AXION_START),
  }),
  settled: (state) => energy(axion, state) < 0.1,
};

// False vacuum: V = (phi² - 1)² + 0.3 phi, a double well tilted so the left
// well is deeper. The three constants are the roots of the slope.
const FALSE_VACUUM = 0.9603;
const BARRIER = 0.0754;
const TRUE_VACUUM = -1.0356;
const tilted = (phi: number) => (phi ** 2 - 1) ** 2 + 0.3 * phi;

const falseVacuum: Stage = {
  name: "False vacuum",
  hint: "Trapped behind a barrier too high for one push. Swing in rhythm.",
  fact: () =>
    "Vacuum decay. In nature the field tunnels through the barrier and a bubble of true vacuum expands at nearly the speed of light. You went over the top instead.",
  min: -1.75,
  max: 1.75,
  floor: -0.6,
  ceiling: 2.2,
  start: FALSE_VACUUM,
  friction: 0.35,
  push: 0.75,
  potential: tilted,
  slope: (phi) => 4 * phi * (phi ** 2 - 1) + 0.3,
  noise: () => 0,
  goal: () => TRUE_VACUUM,
  // Full when the field has the energy to cross the barrier.
  gauge: (state) => ({
    label: "Energy",
    level:
      (energy(falseVacuum, state) - tilted(FALSE_VACUUM)) /
      (tilted(BARRIER) - tilted(FALSE_VACUUM)),
  }),
  // At rest: in the true vacuum's well, with a third of the energy it would
  // take to climb back out.
  settled: (state) =>
    state.phi < BARRIER &&
    energy(falseVacuum, state) <
      tilted(TRUE_VACUUM) + (tilted(BARRIER) - tilted(TRUE_VACUUM)) / 3,
};

// Inflaton: V = (1 - exp(-0.9 phi))², a long plateau that falls to a vacuum at
// zero. The universe inflates while the field is on the plateau.
const INFLATION_EXIT = 0.9;
const E_FOLDS_PER_SECOND = 12;
const MIN_E_FOLDS = 60;
const MAX_E_FOLDS = 80;
const decay = (phi: number) => Math.exp(-0.9 * phi);

const inflaton: Stage = {
  name: "Inflaton",
  hint: `Space inflates while the field is on the plateau. Brake with right, then roll off between ${MIN_E_FOLDS} and ${MAX_E_FOLDS} e-folds.`,
  fact: (state) =>
    `Inflation ended after ${Math.floor(state.eFolds)} e-folds. The field oscillated about its minimum and decayed into radiation: reheating, the hot Big Bang.`,
  min: -0.6,
  max: 3.3,
  floor: -0.12,
  ceiling: 1.3,
  start: 2,
  friction: 0.9,
  push: 0.2,
  marker: INFLATION_EXIT,
  inflating: (state) => !state.inflationOver,
  potential: (phi) => (1 - decay(phi)) ** 2,
  slope: (phi) => 1.8 * (1 - decay(phi)) * decay(phi),
  noise: (state) => (state.inflationOver ? 0 : 0.025),
  goal: () => 0,
  gauge: (state) => ({
    label: "E-folds",
    level: state.eFolds / MAX_E_FOLDS,
    target: [MIN_E_FOLDS / MAX_E_FOLDS, 1],
  }),
  settled: (state) => state.inflationOver && energy(inflaton, state) < 0.08,
  check(state, dt) {
    if (state.inflationOver) return undefined;
    state.eFolds += E_FOLDS_PER_SECOND * dt;
    if (state.eFolds > MAX_E_FOLDS)
      return "Eternal inflation. The slow-roll conditions never failed, so the expansion never ended. Ease off the brake.";
    if (state.phi >= INFLATION_EXIT) return undefined;
    state.inflationOver = true;
    if (state.eFolds >= MIN_E_FOLDS) return undefined;
    return `Only ${Math.floor(state.eFolds)} e-folds. That is too little expansion to solve the horizon and flatness problems. Brake more.`;
  },
};

export const STAGES: readonly Stage[] = [
  higgs,
  goldstone,
  axion,
  falseVacuum,
  inflaton,
];

export function startStage(stage: Stage, random: () => number): FieldState {
  return {
    phi: stage.start,
    velocity: 0,
    time: 0,
    target: random() < 0.5 ? -1 : 1,
    eFolds: 0,
    inflationOver: false,
    held: 0,
    raised: 0,
  };
}

// Box-Muller: a standard normal sample from two uniform ones.
function gaussian(random: () => number): number {
  const u = 1 - random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * random());
}

// The field stops this far inside each end of the stage.
const WALL = 0.05;

/**
 * Advances the field by `dt` seconds: it accelerates down the slope, slowed by
 * friction, pushed by the player (`input` is -1, 0, or 1), and kicked by noise.
 * Resting at the flag for HOLD seconds raises it.
 */
export function step(
  state: FieldState,
  stage: Stage,
  input: -1 | 0 | 1,
  dt: number,
  random: () => number,
): Outcome | undefined {
  const force =
    -stage.slope(state.phi, state) -
    stage.friction * state.velocity +
    input * stage.push;
  const noise = stage.noise(state);
  state.velocity += force * dt;
  if (noise > 0) state.velocity += noise * Math.sqrt(dt) * gaussian(random);
  state.phi += state.velocity * dt;
  const left = stage.min + WALL;
  const right = stage.max - WALL;
  if (stage.periodic) {
    const span = stage.max - stage.min;
    if (state.phi < stage.min) state.phi += span;
    else if (state.phi >= stage.max) state.phi -= span;
  } else if (state.phi < left || state.phi > right) {
    state.phi = Math.min(right, Math.max(left, state.phi));
    state.velocity = 0;
  }
  state.time += dt;
  const failure = stage.check?.(state, dt);
  if (failure) return { result: "fail", message: failure };
  state.held = stage.settled(state) ? state.held + dt : 0;
  if (state.held < HOLD) return undefined;
  state.held = 0;
  state.raised += 1;
  return { result: state.raised < (stage.flags ?? 1) ? "flag" : "clear" };
}
