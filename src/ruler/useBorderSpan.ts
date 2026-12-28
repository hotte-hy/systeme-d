import { useEffect, useRef, type RefObject } from 'react';
import type { Borders } from './borders';

interface BorderSpanOptions {
  /** Whether a position within the target is along the rulers, where Alt+drag sets the borders. */
  inRulers: (x: number, y: number) => boolean;
  /** The borders a drag from world position from to the pointer's x within the target would set, or null. */
  span: (from: number, x: number) => Borders | null;
  /** The world position of an x within the target. */
  worldX: (x: number) => number;
  /** Shows the borders the drag would set now, or takes them away (null). */
  onPreview: (borders: Borders | null) => void;
  /** Sets the borders when the button is released. */
  onSet: (borders: Borders) => void;
}

/**
 * Alt + drag along the rulers sets both borders: dashed lines show where they would go while dragging, and releasing
 * the button sets them there. Plain and Ctrl drags are left to panning and to useBranchDrag.
 */
export function useBorderSpan(targetRef: RefObject<HTMLElement>, options: BorderSpanOptions): void {
  const optionsRef = useRef(options);
  optionsRef.current = options;

  useEffect(() => {
    const target = targetRef.current;
    if (!target) return;

    let drag: { pointerId: number; from: number; span: Borders | null } | null = null;
    /** Whether an Alt+drag happened while Alt was held, so that releasing Alt doesn't focus the browser's menu. */
    let dragged = false;

    const localX = (e: PointerEvent) => e.clientX - target.getBoundingClientRect().left;

    // In the capture phase, so that the press doesn't also start panning.
    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 || !e.altKey || e.ctrlKey || e.metaKey || (e.target as Element).closest('input, button')) return;
      const rect = target.getBoundingClientRect();
      const x = e.clientX - rect.left;
      if (!optionsRef.current.inRulers(x, e.clientY - rect.top)) return;
      e.stopPropagation();
      e.preventDefault();
      drag = { pointerId: e.pointerId, from: optionsRef.current.worldX(x), span: null };
      dragged = true;
      target.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.pointerId) return;
      drag.span = optionsRef.current.span(drag.from, localX(e));
      optionsRef.current.onPreview(drag.span);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.pointerId) return;
      const { span } = drag;
      drag = null;
      optionsRef.current.onPreview(null);
      if (span && e.type === 'pointerup') optionsRef.current.onSet(span);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key !== 'Alt') return;
      if (dragged) e.preventDefault();
      dragged = false;
    };

    target.addEventListener('pointerdown', onPointerDown, { capture: true });
    target.addEventListener('pointermove', onPointerMove);
    target.addEventListener('pointerup', onPointerUp);
    target.addEventListener('pointercancel', onPointerUp);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      target.removeEventListener('pointerdown', onPointerDown, { capture: true });
      target.removeEventListener('pointermove', onPointerMove);
      target.removeEventListener('pointerup', onPointerUp);
      target.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [targetRef]);
}
