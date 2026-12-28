import type { Grid } from './rulers';
import { toWorld, type View } from './viewport';

/**
 * Two borders marking an interval, as world positions. A border stays where it was put, whatever happens to the
 * rulers afterwards (a changed ratio or shift, a deleted ruler); moving it in border mode puts it on a mark of the
 * ruler selected then.
 */
export interface Borders {
  left: number;
  right: number;
}

export type BorderSide = keyof Borders;

/** Tolerance for "on a mark", in marks. */
const EPSILON = 1e-9;

/** The x of mark k of the grid; "+ 0" turns a -0 into 0. */
const markX = (grid: Grid, mark: number) => grid.origin + mark * grid.interval + 0;

/**
 * The starting borders on the given ruler: the left one on its leftmost mark in view, the right one on its
 * mark nearest the middle of the view, at least one mark right of the left one.
 */
export function placeBorders(ruler: Grid, view: View, widthPx: number): Borders {
  const left = Math.ceil((toWorld(view, 0) - ruler.origin) / ruler.interval - EPSILON);
  const middle = Math.round((toWorld(view, widthPx / 2) - ruler.origin) / ruler.interval);
  return { left: markX(ruler, left), right: markX(ruler, Math.max(left + 1, middle)) };
}

/**
 * Moves one border this many marks of the given ruler to the right (positive) or left, onto that ruler's marks. From
 * a position between two of its marks, the first step goes to the neighbouring mark. Neither border gets onto or past
 * the other: such a move leaves the borders as they are.
 */
export function moveBorder(borders: Borders, ruler: Grid, side: BorderSide, offset: number): Borders {
  const t = (borders[side] - ruler.origin) / ruler.interval;
  const mark = offset > 0 ? Math.floor(t + EPSILON) + offset : Math.ceil(t - EPSILON) + offset;
  const moved = markX(ruler, mark);
  const tolerance = EPSILON * ruler.interval;
  if (side === 'left' ? moved >= borders.right - tolerance : moved <= borders.left + tolerance) return borders;
  return { ...borders, [side]: moved };
}

/**
 * Puts one border on the mark of the given ruler nearest world position x, as dragging its handle does. Neither
 * border gets onto or past the other: there the border stops on the last mark before it, and if no mark is left
 * between them (or only one behind where it is), it stays where it is.
 */
export function dragBorder(borders: Borders, ruler: Grid, side: BorderSide, x: number): Borders {
  const nearest = Math.round((x - ruler.origin) / ruler.interval);
  let mark: number;
  if (side === 'left') {
    const last = Math.ceil((borders.right - ruler.origin) / ruler.interval - EPSILON) - 1;
    mark = Math.min(nearest, last);
  } else {
    const first = Math.floor((borders.left - ruler.origin) / ruler.interval + EPSILON) + 1;
    mark = Math.max(nearest, first);
  }
  const moved = markX(ruler, mark);
  const tolerance = EPSILON * ruler.interval;
  if (side === 'left' ? moved >= borders.right - tolerance : moved <= borders.left + tolerance) return borders;
  if (Math.abs(moved - borders[side]) <= tolerance) return borders;
  // Stopped before the other border, it doesn't go back the other way, e.g. from between two marks.
  const stopped = mark !== nearest;
  if (stopped && (side === 'left' ? moved < borders.left : moved > borders.right)) return borders;
  return { ...borders, [side]: moved };
}

/**
 * The borders an Alt+drag from world position from to world position to sets: each end on the nearest mark of the
 * given ruler, the left border at the smaller one; null while both ends are on the same mark.
 */
export function spanBorders(ruler: Grid, from: number, to: number): Borders | null {
  const a = Math.round((from - ruler.origin) / ruler.interval);
  const b = Math.round((to - ruler.origin) / ruler.interval);
  if (a === b) return null;
  return { left: markX(ruler, Math.min(a, b)), right: markX(ruler, Math.max(a, b)) };
}
