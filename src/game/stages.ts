// Symmetry Breaker's physics: one scalar field, drawn as a ball, rolling in a
// potential V(phi). Each stage is a different field. Nothing here touches the
// DOM, so tests can play a stage by calling step() in a loop.

export interface FieldState {
  /** The field's value: the ball's horizontal position. */
  phi: number;
  velocity: number;
  /** Seconds played in this attempt. */
  time: number;
  /** Higgs: the side of the vacuum the neighboring regions chose. */
  target: -1 | 1;
  /** Inflaton: e-folds of expansion so far. */
  eFolds: number;
  /** Inflaton: the field has left the plateau. It can swing back past the exit. */
  inflationOver: boolean;
  /** Seconds the stage's end condition has held without a break. */
  held: number;
}

export interface Outcome {
  result: "clear" | "fail";
  message: string;
}

/** The stage's readout: a bar filled to `level` (0 to 1), or a line of text. */
export type Gauge =
  | { label: string; level: number }
  | { label: string; text: string };

export interface Stage {
  name: string;
  intro: string;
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
  potential(phi: number, state: FieldState): number;
  slope(phi: number, state: FieldState): number;
  /** Strength of the random kicks on the field. */
  noise(state: FieldState): number;
  /** Where the flag stands. */
  goal(state: FieldState): number;
  gauge(state: FieldState): Gauge;
  /** Called after each step. Returns how the stage ended, once it has. */
  judge(state: FieldState, dt: number): Outcome | undefined;
}

const energy = (stage: Stage, state: FieldState) =>
  stage.potential(state.phi, state) + 0.5 * state.velocity ** 2;

// Higgs: V = m²(T) phi² + phi⁴. The mass term is positive while the universe is
// hot (one well at zero) and negative once it cools (a hill at zero, two vacua).
const COOLING_SECONDS = 5;
const HIGGS_VACUUM = Math.sqrt(0.8);
const temperature = (state: FieldState) =>
  Math.max(0, 1 - state.time / COOLING_SECONDS);
const higgsMass = (state: FieldState) => -1.6 + 2.8 * temperature(state);

const higgs: Stage = {
  name: "Higgs",
  intro:
    "Hot, the thermal mass term is positive and the only vacuum is phi = 0. As the universe cools it turns negative, and two degenerate vacua appear at phi = +v and -v. Neighboring regions chose the flagged one: settle there.",
  min: -1.7,
  max: 1.7,
  floor: -0.8,
  // High enough to show the flag on the wall of the hot well.
  ceiling: 1.9,
  start: 0,
  friction: 1.2,
  push: 1,
  potential: (phi, state) => higgsMass(state) * phi ** 2 + phi ** 4,
  slope: (phi, state) => 2 * higgsMass(state) * phi + 4 * phi ** 3,
  noise: (state) => 0.9 * temperature(state) + 0.03,
  goal: (state) => state.target * HIGGS_VACUUM,
  gauge: (state) => ({ label: "Temp", level: temperature(state) }),
  judge(state, dt) {
    // Frozen: cold, and in one well with too little energy to cross the hill.
    const frozen =
      temperature(state) === 0 &&
      Math.abs(state.phi) > 0.4 &&
      energy(higgs, state) < -0.3;
    state.held = frozen ? state.held + dt : 0;
    if (state.held < 0.4) return undefined;
    return Math.sign(state.phi) === state.target
      ? {
          result: "clear",
          message:
            "Symmetry broken. The field has a vacuum expectation value v, and the W and Z bosons get masses proportional to it.",
        }
      : {
          result: "fail",
          message:
            "Wrong vacuum. Regions in different minima meet at a domain wall, a sheet of trapped energy: the Kibble mechanism.",
        };
  },
};

// Goldstone: V = 0. A broken continuous symmetry leaves a ring of vacua, and
// phi is the angle around it. Nothing pulls the field back.
const GOLDSTONE_GOAL = 2.2;
/** The shortest way around the ring from angle `b` to angle `a`. */
const turn = (a: number, b: number) =>
  ((((a - b + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) -
  Math.PI;

const goldstone: Stage = {
  name: "Goldstone",
  intro:
    "A broken continuous symmetry leaves a ring of degenerate vacua. V does not depend on the angle, so there is no restoring force and the field glides until you stop it. Park it at the flag.",
  min: -Math.PI,
  max: Math.PI,
  periodic: true,
  floor: -0.6,
  ceiling: 2,
  start: 0,
  friction: 0.15,
  push: 1.2,
  potential: () => 0,
  slope: () => 0,
  noise: () => 0,
  goal: (state) => state.target * GOLDSTONE_GOAL,
  gauge: (state) => ({
    label: "Speed",
    level: Math.abs(state.velocity) / 2.5,
  }),
  judge(state, dt) {
    const parked =
      Math.abs(turn(state.phi, goldstone.goal(state))) < 0.2 &&
      Math.abs(state.velocity) < 0.25;
    state.held = parked ? state.held + dt : 0;
    if (state.held < 0.5) return undefined;
    return {
      result: "clear",
      message:
        "Parked. Excitations along the flat direction cost no energy at zero momentum. Goldstone's theorem: one massless boson per broken generator.",
    };
  },
};

// Axion: V = 4 (1 - cos phi). The strong force tilts the Goldstone valley into
// one hill and one vacuum per turn, and the field starts wherever it happened
// to be when the hill appeared.
const AXION_START = 2.8;
const axionPotential = (phi: number) => 4 * (1 - Math.cos(phi));

const axion: Stage = {
  name: "Axion",
  intro:
    "QCD instantons tilt the flat direction into V = 1 - cos(theta). The axion starts at a random misalignment angle and oscillates. Push against its motion until it rests at theta = 0.",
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
  judge(state, dt) {
    state.held = energy(axion, state) < 0.1 ? state.held + dt : 0;
    if (state.held < 0.5) return undefined;
    return {
      result: "clear",
      message:
        "The axion relaxed to theta = 0, which cancels the CP-violating term of QCD: the Peccei-Quinn mechanism. In the real universe the leftover oscillation is cold dark matter.",
    };
  },
};

// False vacuum: V = (phi² - 1)² + 0.3 phi, a double well tilted so the left
// well is deeper. The three constants are the roots of the slope.
const FALSE_VACUUM = 0.9603;
const BARRIER = 0.0754;
const TRUE_VACUUM = -1.0356;
const tilted = (phi: number) => (phi ** 2 - 1) ** 2 + 0.3 * phi;

const falseVacuum: Stage = {
  name: "False vacuum",
  intro:
    "The field sits in a metastable minimum. The barrier is too high for one push, so drive the field at its natural frequency: swing left and right in rhythm.",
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
  judge(state, dt) {
    // Trapped: past the barrier with too little energy to climb back over it.
    const trapped =
      state.phi < -0.2 && energy(falseVacuum, state) < tilted(BARRIER) - 0.15;
    state.held = trapped ? state.held + dt : 0;
    if (state.held < 0.4) return undefined;
    return {
      result: "clear",
      message:
        "Vacuum decay. In nature the field tunnels through the barrier and a bubble of true vacuum expands at nearly the speed of light. You went over the top instead.",
    };
  },
};

// Inflaton: V = (1 - exp(-0.9 phi))², a long plateau that falls to a vacuum at
// zero. The universe inflates while the field is on the plateau.
const INFLATION_EXIT = 0.9;
const E_FOLDS_PER_SECOND = 6;
const MIN_E_FOLDS = 60;
const MAX_E_FOLDS = 80;
const REHEATING_SECONDS = 2.5;
const decay = (phi: number) => Math.exp(-0.9 * phi);

const inflaton: Stage = {
  name: "Inflaton",
  intro: `Slow roll. On the plateau potential energy dominates and Hubble friction holds the field back, so space expands exponentially. Brake with right to hold it there, then let it roll off with ${MIN_E_FOLDS} to ${MAX_E_FOLDS} e-folds.`,
  min: -0.6,
  max: 3.3,
  floor: -0.12,
  ceiling: 1.3,
  start: 2.6,
  friction: 0.9,
  push: 0.135,
  marker: INFLATION_EXIT,
  potential: (phi) => (1 - decay(phi)) ** 2,
  slope: (phi) => 1.8 * (1 - decay(phi)) * decay(phi),
  noise: (state) => (state.inflationOver ? 0 : 0.025),
  goal: () => 0,
  gauge: (state) => ({
    label: "E-folds",
    text: `${Math.floor(state.eFolds)} of ${MIN_E_FOLDS}-${MAX_E_FOLDS}`,
  }),
  judge(state, dt) {
    if (state.inflationOver) {
      state.held += dt;
      if (state.held < REHEATING_SECONDS) return undefined;
      return {
        result: "clear",
        message: `Inflation ended after ${Math.floor(state.eFolds)} e-folds, when the slow-roll conditions failed. The field oscillates about its minimum and decays into radiation: reheating.`,
      };
    }
    state.eFolds += E_FOLDS_PER_SECOND * dt;
    if (state.eFolds > MAX_E_FOLDS)
      return {
        result: "fail",
        message:
          "Eternal inflation. The slow-roll conditions never failed, so the expansion never ended. Ease off the brake.",
      };
    if (state.phi >= INFLATION_EXIT) return undefined;
    state.inflationOver = true;
    if (state.eFolds >= MIN_E_FOLDS) return undefined;
    return {
      result: "fail",
      message: `Only ${Math.floor(state.eFolds)} e-folds. That is too little expansion to solve the horizon and flatness problems. Brake more.`,
    };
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
  return stage.judge(state, dt);
}
