// Symmetry Breaker's sound: short square-wave tunes, like an NES pulse channel.

/** A note: its frequency in hertz, then its length in seconds. */
type Note = readonly [frequency: number, seconds: number];

export const TUNES = {
  start: [
    [262, 0.07],
    [392, 0.07],
    [523, 0.12],
  ],
  pushLeft: [[98, 0.05]],
  pushRight: [[131, 0.05]],
  // The field ran into the end of the stage.
  bump: [[65, 0.07]],
  // A flag appeared.
  reveal: [
    [659, 0.05],
    [988, 0.09],
  ],
  // A flag went up, with more to raise in this stage.
  flag: [
    [784, 0.06],
    [1047, 0.1],
  ],
  clear: [
    [523, 0.09],
    [659, 0.09],
    [784, 0.09],
    [1047, 0.24],
  ],
  fail: [
    [196, 0.14],
    [147, 0.3],
  ],
  // The last stage: the clear tune, then a held top note.
  finish: [
    [523, 0.09],
    [659, 0.09],
    [784, 0.09],
    [1047, 0.14],
    [784, 0.09],
    [1047, 0.45],
  ],
} as const satisfies Record<string, readonly Note[]>;

export type TuneName = keyof typeof TUNES;

const VOLUME = 0.06;

/** Schedules a tune on `context`, starting now, one note after another. */
export function playTune(context: BaseAudioContext, name: TuneName) {
  let time = context.currentTime;
  for (const [frequency, seconds] of TUNES[name]) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "square";
    oscillator.frequency.value = frequency;
    // Each note fades out, so it does not end in a click.
    gain.gain.setValueAtTime(VOLUME, time);
    gain.gain.linearRampToValueAtTime(0, time + seconds);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(time);
    oscillator.stop(time + seconds);
    time += seconds;
  }
}
