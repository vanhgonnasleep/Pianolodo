import { describe, it, expect } from 'vitest';
import {
  applyRightHandFullness,
  buildLeftHandSpreadNotes,
  buildSpreadSuggestionsForChord,
  LH_SPREAD_PROFILES,
} from '../engine/chordSpreadEngine';
import { voiceChordSequence } from '../engine/voiceLeadingSolver';

describe('Chord Thickening & Left-Hand Spread Engine', () => {
  it('builds exact 1-5-8 Ballad Octave Roll (C2 -> G2 -> C3) for C Major', () => {
    const notes = buildLeftHandSpreadNotes('C', 'C', 'octave-1-5-8');
    expect(notes.map((n) => n.noteName)).toEqual(['C2', 'G2', 'C3']);
  });

  it('builds exact 1-5-8-9-10 Cinematic Roll with Major 10th for C and Minor 10th for Am', () => {
    const cRoll = buildLeftHandSpreadNotes('Cmaj9', 'C', 'ballad-1-5-8-9-10');
    expect(cRoll.map((n) => n.noteName)).toEqual(['C2', 'G2', 'C3', 'D3', 'E3']);

    const amRoll = buildLeftHandSpreadNotes('Am7', 'C', 'ballad-1-5-8-9-10');
    // A drops to A1 so 10th (C3) sits cleanly without colliding with RH C4!
    expect(amRoll.map((n) => n.noteName)).toEqual(['A1', 'E2', 'A2', 'B2', 'C3']);
  });

  it('respects diminished 5th on Bm7b5 and preserves Slash Bass on C/E', () => {
    const dimRoll = buildLeftHandSpreadNotes('Bm7b5', 'C', 'octave-1-5-8');
    expect(dimRoll.map((n) => n.pitchClass)).toEqual(['B', 'F', 'B']);

    const slashOct = buildLeftHandSpreadNotes('C/E', 'C', 'octave-1-5-8');
    expect(slashOct[0].pitchClass).toBe('E');
    expect(slashOct[1].pitchClass).toBe('E');
    expect(slashOct[1].midi - slashOct[0].midi).toBe(12);
  });

  it('doubles right-hand chord within ergonomic <= 12 semitone span and builds 5 A/B suggestions', () => {
    const [cmaj] = voiceChordSequence(
      [{ symbol: 'Cmaj9', romanDegree: 'Imaj9', functionRole: 'primary', ruleId: 'ext-maj9' }],
      'C'
    );

    const doubled = applyRightHandFullness(cmaj.rightHand, 'C', 'C', 'Cmaj9', 'octave-double');
    expect(doubled.length).toBeGreaterThanOrEqual(cmaj.rightHand.length);
    const span = doubled[doubled.length - 1].midi - doubled[0].midi;
    expect(span).toBeLessThanOrEqual(12);

    const suggestions = buildSpreadSuggestionsForChord(cmaj, 'C', 'standard', 85);
    expect(suggestions).toHaveLength(LH_SPREAD_PROFILES.length);
    expect(suggestions[2].lhNotes).toHaveLength(5);
    expect(suggestions[2].lhFingering).toEqual([5, 2, 1, 2, 1]);
  });
});
