import assert from "node:assert/strict";
import { test } from "node:test";
import { STAGES, startStage, step } from "../src/game/stages.ts";

const named = (name) => STAGES.find((stage) => stage.name === name);
const higgs = named("Higgs");
const goldstone = named("Goldstone");
const axion = named("Axion");
const falseVacuum = named("False vacuum");
const inflaton = named("Inflaton");
const DT = 1 / 120;
const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];

function seeded(seed) {
  let value = seed;
  return () => {
    value = (value * 1_664_525 + 1_013_904_223) >>> 0;
    return value / 2 ** 32;
  };
}

// Plays one attempt. `policy` returns the player's input for the current state.
function play(stage, policy, { seed = 1, seconds = 60, target } = {}) {
  const random = seeded(seed);
  const state = startStage(stage, random);
  if (target) state.target = target;
  for (let time = 0; time < seconds; time += DT) {
    const outcome = step(state, stage, policy(state), DT, random);
    if (outcome) return { result: outcome.result, state };
  }
  return { result: "timeout", state };
}

// Goldstone: speed up toward the flag, then brake in time to stop on it.
const park = (state) => {
  const ahead = goldstone.goal(state) - state.phi;
  const braking = (state.velocity * Math.abs(state.velocity)) / 2.4;
  if (Math.abs(ahead) < 0.08 && Math.abs(state.velocity) < 0.1) return 0;
  return ahead - braking > 0 ? 1 : -1;
};

// Axion: push against the motion, and let go when the field is slow.
const damp = (state) =>
  Math.abs(state.velocity) < 0.2 ? 0 : -Math.sign(state.velocity);

// False vacuum: push the way the field is already moving, then let go once it
// is over the barrier.
const pump = (state) => (state.phi < 0 ? 0 : state.velocity <= 0 ? -1 : 1);

// Inflaton: hover at the start of the plateau for 26 e-folds, then let go.
const hover = (state) =>
  state.eFolds < 26 && state.phi < inflaton.start ? 1 : 0;

test("Higgs: the field must freeze in the flagged vacuum", () => {
  for (const seed of SEEDS)
    for (const target of [-1, 1]) {
      const toward = play(higgs, () => target, { seed, target });
      assert.equal(toward.result, "clear", `seed ${seed}, target ${target}`);
      assert.equal(Math.sign(toward.state.phi), target);

      const away = play(higgs, () => -target, { seed, target });
      assert.equal(away.result, "fail", `seed ${seed}, target ${target}`);
    }
});

test("Higgs: without a push, chance picks the vacuum", () => {
  const sides = SEEDS.map(
    (seed) => play(higgs, () => 0, { seed, target: 1 }).result,
  );
  assert.ok(sides.includes("clear"), sides.join());
  assert.ok(sides.includes("fail"), sides.join());
});

test("Goldstone: the field stays where it is put", () => {
  const untouched = play(goldstone, () => 0);
  assert.equal(untouched.result, "timeout");
  assert.equal(untouched.state.phi, goldstone.start);

  for (const target of [-1, 1]) {
    const parked = play(goldstone, park, { target });
    assert.equal(parked.result, "clear", `target ${target}`);
    const off = Math.abs(parked.state.phi - goldstone.goal(parked.state));
    assert.ok(off < 0.2, `stopped ${off} from the flag`);
  }
});

test("Goldstone: the valley is a ring", () => {
  // Pushing one way forever laps the ring instead of hitting a wall.
  const lapping = play(goldstone, () => 1, { seconds: 20 });
  assert.equal(lapping.result, "timeout");
  assert.ok(lapping.state.velocity > 5, "still moving");
  assert.ok(
    lapping.state.phi >= goldstone.min && lapping.state.phi < goldstone.max,
    `${lapping.state.phi}`,
  );
});

test("Axion: only pushing against the swing brings it to rest", () => {
  assert.equal(play(axion, () => 0).result, "timeout");
  assert.equal(play(axion, () => 1).result, "timeout");
  const pumped = play(axion, (state) => (state.velocity >= 0 ? 1 : -1));
  assert.equal(pumped.result, "timeout");

  const damped = play(axion, damp);
  assert.equal(damped.result, "clear");
  assert.ok(Math.abs(damped.state.phi) < 0.3, "rests at the vacuum");
});

test("False vacuum: only pumping in rhythm clears the barrier", () => {
  assert.equal(play(falseVacuum, () => 0).result, "timeout");
  assert.equal(play(falseVacuum, () => -1).result, "timeout");
  assert.equal(play(falseVacuum, () => 1).result, "timeout");

  const pumped = play(falseVacuum, pump);
  assert.equal(pumped.result, "clear");
  assert.ok(pumped.state.phi < 0, "ends in the true vacuum");
});

test("Inflaton: too little or too much braking fails", () => {
  for (const seed of SEEDS) {
    const coasting = play(inflaton, () => 0, { seed });
    assert.equal(coasting.result, "fail", `seed ${seed}`);
    assert.ok(coasting.state.eFolds < 60, "rolled off too early");

    const braking = play(inflaton, () => 1, { seed });
    assert.equal(braking.result, "fail", `seed ${seed}`);
    assert.ok(braking.state.eFolds > 80, "never rolled off");
  }
});

test("Inflaton: holding the plateau, then letting go, collects 60 to 80 e-folds", () => {
  for (const seed of SEEDS) {
    const { result, state } = play(inflaton, hover, { seed });
    assert.equal(result, "clear", `seed ${seed}`);
    assert.ok(state.eFolds >= 60 && state.eFolds <= 80, `${state.eFolds}`);
  }
});
