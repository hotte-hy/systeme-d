/**
 * Which tabs of the tool bar's stack are in view. The stack has room for `fit` tabs and one arrow row, an arrow
 * being half a tab high. With more than `fit` tabs it shows `fit` tabs and one arrow at either end of the list, and
 * ▲, `fit - 1` tabs and ▼ in between. Every step brings exactly one tab into view in its direction, which is why the
 * range is kept as it is and not derived from one offset.
 */

/** The tabs in view, by index, both included. */
export interface TabRange {
  first: number;
  last: number;
}

/** A range that reaches an end of the list becomes that end's range of `fit` tabs and one arrow. */
function settle(first: number, last: number, count: number, fit: number): TabRange {
  if (count <= fit || first <= 0) return { first: 0, last: Math.min(fit, count) - 1 };
  if (last >= count - 1) return { first: count - fit, last: count - 1 };
  return { first, last };
}

/** The top of the list. */
export const initialRange = (count: number, fit: number): TabRange => settle(0, 0, count, fit);

/** One step down (1) or up (-1); at the end of the list it changes nothing. */
export function scrollTabs(range: TabRange, count: number, fit: number, direction: 1 | -1): TabRange {
  if (direction === 1) {
    if (range.last >= count - 1) return range;
    const last = range.last + 1;
    return settle(last - (fit - 2), last, count, fit);
  }
  if (range.first <= 0) return range;
  const first = range.first - 1;
  return settle(first, first + (fit - 2), count, fit);
}

/** Moves the range as little as it can so that the tab at `index` is in view, as steps towards it would. */
export function revealTab(range: TabRange, count: number, fit: number, index: number): TabRange {
  if (index >= range.first && index <= range.last) return range;
  if (index < range.first) return settle(index, index + (fit - 2), count, fit);
  return settle(index - (fit - 2), index, count, fit);
}

/** Which arrows show: ▲ while tabs are hidden above, ▼ while tabs are hidden below. */
export const arrows = (range: TabRange, count: number) => ({ up: range.first > 0, down: range.last < count - 1 });
