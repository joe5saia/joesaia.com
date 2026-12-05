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
    // A raised flag with more to come is not the end of the attempt.
    if (outcome && outcome.result !== "flag")
      return { result: outcome.result, state };
  }
  return { result: "timeout", state };
}

/** The shortest way around the ring from angle `b` to angle `a`. */
const turn = (a, b) =>
  ((((a - b + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) -
  Math.PI;

// Goldstone: speed up toward the flag the short way around the ring, then
// brake in time to stop on it.
const park = (state) => {
  const ahead = turn(goldstone.goal(state), state.phi);
  const braking =
    (state.velocity * Math.abs(state.velocity)) / (2 * goldstone.push);
  if (Math.abs(ahead) < 0.08 && Math.abs(state.velocity) < 0.1) return 0;
  return ahead - braking > 0 ? 1 : -1;
};

// Axion: push against the motion, and let go when the field is slow.
const damp = (state) =>
  Math.abs(state.velocity) < 0.2 ? 0 : -Math.sign(state.velocity);

// False vacuum: push the way the field is already moving, then let go once it
// is over the barrier.
const pump = (state) => (state.phi < 0 ? 0 : state.velocity <= 0 ? -1 : 1);

// Inflaton: brake for two seconds, then let go.
const brake = (state) => (state.time < 2 ? 1 : 0);

test("Higgs: the flag appears only once the universe has cooled into two vacua", () => {
  const random = seeded(1);
  const state = startStage(higgs, random);
  assert.equal(higgs.goal(state), undefined, "no flag while hot");
  assert.ok(higgs.slope(0.5, state) > 0, "hot: one well, at zero");
  while (higgs.goal(state) === undefined) step(state, higgs, 0, DT, random);
  assert.ok(state.time > 1 && state.time < 2, `appeared at ${state.time}`);
  assert.ok(higgs.slope(0.05, state) < 0, "a hill has risen at zero");
  assert.equal(Math.sign(higgs.goal(state)), state.target);
});

test("Higgs: the field must come to rest in the flagged vacuum", () => {
  for (const seed of SEEDS)
    for (const target of [-1, 1]) {
      const toward = play(higgs, () => target, { seed, target });
      assert.equal(toward.result, "clear", `seed ${seed}, target ${target}`);
      assert.equal(Math.sign(toward.state.phi), target);

      const away = play(higgs, () => -target, { seed, target, seconds: 20 });
      assert.equal(away.result, "timeout", `seed ${seed}, target ${target}`);
    }
});

test("Higgs: a field that froze in the wrong vacuum can climb back over the hill", () => {
  for (const seed of SEEDS) {
    // Guess wrong for four seconds, a second after the universe is cold.
    const late = play(higgs, (state) => (state.time < 4 ? -1 : 1), {
      seed,
      target: 1,
    });
    assert.equal(late.result, "clear", `seed ${seed}`);
    assert.ok(late.state.time > 5, "which costs time");
  }
});

test("Higgs: without a push, chance picks the vacuum", () => {
  const sides = SEEDS.map(
    (seed) => play(higgs, () => 0, { seed, target: 1, seconds: 20 }).result,
  );
  assert.ok(sides.includes("clear"), sides.join());
  assert.ok(sides.includes("timeout"), sides.join());
});

test("Goldstone: the field stays where it is put, and each flag it parks at is raised", () => {
  const untouched = play(goldstone, () => 0);
  assert.equal(untouched.result, "timeout");
  assert.equal(untouched.state.phi, goldstone.start);

  for (const target of [-1, 1]) {
    const random = seeded(1);
    const state = startStage(goldstone, random);
    state.target = target;
    const results = [];
    while (results.at(-1) !== "clear" && state.time < 60) {
      const goal = goldstone.goal(state);
      const outcome = step(state, goldstone, park(state), DT, random);
      if (!outcome) continue;
      results.push(outcome.result);
      const off = Math.abs(turn(state.phi, goal));
      assert.ok(off < 0.2, `stopped ${off} from the flag`);
      assert.ok(Math.abs(state.velocity) < 0.25, "at rest");
    }
    assert.deepEqual(results, ["flag", "flag", "clear"], `target ${target}`);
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

  // The second flag is nearer around the ring than across the screen.
  const state = startStage(goldstone, seeded(1));
  const first = goldstone.goal(state);
  state.raised = 1;
  const second = goldstone.goal(state);
  assert.ok(
    Math.abs(turn(second, first)) < Math.abs(second - first) / 2,
    `${first} to ${second}`,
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

test("Inflaton: braking on the plateau, then letting go, collects 60 to 80 e-folds", () => {
  for (const seed of SEEDS) {
    const { result, state } = play(inflaton, brake, { seed });
    assert.equal(result, "clear", `seed ${seed}`);
    assert.ok(state.eFolds >= 60 && state.eFolds <= 80, `${state.eFolds}`);
    assert.ok(Math.abs(state.phi) < 0.5, "at rest in the vacuum");
  }
});
