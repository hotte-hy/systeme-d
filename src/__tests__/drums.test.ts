import { describe, expect, it } from 'vitest';
import { DEFAULT_DRUM_PITCH, DRUMS, defaultKitPitch, drumFor, isKit, kitPieces, pieceFor, stepDrum, stepPiece } from '../drums';
import { noteName } from '../pitch';

describe('drums', () => {
  it('list the kit in Pitch-list order with General MIDI note numbers', () => {
    expect(DRUMS.map((d) => d.name)).toEqual(['bd', 'sn', 'ho', 'hc', 't1', 't2', 't3', 'cr', 'rd']);
    expect(DRUMS.map((d) => d.pitch)).toEqual([36, 38, 46, 42, 50, 47, 43, 49, 51]);
    expect(drumFor(DEFAULT_DRUM_PITCH).name).toBe('bd');
  });

  it('play other pitches as the kick', () => {
    expect(drumFor(38).name).toBe('sn');
    expect(drumFor(60).name).toBe('bd');
  });

  it('step through the kit in list order, up the list for positive steps, stopping at the ends', () => {
    expect(stepDrum(36, -1)).toBe(38);
    expect(stepDrum(46, 1)).toBe(38);
    expect(stepDrum(38, -3)).toBe(50);
    expect(stepDrum(36, 2)).toBe(36);
    expect(stepDrum(51, -1)).toBe(51);
    expect(stepDrum(60, -1)).toBe(38);
  });

  it('name blocks in drum lanes by their drum', () => {
    expect(noteName(42, 'drums')).toBe('hc');
    expect(noteName(42, 'sine')).toBe('2 F♯');
  });
});

describe('metronome', () => {
  it('is a kit of a bright and a dark click, dark by default', () => {
    expect(isKit('metronome')).toBe(true);
    expect(isKit('drums')).toBe(true);
    expect(isKit('sine')).toBe(false);
    expect(kitPieces('metronome').map((p) => [p.name, p.pitch])).toEqual([['bright', 76], ['dark', 77]]);
    expect(defaultKitPitch('metronome')).toBe(77);
    expect(defaultKitPitch('drums')).toBe(DEFAULT_DRUM_PITCH);
  });

  it('plays other pitches as the dark click', () => {
    expect(pieceFor('metronome', 36).name).toBe('dark');
    expect(pieceFor('metronome', 76).name).toBe('bright');
  });

  it('steps between the clicks with the wheel and stops at the ends', () => {
    expect(stepPiece('metronome', 77, 1)).toBe(76);
    expect(stepPiece('metronome', 76, 1)).toBe(76);
    expect(stepPiece('metronome', 76, -1)).toBe(77);
    expect(stepPiece('metronome', 77, -3)).toBe(77);
  });

  it('names blocks in metronome lanes by their click', () => {
    expect(noteName(76, 'metronome')).toBe('bright');
    expect(noteName(77, 'metronome')).toBe('dark');
  });
});
