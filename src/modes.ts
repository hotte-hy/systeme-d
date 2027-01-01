/**
 * Modes decide how key strokes are read. The "m" key starts a mode command and the next key names the mode:
 * "m h" sets the help mode, "m e" the extension mode, "m l" the lane mode, "m r" the ruler mode, "m b" the
 * border mode, "m f" the focus mode, "m t" the transport mode, "m d" the depeche mode, "m c" the content mode, "m n" the next mode, "m p" the pattern mode,
 * "m s" the sheet mode, "m a" the about mode, "m y" the why mode, "m w" the what mode.
 *
 * The keys of each mode are described here, next to what they do, and the help overlay is made from these
 * descriptions; the cheat sheet (cheatsheet.ts) is made from the short texts ("brief") and MODE_BRIEFS. Keys that
 * work in (almost) every mode and aren't mode commands are in EVERYWHERE_KEYS. Keep all of them in step with the code
 * when keys change.
 *
 * The modes are one of two control languages; the other is the mouse, the tool bar and familiar key combinations
 * (Ctrl+C, Del, the arrow keys, Shift+drag, …), listed in EVERYWHERE_KEYS and the tool bar's tips. Both work on the
 * same state and together cover the whole app. The What page (assets/what.md, "Two ways to control Système D")
 * describes them for users.
 */

import { DRUMS, type Drum } from './drums';

export const MODES = ['depeche', 'content', 'help', 'extension', 'lane', 'ruler', 'border', 'focus', 'transport', 'next', 'pattern', 'sheet', 'info', 'about', 'why', 'what'] as const;
export type Mode = (typeof MODES)[number];

export const DEFAULT_MODE: Mode = 'depeche';

export const MODE_LABELS: Record<Mode, string> = {
  depeche: 'Depeche',
  content: 'Content',
  help: 'Help',
  extension: 'Extension',
  lane: 'Lane',
  ruler: 'Ruler',
  border: 'Border',
  focus: 'Focus',
  transport: 'Transport',
  next: 'Next',
  pattern: 'Pattern',
  sheet: 'Sheet',
  about: 'About',
  why: 'Why',
  what: 'What',
  info: 'Info',
};

/** The key that follows "m" to set each mode. */
export const MODE_KEYS: Record<Mode, string> = {
  depeche: 'd',
  content: 'c',
  help: 'h',
  extension: 'e',
  lane: 'l',
  ruler: 'r',
  border: 'b',
  focus: 'f',
  transport: 't',
  next: 'n',
  pattern: 'p',
  sheet: 's',
  about: 'a',
  why: 'y',
  what: 'w',
  info: 'i',
};

/** What each mode is for, in a few words. */
export const MODE_SUMMARIES: Record<Mode, string> = {
  depeche: 'the everyday mode; keys work on the highlighted rectangle and the Go to mark field, copy a rectangle, and paste what was copied here or in pattern mode',
  content: 'move between rectangles and set their pitch, chord, X-SAMPA, lyric, drum and click by typing',
  help: 'show this overview of the keyboard shortcuts (the Help tab of the tool bar shows it too)',
  about: 'show what Système D is and who brings it to you',
  why: 'explain why you would use Système D',
  what: 'explain the most important elements of Système D and their properties',
  extension: 'resize the highlighted rectangle mark by mark of the selected ruler, into free space, as long as it keeps a length',
  lane: 'create, remove, select and move lanes; the lanes are the same in all worksheets',
  ruler: 'select the main ruler or a sub-ruler, and derive, remove and move sub-rulers; one ruler is always selected, at first the main ruler. Changing or removing a ruler moves nothing that was placed with it',
  border: 'mark an interval with two green borders, moved along the marks of the selected ruler; they stay where they are when rulers change, and are saved with the worksheet',
  focus: 'move and zoom the view: along the rulers interval by interval of the selected ruler, and in and out by the step of a mouse-wheel notch, around the centre of the view',
  transport: 'play, stop and loop, between the borders if they are visible',
  next: 'add rectangles and empty spaces one after the other, to the right of the highlighted rectangle',
  pattern: 'choose rectangles of some lanes between the borders, copy (or cut) them as a pattern and paste it into empty space, or integrate its rectangles one by one into the empty places among others, or overwrite or trim the rectangles in its way, once or several times in a row; a copied pattern can be pasted in another worksheet',
  sheet: 'create, copy, rename, delete and go to worksheets. Each has its own sub-rulers, rectangles, segment lines, view and borders, and is exported on its own; the lanes, the BPM and the mode are shared',
  info: 'show and edit the information texts of the project and of the current worksheet in the info window, left of the help window; they are saved with the project',
};

/** What each mode is for, in two or three words, for the cheat sheet. */
export const MODE_BRIEFS: Record<Mode, string> = {
  depeche: 'the everyday mode',
  content: 'pitch, chord, text, drums',
  help: 'this overview',
  about: 'about Système D',
  why: 'why Système D',
  what: 'what is what',
  extension: 'resize rectangles',
  lane: 'manage lanes',
  ruler: 'manage rulers',
  border: 'set the borders',
  focus: 'move and zoom the view',
  transport: 'play and stop',
  next: 'add one after the other',
  pattern: 'copy and paste patterns',
  sheet: 'manage worksheets',
  info: 'project and sheet notes',
};

/** Help, about, why and what mode show a box over the work; leaving them goes back to the mode before, as it was. */
export const OVERLAY_MODES: readonly Mode[] = ['help', 'about', 'why', 'what'];
export const isOverlayMode = (mode: Mode) => OVERLAY_MODES.includes(mode);

/** The order of the modes in the help overlay: help first. */
export const HELP_ORDER: Mode[] = ['help', 'about', 'why', 'what', 'sheet', 'info', 'extension', 'lane', 'ruler', 'border', 'focus', 'transport', 'depeche', 'content', 'next', 'pattern'];

/** What a key does in a mode. Offsets are positive downwards. */
export type Command =
  | { action: 'select'; offset: number }
  | { action: 'move'; offset: number }
  | { action: 'remove' }
  | { action: 'undo' }
  | { action: 'redo' }
  | { action: 'create' }
  | { action: 'derive' }
  | { action: 'scroll'; offset: number }
  | { action: 'leave' }
  | { action: 'border'; side: 'left' | 'right'; offset: number }
  | { action: 'hide' }
  | { action: 'play' }
  | { action: 'stop' }
  | { action: 'reset' }
  | { action: 'loop' }
  | { action: 'mark' }
  | { action: 'copy' }
  | { action: 'cut' }
  | { action: 'cursor' }
  | { action: 'integrate' }
  | { action: 'overwrite' }
  | { action: 'trim' }
  | { action: 'paste' }
  | { action: 'placement' }
  | { action: 'pitch' }
  | { action: 'text' }
  | { action: 'lyric' }
  | { action: 'chord' }
  | { action: 'listen' }
  | { action: 'silence' }
  | { action: 'drum'; drum: Drum['name'] }
  | { action: 'digit'; digit: number }
  | { action: 'erase' }
  | { action: 'clear' }
  | { action: 'space' }
  | { action: 'rectangle' }
  | { action: 'choose'; scope: 'all' | 'lane' | 'one' }
  | { action: 'line'; direction: 'left' | 'right' | 'up' | 'down' }
  | { action: 'highlight'; direction: 'left' | 'right' | 'up' | 'down' }
  | { action: 'resize'; side: 'left' | 'right'; offset: number }
  | { action: 'pan'; offset: number }
  | { action: 'zoom'; offset: number }
  | { action: 'copySheet' }
  | { action: 'newSheet' }
  | { action: 'sheetName' }
  | { action: 'goSheet' }
  | { action: 'deleteSheet' }
  | { action: 'showInfo'; of: 'project' | 'sheet' }
  | { action: 'editInfo' }
  | { action: 'hideInfo' };

interface Binding {
  key: string;
  command: Command;
  description: string;
  /** A few words for the cheat sheet. */
  brief: string;
  /** Keys described together in OTHER_KEYS, e.g. the digits, have no row of their own in the help overlay. */
  unlisted?: boolean;
}

/** A row of the help overlay: one or more keys and what they do. */
export interface KeyHelp {
  keys: string;
  description: string;
  /** A few words for the cheat sheet. */
  brief: string;
  /** Shown in the help overview only, not on the cheat sheet, which has no room left in its Everywhere box. */
  notOnSheet?: true;
}

/** The commands of lane and ruler mode; "lane" or "ruler" is filled in. */
const listBindings = (thing: string, create: Binding): Binding[] => [
  create,
  { key: 'f', command: { action: 'select', offset: 1 }, brief: `select the ${thing} below`, description: `select the ${thing} below` },
  { key: 'd', command: { action: 'select', offset: -1 }, brief: `select the ${thing} above`, description: `select the ${thing} above` },
  { key: 'j', command: { action: 'move', offset: 1 }, brief: `move the ${thing} down`, description: `move the selected ${thing} down` },
  { key: 'k', command: { action: 'move', offset: -1 }, brief: `move the ${thing} up`, description: `move the selected ${thing} up` },
  { key: 'r', command: { action: 'remove' }, brief: `remove the ${thing}`, description: `remove the selected ${thing}` },
];

/** Undo and redo, the same in every mode but the overlays. */
const UNDO_BINDINGS: Binding[] = [
  {
    key: 'z',
    command: { action: 'undo' }, brief: 'undo',
    description:
      'undo the last change to the project, made in any mode or worksheet: to rectangles, rulers, lanes, segment lines, the BPM lane, worksheets or the BPM; one step is what one key, one click or drag, or one visit to a text field changed. A change made in another worksheet shows that worksheet. The highlight and the green line or paste cursor shown go back to where they were. Ctrl+Z does the same outside text fields',
  },
  {
    key: 'y',
    command: { action: 'redo' }, brief: 'redo',
    description: 'redo the last undone change; a new change makes what was undone final. Ctrl+Y or Ctrl+Shift+Z does the same outside text fields',
  },
];

/** Content mode's keys for the drums of the kit, in a drum lane. */
const DRUM_KEYS: Record<Drum['name'], string> = { bd: 'b', sn: 's', hc: 'f', ho: 'g', cr: 'c', rd: 'r', t1: 'q', t2: 'w', t3: 'e' };

const drumBindings = (): Binding[] =>
  DRUMS.map((drum) => ({
    key: DRUM_KEYS[drum.name],
    command: { action: 'drum', drum: drum.name }, brief: drum.label.toLowerCase(),
    description: `in a drum lane, choose the ${drum.label.toLowerCase()} (${drum.name}) in the Pitch field; Enter makes the highlighted rectangle that drum`,
  }));

const BINDINGS: Record<Mode, Binding[]> = {
  depeche: [
    { key: 'h', command: { action: 'highlight', direction: 'left' }, brief: 'highlight left', description: 'highlight the rectangle to the left on the same lane' },
    { key: 'l', command: { action: 'highlight', direction: 'right' }, brief: 'highlight right', description: 'highlight the rectangle to the right on the same lane' },
    { key: 'j', command: { action: 'highlight', direction: 'down' }, brief: 'highlight down', description: 'highlight the nearest rectangle on the next lane below that has rectangles' },
    { key: 'k', command: { action: 'highlight', direction: 'up' }, brief: 'highlight up', description: 'highlight the nearest rectangle on the next lane above that has rectangles' },
    { key: 'g', command: { action: 'mark' }, brief: 'go to the Go to mark field', description: 'go to the Go to mark field, opening the Transport tab of the tool bar; type a mark of the main ruler and press Enter to scroll there' },
    {
      key: 'c',
      command: { action: 'copy' }, brief: 'copy the rectangle',
      description:
        'copy the highlighted rectangle with its content, its length and the rulers its edges lie on, into the clipboard, which c in pattern mode copies into too; it replaces what was copied before, and stays also in other worksheets. Ctrl+C does the same',
    },
    {
      key: 'v',
      command: { action: 'cursor' }, brief: 'show or hide the paste cursor',
      description:
        'show or hide the paste cursor (Ctrl+V does the same); needs something copied, a rectangle here or a pattern in pattern mode. It starts at the highlighted rectangle, on its lane (or as far down as the copy fits), or on the top lane at the left of the view; h and l move it to its previous or next place, j and k a lane down or up. It is green where the space is empty and red where a rectangle is in the way. The Placement field (r in pattern mode) says how: Exact keeps every edge on a line of its own ruler, so the cursor only stops where all edges land on their lines; Free stops on the lines of the selected ruler and keeps the lengths, an edge off its ruler taking another ruler with a line there; Quantized moves every edge to the nearest line of the selected ruler, dropping rectangles whose edges meet; Scaled stretches or squeezes the copy so that the ruler of the start of its leftmost rectangle becomes the selected ruler',
    },
    { key: 'p', command: { action: 'paste' }, brief: 'paste', description: 'paste the copy where the paste cursor is, if its space is empty (green), like v and p in pattern mode; rectangles that quantizing drops are outlined faintly and not pasted. The cursor then moves on to its first place after the pasted copy. Enter does the same' },
  ],
  content: [
    { key: 'h', command: { action: 'highlight', direction: 'left' }, brief: 'highlight left', description: 'highlight the rectangle to the left on the same lane' },
    { key: 'l', command: { action: 'highlight', direction: 'right' }, brief: 'highlight right', description: 'highlight the rectangle to the right on the same lane' },
    { key: 'j', command: { action: 'highlight', direction: 'down' }, brief: 'highlight down', description: 'highlight the nearest rectangle on the next lane below that has rectangles' },
    { key: 'k', command: { action: 'highlight', direction: 'up' }, brief: 'highlight up', description: 'highlight the nearest rectangle on the next lane above that has rectangles' },
    {
      key: 'p',
      command: { action: 'pitch' }, brief: 'edit the pitch or drum',
      description:
        'go to the Pitch field of the highlighted rectangle, opening the Rectangles tab; type <octave><letter><accidental>, e.g. 5a# or 3bb, and press Enter. In a drum lane, choose the drum with the arrow keys or the drum keys and press Enter; in a metronome lane, choose the click with the arrow keys',
    },
    {
      key: 'v',
      command: { action: 'chord' }, brief: 'edit the chord',
      description:
        'go to the Chord field of the highlighted rectangle, opening the Rectangles tab, in a lane with a waveform or marimba sound: whole numbers separated by spaces, each a note that many semitones above the pitch, e.g. 4 7 for a major chord; empty for a single note',
    },
    {
      key: 't',
      command: { action: 'text' }, brief: 'edit the X-SAMPA',
      description: 'go to the X-SAMPA field of the highlighted rectangle, opening the Rectangles tab, in a voice lane, to edit what it sings in phonetic notation',
    },
    {
      key: 'n',
      command: { action: 'lyric' }, brief: 'edit the lyric',
      description:
        'go to the Lyric field of the highlighted rectangle, opening the Rectangles tab, in a voice lane, to edit its lyric in the normal spelling of its language; it is not sung, but the MIDI and LilyPond exports take it',
    },
    ...drumBindings(),
    {
      key: 'i',
      command: { action: 'listen' }, brief: 'listen to the rectangle',
      description:
        'play the highlighted rectangle, with its chord, until o; not while the transport is playing. It follows changes of pitch, chord, drum and click, and stops when the rectangle is deleted or content mode is left',
    },
    { key: 'o', command: { action: 'silence' }, brief: 'stop listening', description: 'stop the rectangle played with i' },
  ],
  next: [
    ...Array.from({ length: 10 }, (_, digit): Binding => ({
      key: String(digit),
      command: { action: 'digit', digit }, brief: '',
      description: '',
      unlisted: true,
    })),
    { key: 'h', command: { action: 'line', direction: 'left' }, brief: 'green line to the previous mark', description: 'move the green line to the previous mark of the selected ruler' },
    { key: 'l', command: { action: 'line', direction: 'right' }, brief: 'green line to the next mark', description: 'move the green line to the next mark of the selected ruler' },
    { key: 'j', command: { action: 'line', direction: 'down' }, brief: 'green line a lane down', description: 'move the green line to the lane below, at the same place' },
    { key: 'k', command: { action: 'line', direction: 'up' }, brief: 'green line a lane up', description: 'move the green line to the lane above, at the same place' },
    { key: 'Backspace', command: { action: 'erase' }, brief: 'take back a digit', description: 'take back the last digit of the length' },
    { key: 'Esc', command: { action: 'clear' }, brief: 'drop the length', description: 'drop the length typed so far' },
    {
      key: 'r',
      command: { action: 'space' }, brief: 'add an empty space',
      description: 'leave an empty space of the typed length after the green line; the line moves to its right end',
    },
    {
      key: 'p',
      command: { action: 'rectangle' }, brief: 'add a rectangle',
      description:
        'put a rectangle of the typed length after the green line, with the content of the rectangle before it on that lane, and go to its Pitch field: type the pitch, e.g. 5a#, or Enter alone to keep the copied one, or in a drum lane choose the drum with the arrow keys or the drum keys of content mode, or in a metronome lane the click with the arrow keys, and press Enter. The line then moves to its right end',
    },
  ],
  pattern: [
    { key: 'h', command: { action: 'highlight', direction: 'left' }, brief: 'cursor left', description: 'move the select cursor to the rectangle to the left on its lane, between the borders; while the paste cursor is shown, move it to its previous place: in Exact placement by the period all the edges\' rulers share, otherwise to the previous mark of the selected ruler (the main ruler if none is selected)' },
    { key: 'l', command: { action: 'highlight', direction: 'right' }, brief: 'cursor right', description: 'move the select cursor to the rectangle to the right on its lane, between the borders; while the paste cursor is shown, move it to its next place: in Exact placement by the period all the edges\' rulers share, otherwise to the next mark of the selected ruler (the main ruler if none is selected)' },
    {
      key: 'j',
      command: { action: 'highlight', direction: 'down' }, brief: 'cursor down',
      description: 'move the select cursor to the lane below, onto its rectangle nearest the cursor between the borders, if it has one; while the paste cursor is shown, move it a lane down, if the pattern still fits on the lanes',
    },
    {
      key: 'k',
      command: { action: 'highlight', direction: 'up' }, brief: 'cursor up',
      description: 'move the select cursor to the lane above, onto its rectangle nearest the cursor between the borders, if it has one; while the paste cursor is shown, move it a lane up',
    },
    {
      key: 'a',
      command: { action: 'choose', scope: 'all' }, brief: 'choose all between the borders',
      description: 'choose all rectangles between the borders; if all of them are chosen already, unchoose them all',
    },
    {
      key: 's',
      command: { action: 'choose', scope: 'lane' }, brief: 'choose the lane between the borders',
      description: "choose all rectangles between the borders on the cursor's lane; if all of them are chosen already, unchoose them",
    },
    { key: 'd', command: { action: 'choose', scope: 'one' }, brief: 'choose the rectangle', description: 'choose the rectangle under the select cursor, or unchoose it if it is chosen. Ctrl+click on a rectangle does the same, also from other modes' },
    {
      key: 'c',
      command: { action: 'copy' }, brief: 'copy the chosen',
      description:
        'copy the chosen rectangles as a pattern, as wide as between the borders, into the clipboard, which c in depeche mode copies into too. It stays as it was copied, whatever happens to the lanes and rectangles afterwards, until something else is copied, also after leaving pattern mode and in other worksheets. Ctrl+C does the same, or copies the highlighted rectangle if none are chosen',
    },
    {
      key: 'x',
      command: { action: 'cut' }, brief: 'cut the chosen',
      description: 'cut: copy the chosen rectangles as a pattern, like c, and delete them from where they are',
    },
    {
      key: 'v',
      command: { action: 'cursor' }, brief: 'show or hide the paste cursor',
      description:
        'show or hide the paste cursor (Ctrl+V does the same); needs something copied, a pattern here or a rectangle in depeche mode. It is as wide as the pattern (scaled in Scaled placement) and covers as many lanes as it, at its first place right of the right border (or of the rightmost rectangle without borders), on the lanes the pattern was copied from. It is green where the space is empty and red where a rectangle is in the way; rectangles that quantizing drops are outlined faintly. While another kind of paste cursor (i, o or t) is shown, switch to this one. The Placement field (r in pattern mode) says how: Exact keeps every edge on a line of its own ruler, so the cursor only stops where all edges land on their lines; Free stops on the lines of the selected ruler and keeps the lengths, an edge off its ruler taking another ruler with a line there; Quantized moves every edge to the nearest line of the selected ruler, dropping rectangles whose edges meet; Scaled stretches or squeezes the copy so that the ruler of the start of its leftmost rectangle becomes the selected ruler',
    },
    {
      key: 'i',
      command: { action: 'integrate' }, brief: 'integrating paste cursor',
      description:
        'show or hide the integrating paste cursor; needs a copied pattern. It is shown like the paste cursor of v, but dashed, and it marks each rectangle of the pattern on its own: green where its place is empty, red where it overlaps a rectangle. While another kind of paste cursor (v, o or t) is shown, switch to this one',
    },
    {
      key: 'o',
      command: { action: 'overwrite' }, brief: 'overwriting paste cursor',
      description:
        'show or hide the overwriting paste cursor; needs a copied pattern. It is shown like the paste cursor of v, but dashed; the rectangles of the pattern are green, and the rectangles they overlap, which pasting deletes, red. While another kind of paste cursor (v, i or t) is shown, switch to this one',
    },
    {
      key: 't',
      command: { action: 'trim' }, brief: 'trimming paste cursor',
      description:
        'show or hide the trimming paste cursor; needs a copied pattern. It is shown like the paste cursor of v, but dashed; the rectangles of the pattern are green where their places are empty and red where they cut into rectangles, which pasting shortens or splits so that just their places are freed. While another kind of paste cursor (v, i or o) is shown, switch to this one',
    },
    {
      key: 'p',
      command: { action: 'paste' }, brief: 'paste',
      description:
        'paste the pattern where the paste cursor is, if the space is empty (green); with the integrating cursor of i, paste only its green rectangles, into the empty places between the rectangles already there; with the overwriting cursor of o, paste all its rectangles, deleting the red ones in their way; with the trimming cursor of t, paste all its rectangles, shortening or splitting those in their way so that just their places are freed. The cursor then moves on to its first place after the pasted pattern, so that repeated p pastes the pattern again and again in a row. Enter does the same',
    },
    {
      key: 'r',
      command: { action: 'placement' }, brief: 'switch the placement',
      description: 'switch the placement of pastes, here and in depeche mode: Exact, Free, Quantized, Scaled, then Exact again (see v)',
    },
  ],
  help: [
    { key: 'j', command: { action: 'scroll', offset: 1 }, brief: 'scroll down', description: 'scroll down' },
    { key: 'k', command: { action: 'scroll', offset: -1 }, brief: 'scroll up', description: 'scroll up' },
    { key: 'Esc', command: { action: 'leave' }, brief: 'close', description: 'close the overview and go back to the previous mode' },
  ],
  about: [{ key: 'Esc', command: { action: 'leave' }, brief: 'close', description: 'close the about box and go back to the previous mode' }],
  why: [
    { key: 'j', command: { action: 'scroll', offset: 1 }, brief: 'scroll down', description: 'scroll down' },
    { key: 'k', command: { action: 'scroll', offset: -1 }, brief: 'scroll up', description: 'scroll up' },
    { key: 'Esc', command: { action: 'leave' }, brief: 'close', description: 'close the why box and go back to the previous mode' },
  ],
  what: [
    { key: 'j', command: { action: 'scroll', offset: 1 }, brief: 'scroll down', description: 'scroll down' },
    { key: 'k', command: { action: 'scroll', offset: -1 }, brief: 'scroll up', description: 'scroll up' },
    { key: 'Esc', command: { action: 'leave' }, brief: 'close', description: 'close the what box and go back to the previous mode' },
  ],
  extension: [
    { key: 's', command: { action: 'resize', side: 'left', offset: -1 }, brief: 'left edge back', description: 'move the left edge of the highlighted rectangle to the previous mark of the selected ruler, which it then lies on' },
    { key: 'g', command: { action: 'resize', side: 'left', offset: 1 }, brief: 'left edge on', description: 'move the left edge of the highlighted rectangle to the next mark of the selected ruler, which it then lies on; it cannot reach the right edge' },
    { key: 'h', command: { action: 'resize', side: 'right', offset: -1 }, brief: 'right edge back', description: 'move the right edge of the highlighted rectangle to the previous mark of the selected ruler, which it then lies on; it cannot reach the left edge' },
    { key: 'l', command: { action: 'resize', side: 'right', offset: 1 }, brief: 'right edge on', description: 'move the right edge of the highlighted rectangle to the next mark of the selected ruler, which it then lies on; if the next rectangle starts before that mark, the edge stops on its left edge. Shift+wheel over a rectangle does the same' },
  ],
  lane: listBindings('lane', { key: 'n', command: { action: 'create' }, brief: 'new lane at the bottom', description: 'create a new lane at the bottom' }),
  ruler: listBindings('ruler', {
    key: 'n',
    command: { action: 'derive' }, brief: 'derive a ruler',
    description: 'derive a new ruler from the selected one (or the main ruler) and edit its m:n ratio',
  }),
  border: [
    { key: 's', command: { action: 'border', side: 'left', offset: -1 }, brief: 'left border back', description: 'move the left border to the previous mark of the selected ruler' },
    { key: 'g', command: { action: 'border', side: 'left', offset: 1 }, brief: 'left border on', description: 'move the left border to the next mark of the selected ruler' },
    { key: 'h', command: { action: 'border', side: 'right', offset: -1 }, brief: 'right border back', description: 'move the right border to the previous mark of the selected ruler' },
    { key: 'l', command: { action: 'border', side: 'right', offset: 1 }, brief: 'right border on', description: 'move the right border to the next mark of the selected ruler' },
    { key: 'r', command: { action: 'hide' }, brief: 'hide the borders', description: 'hide the borders, as the Hide borders tab of the tool bar does' },
  ],
  focus: [
    { key: 'h', command: { action: 'pan', offset: -1 }, brief: 'view one interval left', description: 'move the view one interval of the selected ruler to the left, but not past the start of the lanes' },
    { key: 'l', command: { action: 'pan', offset: 1 }, brief: 'view one interval right', description: 'move the view one interval of the selected ruler to the right' },
    { key: 'j', command: { action: 'zoom', offset: 1 }, brief: 'zoom in', description: 'zoom in around the centre of the view, as far as one notch of Ctrl + wheel does' },
    { key: 'k', command: { action: 'zoom', offset: -1 }, brief: 'zoom out', description: 'zoom out around the centre of the view, as far as one notch of Ctrl + wheel does' },
  ],
  transport: [
    {
      key: 'p',
      command: { action: 'play' }, brief: 'play',
      description: 'start playback at the playhead; it ends at the right border, or after the last rectangle',
    },
    {
      key: 's',
      command: { action: 'stop' }, brief: 'stop',
      description: 'stop playback; the playhead stays where it stopped until transport mode is left',
    },
    {
      key: 'r',
      command: { action: 'reset' }, brief: 'playhead to the start',
      description: 'put the playhead back at the start: the left border, or mark 1 of the main ruler',
    },
    { key: 'l', command: { action: 'loop' }, brief: 'loop on or off', description: 'turn Loop on or off: at the end, playback starts again at the start' },
  ],
  sheet: [
    {
      key: 'c',
      command: { action: 'copySheet' }, brief: 'copy the worksheet',
      description: 'copy the worksheet, with its sub-rulers, rectangles, segment lines, view and borders, and go to the copy, which comes after it',
    },
    { key: 'n', command: { action: 'newSheet' }, brief: 'new worksheet', description: 'create a new empty worksheet after this one, with only the main ruler, and go to it' },
    { key: 's', command: { action: 'sheetName' }, brief: 'rename the worksheet', description: 'go to the Name field of the Sheet tab to rename the worksheet; Enter or Esc leaves it' },
    {
      key: 'g',
      command: { action: 'goSheet' }, brief: 'go to a worksheet',
      description: 'show the list of worksheets: j and k move the selection, Enter goes to the selected worksheet, Esc closes the list',
    },
    { key: 'd', command: { action: 'deleteSheet' }, brief: 'delete the worksheet', description: 'delete the worksheet; z brings it back. The last one cannot be deleted' },
  ],
  info: [
    { key: 'p', command: { action: 'showInfo', of: 'project' }, brief: 'show the project info', description: "show the project's information text in the info window, showing the window if it is hidden" },
    { key: 's', command: { action: 'showInfo', of: 'sheet' }, brief: 'show the sheet info', description: "show the current worksheet's information text in the info window, showing the window if it is hidden" },
    {
      key: 'e',
      command: { action: 'editInfo' }, brief: 'edit the info shown',
      description:
        'edit the text shown in the info window, with the cursor at its end, as a click into the window does, showing the window if it is hidden; Esc or a click elsewhere ends editing, and z undoes the whole edit at once',
    },
    { key: 'h', command: { action: 'hideInfo' }, brief: 'hide the info window', description: 'hide the info window, so that the help window takes its room; p, s and e show it again' },
  ],
};

/** Keys handled by the rulers themselves in (almost) every mode, for the "Everywhere" parts of the help and cheat sheet. */
export const EVERYWHERE_KEYS: KeyHelp[] = [
  {
    keys: 'Esc', brief: 'close the tab', notOnSheet: true,
    description:
      'close the open tab of the tool bar, before Esc does anything in the mode. In a text field of the tab, Esc first only leaves the field; a tab that a key such as g or p opened closes when its field is left',
  },
  {
    keys: 'Arrow keys', brief: 'move the highlight',
    description:
      'move the highlight to the rectangle on the left or right, or to the nearest one on the next lane below or above that has rectangles; with nothing highlighted, highlight the one in view nearest the middle of the view. In next mode they move the green line to the right end of the rectangle next to it, in pattern mode the select cursor to the neighbouring rectangle that can be chosen. While the paste cursor is shown, in depeche or pattern mode, they move it, as h, l, j and k do. Not in a text field or while a box is over the work',
  },
  {
    keys: 'Del or Backspace', brief: 'delete the rectangle (not in next mode)',
    description: 'delete the highlighted rectangle, in every mode but next mode, where Backspace takes back a digit; z brings it back. On a Mac, the "delete" key does it. It does nothing in a text field or while a box is over the work',
  },
  {
    keys: 'Ctrl+V', brief: 'show the paste cursor',
    description:
      "show or hide the paste cursor, as v does in depeche and pattern mode. From another mode it switches to pattern mode if what was copied holds more than one rectangle, otherwise to depeche mode, and shows the paste cursor there. In a text field or a box over the work it pastes text as usual. Cmd+V on a Mac",
  },
  {
    keys: 'Ctrl+C', brief: 'copy (not in next mode)',
    description:
      "copy into the clipboard, as c does: in pattern mode the chosen rectangles as a pattern, or the highlighted rectangle if none are chosen; in the other modes the highlighted rectangle, also if rectangles are still chosen from pattern mode. It does nothing in next mode. In a text field, in a box over the work, or with text selected, it copies text as usual. The clipboard is the app's own: p pastes it, Ctrl+V doesn't. Cmd+C on a Mac",
  },
  {
    keys: 'Shift+drag', brief: 'move the rectangle along its lane',
    description:
      "drag a rectangle with Shift held to move it along its lane; a paste cursor shows where it goes, green where the space is free (its own place counts as free) and red where another rectangle is in the way. Releasing the button moves it there if the cursor is green; if it is red, it stays and a warning says so. In Exact placement it only stops where its edges land on lines of their own rulers; in the other placements on the lines of the selected ruler, keeping its length. It keeps its content, and z moves it back. Shift+click alone just highlights it",
  },
  {
    keys: 'Shift+wheel', brief: 'lengthen or shorten the rectangle',
    description:
      "roll the wheel over a rectangle with Shift held to move its right edge, mark by mark of the selected ruler: away from you lengthens it, towards you shortens it, and the left edge stays. It can't get shorter than nothing, and it stops on the left edge of the next rectangle, even where that isn't a mark; a refused step shows a warning. The rolls on one rectangle are one undo step. Over empty space and the rulers it moves along the rulers, as a sideways trackpad swipe does everywhere",
  },
  {
    keys: 'Ctrl+click', brief: 'choose the rectangle (pattern mode)',
    description:
      "choose the clicked rectangle for a pattern, or unchoose it if it is chosen, as d does in pattern mode; from another mode it switches to pattern mode first. The select cursor goes onto it, so it is highlighted, also after the last chosen one is unchosen. Only rectangles wholly between the borders can be chosen. Cmd+click on a Mac",
  },
  {
    keys: 'Drag a handle', brief: 'move a border',
    description:
      "while the borders are shown, drag the circle on a border, between the rulers and the lanes, to move the border along the marks of the selected ruler, in any mode. It stops on the last mark before the other border, so the left border always stays left of the right one. While playing between the borders, a playback cursor left outside them goes to the left border and plays on. Borders aren't part of undo",
  },
  {
    keys: 'Alt+drag', brief: 'set the borders',
    description:
      "drag along the rulers with Alt held to set both borders, in any mode, on the marks of the selected ruler nearest where the drag starts and ends; dashed lines show where they go, and releasing the button puts them there, also if they were hidden. While playing between the borders, a playback cursor left outside them goes to the left border and plays on",
  },
  {
    keys: 'Mouse over', brief: 'rectangle info',
    description:
      'with the mouse pointer on a rectangle, the help window shows its ruler as m:n against the main ruler with its offset from mark 1 (for each edge if they are on different rulers), its length in main-ruler intervals, and its pitch, chord, X-SAMPA and lyric; "–" for an empty field. When the pointer leaves the rectangle, the help window shows what it showed before',
  },
];

/** The rectangle keys, handled by the rulers themselves; they only work in depeche mode. */
const RECTANGLE_KEYS: KeyHelp[] = [
  { keys: 'd', brief: 'delete the rectangle', description: 'delete the highlighted rectangle' },
  { keys: 'r', brief: 'recreate its rulers', description: 'recreate the rulers the edges of the highlighted rectangle lie on, and select the ruler of its left edge' },
];

/** Keys a mode reads that aren't commands. */
const OTHER_KEYS: Partial<Record<Mode, KeyHelp[]>> = {
  border: [
    {
      keys: 'm b', brief: 'show the borders',
      description:
        'if the borders are hidden, puts the left one on the leftmost mark in view and the right one on the mark nearest the middle of the selected ruler. A border stays where it is when another ruler is selected, or a ruler is changed or removed; from between two marks of the selected ruler, its first step goes to the neighbouring mark. With the mouse, drag the circle on a border, between the rulers and the lanes. The Show borders tab of the tool bar shows them too, without changing the mode, and Alt+drag along the rulers sets both. Playback between the borders follows them: a cursor left outside goes to the left border',
    },
  ],
  next: [
    {
      keys: 'm n', brief: 'show the green line',
      description:
        'shows a thin green line at the right end of the highlighted rectangle in place of its highlight; needs a highlighted rectangle. Clicking a rectangle moves the line to its right end',
    },
    {
      keys: '0–9', brief: 'type a length',
      description:
        'type the length of what comes next, in intervals of the selected ruler (one is needed). The paste cursor shows it from the green line to that many marks of the selected ruler on, so it always ends on a mark; if the line is between marks, the first interval is the part up to the next mark. It is green where the place is free, red over a rectangle, where r and p do nothing',
    },
  ],
  pattern: [
    {
      keys: 'm p', brief: 'show the select cursor',
      description:
        'shows the select cursor: the lane it is on is shaded and the rectangle it is on outlined like the highlight; it starts on the highlighted rectangle. Only rectangles wholly between the borders of border mode can be chosen, the others are faded; without borders, all rectangles can. Chosen rectangles are purple. They stay chosen when pattern mode is left and entered again, as long as they are still between the borders. Clicking a rectangle moves the cursor there. Leaving pattern mode hides the paste cursor',
    },
    { keys: 'Enter', brief: 'paste', description: 'while the paste cursor is shown: paste, as p does' },
  ],
  content: [
    { keys: 'h l j k', brief: 'with no highlight: highlight in the middle', description: 'if no rectangle is highlighted, highlight the one in view nearest the middle of the view' },
    { keys: 'Enter', brief: 'take the field', description: 'in the Pitch, Chord, X-SAMPA or Lyric field: take what was typed and leave the field; in the empty Pitch field, keep the pitch shown greyed out' },
    { keys: 'Esc', brief: 'leave the field', description: 'in the Pitch, Chord, X-SAMPA or Lyric field: leave the field; a pitch being typed or a drum or click not yet confirmed is dropped' },
  ],
  depeche: [
    { keys: 'h l j k', brief: 'with no highlight: highlight in the middle', description: 'if no rectangle is highlighted, highlight the one in view nearest the middle of the view' },
    {
      keys: 'h l j k', brief: 'move the paste cursor',
      description:
        'while the paste cursor is shown: move it to its previous or next place (see v), or to the lane below or above. It shows where the copy goes in the current placement, green where the place is free and red over a rectangle',
    },
    ...RECTANGLE_KEYS,
    { keys: 'Enter', brief: 'paste', description: 'while the paste cursor is shown: paste, as p does' },
    { keys: 'Enter', brief: 'scroll to the mark', description: 'in the Go to mark field: scroll to the mark and leave the field' },
    { keys: 'Esc', brief: 'leave the Go to mark field', description: 'in the Go to mark field: leave the field' },
  ],
};

/** A mode's bindings, with undo and redo unless it is an overlay. */
const bindingsOf = (mode: Mode): Binding[] => (isOverlayMode(mode) ? BINDINGS[mode] : [...BINDINGS[mode], ...UNDO_BINDINGS]);

/** The keys each mode reads as commands, by KeyboardEvent.key in lower case. */
export const MODE_COMMANDS: Record<Mode, Record<string, Command>> = Object.fromEntries(
  MODES.map((mode) => [
    mode,
    Object.fromEntries(bindingsOf(mode).map((b) => [b.key === 'Esc' ? 'escape' : b.key.toLowerCase(), b.command])),
  ]),
) as Record<Mode, Record<string, Command>>;

/** All keys a mode reads, for the help overlay. */
export function modeHelp(mode: Mode): KeyHelp[] {
  return [
    ...bindingsOf(mode).filter((b) => !b.unlisted).map((b) => ({ keys: b.key, description: b.description, brief: b.brief })),
    ...(OTHER_KEYS[mode] ?? []),
  ];
}

export function isMode(value: unknown): value is Mode {
  return typeof value === 'string' && (MODES as readonly string[]).includes(value);
}

/** Keys that only modify others; they don't end a mode command. */
const MODIFIER_KEYS = new Set(['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'AltGraph']);

export interface ModeKeyResult {
  /** An "m" was typed and the next key names the mode. */
  pending: boolean;
  /** The mode to set, if the key completed a mode command. */
  mode?: Mode;
  /** The key belonged to a mode command and must not do anything else. */
  consumed: boolean;
}

/**
 * Reads a key stroke as part of a mode command. After "m", any key ends the command: a mode's key sets that
 * mode, any other key is swallowed so that a typo does nothing unexpected.
 */
export function readModeKey(pending: boolean, key: string): ModeKeyResult {
  if (pending) {
    if (MODIFIER_KEYS.has(key)) return { pending: true, consumed: false };
    const mode = MODES.find((m) => MODE_KEYS[m] === key.toLowerCase());
    return { pending: false, mode, consumed: true };
  }
  if (key === 'm' || key === 'M') return { pending: true, consumed: true };
  return { pending: false, consumed: false };
}
