import { describe, expect, it } from 'vitest';
import { marimbaDecay, PARTIALS } from '../marimba';

describe('marimba', () => {
  it('lets low notes ring longer, halving every two octaves', () => {
    expect(marimbaDecay(48)).toBeCloseTo(1.6);
    expect(marimbaDecay(72)).toBeCloseTo(0.8);
    expect(marimbaDecay(96)).toBeCloseTo(0.4);
    expect(marimbaDecay(0)).toBe(3);
    expect(marimbaDecay(127)).toBe(0.25);
  });

  it('has the fundamental, the tuned fourth partial and a faint higher one, the higher ones dying faster', () => {
    expect(PARTIALS.map((p) => p.ratio)).toEqual([1, 3.93, 9.2]);
    for (let i = 1; i < PARTIALS.length; i++) {
      expect(PARTIALS[i].peak).toBeLessThan(PARTIALS[i - 1].peak);
      expect(PARTIALS[i].decay).toBeLessThan(PARTIALS[i - 1].decay);
    }
  });
});
