import { describe, expect, it } from 'vitest';
import { hasChords, isSound, midiToFrequency, SOUNDS, volumeLevel } from '../sound';

describe('sound', () => {
  it('offers the four basic waveforms, the marimba, the drum kit, the metronome and the voice', () => {
    expect(SOUNDS).toEqual(['sine', 'triangle', 'square', 'sawtooth', 'marimba', 'drums', 'metronome', 'voice']);
    expect(isSound('square')).toBe(true);
    expect(isSound('drums')).toBe(true);
    expect(isSound('noise')).toBe(false);
  });

  it('gives chords to the waveforms and the marimba only', () => {
    expect(hasChords('sine')).toBe(true);
    expect(hasChords('marimba')).toBe(true);
    expect(hasChords('voice')).toBe(false);
    expect(hasChords('drums')).toBe(false);
    expect(hasChords('metronome')).toBe(false);
  });

  it('plays 50 % volume at the designed level and 100 % at twice that', () => {
    expect(volumeLevel(50)).toBe(1);
    expect(volumeLevel(100)).toBe(2);
    expect(volumeLevel(0)).toBe(0);
  });

  it('tunes A4 to 440 Hz in equal temperament', () => {
    expect(midiToFrequency(69)).toBe(440);
    expect(midiToFrequency(81)).toBe(880);
    expect(midiToFrequency(60)).toBeCloseTo(261.63, 2);
  });
});
