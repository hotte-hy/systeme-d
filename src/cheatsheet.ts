/**
 * The cheat sheet: one printable HTML page (A4 landscape) with every mode and its keys, made from the short texts in
 * modes.ts. The build writes it as cheatsheet.html next to the app (see vite.config.ts); the browser's Print makes a
 * PDF of it.
 */

import { EVERYWHERE_KEYS, HELP_ORDER, isOverlayMode, MODE_BRIEFS, MODE_KEYS, MODE_LABELS, modeHelp, type KeyHelp, type Mode } from './modes';

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Keys like "h l j k" or "m b" become one key box each; "Arrow keys" stays one; "Del or Backspace" is one box per key. */
const keyBoxes = (keys: string): string => {
  const alternatives = keys.split(' or ');
  if (alternatives.length > 1) return alternatives.map(keyBoxes).join('');
  const parts = keys.split(' ');
  return (parts.every((part) => part.length === 1) ? parts : [keys]).map((key) => `<kbd>${escapeHtml(key)}</kbd>`).join('');
};

const rows = (help: KeyHelp[]) =>
  help.map(({ keys, brief }) => `<tr><td class="keys">${keyBoxes(keys)}</td><td>${escapeHtml(brief)}</td></tr>`).join('');

/** A mode's name and its keys, kept on one line. */
const modeTitle = (mode: Mode) => `<span class="mode">${escapeHtml(MODE_LABELS[mode])} ${keyBoxes(`m ${MODE_KEYS[mode]}`)}</span>`;

/** Undo and redo are in every mode but the overlays; the first box has them once. */
const UNDO_KEYS = new Set(['z', 'y']);

const box = (title: string, brief: string, help: KeyHelp[]) =>
  `<section><h2>${title}</h2><p>${escapeHtml(brief)}</p><table>${rows(help)}</table></section>`;

/**
 * The single-letter keys (m and the mode keys, undo and redo) get a table of their own, so that their narrow key column
 * leaves their texts room, and the other keys, e.g. Shift+wheel, another one.
 */
const everywhere = () =>
  `<section><h2>Everywhere</h2><p>keys that work in every mode</p><table>${rows([
    { keys: 'm', description: '', brief: 'then the key of a mode, to set it:' },
    ...HELP_ORDER.map((mode) => ({ keys: MODE_KEYS[mode], description: '', brief: `${MODE_LABELS[mode]}: ${MODE_BRIEFS[mode]}` })),
    { keys: 'z', description: '', brief: 'undo (Ctrl+Z outside text fields)' },
    { keys: 'y', description: '', brief: 'redo (Ctrl+Y outside text fields)' },
  ])}</table><table>${rows(EVERYWHERE_KEYS.filter((row) => !row.notOnSheet))}</table></section>`;

/** The overlay modes have the same keys, so they share one box. */
const overlays = () => {
  const modes = HELP_ORDER.filter(isOverlayMode);
  const title = modes.map(modeTitle).join(' ');
  const seen = new Set<string>();
  const help = modes.flatMap(modeHelp).filter(({ keys }) => !seen.has(keys) && seen.add(keys));
  return box(title, 'boxes over the work', help);
};

const modeBox = (mode: Mode) =>
  box(
    modeTitle(mode),
    MODE_BRIEFS[mode],
    modeHelp(mode).filter(({ keys }) => !UNDO_KEYS.has(keys)),
  );

const STYLE = `
@page { size: A4 landscape; margin: 8mm; }
* { box-sizing: border-box; }
body { margin: 0; padding: 8mm; font: 7.5pt/1.25 system-ui, sans-serif; color: #111; background: #fff; }
@media print { body { padding: 0; } }
header { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 2mm; }
h1 { font-size: 13pt; margin: 0; }
header span { color: #666; }
main { columns: 5; column-gap: 3mm; }
section { break-inside: avoid; border: 0.3mm solid #999; border-radius: 1.5mm; padding: 1.5mm 2mm; margin-bottom: 2mm; }
h2 { font-size: 9pt; margin: 0; }
.mode { white-space: nowrap; }
section > p { margin: 0 0 1mm; color: #666; font-style: italic; }
table { border-collapse: collapse; width: 100%; }
td { vertical-align: top; padding: 0.3mm 0; }
td.keys { white-space: nowrap; padding-right: 1.5mm; width: 1%; }
kbd { display: inline-block; min-width: 3.6mm; padding: 0 0.8mm; margin-right: 0.5mm; border: 0.25mm solid #777;
  border-radius: 0.8mm; font: 7pt/1.3 ui-monospace, monospace; text-align: center; background: #f4f4f4; }
`;

/** The whole page; the version goes into its header. */
export function cheatsheetHtml(version: string): string {
  const modes = HELP_ORDER.filter((mode) => !isOverlayMode(mode));
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>Système D: keys</title>
<style>${STYLE}</style>
</head>
<body>
<header><h1>Système D: keys</h1><span>version ${escapeHtml(version)}</span></header>
<main>
${[everywhere(), overlays(), ...modes.map(modeBox)].join('\n')}
</main>
</body>
</html>
`;
}
