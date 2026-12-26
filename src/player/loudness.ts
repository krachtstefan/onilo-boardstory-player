/**
 * A sample further from zero than this is a signal. Every working microphone has some noise, also
 * while nobody speaks. A muted one sends zeros.
 */
const NOISE = 0.0003;
/** Seconds without any signal after which a microphone counts as silent. */
const PATIENCE = 5;
/** Decibels below full scale at which a bar starts to grow, and how many it takes to fill it. */
const FLOOR = -55;
const RANGE = 40;
/** How many bars the timeline of a recording has room for. */
const BARS = 60;

/** How loud these samples are from 0 to 1, and whether the microphone sent anything at all. */
export function measure(samples: Float32Array) {
  let peak = 0;
  let sum = 0;
  for (const sample of samples) {
    peak = Math.max(peak, Math.abs(sample));
    sum += sample * sample;
  }
  const decibels = 10 * Math.log10(sum / samples.length);
  return {
    level: Math.min(Math.max((decibels - FLOOR) / RANGE, 0), 1),
    heard: peak > NOISE,
  };
}

/** Returns a function that takes each measurement and says whether the microphone is silent. */
export function watchSilence() {
  let quiet = 0;
  return (heard: boolean, seconds: number) => {
    quiet = heard ? 0 : quiet + seconds;
    // Adding up tenths can end a hair below five.
    return quiet > PATIENCE - seconds / 2;
  };
}

/** The mean loudness of equal parts of a recording. A short one repeats its measurements. */
export function barsOf(levels: readonly number[], count = BARS) {
  return Array.from({ length: count }, (_, bar) => {
    const from = Math.floor((bar * levels.length) / count);
    const to = Math.max(from + 1, Math.floor(((bar + 1) * levels.length) / count));
    const part = levels.slice(from, to);
    return part.length > 0 ? part.reduce((sum, level) => sum + level, 0) / part.length : 0;
  });
}
