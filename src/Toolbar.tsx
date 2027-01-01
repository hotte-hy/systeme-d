import { flushSync } from 'react-dom';
import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { DRUMS, isKit, kitPieces, pieceFor, type Drum } from './drums';
import { DEFAULT_MODE, isOverlayMode, MODE_COMMANDS, type Command, MODE_KEYS, MODE_LABELS, MODE_SUMMARIES, MODES, readModeKey, type Mode } from './modes';
import { isKey, MAJOR_KEYS, MINOR_KEYS, type Key } from './keys';
import { MAX_PITCH, MIN_PITCH, parsePitch, pitchName } from './pitch';
import { MAX_BPM, MIN_BPM, parseBpm } from './playback';
import { isPlacement, nextPlacement, PLACEMENT_LABELS, PLACEMENTS, type Placement } from './ruler/pattern';
import { cleanProjectName } from './project';
import { isVoiceText } from './xsampa';
import { formatChord, parseChord, type Chord } from './chord';
import { hasChords, isSound, SOUND_LABELS, SOUNDS, type Sound } from './sound';
import { FIRST_MARK } from './ruler/viewport';
import { HelpOverlay } from './HelpOverlay';
import { AboutOverlay } from './AboutOverlay';
import { TextOverlay } from './TextOverlay';
import whatText from './assets/what.md?raw';
import whyText from './assets/y.md?raw';
import { useHoverHelp } from './hoverHelp';
import { arrows, initialRange, revealTab, scrollTabs, type TabRange } from './tabScroll';

/** How far j and k scroll the help, why and what overlays. */
const HELP_SCROLL_STEP_PX = 60;

/**
 * The tabs of the tool bar, stacked on its left. At most one is open: its controls then show in a stack right of the
 * tabs, and the help window takes the rest of the width.
 */
const TOOLBAR_TABS = ['mode', 'transport', 'rectangles', 'lanes', 'sheet', 'project', 'info'] as const;
type ToolbarTab = (typeof TOOLBAR_TABS)[number];
/**
 * Three tabs are buttons without controls of their own, and scroll with the others: Show borders (or Hide borders)
 * and Play (or Stop) on top of the tabs with controls, and Help, which opens the overview of the keys, below them.
 */
const STACK_SIZE = TOOLBAR_TABS.length + 3;
const PLAY_INDEX = 1;
/** Where a tab with controls is in the stack, below the Show borders and Play tabs; the mode tab comes first. */
const stackIndex = (tab: ToolbarTab) => TOOLBAR_TABS.indexOf(tab) + 2;
const HELP_INDEX = STACK_SIZE - 1;

/** How many tabs the stack has room for; with more, it scrolls, and grows by an arrow row (see tabScroll.ts). */
const TABS_IN_VIEW = 5;
/** How far the wheel rolls over the tabs for one step; one event never steps more than once. */
const TAB_WHEEL_STEP_PX = 50;
/** After this long without wheel events over the tabs, the rolled distance starts from nothing again. */
const TAB_WHEEL_PAUSE_MS = 200;

/** The mode tab's label is the mode's name; see the stack. */
const TAB_LABELS: Record<ToolbarTab, string> = {
  mode: 'Mode',
  transport: 'Transport',
  rectangles: 'Rectangles',
  lanes: 'Lanes',
  sheet: 'Sheet',
  project: 'Project',
  info: 'Info',
};

const TAB_HELP: Record<ToolbarTab, string> = {
  mode: `The current mode, which decides what the keys do; click to choose another one, or type m and then ${MODES.map((m) => `${MODE_KEYS[m]} for ${MODE_LABELS[m]}`).join(', ')}`,
  transport: 'Go to mark, Loop and BPM. Click again, or press Esc, to close',
  rectangles: 'Pitch, chord, X-SAMPA and lyric of the highlighted rectangle, and the placement for pasting. Click again, or press Esc, to close',
  lanes: 'New lanes, key and sound of the selected lane, segmentation and the BPM lane. Click again, or press Esc, to close',
  sheet: 'Name, new sheet, copy, MIDI and score export of the worksheet. Click again, or press Esc, to close',
  project: 'Name, save, open and new. Click again, or press Esc, to close',
  info: "Show the project's or the current worksheet's information text in the info window. Click again, or press Esc, to close",
};

interface ToolbarProps {
  onGoToMark: (mark: number) => void;
  playing: boolean;
  /**
   * Starts playback at the mark in the Go to mark field; without one (an empty field), at the left border while the
   * borders are shown, else at the first mark.
   */
  onPlay: (fromMark?: number) => void;
  onStop: () => void;
  /** Whether the borders are shown; the Show borders tab shows or hides them. */
  bordersShown: boolean;
  onToggleBorders: () => void;
  /** Whether playback starts again at its start when it reaches its end. */
  loop: boolean;
  onLoopChange: (loop: boolean) => void;
  /** How pastes place what was copied against the rulers. */
  placement: Placement;
  onPlacementChange: (placement: Placement) => void;
  bpm: number;
  onBpmChange: (bpm: number) => void;
  onNewLane: () => void;
  /** Whether the lanes show their segment lines in an upper part. */
  segmentation: boolean;
  onSegmentationChange: (segmentation: boolean) => void;
  /** Whether the BPM lane is shown below the rulers. */
  bpmLane: boolean;
  onBpmLaneChange: (bpmLane: boolean) => void;
  /** Called with every mode that is set, help included. */
  onModeChange: (mode: Mode) => void;
  /** Called when a mode is set, e.g. to select the top lane in lane mode. */
  onModeEnter: (mode: Mode) => void;
  /** Called when a mode is left for another one; looking at the help in between doesn't count as leaving. */
  onModeLeave: (mode: Mode) => void;
  /** A key read as a command of a mode; true when next mode has put a rectangle whose pitch is to be set. */
  onCommand: (mode: Mode, command: Command) => number | undefined;
  /** Id of the highlighted block; undefined while no block is highlighted. */
  blockId: number | undefined;
  /** The Pitch field was left after next mode had put a rectangle, whether its pitch was confirmed or not. */
  onPitchDone: () => void;
  /** Key of the selected lane; undefined while no lane is selected. */
  laneKey: Key | undefined;
  onKeyChange: (key: Key) => void;
  /** Sound of the selected lane; undefined while no lane is selected. */
  laneSound: Sound | undefined;
  onSoundChange: (sound: Sound) => void;
  /** Pitch of the highlighted block; undefined while no block is highlighted. */
  pitch: number | undefined;
  /** Key of the highlighted block's lane; the pitch names are spelled in it. */
  pitchKey: Key | undefined;
  /** Sound of the highlighted block's lane; in a drum or metronome lane the list offers the kit's pieces instead of notes. */
  pitchSound: Sound | undefined;
  onPitchChange: (pitch: number) => void;
  /** Sung text of the highlighted block; it can only be edited in voice lanes. */
  text: string | undefined;
  onTextChange: (text: string) => void;
  /** Lyric of the highlighted block, in the normal spelling of its language; it can only be edited in voice lanes. */
  lyric: string | undefined;
  onLyricChange: (lyric: string) => void;
  /** Chord of the highlighted block; it can only be edited in lanes with a waveform or marimba sound. */
  chord: Chord | undefined;
  onChordChange: (chord: Chord) => void;
  projectName: string;
  onProjectNameChange: (name: string) => void;
  onSave: () => void;
  onOpen: (file: File) => void;
  /** Saves a security copy and starts over with only the main ruler; the tool bar then sets depeche mode. */
  onNew: () => void;
  /** Downloads the rectangles as MIDI files. */
  onMidiExport: () => void;
  /** Downloads the rectangles as a LilyPond score. */
  onScoreExport: () => void;
  /** Name of the current worksheet. */
  sheetName: string;
  onSheetNameChange: (name: string) => void;
  /** Adds an empty worksheet after the current one. */
  onNewSheet: () => void;
  /** Adds a copy of the current worksheet after it. */
  onCopySheet: () => void;
  /** While true, e.g. while the list of worksheets is open, the tool bar leaves the keys alone. */
  keysTaken: boolean;
  /** The project's information text, shown and edited in the info window. */
  projectInfo: string;
  onProjectInfoChange: (info: string) => void;
  /** The current worksheet's information text. */
  sheetInfo: string;
  onSheetInfoChange: (info: string) => void;
}

/** Highest pitch first, so that up in the list is up in pitch, like rolling the wheel away from you. */
const PITCHES_HIGH_TO_LOW = Array.from({ length: MAX_PITCH - MIN_PITCH + 1 }, (_, i) => MAX_PITCH - i);

/** Accepts a whole number of at least FIRST_MARK; returns null for anything else. */
export function parseMark(text: string): number | null {
  if (!/^\s*\d+\s*$/.test(text)) return null;
  const mark = Number(text);
  return Number.isSafeInteger(mark) && mark >= FIRST_MARK ? mark : null;
}

/** What the app can ask of the tool bar: changeMode sets a mode as m and a mode key do, e.g. for Ctrl+click. */
export interface ToolbarHandle {
  changeMode: (mode: Mode) => void;
}

/** Controls below the rulers. The bar itself has no visible frame, only its content. */
export const Toolbar = forwardRef<ToolbarHandle, ToolbarProps>(function Toolbar({
  onGoToMark,
  playing,
  onPlay,
  onStop,
  bordersShown,
  onToggleBorders,
  loop,
  onLoopChange,
  placement,
  onPlacementChange,
  bpm,
  onBpmChange,
  onNewLane,
  segmentation,
  onSegmentationChange,
  bpmLane,
  onBpmLaneChange,
  onModeChange,
  onModeEnter,
  onModeLeave,
  onCommand,
  onPitchDone,
  blockId,
  laneKey,
  onKeyChange,
  laneSound,
  onSoundChange,
  pitch,
  pitchKey,
  pitchSound,
  onPitchChange,
  text: blockText,
  onTextChange,
  lyric: blockLyric,
  onLyricChange,
  chord,
  onChordChange,
  projectName,
  onProjectNameChange,
  onSave,
  onOpen,
  onNew,
  onMidiExport,
  onScoreExport,
  sheetName,
  onSheetNameChange,
  onNewSheet,
  onCopySheet,
  keysTaken,
  projectInfo,
  onProjectInfoChange,
  sheetInfo,
  onSheetInfoChange,
}, ref) {
  const sheetInputRef = useRef<HTMLInputElement>(null);
  const keysTakenRef = useRef(keysTaken);
  keysTakenRef.current = keysTaken;
  /** The explanation of the element under the mouse pointer, shown in the help window. */
  const { info: rectangleInfo, help: hoverHelp, warning } = useHoverHelp();
  const [text, setText] = useState('');
  const [invalid, setInvalid] = useState(false);
  const markInputRef = useRef<HTMLInputElement>(null);
  const [markFocused, setMarkFocused] = useState(false);
  const [mode, setMode] = useState<Mode>(DEFAULT_MODE);
  /** An "m" was typed; the next key names the mode. */
  const [modePending, setModePending] = useState(false);
  // The key listener reads these between renders.
  const modeRef = useRef(mode);
  const modePendingRef = useRef(modePending);
  const helpRef = useRef<HTMLDivElement>(null);
  /** Which text the info window shows; not saved. */
  const [infoShown, setInfoShown] = useState<'project' | 'sheet'>('project');
  const infoText = infoShown === 'project' ? projectInfo : sheetInfo;
  /** The info window is hidden, and the help window takes its room; not saved. */
  const [infoHidden, setInfoHidden] = useState(false);
  /** Shows a text in the info window, showing the window if it is hidden. */
  const showInfo = (which: 'project' | 'sheet') => {
    setInfoShown(which);
    setInfoHidden(false);
  };
  /** Hides the info window; an edit going on ends. */
  const hideInfo = () => {
    infoTextRef.current?.blur();
    setInfoHidden(true);
  };
  /** The info text is being edited: the text box has the keys. */
  const [infoEditing, setInfoEditingState] = useState(false);
  const infoEditingRef = useRef(false);
  const setInfoEditing = (editing: boolean) => {
    infoEditingRef.current = editing;
    setInfoEditingState(editing);
  };
  const infoTextRef = useRef<HTMLTextAreaElement>(null);
  /** Which of the info and help windows gets two thirds of their room: the one the mouse pointer entered last. */
  const [wide, setWide] = useState<'info' | 'help'>('help');
  /** Edits the text shown in the info window, with the cursor at its end. */
  const startInfoEdit = () => {
    // A hidden window is shown first, as the text box can only take the keys once it is there.
    flushSync(() => setInfoHidden(false));
    const text = infoTextRef.current;
    if (!text) return;
    text.focus();
    text.setSelectionRange(text.value.length, text.value.length);
  };
  /** The open tab, or null while only the tabs show; the key listener reads the ref. */
  const [openTab, setOpenTabState] = useState<ToolbarTab | null>(null);
  const openTabRef = useRef(openTab);
  /** The open tab was opened by a key that went to one of its fields; leaving its fields closes it again. */
  const openedByKeyRef = useRef(false);
  /** Focuses a field of a tab a key has just opened, once its controls are shown. */
  const afterOpenRef = useRef<(() => void) | null>(null);
  /** The tabs in view, when there are more than fit; the wheel listener reads the ref. */
  const [tabRange, setTabRangeState] = useState<TabRange>(() => initialRange(STACK_SIZE, TABS_IN_VIEW));
  const tabRangeRef = useRef(tabRange);
  const setTabRange = (range: TabRange) => {
    tabRangeRef.current = range;
    setTabRangeState(range);
  };
  const stepTabs = (direction: 1 | -1) => setTabRange(scrollTabs(tabRangeRef.current, STACK_SIZE, TABS_IN_VIEW, direction));
  const tabsRef = useRef<HTMLDivElement>(null);
  // The wheel over the tabs scrolls them a tab at a time; a trackpad's small rolls add up to a step.
  useEffect(() => {
    const tabs = tabsRef.current;
    if (!tabs) return;
    let rolled = 0;
    let lastTime = 0;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaMode === WheelEvent.DOM_DELTA_LINE ? e.deltaY * 16 : e.deltaMode === WheelEvent.DOM_DELTA_PAGE ? e.deltaY * 400 : e.deltaY;
      if (e.timeStamp - lastTime > TAB_WHEEL_PAUSE_MS || Math.sign(delta) !== Math.sign(rolled)) rolled = 0;
      lastTime = e.timeStamp;
      rolled += delta;
      if (Math.abs(rolled) < TAB_WHEEL_STEP_PX) return;
      stepTabs(rolled > 0 ? 1 : -1);
      rolled = 0;
    };
    tabs.addEventListener('wheel', onWheel, { passive: false });
    return () => tabs.removeEventListener('wheel', onWheel);
  }, []);
  const setTab = (tab: ToolbarTab | null, byKey = false) => {
    // A tab opened by a key may be scrolled out of the stack.
    if (tab !== null) setTabRange(revealTab(tabRangeRef.current, STACK_SIZE, TABS_IN_VIEW, stackIndex(tab)));
    openTabRef.current = tab;
    openedByKeyRef.current = byKey;
    setOpenTabState(tab);
  };
  /** A key goes to a field of the tab: opens the tab if it isn't open, then focuses the field. */
  const openTabFor = (tab: ToolbarTab, focus: () => void) => {
    if (openTabRef.current === tab) {
      focus();
      return;
    }
    setTab(tab, true);
    afterOpenRef.current = focus;
  };
  useLayoutEffect(() => {
    const focus = afterOpenRef.current;
    afterOpenRef.current = null;
    focus?.();
  }, [openTab]);
  /** The mode before help, about, why or what mode, which Escape goes back to. */
  const modeBeforeHelpRef = useRef<Mode>(DEFAULT_MODE);
  const onCommandRef = useRef(onCommand);
  onCommandRef.current = onCommand;
  const onPitchDoneRef = useRef(onPitchDone);
  onPitchDoneRef.current = onPitchDone;
  /** Next mode's new rectangle is getting its pitch; leaving the Pitch field moves the green line on. */
  const nextPitchRef = useRef(false);
  const leavePitchField = () => {
    if (!nextPitchRef.current) return;
    nextPitchRef.current = false;
    onPitchDoneRef.current();
  };
  /** A rectangle next mode has just put, whose Pitch field opens as soon as the fields show it. */
  const pendingPitchBlockRef = useRef<number | null>(null);
  // Runs after the render in which the fields (fieldsRef) belong to the new rectangle, which may be on another
  // lane, e.g. a drum lane, than the rectangle highlighted before.
  useEffect(() => {
    if (blockId === undefined || pendingPitchBlockRef.current !== blockId) return;
    pendingPitchBlockRef.current = null;
    nextPitchRef.current = true;
    if (!startPitch()) leavePitchField();
  }, [blockId]);
  const loopRef = useRef({ loop, onLoopChange });
  loopRef.current = { loop, onLoopChange };
  const placementRef = useRef({ placement, onPlacementChange });
  placementRef.current = { placement, onPlacementChange };
  const fileInputRef = useRef<HTMLInputElement>(null);
  /** The kit of the highlighted block's lane (drums or metronome), whose pieces the Pitch list offers; null otherwise. */
  const kit = isKit(pitchSound) ? pitchSound : null;
  const textEditable = blockText !== undefined && pitchSound === 'voice';
  const [textDraft, setTextDraft] = useState(blockText ?? '');
  const textInvalid = textEditable && !isVoiceText(textDraft);
  // Show the text of a newly highlighted block; the user's own typing changes it to the same text.
  useEffect(() => {
    setTextDraft((draft) => (draft === blockText ? draft : (blockText ?? '')));
  }, [blockText]);
  const [lyricDraft, setLyricDraft] = useState(blockLyric ?? '');
  // Likewise for the lyric, which can be any text.
  useEffect(() => {
    setLyricDraft((draft) => (draft === blockLyric ? draft : (blockLyric ?? '')));
  }, [blockLyric]);
  const lyricInputRef = useRef<HTMLInputElement>(null);
  const [lyricFocused, setLyricFocused] = useState(false);
  const pitchSelectRef = useRef<HTMLSelectElement>(null);
  const [pitchFocused, setPitchFocused] = useState(false);
  /** The pitch being typed after p in content mode; null while the Pitch list is shown. */
  const [pitchEntry, setPitchEntry] = useState<string | null>(null);
  const [pitchEntryInvalid, setPitchEntryInvalid] = useState(false);
  /** The drum chosen in content mode, in a drum lane, until Enter makes it the rectangle's; null otherwise. */
  const [drumEntry, setDrumEntry] = useState<number | null>(null);
  const textInputRef = useRef<HTMLInputElement>(null);
  const [textFocused, setTextFocused] = useState(false);
  // A typed pitch belongs to the rectangle it was started on.
  useEffect(() => {
    if (pitch === undefined || kit) setPitchEntry(null);
    if (pitch === undefined || !kit) setDrumEntry(null);
  }, [pitch, kit]);
  const chordEditable = chord !== undefined && pitchSound !== undefined && hasChords(pitchSound);
  const chordText = chord === undefined ? '' : formatChord(chord);
  const [chordDraft, setChordDraft] = useState(chordText);
  const chordInvalid = chordEditable && parseChord(chordDraft) === null;
  // Show the chord of a newly highlighted block; the user's own typing changes it to the same chord.
  useEffect(() => {
    setChordDraft((draft) => {
      const typed = parseChord(draft);
      return typed !== null && formatChord(typed) === chordText ? draft : chordText;
    });
  }, [chordText]);
  const chordInputRef = useRef<HTMLInputElement>(null);
  const [chordFocused, setChordFocused] = useState(false);
  // The key listener reads these between renders.
  const fieldsRef = useRef({ pitch, kit, textEditable, chordEditable, onPitchChange });
  fieldsRef.current = { pitch, kit, textEditable, chordEditable, onPitchChange };
  const keyless = laneKey === undefined || isKit(laneSound);
  const nameInvalid = cleanProjectName(projectName) === null;
  const [bpmText, setBpmText] = useState(String(bpm));
  const bpmInvalid = parseBpm(bpmText) === null;
  // Show a BPM that changed elsewhere, e.g. by opening a project; the user's own typing changes it to the same value.
  useEffect(() => {
    setBpmText((text) => (parseBpm(text) === bpm ? text : String(bpm)));
  }, [bpm]);

  /** Focuses the Go to mark field with its text selected for typing over. */
  const focusMark = () =>
    openTabFor('transport', () => {
      markInputRef.current?.focus();
      markInputRef.current?.select();
    });

  /**
   * Content mode's p: in a drum lane the Pitch list takes the keys, to choose a drum with the arrow keys or the drum
   * keys and confirm it with Enter; elsewhere a pitch is typed, e.g. 5a#, in a text field shown in its place.
   */
  const startPitch = (): boolean => {
    const { pitch, kit } = fieldsRef.current;
    if (pitch === undefined) return false;
    if (kit) {
      if (document.activeElement !== pitchSelectRef.current) setDrumEntry(pieceFor(kit, pitch).pitch);
      openTabFor('rectangles', () => pitchSelectRef.current?.focus());
    } else {
      // The field for typing the pitch focuses itself when it appears.
      openTabFor('rectangles', () => {});
      setPitchEntry('');
      setPitchEntryInvalid(false);
    }
    return true;
  };

  /** Content mode's drum keys: in a drum lane, the Pitch list shows that drum; Enter makes it the rectangle's. */
  const chooseDrum = (name: Drum['name']) => {
    const { pitch, kit } = fieldsRef.current;
    const drum = DRUMS.find((d) => d.name === name);
    if (pitch === undefined || kit !== 'drums' || !drum) return;
    setDrumEntry(drum.pitch);
    openTabFor('rectangles', () => pitchSelectRef.current?.focus());
  };

  /** Content mode's v: the Chord field takes the keys, if the highlighted rectangle is in a lane with a waveform or the marimba. */
  const startChord = () => {
    if (!fieldsRef.current.chordEditable) return;
    openTabFor('rectangles', () => {
      chordInputRef.current?.focus();
      chordInputRef.current?.select();
    });
  };

  /** Content mode's t: the X-SAMPA field takes the keys, if the highlighted rectangle is in a voice lane. */
  const startText = () => {
    if (!fieldsRef.current.textEditable) return;
    openTabFor('rectangles', () => {
      textInputRef.current?.focus();
      textInputRef.current?.select();
    });
  };

  /** Content mode's n: the Lyric field takes the keys, if the highlighted rectangle is in a voice lane. */
  const startLyric = () => {
    if (!fieldsRef.current.textEditable) return;
    openTabFor('rectangles', () => {
      lyricInputRef.current?.focus();
      lyricInputRef.current?.select();
    });
  };

  /** Sheet mode's s: the Sheet field takes the keys, to rename the worksheet. */
  const startSheetName = () =>
    openTabFor('sheet', () => {
      sheetInputRef.current?.focus();
      sheetInputRef.current?.select();
    });

  /** Sets a mode; going back to the mode before help or about keeps that mode's state, e.g. the selected lane. */
  const changeMode = (next: Mode, prepare = true) => {
    const left = isOverlayMode(modeRef.current) ? modeBeforeHelpRef.current : modeRef.current;
    if (!isOverlayMode(next) && next !== left) onModeLeave(left);
    if (isOverlayMode(next) && !isOverlayMode(modeRef.current)) modeBeforeHelpRef.current = modeRef.current;
    // The overview and the boxes show over the tool bar.
    if (isOverlayMode(next)) setTab(null);
    modeRef.current = next;
    setMode(next);
    onModeChange(next);
    const active = document.activeElement;
    if (
      active === markInputRef.current ||
      active === pitchSelectRef.current ||
      active === chordInputRef.current ||
      active === textInputRef.current ||
      active === lyricInputRef.current ||
      active === sheetInputRef.current
    ) {
      (active as HTMLElement).blur();
    }
    setPitchEntry(null);
    if (prepare) onModeEnter(next);
  };

  const setPending = (pending: boolean) => {
    modePendingRef.current = pending;
    setModePending(pending);
    // The mode tab shows that the next key names the mode.
    if (pending) setTabRange(revealTab(tabRangeRef.current, STACK_SIZE, TABS_IN_VIEW, stackIndex('mode')));
  };

  useImperativeHandle(ref, () => ({
    changeMode: (next: Mode) => {
      setPending(false);
      if (next !== modeRef.current) changeMode(next);
    },
  }));

  // "m" starts a mode command anywhere except in fields where letters are text; other keys are commands of the
  // mode (see MODE_COMMANDS).
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Esc closes the open tab, before it is a command of the mode; in a text field, or the Pitch list, it first
      // only leaves the field.
      if (e.key === 'Escape' && openTabRef.current !== null && !e.isComposing && !keysTakenRef.current) {
        const target = e.target instanceof Element ? e.target : null;
        // In the info window, Esc only ends editing.
        const inField =
          (!!target?.closest('.toolbar-panel') && (target.matches('input, textarea') || target === pitchSelectRef.current)) ||
          target === infoTextRef.current;
        if (!inField) {
          e.preventDefault();
          e.stopPropagation();
          setTab(null);
          return;
        }
      }
      // Ctrl+Z undoes and Ctrl+Y or Ctrl+Shift+Z redoes the last change to the work, except in text fields, which
      // keep their own undo.
      const key = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.isComposing && (key === 'z' || key === 'y')) {
        const target = e.target instanceof Element ? e.target : null;
        if (target?.closest('textarea, [contenteditable="true"], input:not([type="range"]):not([type="checkbox"]):not([type="radio"])')) return;
        e.preventDefault();
        onCommandRef.current(modeRef.current, { action: key === 'y' || e.shiftKey ? 'redo' : 'undo' });
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing || keysTakenRef.current) return;
      const target = e.target instanceof Element ? e.target : null;
      const inLetterField =
        target !== markInputRef.current &&
        !!target?.closest('textarea, input:not([inputmode="numeric"]):not([inputmode="decimal"])');
      if (!inLetterField) {
        const result = readModeKey(modePendingRef.current, e.key);
        if (result.pending !== modePendingRef.current) setPending(result.pending);
        if (result.consumed) {
          e.preventDefault();
          e.stopPropagation();
          if (result.mode) changeMode(result.mode);
        }
        if (result.consumed || result.pending) return;
      }
      // In next mode the Pitch list of a drum lane also takes content mode's drum keys.
      const drumCommand = MODE_COMMANDS.content[e.key.toLowerCase()];
      const command =
        modeRef.current === 'next' && target === pitchSelectRef.current && drumCommand?.action === 'drum'
          ? drumCommand
          : MODE_COMMANDS[modeRef.current]?.[e.key.toLowerCase()];
      if (command && !inLetterField) {
        e.preventDefault();
        e.stopPropagation();
        // Other commands, e.g. highlighting another rectangle, leave the Pitch list and drop a drum not yet confirmed.
        if (command.action !== 'drum' && command.action !== 'pitch' && document.activeElement === pitchSelectRef.current) {
          pitchSelectRef.current?.blur();
        }
        if (command.action === 'scroll') helpRef.current?.scrollBy({ top: command.offset * HELP_SCROLL_STEP_PX });
        else if (command.action === 'leave') changeMode(modeBeforeHelpRef.current, false);
        else if (command.action === 'loop') loopRef.current.onLoopChange(!loopRef.current.loop);
        else if (command.action === 'placement') placementRef.current.onPlacementChange(nextPlacement(placementRef.current.placement));
        else if (command.action === 'mark') focusMark();
        else if (command.action === 'pitch') startPitch();
        else if (command.action === 'text') startText();
        else if (command.action === 'lyric') startLyric();
        else if (command.action === 'sheetName') startSheetName();
        else if (command.action === 'showInfo') showInfo(command.of);
        else if (command.action === 'hideInfo') hideInfo();
        else if (command.action === 'editInfo') startInfoEdit();
        else if (command.action === 'chord') startChord();
        else if (command.action === 'drum') chooseDrum(command.drum);
        else {
          // Next mode put a rectangle; its Pitch field opens once it is highlighted (see below).
          const blockId = onCommandRef.current(modeRef.current, command);
          if (blockId !== undefined) pendingPitchBlockRef.current = blockId;
        }
        return;
      }
      // While the overview, the about box, the why box or the what box is open, other keys don't change the work behind it.
      if (isOverlayMode(modeRef.current) && !inLetterField && (e.key.length === 1 || e.key.startsWith('Arrow'))) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    // Capture, so that the keys of a mode command never reach the rulers' own shortcuts.
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, []);

  const pitchClasses = ['toolbar-select', pitchFocused && 'active'].filter(Boolean).join(' ');
  const pitchEntryClasses = ['toolbar-input pitch active', pitchEntryInvalid && 'invalid'].filter(Boolean).join(' ');
  const chordClasses = ['toolbar-input chord', chordInvalid && 'invalid', chordFocused && 'active'].filter(Boolean).join(' ');
  const textClasses = ['toolbar-input text', textInvalid && 'invalid', textFocused && 'active'].filter(Boolean).join(' ');
  const lyricClasses = ['toolbar-input lyric', lyricFocused && 'active'].filter(Boolean).join(' ');
  const markClasses = ['toolbar-input', invalid && 'invalid', markFocused && 'active'].filter(Boolean).join(' ');

  const tabArrows = arrows(tabRange, STACK_SIZE);

  const play = () => {
    if (text.trim() === '') {
      onPlay(undefined);
      return;
    }
    const mark = parseMark(text);
    if (mark !== null) {
      onPlay(mark);
      return;
    }
    // Show the Go to mark field and what is wrong in it; leaving it closes the Transport tab again if it was closed.
    setInvalid(true);
    focusMark();
  };

  return (
    <footer
      className={['toolbar', openTab !== null && 'tab-open', infoHidden && 'info-hidden'].filter(Boolean).join(' ')}
      style={{ '--info-fr': wide === 'info' ? '2fr' : '1fr', '--help-fr': wide === 'info' ? '1fr' : '2fr' } as CSSProperties}
    >
      {mode === 'help' && <HelpOverlay ref={helpRef} />}
      {mode === 'about' && <AboutOverlay />}
      {mode === 'why' && <TextOverlay ref={helpRef} text={whyText} className="why-overlay" label="Why Système D" />}
      {mode === 'what' && <TextOverlay ref={helpRef} text={whatText} className="what-overlay" label="What is in Système D" />}
      <div
        ref={tabsRef}
        className={STACK_SIZE > TABS_IN_VIEW ? 'toolbar-tabs scrolling' : 'toolbar-tabs'}
        style={{ '--tabs-in-view': TABS_IN_VIEW } as CSSProperties}
        role="tablist"
        aria-orientation="vertical"
      >
        {tabArrows.up && (
          <button
            type="button"
            className="toolbar-tab-arrow up"
            aria-label="Show the tabs above"
            data-help="Show the tabs above; rolling the wheel over the tabs does the same"
            onClick={() => stepTabs(-1)}
          />
        )}
        <button
          type="button"
          hidden={tabRange.first > 0}
          className="toolbar-tab"
          data-help={
            bordersShown
              ? 'Hide the borders; playback and pattern mode then use the whole work (r in border mode does the same)'
              : 'Show two borders on marks of the selected ruler, without changing the mode; drag their circles to move them. Playback, Loop and pattern mode work between them'
          }
          onClick={onToggleBorders}
        >
          {/* Both labels take room, so the stack keeps its width when the label changes. */}
          <span className="toolbar-tab-labels">
            <span>{bordersShown ? 'Hide borders' : 'Show borders'}</span>
            <span aria-hidden="true">{bordersShown ? 'Show borders' : 'Hide borders'}</span>
          </span>
        </button>
        <button
          type="button"
          hidden={tabRange.first > PLAY_INDEX}
          className="toolbar-tab"
          data-help={
            playing
              ? 'Stop playback'
              : 'Play from the mark in the Go to mark field of the Transport tab, or from mark 1 if it is empty. While the borders are shown, it plays up to the right border, from the left one if the field is empty, and with Loop on again from the left border'
          }
          onClick={playing ? onStop : play}
        >
          <span className="toolbar-tab-labels">
            <span>{playing ? 'Stop' : 'Play'}</span>
            <span aria-hidden="true">{playing ? 'Play' : 'Stop'}</span>
          </span>
        </button>
        {TOOLBAR_TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            hidden={stackIndex(tab) < tabRange.first || stackIndex(tab) > tabRange.last}
            id={`toolbar-tab-${tab}`}
            aria-selected={openTab === tab}
            aria-controls={`toolbar-panel-${tab}`}
            className={['toolbar-tab', openTab === tab && 'open', tab === 'mode' && modePending && 'pending'].filter(Boolean).join(' ')}
            data-help={TAB_HELP[tab]}
            onClick={() => setTab(openTabRef.current === tab ? null : tab)}
          >
            {tab === 'mode' ? (
              // Every mode's name takes room, so the stack keeps its width when the mode changes.
              <span className="toolbar-tab-labels">
                <span>{MODE_LABELS[mode]} Mode</span>
                {MODES.map((m) => (
                  <span key={m} aria-hidden="true">
                    {MODE_LABELS[m]} Mode
                  </span>
                ))}
              </span>
            ) : (
              TAB_LABELS[tab]
            )}
          </button>
        ))}
        <button
          type="button"
          hidden={HELP_INDEX > tabRange.last}
          className="toolbar-tab"
          data-help="Show the overview of the keyboard shortcuts, like m h; Esc closes it"
          onClick={(e) => {
            e.currentTarget.blur();
            setPending(false);
            changeMode('help');
          }}
        >
          Help
        </button>
        {tabArrows.down && (
          <button
            type="button"
            className="toolbar-tab-arrow down"
            aria-label="Show the tabs below"
            data-help="Show the tabs below; rolling the wheel over the tabs does the same"
            onClick={() => stepTabs(1)}
          />
        )}
      </div>
      {/* The controls of the open tab, bottom-aligned with the tabs; a taller stack grows upwards over the lanes. All
          tabs stay mounted, so their fields keep their state and the keys can go to them. */}
      <div
        className="toolbar-panel-slot"
        hidden={openTab === null}
        onBlur={(e) => {
          // A tab opened by a key closes when its fields are left.
          if (openedByKeyRef.current && !e.currentTarget.contains(e.relatedTarget as Node | null)) setTab(null);
        }}
      >
        {/* A button for each mode; like radio buttons, the current mode's is on. */}
        <div className="toolbar-panel modes" role="tabpanel" id="toolbar-panel-mode" aria-labelledby="toolbar-tab-mode" hidden={openTab !== 'mode'}>
          <div className="mode-buttons" role="radiogroup" aria-label="Mode">
            {MODES.map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={mode === m}
                className={mode === m ? 'toolbar-button toggle on' : 'toolbar-button toggle'}
                data-help={`${MODE_LABELS[m]} mode, also m ${MODE_KEYS[m]}: ${MODE_SUMMARIES[m]}`}
                onClick={() => {
                  setPending(false);
                  if (m !== modeRef.current) changeMode(m);
                }}
              >
                {MODE_LABELS[m]}
              </button>
            ))}
          </div>
        </div>
        <div className="toolbar-panel" role="tabpanel" id="toolbar-panel-transport" aria-labelledby="toolbar-tab-transport" hidden={openTab !== 'transport'}>
        <label className="toolbar-field">
          Go to mark:
          <input
            ref={markInputRef}
            className={markClasses}
            value={text}
            inputMode="numeric"
            spellCheck={false}
            aria-invalid={invalid}
            data-help="Press Enter to scroll this main-ruler mark to the left end"
            onFocus={() => setMarkFocused(true)}
            onBlur={() => setMarkFocused(false)}
            onChange={(e) => {
              setText(e.target.value);
              setInvalid(false);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') e.currentTarget.blur();
              if (e.key !== 'Enter') return;
              // The rulers only move once the number is confirmed.
              const mark = parseMark(text);
              if (mark === null) {
                setInvalid(true);
                return;
              }
              onGoToMark(mark);
              e.currentTarget.blur();
            }}
          />
        </label>
        <label className="toolbar-field">
          Loop:
          <select
            className="toolbar-select"
            value={loop ? 'on' : 'off'}
            data-help="At the end, playback starts again at its start (l in transport mode toggles this)"
            onChange={(e) => onLoopChange(e.target.value === 'on')}
          >
            <option value="on">On</option>
            <option value="off">Off</option>
          </select>
        </label>
        <label className="toolbar-field">
          BPM:
          <input
            className={bpmInvalid ? 'toolbar-input bpm invalid' : 'toolbar-input bpm'}
            value={bpmText}
            inputMode="decimal"
            spellCheck={false}
            aria-invalid={bpmInvalid}
            data-help={`Playback speed in beats per minute (${MIN_BPM}–${MAX_BPM}); a beat is a quarter of a main-ruler interval`}
            onChange={(e) => {
              setBpmText(e.target.value);
              const value = parseBpm(e.target.value);
              if (value !== null) onBpmChange(value);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === 'Escape') e.currentTarget.blur();
            }}
            onBlur={() => setBpmText(String(bpm))}
          />
        </label>
        </div>
        <div className="toolbar-panel" role="tabpanel" id="toolbar-panel-rectangles" aria-labelledby="toolbar-tab-rectangles" hidden={openTab !== 'rectangles'}>
        <label className="toolbar-field">
          Pitch:
          {pitchEntry !== null ? (
            <input
              className={pitchEntryClasses}
              value={pitchEntry}
              autoFocus
              spellCheck={false}
              autoComplete="off"
              placeholder={pitch === undefined ? '' : pitchName(pitch, pitchKey).replace(' ', '')}
              aria-invalid={pitchEntryInvalid}
              data-help="Type <octave><letter><accidental>, e.g. 5a# or 3bb, and press Enter; Enter alone or Esc keeps the pitch shown"
              onChange={(e) => {
                setPitchEntry(e.target.value);
                setPitchEntryInvalid(false);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') e.currentTarget.blur();
                if (e.key !== 'Enter') return;
                // Enter in the empty field confirms the pitch shown greyed out, e.g. the copy next mode gives a new rectangle.
                if (pitchEntry.trim() === '') {
                  e.currentTarget.blur();
                  return;
                }
                const typed = parsePitch(pitchEntry);
                if (typed === null) {
                  setPitchEntryInvalid(true);
                  return;
                }
                onPitchChange(typed);
                e.currentTarget.blur();
              }}
              onBlur={() => {
                setPitchEntry(null);
                leavePitchField();
              }}
            />
          ) : (
          <select
            ref={pitchSelectRef}
            className={pitchClasses}
            value={pitch === undefined ? '' : kit ? (drumEntry ?? pieceFor(kit, pitch).pitch) : pitch}
            disabled={pitch === undefined}
            data-help={
              pitch === undefined
                ? 'Click a rectangle, or roll the mouse wheel over it, to set its pitch'
                : drumEntry !== null
                  ? kit === 'metronome'
                    ? 'Press Enter to make the highlighted rectangle this click; Esc keeps its click'
                    : 'Press Enter to make the highlighted rectangle this drum; Esc keeps its drum'
                  : 'Pitch of the highlighted rectangle; rolling the mouse wheel over a rectangle changes it too'
            }
            onChange={(e) => {
              // A drum chosen with the keys after p or a drum key waits for Enter.
              if (drumEntry !== null) setDrumEntry(Number(e.target.value));
              else onPitchChange(Number(e.target.value));
            }}
            onFocus={() => setPitchFocused(true)}
            onBlur={() => {
              setPitchFocused(false);
              setDrumEntry(null);
              leavePitchField();
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && drumEntry !== null && pitch !== undefined && kit && drumEntry !== pieceFor(kit, pitch).pitch) {
                onPitchChange(drumEntry);
              }
              if (e.key === 'Enter' || e.key === 'Escape') e.currentTarget.blur();
            }}
          >
            {pitch === undefined && <option value="">–</option>}
            {kit
              ? kitPieces(kit).map((drum) => (
                  <option key={drum.pitch} value={drum.pitch} data-help={drum.label}>
                    {drum.name}
                  </option>
                ))
              : PITCHES_HIGH_TO_LOW.map((p) => (
                  <option key={p} value={p}>
                    {pitchName(p, pitchKey)}
                  </option>
                ))}
          </select>
          )}
        </label>
        <label className="toolbar-field">
          Chord:
          <input
            ref={chordInputRef}
            className={chordClasses}
            value={chordEditable ? chordDraft : ''}
            disabled={!chordEditable}
            spellCheck={false}
            autoComplete="off"
            placeholder={chordEditable ? 'e.g. 4 7' : ''}
            aria-invalid={chordInvalid}
            data-help={
              chordEditable
                ? 'Notes played with the pitch of the highlighted rectangle, in semitones above it, separated by spaces: 4 7 is a major chord, 3 7 a minor one'
                : 'Highlight a rectangle in a lane with a waveform sound (sine, triangle, square, sawtooth) or the marimba to give it a chord'
            }
            onChange={(e) => {
              setChordDraft(e.target.value);
              const typed = parseChord(e.target.value);
              if (typed !== null) onChordChange(typed);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === 'Escape') e.currentTarget.blur();
            }}
            onFocus={() => setChordFocused(true)}
            onBlur={() => {
              setChordFocused(false);
              setChordDraft(chordText);
            }}
          />
        </label>
        <label className="toolbar-field">
          X-SAMPA:
          <input
            ref={textInputRef}
            className={textClasses}
            value={textEditable ? textDraft : ''}
            disabled={!textEditable}
            spellCheck={false}
            autoComplete="off"
            aria-invalid={textInvalid}
            data-help={
              textEditable
                ? 'What the highlighted rectangle sings, in X-SAMPA: pulmonic consonants and vowels, "~" after a vowel nasalizes it'
                : 'Highlight a rectangle in a Voice lane to edit what it sings'
            }
            onChange={(e) => {
              setTextDraft(e.target.value);
              if (isVoiceText(e.target.value)) onTextChange(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === 'Escape') e.currentTarget.blur();
            }}
            onFocus={() => setTextFocused(true)}
            onBlur={() => {
              setTextFocused(false);
              setTextDraft(blockText ?? '');
            }}
          />
        </label>
        <label className="toolbar-field">
          Lyric:
          <input
            ref={lyricInputRef}
            className={lyricClasses}
            value={textEditable ? lyricDraft : ''}
            disabled={!textEditable}
            autoComplete="off"
            data-help={
              textEditable
                ? 'The lyric of the highlighted rectangle, in the normal spelling of its language; it is not sung, but the MIDI and LilyPond exports take it'
                : 'Highlight a rectangle in a Voice lane to edit its lyric'
            }
            onChange={(e) => {
              setLyricDraft(e.target.value);
              onLyricChange(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === 'Escape') e.currentTarget.blur();
            }}
            onFocus={() => setLyricFocused(true)}
            onBlur={() => {
              setLyricFocused(false);
              setLyricDraft(blockLyric ?? '');
            }}
          />
        </label>
        <label className="toolbar-field">
          Placement:
          <select
            className="toolbar-select"
            value={placement}
            data-help="How pasting places what was copied: Exact keeps every edge on its ruler, Free goes to any line of the selected ruler, Quantized moves the edges to the nearest lines of the selected ruler, Scaled stretches the copy onto the selected ruler (r in pattern mode switches)"
            onChange={(e) => {
              if (isPlacement(e.target.value)) onPlacementChange(e.target.value);
            }}
          >
            {PLACEMENTS.map((p) => (
              <option key={p} value={p}>
                {PLACEMENT_LABELS[p]}
              </option>
            ))}
          </select>
        </label>
        </div>
        <div className="toolbar-panel" role="tabpanel" id="toolbar-panel-lanes" aria-labelledby="toolbar-tab-lanes" hidden={openTab !== 'lanes'}>
        <button type="button" className="toolbar-button" data-help="Add a lane below the others, in every worksheet" onClick={onNewLane}>
          New lane
        </button>
        <label className="toolbar-field">
          Key:
          <select
            className="toolbar-select"
            value={laneKey ?? ''}
            disabled={keyless}
            data-help={
              laneKey === undefined
                ? 'Click a lane name to select a lane'
                : laneSound === 'drums'
                  ? 'Drums have no key'
                  : laneSound === 'metronome'
                  ? 'Metronome has no key'
                  : 'Key of the selected lane'
            }
            onChange={(e) => {
              if (isKey(e.target.value)) onKeyChange(e.target.value);
            }}
          >
            {laneKey === undefined && <option value="">–</option>}
            <optgroup label="Major">
              {MAJOR_KEYS.map((key) => (
                <option key={key} value={key}>
                  {key}
                </option>
              ))}
            </optgroup>
            <optgroup label="Minor">
              {MINOR_KEYS.map((key) => (
                <option key={key} value={key}>
                  {key}
                </option>
              ))}
            </optgroup>
          </select>
        </label>
        <label className="toolbar-field">
          Sound:
          <select
            className="toolbar-select"
            value={laneSound ?? ''}
            disabled={laneSound === undefined}
            data-help={laneSound === undefined ? 'Click a lane name to select a lane' : 'Sound of the selected lane'}
            onChange={(e) => {
              if (isSound(e.target.value)) onSoundChange(e.target.value);
            }}
          >
            {laneSound === undefined && <option value="">–</option>}
            {SOUNDS.map((sound) => (
              <option key={sound} value={sound}>
                {SOUND_LABELS[sound]}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className={segmentation ? 'toolbar-button toggle on' : 'toolbar-button toggle'}
          aria-pressed={segmentation}
          data-help={
            segmentation
              ? 'Hide the segment lines above the lanes'
              : 'Show segment lines above the lanes: click there to set a line on a mark of the selected ruler, which needs a lighter background; click a line to remove it. Every lane also shows the lines of the BPM lane greyed out, as they are bar lines in the score too'
          }
          onClick={() => onSegmentationChange(!segmentation)}
        >
          Show Segmentation
        </button>
        <button
          type="button"
          className={bpmLane ? 'toolbar-button toggle on' : 'toolbar-button toggle'}
          aria-pressed={bpmLane}
          data-help={
            bpmLane
              ? 'Hide the BPM lane; the speeds set in it still apply'
              : 'Show the BPM lane below the rulers: click its upper part to set a segment line on a mark of the selected ruler (one with a lighter background) or remove one, click a segment to give it its own speed'
          }
          onClick={() => onBpmLaneChange(!bpmLane)}
        >
          Show BPM lane
        </button>
        </div>
        <div className="toolbar-panel" role="tabpanel" id="toolbar-panel-sheet" aria-labelledby="toolbar-tab-sheet" hidden={openTab !== 'sheet'}>
        <label className="toolbar-field">
          Name:
          <input
            ref={sheetInputRef}
            className="toolbar-input sheet-name"
            value={sheetName}
            spellCheck={false}
            autoComplete="off"
            data-help="The name of the worksheet; m s then g lists the worksheets to go to another one"
            onChange={(e) => onSheetNameChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === 'Escape') e.currentTarget.blur();
            }}
          />
        </label>
        <button type="button" className="toolbar-button" data-help="Add an empty worksheet after this one and go to it" onClick={onNewSheet}>
          New sheet
        </button>
        <button
          type="button"
          className="toolbar-button"
          data-help="Copy this worksheet, with its sub-rulers, rectangles, segment lines and BPM lane, and go to the copy"
          onClick={onCopySheet}
        >
          Copy sheet
        </button>
        <button
          type="button"
          className="toolbar-button"
          data-help="Download the worksheet's rectangles as MIDI files: <name>.<sheet>.<date_time>.all.mid with every lane, then one file per lane"
          onClick={onMidiExport}
        >
          Midi export
        </button>
        <button
          type="button"
          className="toolbar-button"
          data-help="Download the worksheet's rectangles as a LilyPond score, <name>.<sheet>.<date_time>.ly: a staff per lane, bars from the lane's segment lines, or else from the BPM lane's"
          onClick={onScoreExport}
        >
          Score export
        </button>
        </div>
        <div className="toolbar-panel" role="tabpanel" id="toolbar-panel-project" aria-labelledby="toolbar-tab-project" hidden={openTab !== 'project'}>
        <label className="toolbar-field">
          Name:
          <input
            className={nameInvalid ? 'toolbar-input project-name invalid' : 'toolbar-input project-name'}
            value={projectName}
            spellCheck={false}
            aria-invalid={nameInvalid}
            data-help="File name for saving all worksheets; the date and time are added when saving"
            onChange={(e) => onProjectNameChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === 'Escape') e.currentTarget.blur();
            }}
          />
        </label>
        <button
          type="button"
          className="toolbar-button"
          disabled={nameInvalid}
          data-help="Download the project as <name>.<date_time>.json"
          onClick={onSave}
        >
          Save
        </button>
        <button
          type="button"
          className="toolbar-button"
          data-help="Open a project file, replacing the current work"
          onClick={() => fileInputRef.current?.click()}
        >
          Open…
        </button>
        <button
          type="button"
          className="toolbar-button"
          data-help="Download a security copy as dump.<name>.<date_time>.json, then start over with one worksheet with only the main ruler and the default settings"
          onClick={() => {
            onNew();
            setPending(false);
            changeMode('depeche');
          }}
        >
          New
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            // Reset so that choosing the same file again still triggers a change.
            e.target.value = '';
            if (file) onOpen(file);
          }}
        />
        </div>
        <div className="toolbar-panel" role="tabpanel" id="toolbar-panel-info" aria-labelledby="toolbar-tab-info" hidden={openTab !== 'info'}>
          <button
            type="button"
            className={!infoHidden && infoShown === 'project' ? 'toolbar-button toggle on' : 'toolbar-button toggle'}
            aria-pressed={!infoHidden && infoShown === 'project'}
            data-help="Show the project's information text in the info window (p in info mode)"
            onClick={() => showInfo('project')}
          >
            Project information
          </button>
          <button
            type="button"
            className={!infoHidden && infoShown === 'sheet' ? 'toolbar-button toggle on' : 'toolbar-button toggle'}
            aria-pressed={!infoHidden && infoShown === 'sheet'}
            data-help="Show the current worksheet's information text in the info window (s in info mode)"
            onClick={() => showInfo('sheet')}
          >
            Sheet information
          </button>
          <button
            type="button"
            className={infoHidden ? 'toolbar-button toggle on' : 'toolbar-button toggle'}
            aria-pressed={infoHidden}
            data-help="Hide the info window, so that the help window takes its room (h in info mode); the other two buttons show it again"
            onClick={hideInfo}
          >
            Hide information
          </button>
        </div>
      </div>
      {/* The info window: the project's or the current worksheet's information text, edited after a click into it or e
          in info mode, until Esc or a click elsewhere. */}
      <section
        className={infoEditing ? 'info-window editing' : 'info-window'}
        hidden={infoHidden}
        onPointerEnter={() => setWide('info')}
        onMouseDown={(e) => {
          if (openTabRef.current !== null) setTab(null);
          // A click on the title line edits too.
          if (e.target !== infoTextRef.current) {
            e.preventDefault();
            startInfoEdit();
          }
        }}
      >
        <div className="info-source">
          <span className="info-which">{infoShown === 'project' ? 'Project info' : 'Sheet info'}</span>
          {': '}
          {infoShown === 'project' ? projectName : sheetName}
          {infoEditing && <span className="info-editing"> · editing; Esc ends</span>}
        </div>
        <textarea
          ref={infoTextRef}
          className="info-text"
          value={infoText}
          readOnly={!infoEditing}
          spellCheck={infoEditing}
          aria-label={infoShown === 'project' ? "The project's information text" : "The worksheet's information text"}
          placeholder={infoShown === 'project' ? 'No notes for this project yet. Click to write some.' : 'No notes for this worksheet yet. Click to write some.'}
          data-help={
            infoEditing
              ? 'Type the information text; Esc or a click elsewhere ends editing, and z undoes the whole edit at once'
              : `The ${infoShown === 'project' ? "project's" : "current worksheet's"} information text; click to edit it. The Info tab or p and s in info mode switch between the project's and the worksheet's`
          }
          onFocus={() => {
            setInfoEditing(true);
            setWide('info');
          }}
          onBlur={() => setInfoEditing(false)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') e.currentTarget.blur();
          }}
          onChange={(e) => (infoShown === 'project' ? onProjectInfoChange : onSheetInfoChange)(e.target.value)}
        />
      </section>
      {/* The help window: information about the rectangle under the mouse pointer; else a warning, shown inverted; else
          the explanation of the element under the mouse pointer; else how to find help. */}
      <aside
        className={rectangleInfo === undefined && warning !== undefined ? 'toolbar-help warning' : 'toolbar-help'}
        onMouseDown={() => {
          if (openTabRef.current !== null) setTab(null);
        }}
        onPointerEnter={() => {
          // While the info text is edited, the info window keeps the room.
          if (!infoEditingRef.current) setWide('help');
        }}
      >
        <div aria-live="polite">
        {rectangleInfo !== undefined ? (
          <p className="hint rectangle-info">{rectangleInfo}</p>
        ) : warning !== undefined ? (
          <p className="hint">{warning}</p>
        ) : hoverHelp !== undefined ? (
          <p className="hint">{hoverHelp}</p>
        ) : (
          <>
            <p className="hint">Click the &quot;Help&quot; tab at the bottom of the tabs (roll the wheel over them or click the arrow below them to get there), or type &quot;m&quot; and then &quot;h&quot;, to explain the keyboard commands.</p>
            <p className="hint">Move the mouse pointer over any UI element to display an explanation here.</p>
            <p className="hint">With the mouse:</p>
            <ul className="hint">
              <li>Click a tab on the left of the tool bar to show its controls; click it again, click this window or press Esc to close it. Clicks in the work leave it open.</li>
              <li>Click the info window, left of this one, to edit the project's or the worksheet's information text shown there; Esc or a click elsewhere ends editing. The Info tab switches between the two texts, or hides the window. The window under the mouse pointer gets the most room.</li>
              <li>Roll the wheel over the tabs, or click the arrows above and below them, to show more tabs, one at a time.</li>
              <li>Drag, or roll the wheel, to move along the rulers.</li>
              <li>Click a ruler to select it.</li>
              <li>Press in a lane and drag to draw a rectangle over the intervals of the selected ruler.</li>
              <li>Click a rectangle to highlight it; hold the button down on it to hear it.</li>
              <li>Roll the wheel over a rectangle to change its pitch.</li>
              <li>Click a lane name to select the lane; roll the wheel over its volume to change it.</li>
              <li>With &quot;Show Segmentation&quot; on, click above a lane to set a segment line on a mark of the selected ruler, if it has a lighter background, or to remove a line. Every lane also shows the BPM lane's lines greyed out: they are bar lines in the score too, and a lane without lines of its own takes its bars from them.</li>
              <li>With &quot;Show BPM lane&quot; on, click its upper part to set or remove a segment line, and a segment to type its own speed.</li>
            </ul>
            <p className="hint">With mouse and keyboard:</p>
            <ul className="hint">
              <li>Ctrl + wheel, or pinch on a trackpad, zooms at the mouse pointer.</li>
              <li>Ctrl + drag on a sub-ruler moves it, with the rulers derived from it, against its parent.</li>
              <li>Shift + drag on a rectangle moves it along its lane, if the paste cursor shown is green when the button is released.</li>
              <li>With the mouse pointer on a rectangle, this window shows its ruler, length, pitch, chord, X-SAMPA and lyric.</li>
              <li>Ctrl + click on a rectangle chooses it for a pattern, or unchooses it, and switches to pattern mode.</li>
              <li>Shift + wheel over a rectangle moves its right edge along the marks of the selected ruler, up to the next rectangle; elsewhere it moves along the rulers, as a sideways trackpad swipe does everywhere.</li>
              <li>Drag the circle on a border, between the rulers and the lanes, to move the border along the marks of the selected ruler.</li>
              <li>The Show borders tab, on top of the tabs, shows the borders in any mode; it then reads Hide borders and hides them.</li>
              <li>Alt + drag along the rulers sets both borders on marks of the selected ruler.</li>
              <li>Ctrl + Z undoes the last change to the project, Ctrl + Y redoes it (z and y without Ctrl do the same).</li>
              <li>Ctrl + C copies the chosen rectangles in pattern mode, otherwise the highlighted rectangle (not in next mode).</li>
              <li>Ctrl + V shows or hides the paste cursor; the arrow keys move it, and Enter pastes.</li>
            </ul>
          </>
        )}
        </div>
      </aside>
    </footer>
  );
});
