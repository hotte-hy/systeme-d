import { formatChord } from '../chord';
import { isKit, pieceFor } from '../drums';
import { toFraction, type Fraction } from '../fraction';
import { pitchName } from '../pitch';
import { chainGrid, type RulerChain } from './chains';
import { chainInterval } from './edges';
import type { Block, Lane } from './lanes';
import { formatRatio, mod } from './rulers';
import { FIRST_MARK } from './viewport';

/**
 * What the help window shows about the rectangle under the mouse pointer: its ruler or the rulers of its edges, its
 * length, pitch, chord, X-SAMPA and lyric, one per line.
 */

/** Shown for an empty field. */
const EMPTY = '–';

/** A non-negative fraction as a mixed number: "0", "3/4", "2", "1 1/2". */
export function formatMixed({ n, d }: Fraction): string {
  if (d === 1) return `${n}`;
  const whole = Math.floor(n / d);
  const rest = n - whole * d;
  return whole === 0 ? `${rest}/${d}` : `${whole} ${rest}/${d}`;
}

/**
 * The ruler a chain describes, against the main ruler: the m:n of its lines and its offset, where its lines sit
 * against mark 1 in main-ruler intervals (less than one of its intervals), e.g. "3:2, offset 1/3".
 */
export function rulerText(chain: RulerChain): string {
  const interval = chainInterval(chain);
  const { origin } = chainGrid(chain);
  const offset = toFraction(mod(origin - FIRST_MARK, interval.n / interval.d));
  // An offset a rounding error short of a whole interval is 0.
  const exact = offset.n * interval.d === offset.d * interval.n ? { n: 0, d: 1 } : offset;
  return `${formatRatio({ m: interval.d, n: interval.n })}, offset ${formatMixed(exact)}`;
}

/** The lines of the rectangle info; the chains are those of its left and right edge. */
export function rectangleInfo(block: Block, startChain: RulerChain, endChain: RulerChain, lane: Lane): string {
  const start = rulerText(startChain);
  const end = rulerText(endChain);
  const rulers = start === end ? [`Ruler: ${start}`] : [`Left edge: ${start}`, `Right edge: ${end}`];
  const pitch = isKit(lane.sound) ? pieceFor(lane.sound, block.pitch).label : pitchName(block.pitch, lane.key);
  const field = (text: string) => (text.trim() === '' ? EMPTY : text);
  return [
    ...rulers,
    `Length: ${formatMixed(toFraction(block.end - block.start))}`,
    `Pitch: ${pitch}`,
    `Chord: ${field(formatChord(block.chord))}`,
    `X-SAMPA: ${field(block.text)}`,
    `Lyric: ${field(block.lyric)}`,
  ].join('\n');
}
