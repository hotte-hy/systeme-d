import { useEffect, useRef, type RefObject } from 'react';
import { blockAt, blockSpan, freeIntervals, intervalIndex, type Block, type Grid } from './lanes';

interface BlockDrawingOptions {
  /** The lane at a position within the target, with the world x at that position. */
  laneAt: (x: number, y: number) => { laneId: number; worldX: number } | undefined;
  /** World x at a horizontal position within the target. */
  worldX: (x: number) => number;
  /** Marks of the selected sub-ruler; blocks can only be drawn while one is selected. */
  selectedGrid: () => Grid | undefined;
  blocks: () => Block[];
  onCreate: (laneId: number, span: { start: number; end: number }) => number;
  /** A click (a press and release without dragging) in a lane where no block fits under the pointer. */
  onRefuse: () => void;
  onResize: (id: number, span: { start: number; end: number }) => void;
  /** Called when an existing block is left-clicked or the wheel is rolled over it. */
  onHighlight: (id: number) => void;
  /** Called when an existing block is left-clicked with Ctrl (or Cmd on a Mac) held. */
  onChoose: (id: number) => void;
  /** Shift + drag on a block: the drag got past a click, at this world x; then it goes on, ends or is cancelled. */
  onMoveStart: (id: number, worldX: number) => void;
  onMoveTo: (worldX: number) => void;
  onMoveEnd: () => void;
  onMoveCancel: () => void;
  /** Rolling the wheel over a block changes its pitch by this many semitones (positive = up). */
  onPitchStep: (id: number, semitones: number) => void;
  /** Rolling the wheel over a block with Shift held moves its right edge this many marks (positive = longer). */
  onLengthStep: (id: number, steps: number) => void;
  /** The left button went down on a block, and up again (or the press was cancelled). */
  onPressStart: (id: number) => void;
  onPressEnd: () => void;
  /** The wheel is being rolled over a block. */
  onWheelOver: (id: number) => void;
}

/** A press and release closer than this (in px) is a click, not a drag. */
const CLICK_SLOP_PX = 4;
/** Wheel distance in px for one semitone; one notch of a mouse wheel is usually 100 px. */
const WHEEL_PX_PER_SEMITONE = 100;
/** Wheel distance of one line, for browsers that report the wheel in lines. */
const WHEEL_LINE_PX = 100 / 3;

/**
 * Left press in a lane creates a block over the interval of the selected ruler above the pointer;
 * dragging extends it interval by interval. Left click on a block highlights it; with Ctrl or Cmd it chooses it;
 * Shift + drag moves it along its lane.
 * Rolling the wheel over a block highlights it and moves its pitch up or down.
 */
export function useBlockDrawing(targetRef: RefObject<HTMLElement>, options: BlockDrawingOptions): void {
  const optionsRef = useRef(options);
  optionsRef.current = options;

  useEffect(() => {
    const target = targetRef.current;
    if (!target) return;

    let drawing: {
      pointerId: number;
      blockId: number;
      grid: Grid;
      anchor: number;
      free: { min: number; max: number };
    } | null = null;
    /** A Shift press on a block, with where it went down; started once it was dragged further than a click. */
    let moving: { pointerId: number; x: number; y: number; started: boolean; blockId: number } | null = null;
    /** The pointer holding down a block, which sounds until it is released. */
    let pressing: number | null = null;
    /** A press where no block fits, with where it went down: released there, it was a click and is refused. */
    let refused: { pointerId: number; x: number; y: number } | null = null;

    const localPosition = (e: MouseEvent) => {
      const rect = target.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };

    // Registered in the capture phase so that a press in a lane doesn't also start panning.
    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 || (e.target as Element).closest('input, button')) return;
      const { laneAt, selectedGrid, blocks, onCreate, onHighlight, onChoose, onPressStart } = optionsRef.current;
      const { x, y } = localPosition(e);
      // Ctrl (or Cmd) + click on a block chooses it; elsewhere Ctrl presses are left to useBranchDrag.
      if (e.ctrlKey || e.metaKey) {
        const hit = laneAt(x, y);
        const block = hit && blockAt(blocks(), hit.laneId, hit.worldX);
        if (!block) return;
        e.stopPropagation();
        e.preventDefault();
        onChoose(block.id);
        return;
      }
      const hit = laneAt(x, y);
      if (!hit) return;
      // Shift + press on a block highlights it, silently; dragging it then moves it along its lane.
      const shifted = e.shiftKey ? blockAt(blocks(), hit.laneId, hit.worldX) : undefined;
      if (shifted) {
        e.stopPropagation();
        onHighlight(shifted.id);
        moving = { pointerId: e.pointerId, x, y, started: false, blockId: shifted.id };
        target.setPointerCapture(e.pointerId);
        return;
      }
      // A press on an existing block highlights it and lets it sound until the button is released.
      const existing = blockAt(blocks(), hit.laneId, hit.worldX);
      if (existing) {
        e.stopPropagation();
        onHighlight(existing.id);
        onPressStart(existing.id);
        pressing = e.pointerId;
        target.setPointerCapture(e.pointerId);
        return;
      }
      const grid = selectedGrid();
      if (!grid) return;
      const anchor = intervalIndex(grid, hit.worldX);
      const free = freeIntervals(grid, blocks().filter((b) => b.laneId === hit.laneId), anchor);
      if (!free) {
        refused = { pointerId: e.pointerId, x, y };
        return;
      }

      e.stopPropagation();
      const blockId = onCreate(hit.laneId, blockSpan(grid, anchor, anchor, free));
      drawing = { pointerId: e.pointerId, blockId, grid, anchor, free };
      target.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (moving && e.pointerId === moving.pointerId) {
        const { x, y } = localPosition(e);
        const { worldX, onMoveStart, onMoveTo } = optionsRef.current;
        if (!moving.started) {
          if (Math.hypot(x - moving.x, y - moving.y) < CLICK_SLOP_PX) return;
          moving.started = true;
          onMoveStart(moving.blockId, worldX(moving.x));
        }
        onMoveTo(worldX(x));
        return;
      }
      if (!drawing || e.pointerId !== drawing.pointerId) return;
      const { worldX, onResize } = optionsRef.current;
      const current = intervalIndex(drawing.grid, worldX(localPosition(e).x));
      onResize(drawing.blockId, blockSpan(drawing.grid, drawing.anchor, current, drawing.free));
    };

    const onPointerUp = (e: PointerEvent) => {
      if (moving && e.pointerId === moving.pointerId) {
        if (moving.started) {
          if (e.type === 'pointerup') optionsRef.current.onMoveEnd();
          else optionsRef.current.onMoveCancel();
        }
        moving = null;
      }
      if (drawing && e.pointerId === drawing.pointerId) drawing = null;
      if (refused && e.pointerId === refused.pointerId) {
        const { x, y } = localPosition(e);
        if (Math.hypot(x - refused.x, y - refused.y) < CLICK_SLOP_PX) optionsRef.current.onRefuse();
        refused = null;
      }
      if (e.pointerId === pressing) {
        pressing = null;
        optionsRef.current.onPressEnd();
      }
    };

    // Wheel distance not yet turned into a semitone or a mark, so that trackpads' small steps add up.
    let wheel = { blockId: -1, shift: false, px: 0 };

    // Also in the capture phase, so that the wheel over a block doesn't also scroll the rulers.
    // Ctrl + wheel still zooms, and mostly horizontal trackpad scrolling without Shift still scrolls.
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) return;
      const shift = e.shiftKey;
      if (!shift && Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      const { laneAt, blocks, onHighlight, onPitchStep, onLengthStep, onWheelOver } = optionsRef.current;
      const { x, y } = localPosition(e);
      const hit = laneAt(x, y);
      const block = hit && blockAt(blocks(), hit.laneId, hit.worldX);
      if (!block) return;

      e.preventDefault();
      e.stopPropagation();
      onHighlight(block.id);
      if (!shift) onWheelOver(block.id);
      if (wheel.blockId !== block.id || wheel.shift !== shift) wheel = { blockId: block.id, shift, px: 0 };
      // Browsers send Shift + wheel as sideways scrolling, so it takes the larger of the two.
      const delta = shift && Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      // Rolling away from the user (a negative delta) raises the pitch, or lengthens the block.
      wheel.px -= delta * (e.deltaMode === WheelEvent.DOM_DELTA_LINE ? WHEEL_LINE_PX : 1);
      const steps = Math.trunc(wheel.px / WHEEL_PX_PER_SEMITONE);
      if (steps === 0) return;
      wheel.px -= steps * WHEEL_PX_PER_SEMITONE;
      if (shift) onLengthStep(block.id, steps);
      else onPitchStep(block.id, steps);
    };

    target.addEventListener('wheel', onWheel, { capture: true, passive: false });
    target.addEventListener('pointerdown', onPointerDown, { capture: true });
    target.addEventListener('pointermove', onPointerMove);
    target.addEventListener('pointerup', onPointerUp);
    target.addEventListener('pointercancel', onPointerUp);
    return () => {
      target.removeEventListener('wheel', onWheel, { capture: true });
      target.removeEventListener('pointerdown', onPointerDown, { capture: true });
      target.removeEventListener('pointermove', onPointerMove);
      target.removeEventListener('pointerup', onPointerUp);
      target.removeEventListener('pointercancel', onPointerUp);
    };
  }, [targetRef]);
}
