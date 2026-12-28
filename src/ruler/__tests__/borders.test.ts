import { describe, expect, it } from 'vitest';
import { dragBorder, moveBorder, placeBorders, spanBorders } from '../borders';

/** A ruler with marks at 1.5, 2, 2.5, … and one with marks at whole numbers. */
const half = { origin: 1.5, interval: 0.5 };
const whole = { origin: 0, interval: 1 };

describe('borders', () => {
  it('start on the leftmost mark in view and the mark nearest the middle', () => {
    // The view shows world x 1.2 to 6.2: the leftmost mark is 1.5, the middle 3.7 is nearest 3.5.
    expect(placeBorders(half, { offsetX: 1.2, scale: 100 }, 500)).toEqual({ left: 1.5, right: 3.5 });
  });

  it('keep at least one mark between them when they start', () => {
    expect(placeBorders({ origin: 0, interval: 10 }, { offsetX: 0.5, scale: 1 }, 20)).toEqual({ left: 10, right: 20 });
  });

  it('move one mark at a time, but never onto or past each other', () => {
    const borders = { left: 1.5, right: 3.5 };
    expect(moveBorder(borders, half, 'left', 1)).toEqual({ left: 2, right: 3.5 });
    expect(moveBorder(borders, half, 'right', 1)).toEqual({ left: 1.5, right: 4 });
    const close = { left: 2.5, right: 3 };
    expect(moveBorder(close, half, 'left', 1)).toBe(close);
    expect(moveBorder(close, half, 'right', -1)).toBe(close);
  });

  it('move on the marks of the given ruler, leaving the other border where it is', () => {
    const borders = { left: 2, right: 3.5 };
    expect(moveBorder(borders, whole, 'right', 1)).toEqual({ left: 2, right: 4 });
  });

  it('step from between two marks to the neighbouring mark first, e.g. after the rulers changed', () => {
    const borders = { left: 2, right: 3.5 };
    expect(moveBorder(borders, whole, 'right', -1).right).toBe(3);
    expect(moveBorder(borders, whole, 'right', 2).right).toBe(5);
  });
});

describe('dragging a border', () => {
  const borders = { left: 1.5, right: 3.5 };

  it('puts it on the mark nearest the pointer', () => {
    expect(dragBorder(borders, half, 'left', 2.2)).toEqual({ left: 2, right: 3.5 });
    expect(dragBorder(borders, half, 'right', 4.3)).toEqual({ left: 1.5, right: 4.5 });
    expect(dragBorder(borders, whole, 'right', 5.4)).toEqual({ left: 1.5, right: 5 });
  });

  it('stops it on the last mark before the other border', () => {
    expect(dragBorder(borders, half, 'left', 3.6)).toEqual({ left: 3, right: 3.5 });
    expect(dragBorder(borders, half, 'left', 9)).toEqual({ left: 3, right: 3.5 });
    expect(dragBorder(borders, half, 'right', 0)).toEqual({ left: 1.5, right: 2 });
    // The other border between marks: the last whole mark before 3.5 is 3, the first after 1.5 is 2.
    expect(dragBorder(borders, whole, 'left', 7)).toEqual({ left: 3, right: 3.5 });
    expect(dragBorder(borders, whole, 'right', -4)).toEqual({ left: 1.5, right: 2 });
  });

  it('follows the pointer back from there', () => {
    const stopped = dragBorder(borders, half, 'left', 9);
    expect(dragBorder(stopped, half, 'left', 2.4)).toEqual({ left: 2.5, right: 3.5 });
  });

  it('leaves it where it is with no mark between the borders', () => {
    const close = { left: 2.2, right: 2.8 };
    expect(dragBorder(close, whole, 'left', 5)).toBe(close);
    expect(dragBorder(close, whole, 'right', 0)).toBe(close);
  });

  it('leaves the borders as they are when the mark is where the border already is', () => {
    expect(dragBorder(borders, half, 'left', 1.6)).toBe(borders);
  });
});

describe('setting the borders with Alt+drag', () => {
  it('puts both ends on the nearest marks', () => {
    expect(spanBorders(whole, 1.3, 4.6)).toEqual({ left: 1, right: 5 });
    expect(spanBorders(half, 1.6, 2.4)).toEqual({ left: 1.5, right: 2.5 });
  });

  it('puts the left border at the smaller end of a drag to the left', () => {
    expect(spanBorders(whole, 6.2, 2.9)).toEqual({ left: 3, right: 6 });
  });

  it('sets nothing while both ends are on one mark', () => {
    expect(spanBorders(whole, 2.8, 3.3)).toBeNull();
  });
});
