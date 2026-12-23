import { useEffect, useRef, useState } from 'react';

/**
 * The element whose explanation is shown for what is under the mouse pointer: the element or the nearest element
 * around it that has a data-help text; over a field's label, the field it labels. Null where nothing has one.
 */
function helpElementAt(target: EventTarget | null): Element | null {
  if (!(target instanceof Element)) return null;
  return target.closest('[data-help]') ?? target.closest('label')?.querySelector('[data-help]') ?? null;
}

/**
 * The explanation of what is under the mouse pointer: the data-help text of the element or of the nearest element
 * around it that has one. Over a field's label, that of the field it labels. Undefined where nothing has one.
 */
export function helpAt(target: EventTarget | null): string | undefined {
  return helpElementAt(target)?.getAttribute('data-help') ?? undefined;
}

const warningListeners = new Set<(text: string) => void>();
const infoListeners = new Set<(text: string | undefined) => void>();

/**
 * Shows information about the rectangle under the mouse pointer in the help window, over whatever it shows otherwise;
 * undefined takes it away again, so that what it covered shows again.
 */
export function showRectangleInfo(text: string | undefined): void {
  for (const listener of infoListeners) listener(text);
}

/**
 * Shows a warning in the help window, e.g. why an action was refused. It stays until the mouse pointer moves onto
 * something that has an explanation, other than what it was on when the warning came.
 */
export function showWarning(text: string): void {
  for (const listener of warningListeners) listener(text);
}

/**
 * What the help window shows: the information about the rectangle under the mouse pointer (see showRectangleInfo),
 * the latest warning while it lasts (see showWarning), and the explanation of what the mouse pointer is over, anywhere
 * in the window (undefined where there is none). A warning that comes about the rectangle under the pointer (or the
 * one a button was pressed on) is shown in place of its information, until the information changes.
 */
export function useHoverHelp(): { info: string | undefined; help: string | undefined; warning: string | undefined } {
  const [info, setInfo] = useState<string | undefined>(undefined);
  const [help, setHelp] = useState<string | undefined>(undefined);
  const [warning, setWarning] = useState<string | undefined>(undefined);
  /** The element with an explanation the pointer is over. */
  const overRef = useRef<Element | null>(null);
  /** While a warning is shown, the element with an explanation the pointer was over when it came, until it leaves it. */
  const warnedOverRef = useRef<Element | null>(null);
  const warningRef = useRef(warning);
  warningRef.current = warning;
  /** The rectangle information a warning came over, which the warning hides while it lasts; undefined if none. */
  const [warnedInfo, setWarnedInfo] = useState<string | undefined>(undefined);
  useEffect(() => {
    /** The rectangle information shown now, the last one shown, and whether a mouse button is held. */
    let current: string | undefined;
    let last: string | undefined;
    let held = false;
    const onButtons = (e: PointerEvent) => {
      held = e.buttons !== 0;
    };
    const onInfo = (text: string | undefined) => {
      current = text;
      if (text !== undefined) {
        // Other information than the warning came over ends its hiding.
        if (text !== last) setWarnedInfo(undefined);
        last = text;
      }
      setInfo(text);
    };
    const onWarning = (text: string) => {
      warnedOverRef.current = overRef.current;
      // The information is hidden while a button is held, e.g. for a refused Ctrl+click on the rectangle.
      setWarnedInfo(current ?? (held ? last : undefined));
      setWarning(text);
    };
    const onOver = (e: MouseEvent) => {
      const element = helpElementAt(e.target);
      overRef.current = element;
      setHelp(element?.getAttribute('data-help') ?? undefined);
      if (warningRef.current === undefined || element === warnedOverRef.current) return;
      if (element) setWarning(undefined);
      else warnedOverRef.current = null;
    };
    // The pointer left the window.
    const onOut = (e: MouseEvent) => {
      if (e.relatedTarget !== null) return;
      overRef.current = null;
      warnedOverRef.current = null;
      setHelp(undefined);
    };
    warningListeners.add(onWarning);
    infoListeners.add(onInfo);
    window.addEventListener('mouseover', onOver);
    window.addEventListener('mouseout', onOut);
    window.addEventListener('pointerdown', onButtons, true);
    window.addEventListener('pointerup', onButtons, true);
    return () => {
      warningListeners.delete(onWarning);
      infoListeners.delete(onInfo);
      window.removeEventListener('mouseover', onOver);
      window.removeEventListener('mouseout', onOut);
      window.removeEventListener('pointerdown', onButtons, true);
      window.removeEventListener('pointerup', onButtons, true);
    };
  }, []);
  const hidden = warning !== undefined && info !== undefined && info === warnedInfo;
  return { info: hidden ? undefined : info, help, warning };
}
