import { describe, it, expect } from 'vitest';
import {
  PLAY_ALONG_MELODIES,
  resolveQwertyLayoutMap,
} from '../engine/qwertyLayouts';
import { buildScaleState } from '../engine/scaleEngine';

describe('QWERTY Piano Layout Resolver (Play Stage)', () => {
  it('maps KeyA strictly to C4 at octaveShift 0, C3 at -1, C5 at +1 with synced keycap labels', () => {
    const map0 = resolveQwertyLayoutMap('two-hand-chords', 0);
    expect(map0.anchorNoteName).toBe('C4');
    expect(map0.codeToMidi.get('KeyA')).toBe(60);
    expect(map0.midiToLabel.get(60)).toBe('A');

    const mapDown = resolveQwertyLayoutMap('two-hand-chords', -1);
    expect(mapDown.anchorNoteName).toBe('C3');
    expect(mapDown.codeToMidi.get('KeyA')).toBe(48);
    expect(mapDown.midiToLabel.get(48)).toBe('A');

    const mapUp = resolveQwertyLayoutMap('two-hand-chords', 1);
    expect(mapUp.anchorNoteName).toBe('C5');
    expect(mapUp.codeToMidi.get('KeyA')).toBe(72);
    expect(mapUp.midiToLabel.get(72)).toBe('A');
  });

  it('assigns KeyZ and KeyX to playable bass notes (C3, D3) instead of hidden octave shifts', () => {
    const twoHand = resolveQwertyLayoutMap('two-hand-chords', 0);
    expect(twoHand.codeToMidi.get('KeyZ')).toBe(48); // C3
    expect(twoHand.codeToMidi.get('KeyX')).toBe(50); // D3

    const full3 = resolveQwertyLayoutMap('full-3-octave', 0);
    expect(full3.codeToMidi.get('KeyZ')).toBe(48);
    expect(full3.codeToMidi.get('KeyP')).toBe(88); // E6
  });

  it('maps every key in scale-jam layout strictly inside the active scale', () => {
    const cBlues = buildScaleState('C', 'blues');
    const scaleMap = resolveQwertyLayoutMap('scale-jam', 0, cBlues.notesByMidi, 60);

    expect(scaleMap.codeToMidi.size).toBeGreaterThanOrEqual(15);
    for (const midi of scaleMap.codeToMidi.values()) {
      expect(cBlues.notesByMidi.has(midi)).toBe(true);
    }
    expect(scaleMap.anchorNoteName).toBe('C4');
  });

  it('ships 5 valid Play-Along recreation melodies inside standard playable piano range', () => {
    expect(PLAY_ALONG_MELODIES).toHaveLength(5);
    for (const song of PLAY_ALONG_MELODIES) {
      expect(song.notes.length).toBeGreaterThanOrEqual(8);
      for (const n of song.notes) {
        expect(n.midi).toBeGreaterThanOrEqual(48);
        expect(n.midi).toBeLessThanOrEqual(84);
      }
    }
  });
});
