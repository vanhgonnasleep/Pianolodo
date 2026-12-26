import { describe, it, expect } from 'vitest';
import {
  buildScaleState,
  recommendScaleForChord,
  SCALE_PROFILES,
} from '../engine/scaleEngine';
import { voiceChordSequence } from '../engine/voiceLeadingSolver';

describe('Scale & Improvisation Engine (Self-Taught Piano Studio)', () => {
  it('exposes all 9 practical mood scales with valid pitch classes on both sharp and flat keys', () => {
    expect(SCALE_PROFILES).toHaveLength(9);

    const cPent = buildScaleState('C', 'major-pentatonic');
    expect(cPent.pitchClasses).toEqual(['C', 'D', 'E', 'G', 'A']);
    expect(cPent.qwertyLockMidis).toHaveLength(10);
    // Every QWERTY Scale Lock MIDI note must belong to the active scale
    cPent.qwertyLockMidis.forEach((m) => {
      expect(cPent.notesByMidi.has(m)).toBe(true);
    });

    const fLydian = buildScaleState('F', 'lydian');
    expect(fLydian.pitchClasses).toEqual(['F', 'G', 'A', 'B', 'C', 'D', 'E']);

    const bbBlues = buildScaleState('Bb', 'blues');
    expect(bbBlues.pitchClasses).toHaveLength(6);
    expect(bbBlues.pitchClasses[0]).toBe('Bb');
  });

  it('tags signature spice notes (Blues b5, Lydian #4, Harmonic Minor M7) with role "spice"', () => {
    const cBlues = buildScaleState('C', 'blues');
    // Gb4 = MIDI 66 is the blue note (b5) in C Blues
    expect(cBlues.notesByMidi.get(66)?.role).toBe('spice');
    // C4 = MIDI 60 is root
    expect(cBlues.notesByMidi.get(60)?.role).toBe('root');

    const cLydian = buildScaleState('C', 'lydian');
    // F#4 = MIDI 66 is #4 in C Lydian
    expect(cLydian.notesByMidi.get(66)?.role).toBe('spice');

    const aHarmMinor = buildScaleState('A', 'harmonic-minor');
    // G#4 = MIDI 68 is M7 in A Harmonic Minor
    expect(aHarmMinor.notesByMidi.get(68)?.role).toBe('spice');
  });

  it('recommends matching scales automatically for ii7 -> V13 -> Imaj9 chords', () => {
    const voiced = voiceChordSequence(
      [
        { symbol: 'Dm9', romanDegree: 'ii9', functionRole: 'primary', ruleId: 'ext-min9' },
        { symbol: 'G13', romanDegree: 'V13', functionRole: 'primary', ruleId: 'ext-dom13sus4' },
        { symbol: 'Cmaj9', romanDegree: 'Imaj9', functionRole: 'primary', ruleId: 'ext-maj9' },
        { symbol: 'Fmaj9', romanDegree: 'IVmaj9', functionRole: 'primary', ruleId: 'ext-maj9' },
      ],
      'C'
    );

    const recDm9 = recommendScaleForChord(voiced[0], 'C');
    expect(recDm9.rootNote).toBe('D');
    expect(recDm9.scaleId).toBe('dorian');

    const recG13 = recommendScaleForChord(voiced[1], 'C');
    expect(recG13.rootNote).toBe('G');
    expect(recG13.scaleId).toBe('mixolydian');

    const recCmaj9 = recommendScaleForChord(voiced[2], 'C');
    expect(recCmaj9.rootNote).toBe('C');
    expect(recCmaj9.scaleId).toBe('major-pentatonic');

    const recFmaj9 = recommendScaleForChord(voiced[3], 'C');
    expect(recFmaj9.rootNote).toBe('F');
    expect(recFmaj9.scaleId).toBe('lydian');
  });

  it('generates 4 playable licks whose every note stays inside the active scale and right-hand range', () => {
    const state = buildScaleState('C', 'blues', null, 90);
    expect(state.licks).toHaveLength(4);

    for (const lick of state.licks) {
      expect(lick.steps.length).toBeGreaterThanOrEqual(5);
      for (const step of lick.steps) {
        expect(step.midi).toBeGreaterThanOrEqual(58);
        expect(step.midi).toBeLessThanOrEqual(86);
        expect(state.notesByMidi.has(step.midi)).toBe(true);
      }
    }

    // Runner has ascending + descending steps with thumb-under marker
    expect(state.runnerSteps.length).toBe(13); // 7 up + 6 down for 6-note Blues scale
    expect(state.runnerSteps.some((s) => s.isThumbUnder)).toBe(true);
  });
});
