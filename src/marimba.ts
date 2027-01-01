import { midiToFrequency } from './sound';

/**
 * The marimba: a melodic sound that is struck and then dies away by itself, like a mallet on a wooden bar.
 * Each note is its fundamental, the bar's tuned fourth partial and a faint higher one, each decaying faster than
 * the one below, with a short knock of the mallet.
 */

/** About as loud as the sine at the same lane volume. */
const MARIMBA_GAIN = 0.35;
const ATTACK_S = 0.002;
/** Exponential ramps can't reach 0; this is inaudible. */
const SILENT = 0.0001;

/** The partials of a note: frequency ratio to the fundamental, peak, and decay as a share of the note's decay. */
export const PARTIALS = [
  { ratio: 1, peak: 1, decay: 1 },
  { ratio: 3.93, peak: 0.25, decay: 1 / 4 },
  { ratio: 9.2, peak: 0.06, decay: 1 / 10 },
] as const;

/** The mallet's knock: band-passed noise around twice the fundamental. */
const KNOCK = { ratio: 2, Q: 2, peak: 0.3, decayS: 0.01 };

/** How long a note takes to die away: low notes ring longer, halving every two octaves (1.6 s at C3, 0.8 s at C5). */
export function marimbaDecay(pitch: number): number {
  return Math.min(3, Math.max(0.25, 1.6 * 2 ** (-(pitch - 48) / 24)));
}

function envelope(gain: AudioParam, time: number, peak: number, decayS: number): void {
  gain.setValueAtTime(0, time);
  gain.linearRampToValueAtTime(peak, time + ATTACK_S);
  gain.exponentialRampToValueAtTime(SILENT, time + ATTACK_S + decayS);
}

/**
 * Strikes the pitches (a note with its chord) together, now. They die away by themselves; the returned gain
 * scales them by the level (1 = as designed), lets them be damped early, and is disconnected once they are silent.
 */
export function strikeMarimba(
  context: BaseAudioContext,
  destination: AudioNode,
  noise: AudioBuffer,
  pitches: number[],
  level: number,
): GainNode {
  const time = context.currentTime;
  const output = context.createGain();
  output.gain.value = marimbaGain(level);
  output.connect(destination);
  const sources: AudioScheduledSourceNode[] = [];
  const nyquist = context.sampleRate / 2;
  for (const pitch of pitches) {
    const frequency = midiToFrequency(pitch);
    const decayS = marimbaDecay(pitch);
    for (const partial of PARTIALS) {
      if (frequency * partial.ratio >= nyquist) continue;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.frequency.value = frequency * partial.ratio;
      envelope(gain.gain, time, partial.peak, decayS * partial.decay);
      oscillator.connect(gain).connect(output);
      oscillator.start(time);
      oscillator.stop(time + ATTACK_S + decayS * partial.decay);
      sources.push(oscillator);
    }
    const knock = context.createBufferSource();
    knock.buffer = noise;
    knock.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = Math.min(frequency * KNOCK.ratio, nyquist * 0.9);
    filter.Q.value = KNOCK.Q;
    const gain = context.createGain();
    envelope(gain.gain, time, KNOCK.peak, KNOCK.decayS);
    knock.connect(filter).connect(gain).connect(output);
    knock.start(time, Math.random() * noise.duration);
    knock.stop(time + ATTACK_S + KNOCK.decayS);
    sources.push(knock);
  }
  let playing = sources.length;
  for (const source of sources) {
    source.onended = () => {
      if (--playing === 0) output.disconnect();
    };
  }
  return output;
}

/** The output gain for a lane level, to glide to when the volume changes while a note rings. */
export function marimbaGain(level: number): number {
  return MARIMBA_GAIN * level;
}
