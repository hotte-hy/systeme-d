import { describe, expect, it } from 'vitest';
import { cheatsheetHtml } from '../cheatsheet';
import { EVERYWHERE_KEYS, MODE_BRIEFS, MODE_KEYS, MODE_LABELS, MODES, modeHelp } from '../modes';

const escaped = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

describe('cheat sheet', () => {
  const page = cheatsheetHtml('1.2.3');

  it('is a whole HTML page with the version', () => {
    expect(page.startsWith('<!DOCTYPE html>')).toBe(true);
    expect(page).toContain('version 1.2.3');
  });

  it('has every mode with its key and every short text', () => {
    for (const mode of MODES) {
      expect(page).toContain(MODE_LABELS[mode]);
      expect(page).toContain(`<kbd>m</kbd><kbd>${MODE_KEYS[mode]}</kbd>`);
      expect(page).toContain(escaped(MODE_BRIEFS[mode]));
      for (const row of modeHelp(mode)) expect(page).toContain(escaped(row.brief));
    }
  });

  it('has the keys that work everywhere', () => {
    expect(page).toContain('<kbd>Del</kbd><kbd>Backspace</kbd>');
    expect(page).toContain('<kbd>Arrow keys</kbd>');
    expect(page).toContain('<kbd>Ctrl+click</kbd>');
    expect(page).toContain('<kbd>Ctrl+C</kbd>');
    expect(page).toContain('<kbd>Ctrl+V</kbd>');
    expect(page).toContain('<kbd>Shift+drag</kbd>');
    expect(page).toContain('<kbd>Drag a handle</kbd>');
    expect(page).toContain('<kbd>Alt+drag</kbd>');
    expect(page).toContain('show the sheet info');
    expect(page).not.toContain('close the tab');
    expect(page).toContain('<kbd>Shift+wheel</kbd>');
    for (const row of EVERYWHERE_KEYS) if (!row.notOnSheet) expect(page).toContain(escaped(row.brief));
  });

  it('escapes the texts', () => {
    expect(cheatsheetHtml('<1>')).toContain('version &lt;1&gt;');
    expect(page).not.toMatch(/<(?!\/?(html|head|meta|title|style|body|header|h1|h2|span|main|section|p|table|tr|td|kbd)\b|!DOCTYPE)/);
  });
});
