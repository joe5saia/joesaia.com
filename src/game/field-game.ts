// Symmetry Breaker's screen and controls: the <field-game> element that
// src/components/FieldGame.astro renders. The physics is in stages.ts.
//
// A run is all the stages in a row, against the clock. Nothing stops it for a
// dialog: a cleared stage's ground reshapes into the next one, which waits for
// the player's first push, and only played time counts.
import { BALL } from "./ball.ts";
import { playTune } from "./sound.ts";
import type { TuneName } from "./sound.ts";
import { HOLD, STAGES, startStage, step } from "./stages.ts";
import type { FieldState, Outcome, Stage } from "./stages.ts";

/**
 * ready: the stage waits for a push. play: the clock runs. morph: the ground
 * is reshaping into the next stage. done: the run is over.
 */
type Phase = "ready" | "play" | "morph" | "done";

/** What the canvas shows, in canvas pixels. */
interface Scene {
  /** The top of the ground in each pixel column. */
  surface: number[];
  /** The ball's column. */
  ball: number;
  /** The flag's column, and how far up its pole the banner is (0 to 1). */
  flag?: { x: number; raise: number };
  /** The column of the stage's dashed line. */
  marker?: number;
}

/** One pixel of dust or spark. Speeds are in canvas pixels per second. */
interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Seconds left. */
  life: number;
  gravity: number;
  color: string;
}

/** Seconds per physics step. */
const STEP = 1 / 120;
/** Rows of sky above the top of the potential, in canvas pixels. */
const SKY = 10;
const FLAG_HEIGHT = 14;
const BANNER_HEIGHT = 4;
const MORPH_SECONDS = 0.7;
const RESET_SECONDS = 0.35;
const MAX_PARTICLES = 240;
/** Where the highlight sits as the ball rolls a quarter turn to the right. */
const SHINE = [
  [2, 2],
  [4, 2],
  [4, 4],
  [2, 4],
] as const;
/** While a stage waits, the ball hops like the one in the header. */
const HOP = [1, 2, 1] as const;
const HOP_EVERY = 1.6;
const BEST_KEY = "symmetry-breaker:best";
/**
 * On a phone the cues are also felt: milliseconds of vibration, then of
 * stillness, in turn.
 */
const BUZZ: Partial<Record<TuneName, number[]>> = {
  bump: [12],
  flag: [10],
  clear: [25],
  fail: [30, 50, 30],
  finish: [25, 50, 25, 50, 80],
};
const TITLE =
  "Symmetry Breaker. You are a field. Come to rest at the flag to raise it.";

// Star positions as fractions of the screen, spread by the golden ratio.
const STARS = Array.from({ length: 90 }, (_, index) => ({
  x: (index * 0.618) % 1,
  y: ((index * 0.755) % 1) * 0.9,
}));
// While space inflates, the stars fly out from this point, faster the farther
// they are, and re-enter at it once they are WARP_REACH away.
const WARP_CENTER = { x: 0.5, y: 0.45 };
const WARP_REACH = 0.8;
const WARP_HIDDEN = 0.3;
const WARP_PER_SECOND = 0.22;

function find(root: ParentNode, selector: string) {
  const element = root.querySelector<HTMLElement>(selector);
  if (!element) throw new Error(`field-game: nothing matches ${selector}`);
  return element;
}

// Each color is the custom property --fg-<name> on the element.
function readPalette(root: HTMLElement) {
  const style = getComputedStyle(root);
  const color = (name: string) => style.getPropertyValue(`--fg-${name}`).trim();
  return {
    sky: color("sky"),
    ground: color("ground"),
    edge: color("edge"),
    star: color("star"),
    ball: color("ball"),
    shine: color("shine"),
    flag: color("flag"),
    marker: color("marker"),
  };
}

function setText(element: HTMLElement, text: string) {
  if (element.textContent !== text) element.textContent = text;
}

/**
 * The best run: the clock after each stage. Storage can be unavailable (private
 * browsing) or hold something else, so a bad read is no best run.
 */
function readBest(): number[] | undefined {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(BEST_KEY) ?? "null");
    if (
      Array.isArray(saved) &&
      saved.length === STAGES.length &&
      saved.every((split) => typeof split === "number")
    )
      return saved;
  } catch {
    // Fall through: no best run.
  }
  return undefined;
}

function writeBest(splits: number[]) {
  try {
    localStorage.setItem(BEST_KEY, JSON.stringify(splits));
  } catch {
    // The best run lasts until the page closes.
  }
}

function buildScene(
  stage: Stage,
  state: FieldState,
  width: number,
  height: number,
  raise: number,
): Scene {
  const span = stage.max - stage.min;
  const base = Math.max(8, Math.round(height * 0.12));
  const toX = (phi: number) =>
    Math.min(
      width - 1,
      Math.max(0, Math.round(((phi - stage.min) / span) * width)),
    );
  const toY = (value: number) => {
    const fraction = (value - stage.floor) / (stage.ceiling - stage.floor);
    const clamped = Math.min(1.08, Math.max(0, fraction));
    return Math.round(height - base - clamped * (height - base - SKY));
  };
  const goal = stage.goal(state);
  const scene: Scene = {
    surface: Array.from({ length: width }, (_, x) =>
      toY(stage.potential(stage.min + ((x + 0.5) / width) * span, state)),
    ),
    ball: toX(state.phi),
  };
  if (goal !== undefined) scene.flag = { x: toX(goal), raise };
  if (stage.marker !== undefined) scene.marker = toX(stage.marker);
  return scene;
}

/** The scene `amount` (0 to 1) of the way from one stage's to the next's. */
function blend(from: Scene, to: Scene, amount: number): Scene {
  // Ease in and out.
  const t = amount * amount * (3 - 2 * amount);
  const mix = (a: number, b: number) => Math.round(a + (b - a) * t);
  return {
    surface: to.surface.map((y, x) => mix(from.surface[x] ?? y, y)),
    ball: mix(from.ball, to.ball),
  };
}

function mount(
  root: HTMLElement,
  canvas: HTMLCanvasElement,
  context: CanvasRenderingContext2D,
) {
  const stageLabel = find(root, "[data-stage]");
  const timeLabel = find(root, "[data-time]");
  const bestLabel = find(root, "[data-best]");
  const gaugeLabel = find(root, "[data-gauge]");
  const gaugeBar = find(root, "[data-bar]");
  const message = find(root, "[data-message]");
  const action = find(root, "[data-action]");
  const mute = find(root, "[data-mute]");
  const cells = [...gaugeBar.children];
  const pads = [...root.querySelectorAll<HTMLElement>("[data-push]")];
  const stillness = matchMedia("(prefers-reduced-motion: reduce)");

  let phase: Phase = "ready";
  let stageIndex = 0;
  let state = startStage(STAGES[stageIndex], Math.random);
  /** Seconds played in this run before the current attempt. */
  let runTime = 0;
  /** The clock after each stage cleared in this run. */
  let splits: number[] = [];
  let best = readBest();
  let pushLeft = false;
  let pushRight = false;
  /** The pointers that are down on a push control, and whether each pushes left. */
  const fingers = new Map<number, boolean>();
  /** A run is under way: the playfield is a control, not part of the page. */
  let running = false;
  let visible = false;
  let palette = readPalette(root);
  let muted = false;
  let audio: AudioContext | undefined;
  let morph:
    | { from: Scene; elapsed: number; seconds: number; label: string }
    | undefined;
  let particles: Particle[] = [];
  /** Seconds of screen shake left. */
  let shake = 0;
  /** Seconds the stage has waited for a push. */
  let waited = 0;
  /** Seconds until the next puff of dust from a push. */
  let puff = 0;
  /** How far the stars have flown out: 1 is from the center to out of sight. */
  let warp = 0;
  let flagShown = false;

  // Every call follows a key press or a touch, or a tune that did, so the
  // browser lets the sound play.
  function sound(name: TuneName) {
    const buzz = BUZZ[name];
    // Safari has no vibration.
    if (buzz && "vibrate" in navigator && !stillness.matches)
      navigator.vibrate(buzz);
    if (muted) return;
    audio ??= new AudioContext();
    playTune(audio, name);
  }

  // iOS starts an audio context suspended unless a touch has ended first.
  function wakeSound() {
    if (audio?.state === "suspended") void audio.resume();
  }

  function setRunning(next: boolean) {
    running = next;
    root.toggleAttribute("data-running", next);
  }

  function toggleSound() {
    muted = !muted;
    mute.textContent = muted ? "Sound off" : "Sound on";
    mute.setAttribute("aria-pressed", String(!muted));
    // A blip confirms that the sound is back on.
    sound("pushRight");
  }

  function show(next: Phase, text: string, label = "") {
    phase = next;
    root.dataset.phase = next;
    message.textContent = text;
    action.textContent = label;
    action.hidden = label === "";
  }

  function scene(raise = state.held / HOLD) {
    return buildScene(
      STAGES[stageIndex],
      state,
      canvas.width,
      canvas.height,
      raise,
    );
  }

  /** Sets up a stage to wait for the player's first push. */
  function ready(text: string, label = "") {
    waited = 0;
    show("ready", text, label);
  }

  /**
   * Moves to a stage: the ground on screen reshapes into the stage's, which
   * then waits for a push under `text`.
   */
  function reshape(index: number, seconds: number, text: string, label = "") {
    const from = scene(1);
    stageIndex = index;
    state = startStage(STAGES[index], Math.random);
    if (stillness.matches) {
      ready(text, label);
      return;
    }
    morph = { from, elapsed: 0, seconds, label };
    show("morph", text);
  }

  function endMorph() {
    if (!morph) return;
    const { label } = morph;
    morph = undefined;
    ready(message.textContent, label);
  }

  function go() {
    flagShown = STAGES[stageIndex].goal(state) !== undefined;
    show("play", STAGES[stageIndex].hint);
    if (running) return;
    setRunning(true);
    sound("start");
    // On a small screen the whole game should be in view for the run.
    root.scrollIntoView({ block: "nearest" });
  }

  function restart() {
    if (phase !== "done") return;
    runTime = 0;
    splits = [];
    warp = 0;
    reshape(0, MORPH_SECONDS, TITLE, "Start");
  }

  function emit(
    count: number,
    x: number,
    y: number,
    colors: readonly string[],
    { speed = 50, life = 0.5, gravity = 120, up = false } = {},
  ) {
    if (stillness.matches) return;
    for (let index = 0; index < count; index++) {
      const angle = Math.random() * Math.PI * (up ? -1 : 2);
      const velocity = speed * (0.3 + 0.7 * Math.random());
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity,
        life: life * (0.5 + 0.5 * Math.random()),
        gravity,
        color: colors[index % colors.length],
      });
    }
    particles = particles.slice(-MAX_PARTICLES);
  }

  /** The clock against the best run at the same split, as the end of a clause. */
  function lead() {
    const split = best?.[splits.length - 1];
    if (split === undefined) return "";
    const ahead = split - runTime;
    if (Math.abs(ahead) < 0.05) return ", level with your best";
    return `, ${Math.abs(ahead).toFixed(1)} ${ahead >= 0 ? "ahead of" : "behind"} your best`;
  }

  function finish(outcome: Outcome) {
    const stage = STAGES[stageIndex];
    const view = scene(1);
    const ballY = view.surface[view.ball] - 4;
    if (outcome.result === "flag") {
      sound("flag");
      emit(10, view.ball, ballY, [palette.flag, palette.shine], { up: true });
      return;
    }
    runTime += state.time;
    if (outcome.result === "fail") {
      sound("fail");
      if (!stillness.matches) shake = 0.25;
      reshape(stageIndex, RESET_SECONDS, outcome.message);
      return;
    }
    const seconds = runTime - (splits.at(-1) ?? 0);
    splits.push(runTime);
    const fact = `${stage.name} in ${seconds.toFixed(1)} seconds${lead()}. ${stage.fact(state)}`;
    if (stageIndex < STAGES.length - 1) {
      sound("clear");
      emit(16, view.ball, ballY, [palette.flag, palette.shine], { up: true });
      reshape(stageIndex + 1, MORPH_SECONDS, fact);
      return;
    }
    // The last flag: the field's energy becomes everything else.
    sound("finish");
    emit(
      90,
      view.ball,
      ballY,
      [palette.ball, palette.shine, palette.flag, palette.edge],
      { speed: 110, life: 1.6, gravity: 0 },
    );
    const total = `All ${STAGES.length} fields in ${runTime.toFixed(1)} seconds`;
    const record = best?.at(-1);
    let verdict = `${total}.`;
    if (record !== undefined)
      verdict =
        runTime < record
          ? `${total}: a new best, by ${(record - runTime).toFixed(1)}.`
          : `${total}. Your best is ${record.toFixed(1)}.`;
    if (record === undefined || runTime < record) {
      best = splits;
      writeBest(splits);
    }
    // The player's hands are on the keys, so Enter or Space should play again.
    // Take focus only when it is in the game or nowhere.
    const focused = document.activeElement;
    const takeFocus =
      !focused || focused === document.body || root.contains(focused);
    setRunning(false);
    show("done", `${stage.fact(state)} ${verdict}`, "Play again");
    if (takeFocus) action.focus({ preventScroll: true });
  }

  function drawHud() {
    const stage = STAGES[stageIndex];
    setText(
      stageLabel,
      `Field ${stageIndex + 1}/${STAGES.length} ${stage.name}`,
    );
    const time = runTime + (phase === "play" ? state.time : 0);
    setText(timeLabel, `Time ${time.toFixed(1)}`);
    const record = best?.at(-1);
    setText(bestLabel, record === undefined ? "" : `Best ${record.toFixed(1)}`);
    const gauge = stage.gauge(state);
    setText(gaugeLabel, gauge.label);
    const lit = Math.round(
      Math.min(1, Math.max(0, gauge.level)) * cells.length,
    );
    const [from, to] = gauge.target ?? [1, 0];
    for (const [index, cell] of cells.entries()) {
      cell.classList.toggle("on", index < lit);
      const middle = (index + 0.5) / cells.length;
      cell.classList.toggle("goal", middle > from && middle < to);
    }
    // The pads light up under a key or a touch on the playfield too.
    for (const pad of pads)
      pad.classList.toggle(
        "held",
        pad.dataset.push === "left" ? pushLeft : pushRight,
      );
  }

  function drawStars(sprite: CanvasRenderingContext2D, surface: number[]) {
    const { width, height } = canvas;
    sprite.fillStyle = palette.star;
    for (const star of STARS) {
      let dx = star.x - WARP_CENTER.x;
      let dy = star.y - WARP_CENTER.y;
      const distance = Math.hypot(dx, dy);
      if (warp > 0 && distance > 0) {
        // The square root of a star's distance grows at a steady rate, so the
        // star itself speeds up as it goes.
        const flown = (Math.sqrt(distance / WARP_REACH) + warp) % 1;
        // The stars that have just re-entered would crowd the center.
        if (flown < WARP_HIDDEN) continue;
        const scale = (WARP_REACH * flown * flown) / distance;
        dx *= scale;
        dy *= scale;
      }
      const x = Math.floor((WARP_CENTER.x + dx) * width);
      const y = Math.floor((WARP_CENTER.y + dy) * height);
      if (x < 0 || x >= width || y < 0) continue;
      if (y < surface[x] - 4) sprite.fillRect(x, y, 1, 1);
    }
  }

  function draw(sprite: CanvasRenderingContext2D) {
    const { width, height } = canvas;
    const view = morph
      ? blend(morph.from, scene(0), morph.elapsed / morph.seconds)
      : scene(phase === "done" ? 1 : undefined);
    // Shaking moves the picture a pixel left and right.
    const jolt = shake > 0 ? (Math.floor(shake * 30) % 2 === 0 ? 1 : -1) : 0;

    sprite.setTransform(1, 0, 0, 1, 0, 0);
    sprite.fillStyle = palette.sky;
    sprite.fillRect(0, 0, width, height);
    sprite.translate(jolt, 0);
    drawStars(sprite, view.surface);
    for (const [x, y] of view.surface.entries()) {
      sprite.fillStyle = palette.ground;
      sprite.fillRect(x, y, 1, height - y);
      sprite.fillStyle = palette.edge;
      sprite.fillRect(x, y, 1, 2);
    }
    // The ground runs on under the shake.
    sprite.fillStyle = palette.ground;
    sprite.fillRect(-1, view.surface[0], 1, height);
    sprite.fillRect(width, view.surface[width - 1], 1, height);

    if (view.marker !== undefined) {
      sprite.fillStyle = palette.marker;
      for (let y = 4; y < view.surface[view.marker] - 2; y += 4)
        sprite.fillRect(view.marker, y, 1, 2);
    }

    if (view.flag) {
      const { x, raise } = view.flag;
      const top = view.surface[x] - FLAG_HEIGHT;
      const climb = Math.round(
        (1 - Math.min(1, raise)) * (FLAG_HEIGHT - BANNER_HEIGHT),
      );
      sprite.fillStyle = palette.flag;
      sprite.fillRect(x, top, 1, FLAG_HEIGHT);
      sprite.fillRect(x + 1, top + climb, 5, BANNER_HEIGHT);
    }

    const waiting = phase === "ready" && !stillness.matches;
    const hop = waiting
      ? (HOP[Math.floor((waited % HOP_EVERY) / 0.08)] ?? 0)
      : 0;
    const ballX = view.ball - 3;
    const ballY = view.surface[view.ball] - BALL.length - hop;
    sprite.fillStyle = palette.ball;
    for (const [row, line] of BALL.entries())
      for (let column = 0; column < line.length; column++)
        if (line[column] !== ".")
          sprite.fillRect(ballX + column, ballY + row, 1, 1);
    // The highlight turns with the ball: a quarter turn every three pixels.
    const [shineX, shineY] = SHINE[((Math.floor(view.ball / 3) % 4) + 4) % 4];
    sprite.fillStyle = palette.shine;
    sprite.fillRect(ballX + shineX, ballY + shineY, 1, 1);

    for (const particle of particles) {
      sprite.fillStyle = particle.color;
      sprite.fillRect(Math.round(particle.x), Math.round(particle.y), 1, 1);
    }
  }

  /** Moves what is only for show: the reshaping ground, dust, the stars. */
  function animate(seconds: number, input: -1 | 0 | 1) {
    const stage = STAGES[stageIndex];
    shake = Math.max(0, shake - seconds);
    waited += seconds;
    if (morph) {
      morph.elapsed += seconds;
      if (morph.elapsed >= morph.seconds) endMorph();
    }
    if (phase === "play" && stage.inflating?.(state) && !stillness.matches)
      warp += WARP_PER_SECOND * seconds;

    // A push throws dust out behind the ball.
    puff -= seconds;
    if (phase === "play" && input !== 0 && puff <= 0 && !stillness.matches) {
      puff = 0.04;
      const view = scene();
      particles.push({
        x: view.ball - input * 3,
        y: view.surface[view.ball] - 2,
        vx: -input * (25 + 30 * Math.random()),
        vy: -18 * Math.random(),
        life: 0.16 + 0.14 * Math.random(),
        gravity: 60,
        color: Math.random() < 0.5 ? palette.shine : palette.marker,
      });
    }
    for (const particle of particles) {
      particle.x += particle.vx * seconds;
      particle.y += particle.vy * seconds;
      particle.vy += particle.gravity * seconds;
      particle.life -= seconds;
    }
    particles = particles.filter((particle) => particle.life > 0);
  }

  function play(input: -1 | 0 | 1) {
    const stage = STAGES[stageIndex];
    const speed = Math.abs(state.velocity);
    const outcome = step(state, stage, input, STEP, Math.random);
    // The ends of a stage that is not a ring are walls.
    if (state.velocity === 0 && speed > 0.8 && !stage.periodic) {
      sound("bump");
      if (!stillness.matches) shake = 0.1;
    }
    if (!flagShown && stage.goal(state) !== undefined) {
      flagShown = true;
      sound("reveal");
    }
    if (outcome) finish(outcome);
  }

  let frame = 0;
  let last = 0;
  let pending = 0;
  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    // A background tab pauses frames; do not replay the time it was away.
    const elapsed = Math.min(0.05, (now - last) / 1000);
    pending += elapsed;
    last = now;
    const input = pushRight === pushLeft ? 0 : pushRight ? 1 : -1;
    for (; pending >= STEP; pending -= STEP) {
      if (phase === "play") play(input);
      // The field keeps settling behind the result, with no one pushing.
      else if (phase === "done")
        step(state, STAGES[stageIndex], 0, STEP, Math.random);
    }
    animate(elapsed, input);
    drawHud();
    draw(context);
  }

  /** Stops every push, by key or by pointer. */
  function letGo() {
    fingers.clear();
    pushLeft = false;
    pushRight = false;
  }

  function setVisible(next: boolean) {
    visible = next;
    cancelAnimationFrame(frame);
    letGo();
    if (!next) return;
    palette = readPalette(root);
    last = performance.now();
    pending = 0;
    frame = requestAnimationFrame(tick);
  }

  function resize() {
    const { clientWidth, clientHeight } = canvas;
    if (clientWidth === 0) return;
    // Whole screen pixels per canvas pixel, so the art stays chunky at any width.
    const scale = Math.min(4, Math.max(2, Math.round(clientWidth / 300)));
    canvas.width = Math.ceil(clientWidth / scale);
    canvas.height = Math.ceil(clientHeight / scale);
    // A reshaping ground was measured for the old size.
    endMorph();
    particles = [];
    if (visible) draw(context);
  }

  // A held key repeats its keydown; only the first one is the start of a push.
  function push(left: boolean, change: "start" | "hold" | "stop") {
    if (left) pushLeft = change !== "stop";
    else pushRight = change !== "stop";
    if (change !== "start") return;
    // A waiting stage starts on the first push.
    if (phase === "ready") go();
    if (phase === "play") sound(left ? "pushLeft" : "pushRight");
  }

  function onKey(event: KeyboardEvent, down: boolean) {
    // Leave the keys alone while the player types somewhere else on the page.
    const typing = document.activeElement?.matches(
      "input, textarea, select, [contenteditable]",
    );
    if (!visible || typing || event.metaKey || event.ctrlKey || event.altKey)
      return;
    const key = event.key.toLowerCase();
    if (key === "m") {
      if (down && !event.repeat) toggleSound();
      return;
    }
    const left = key === "arrowleft" || key === "a";
    if (!left && key !== "arrowright" && key !== "d") return;
    push(left, down && !event.repeat ? "start" : down ? "hold" : "stop");
    // Once the run is over the keys keep their usual jobs on the page.
    if (phase !== "done") event.preventDefault();
  }

  window.addEventListener("keydown", (event) => onKey(event, true));
  window.addEventListener("keyup", (event) => onKey(event, false));
  window.addEventListener("blur", letGo);
  action.addEventListener("click", () => {
    if (phase === "ready") go();
    else restart();
  });
  mute.addEventListener("click", toggleSound);
  // A pointer pushes for as long as it is down on a pad, or on its half of the
  // playfield during a run. Before and after a run a touch on the playfield
  // scrolls the page.
  function release(pointerId: number) {
    const left = fingers.get(pointerId);
    if (left === undefined) return;
    fingers.delete(pointerId);
    // Another finger may still be down on the same side.
    if (![...fingers.values()].includes(left)) push(left, "stop");
  }

  function releaseAll() {
    for (const pointerId of fingers.keys()) release(pointerId);
  }

  function pushWith(
    element: HTMLElement,
    active: () => boolean,
    side: (event: PointerEvent) => boolean,
  ) {
    element.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || !active()) return;
      // The first finger of a touch is the only one down, so a push that is
      // still on belongs to a touch whose end the browser never reported.
      if (event.isPrimary) releaseAll();
      const left = side(event);
      fingers.set(event.pointerId, left);
      push(left, "start");
    });
    // A mouse that slides off stops pushing; a finger stays with what it
    // touched until it lifts.
    element.addEventListener("pointerleave", (event) =>
      release(event.pointerId),
    );
    // A touch that is held would otherwise become the browser's: it selects
    // text or opens a menu, and the page may never hear that it ended.
    element.addEventListener(
      "touchstart",
      (event) => {
        if (active() && event.cancelable) event.preventDefault();
      },
      { passive: false },
    );
  }
  for (const pad of pads)
    pushWith(
      pad,
      () => true,
      () => pad.dataset.push === "left",
    );
  pushWith(
    canvas,
    () => running,
    (event) => {
      const { left, width } = canvas.getBoundingClientRect();
      return event.clientX < left + width / 2;
    },
  );
  // A pointer can end anywhere, and a touch reports its end twice: once as a
  // pointer, once as a touch. With no touch left on the screen nothing pushes.
  for (const type of ["pointerup", "pointercancel"] as const)
    window.addEventListener(type, (event) => release(event.pointerId));
  for (const type of ["touchend", "touchcancel"] as const)
    window.addEventListener(type, (event) => {
      if (event.touches.length === 0) releaseAll();
    });
  // A long press on a phone would open the context menu.
  for (const button of root.querySelectorAll("button"))
    button.addEventListener("contextmenu", (event) => event.preventDefault());
  canvas.addEventListener("contextmenu", (event) => {
    if (running) event.preventDefault();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) letGo();
  });
  for (const type of ["pointerup", "touchend"] as const)
    root.addEventListener(type, wakeSound);

  ready(TITLE, "Start");
  new ResizeObserver(resize).observe(canvas);
  // The game runs only while it is on screen.
  new IntersectionObserver((entries) => {
    const entry = entries.at(-1);
    if (entry) setVisible(entry.isIntersecting);
  }).observe(root);
}

class FieldGame extends HTMLElement {
  #mounted = false;

  connectedCallback() {
    if (this.#mounted) return;
    this.#mounted = true;
    const canvas = this.querySelector("canvas");
    const context = canvas?.getContext("2d");
    if (canvas && context) mount(this, canvas, context);
  }
}

customElements.define("field-game", FieldGame);
