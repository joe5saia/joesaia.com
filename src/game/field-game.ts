// Symmetry Breaker's screen and controls: the <field-game> element that
// src/components/FieldGame.astro renders. The physics is in stages.ts.
import { BALL } from "./ball.ts";
import { playTune } from "./sound.ts";
import type { TuneName } from "./sound.ts";
import { STAGES, startStage, step } from "./stages.ts";
import type { Outcome } from "./stages.ts";

type Phase = "title" | "play" | "clear" | "fail";

/** Seconds per physics step. */
const STEP = 1 / 120;
/** Rows of sky above the top of the potential, in canvas pixels. */
const SKY = 10;
const FLAG_HEIGHT = 14;

// Star positions as fractions of the screen, spread by the golden ratio.
const STARS = Array.from({ length: 90 }, (_, index) => ({
  x: (index * 0.618) % 1,
  y: ((index * 0.755) % 1) * 0.9,
}));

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

function mount(
  root: HTMLElement,
  canvas: HTMLCanvasElement,
  context: CanvasRenderingContext2D,
) {
  const stageLabel = find(root, "[data-stage]");
  const timeLabel = find(root, "[data-time]");
  const gaugeLabel = find(root, "[data-gauge]");
  const gaugeBar = find(root, "[data-bar]");
  const message = find(root, "[data-message]");
  const action = find(root, "[data-action]");
  const mute = find(root, "[data-mute]");
  const cells = [...gaugeBar.children];

  let phase: Phase = "title";
  let stageIndex = 0;
  let state = startStage(STAGES[stageIndex], Math.random);
  /** The time on the clock once an attempt has ended. */
  let clock = 0;
  /** Seconds played since the title screen, failed attempts included. */
  let total = 0;
  let pushLeft = false;
  let pushRight = false;
  let visible = false;
  let palette = readPalette(root);
  let muted = false;
  let audio: AudioContext | undefined;

  // Every call follows a key press or a click, or a tune that did, so the
  // browser lets the sound play.
  function sound(name: TuneName) {
    if (muted) return;
    audio ??= new AudioContext();
    playTune(audio, name);
  }

  function toggleSound() {
    muted = !muted;
    mute.textContent = muted ? "Sound off" : "Sound on";
    mute.setAttribute("aria-pressed", String(!muted));
    // A blip confirms that the sound is back on.
    sound("pushRight");
  }

  function show(next: Phase, text: string, label: string) {
    phase = next;
    root.dataset.phase = next;
    message.textContent = text;
    action.textContent = label;
    action.hidden = label === "";
  }

  function begin(index: number) {
    stageIndex = index;
    state = startStage(STAGES[index], Math.random);
    show("play", STAGES[index].intro, "");
  }

  function advance() {
    if (phase === "play") return;
    if (phase === "fail") {
      begin(stageIndex);
      sound("start");
      return;
    }
    const next = phase === "title" ? 0 : (stageIndex + 1) % STAGES.length;
    if (next === 0) total = 0;
    begin(next);
    sound("start");
  }

  function finish(outcome: Outcome) {
    clock = state.time;
    total += state.time;
    // The player's hands are on the keys, so Enter or Space should continue.
    // Take focus only when it is in the game or nowhere.
    const focused = document.activeElement;
    const takeFocus =
      !focused || focused === document.body || root.contains(focused);
    if (outcome.result === "fail") {
      show("fail", outcome.message, "Retry");
      sound("fail");
    } else if (stageIndex < STAGES.length - 1) {
      show("clear", outcome.message, "Next field");
      sound("clear");
    } else {
      sound("finish");
      show(
        "clear",
        `${outcome.message} All ${STAGES.length} fields took ${total.toFixed(1)} seconds.`,
        "Play again",
      );
    }
    if (takeFocus) action.focus({ preventScroll: true });
  }

  function drawHud() {
    const stage = STAGES[stageIndex];
    setText(
      stageLabel,
      `Field ${stageIndex + 1}/${STAGES.length} ${stage.name}`,
    );
    const time = phase === "play" ? state.time : clock;
    setText(timeLabel, `Time ${time.toFixed(1)}`);
    const gauge = stage.gauge(state);
    if ("level" in gauge) {
      setText(gaugeLabel, gauge.label);
      const lit = Math.round(
        Math.min(1, Math.max(0, gauge.level)) * cells.length,
      );
      for (const [index, cell] of cells.entries())
        cell.classList.toggle("on", index < lit);
    } else {
      setText(gaugeLabel, `${gauge.label} ${gauge.text}`);
    }
    gaugeBar.hidden = !("level" in gauge);
  }

  function draw(sprite: CanvasRenderingContext2D) {
    const { width, height } = canvas;
    const stage = STAGES[stageIndex];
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
    // The top of the ground in each pixel column.
    const surface = Array.from({ length: width }, (_, x) =>
      toY(stage.potential(stage.min + ((x + 0.5) / width) * span, state)),
    );

    sprite.fillStyle = palette.sky;
    sprite.fillRect(0, 0, width, height);
    sprite.fillStyle = palette.star;
    for (const star of STARS) {
      const x = Math.floor(star.x * width);
      const y = Math.floor(star.y * height);
      if (y < surface[x] - 4) sprite.fillRect(x, y, 1, 1);
    }
    for (const [x, y] of surface.entries()) {
      sprite.fillStyle = palette.ground;
      sprite.fillRect(x, y, 1, height - y);
      sprite.fillStyle = palette.edge;
      sprite.fillRect(x, y, 1, 2);
    }

    if (stage.marker !== undefined) {
      const x = toX(stage.marker);
      sprite.fillStyle = palette.marker;
      for (let y = 4; y < surface[x] - 2; y += 4) sprite.fillRect(x, y, 1, 2);
    }

    const flagX = toX(stage.goal(state));
    const flagY = surface[flagX] - FLAG_HEIGHT;
    sprite.fillStyle = palette.flag;
    sprite.fillRect(flagX, flagY, 1, FLAG_HEIGHT);
    sprite.fillRect(flagX + 1, flagY, 5, 4);

    const ballX = toX(state.phi) - 3;
    const ballY = surface[toX(state.phi)] - BALL.length;
    for (const [row, line] of BALL.entries())
      for (let column = 0; column < line.length; column++) {
        if (line[column] === ".") continue;
        sprite.fillStyle = line[column] === "H" ? palette.shine : palette.ball;
        sprite.fillRect(ballX + column, ballY + row, 1, 1);
      }
  }

  let frame = 0;
  let last = 0;
  let pending = 0;
  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    // A background tab pauses frames; do not replay the time it was away.
    pending += Math.min(0.05, (now - last) / 1000);
    last = now;
    for (; pending >= STEP; pending -= STEP) {
      if (phase === "play") {
        const input = pushRight === pushLeft ? 0 : pushRight ? 1 : -1;
        const outcome = step(
          state,
          STAGES[stageIndex],
          input,
          STEP,
          Math.random,
        );
        if (outcome) finish(outcome);
      } else if (phase === "clear") {
        // The field keeps settling behind the message, with no one pushing.
        step(state, STAGES[stageIndex], 0, STEP, Math.random);
      }
    }
    drawHud();
    draw(context);
  }

  function setVisible(next: boolean) {
    visible = next;
    cancelAnimationFrame(frame);
    pushLeft = false;
    pushRight = false;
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
    if (visible) draw(context);
  }

  // A held key repeats its keydown; only the first one is the start of a push.
  function push(left: boolean, change: "start" | "hold" | "stop") {
    if (left) pushLeft = change !== "stop";
    else pushRight = change !== "stop";
    if (change === "start" && phase === "play")
      sound(left ? "pushLeft" : "pushRight");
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
    // Outside a stage the keys keep their usual jobs on the page.
    if (phase === "play") event.preventDefault();
  }

  window.addEventListener("keydown", (event) => onKey(event, true));
  window.addEventListener("keyup", (event) => onKey(event, false));
  window.addEventListener("blur", () => {
    pushLeft = false;
    pushRight = false;
  });
  action.addEventListener("click", advance);
  mute.addEventListener("click", toggleSound);
  for (const button of root.querySelectorAll<HTMLElement>("[data-push]")) {
    const left = button.dataset.push === "left";
    button.addEventListener("pointerdown", () => push(left, "start"));
    for (const type of ["pointerup", "pointerleave", "pointercancel"])
      button.addEventListener(type, () => push(left, "stop"));
    // A long press on a phone would open the context menu.
    button.addEventListener("contextmenu", (event) => event.preventDefault());
  }

  show(
    "title",
    `Symmetry Breaker. You are a field. Roll through ${STAGES.length} potentials.`,
    "Start",
  );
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
