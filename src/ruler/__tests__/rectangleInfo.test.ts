import { describe, expect, it } from 'vitest';
import { DEFAULT_KEY } from '../../keys';
import type { RulerChain } from '../chains';
import type { Block, Lane } from '../lanes';
import { formatMixed, rectangleInfo, rulerText } from '../rectangleInfo';

const lane = (sound: Lane['sound']): Lane => ({ id: 1, name: 'Lane 1', key: DEFAULT_KEY, sound, volume: 100, segments: [] });
const block = (start: number, end: number, content: Partial<Block> = {}): Block => ({
  id: 1,
  laneId: 1,
  start,
  end,
  startChainId: 0,
  endChainId: 0,
  pitch: 60,
  text: 'la',
  lyric: '',
  chord: [],
  ...content,
});
const MAIN: RulerChain = [];
const THREE_TWO: RulerChain = [{ ratio: { m: 3, n: 2 }, offset: 1 }];

describe('rectangle info', () => {
  it('writes mixed fractions', () => {
    expect(formatMixed({ n: 0, d: 1 })).toBe('0');
    expect(formatMixed({ n: 2, d: 1 })).toBe('2');
    expect(formatMixed({ n: 3, d: 4 })).toBe('3/4');
    expect(formatMixed({ n: 3, d: 2 })).toBe('1 1/2');
  });

  it('gives the ruler against the main ruler, with its offset from mark 1', () => {
    expect(rulerText(MAIN)).toBe('1, offset 0');
    expect(rulerText(THREE_TWO)).toBe('3:2, offset 1/3');
    expect(rulerText([{ ratio: { m: 4, n: 1 }, offset: 0 }, { ratio: { m: 3, n: 2 }, offset: 0 }])).toBe('6:1, offset 0');
    // 1:2 under 2:1, shifted by one step: lines one main interval apart, half way between the main marks.
    expect(rulerText([{ ratio: { m: 2, n: 1 }, offset: 0 }, { ratio: { m: 1, n: 2 }, offset: 1 }])).toBe('1, offset 1/2');
  });

  it('lists the ruler once when both edges are on it, else each edge’s', () => {
    expect(rectangleInfo(block(2, 3.5), MAIN, MAIN, lane('sine'))).toBe(
      ['Ruler: 1, offset 0', 'Length: 1 1/2', 'Pitch: 4 C', 'Chord: –', 'X-SAMPA: la', 'Lyric: –'].join('\n'),
    );
    const lines = rectangleInfo(block(2, 3 + 1 / 3), MAIN, THREE_TWO, lane('sine')).split('\n');
    expect(lines.slice(0, 3)).toEqual(['Left edge: 1, offset 0', 'Right edge: 3:2, offset 1/3', 'Length: 1 1/3']);
  });

  it('shows the drum in a drum lane, and every field', () => {
    const info = rectangleInfo(block(1, 2, { pitch: 38, chord: [4, 7], text: '', lyric: 'la' }), MAIN, MAIN, lane('drums'));
    expect(info.split('\n').slice(2)).toEqual(['Pitch: Snare', 'Chord: 4 7', 'X-SAMPA: –', 'Lyric: la']);
  });
});
