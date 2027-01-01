import { describe, expect, it } from 'vitest';
import { arrows, initialRange, revealTab, scrollTabs, type TabRange } from '../tabScroll';

const FIT = 5;
const range = (first: number, last: number): TabRange => ({ first, last });
const shown = (r: TabRange) => Array.from({ length: r.last - r.first + 1 }, (_, i) => r.first + i);

describe('scrolling the tabs', () => {
  it('shows up to five tabs without arrows, and does not scroll them', () => {
    for (const count of [1, 4, 5]) {
      const r = initialRange(count, FIT);
      expect(r).toEqual(range(0, count - 1));
      expect(arrows(r, count)).toEqual({ up: false, down: false });
      expect(scrollTabs(r, count, FIT, 1)).toBe(r);
      expect(scrollTabs(r, count, FIT, -1)).toBe(r);
    }
  });

  it('goes down through seven tabs: five at the top, four in the middle, five at the bottom', () => {
    let r = initialRange(7, FIT);
    expect(r).toEqual(range(0, 4));
    r = scrollTabs(r, 7, FIT, 1);
    expect(r).toEqual(range(2, 5));
    r = scrollTabs(r, 7, FIT, 1);
    expect(r).toEqual(range(2, 6));
    expect(scrollTabs(r, 7, FIT, 1)).toBe(r);
  });

  it('goes up through seven tabs', () => {
    let r = range(2, 6);
    r = scrollTabs(r, 7, FIT, -1);
    expect(r).toEqual(range(1, 4));
    r = scrollTabs(r, 7, FIT, -1);
    expect(r).toEqual(range(0, 4));
    expect(scrollTabs(r, 7, FIT, -1)).toBe(r);
  });

  it('switches between the two ends with six tabs', () => {
    expect(scrollTabs(range(0, 4), 6, FIT, 1)).toEqual(range(1, 5));
    expect(scrollTabs(range(1, 5), 6, FIT, -1)).toEqual(range(0, 4));
  });

  it('brings exactly one new tab into view with each step', () => {
    for (const count of [6, 7, 9, 12]) {
      for (const direction of [1, -1] as const) {
        let r = direction === 1 ? initialRange(count, FIT) : range(count - FIT, count - 1);
        for (;;) {
          const next = scrollTabs(r, count, FIT, direction);
          if (next === r) break;
          const before = new Set(shown(r));
          const fresh = shown(next).filter((i) => !before.has(i));
          expect(fresh, `${count} ${direction} ${JSON.stringify(r)}`).toEqual([direction === 1 ? r.last + 1 : r.first - 1]);
          r = next;
        }
        expect(r).toEqual(direction === 1 ? range(count - FIT, count - 1) : range(0, FIT - 1));
      }
    }
  });

  it('shows the arrows where tabs are hidden', () => {
    expect(arrows(range(0, 4), 7)).toEqual({ up: false, down: true });
    expect(arrows(range(2, 5), 7)).toEqual({ up: true, down: true });
    expect(arrows(range(2, 6), 7)).toEqual({ up: true, down: false });
  });

  it('reveals a tab above, below or already in view', () => {
    expect(revealTab(range(4, 7), 10, FIT, 1)).toEqual(range(1, 4));
    expect(revealTab(range(4, 7), 10, FIT, 0)).toEqual(range(0, 4));
    expect(revealTab(range(0, 4), 10, FIT, 7)).toEqual(range(4, 7));
    expect(revealTab(range(0, 4), 10, FIT, 9)).toEqual(range(5, 9));
    const r = range(4, 7);
    expect(revealTab(r, 10, FIT, 5)).toBe(r);
  });
});
