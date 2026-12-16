import { describe, it, expect } from 'vitest';
import { buildProgressionState } from '../engine/reharmonizer';

describe('Vibe Reharmonization Engine', () => {
  it('upgrades basic 2 - 5 - 1 into different color chords depending on selected Vibe', () => {
    const popState = buildProgressionState('2 - 5 - 1', 'pop-ballad', 1, 'C');
    const rnbState = buildProgressionState('2 - 5 - 1', 'rnb-neosoul', 1, 'C');
    const jazzState = buildProgressionState('2 - 5 - 1', 'jazz-bossa', 3, 'C');

    expect(popState.originalChords.map((c) => c.symbol)).toEqual(['Dm', 'G', 'C']);
    expect(popState.reharmonizedChords[0].symbol).toBe('Dm7');
    expect(rnbState.reharmonizedChords[0].symbol).toBe('Dm9');
    // At spiceLevel 3 in Jazz/R&B, V->I or passing chords introduce rich substitutions
    expect(jazzState.reharmonizedChords.some((c) => c.symbol.includes('Db') || c.symbol.includes('13') || c.symbol.includes('b9'))).toBe(true);
  });

  it('injects smooth passing chords at Spice Level 2 and 3 for 1 - 6 - 2 - 5 (C - Am - Dm - G)', () => {
    const state = buildProgressionState('C - Am - Dm - G', 'rnb-neosoul', 2, 'C');
    expect(state.reharmonizedChords.length).toBeGreaterThan(state.originalChords.length);
    const passing = state.reharmonizedChords.filter((c) => c.functionRole !== 'primary');
    expect(passing.length).toBeGreaterThanOrEqual(1);
  });

  it('preserves Slash Bass inversions (C/E) and borrowed Minor iv / Secondary Dominant qualities (Audit Fix)', () => {
    const state = buildProgressionState('C/E - E7 - Am - Fm', 'pop-ballad', 1, 'C');
    const symbols = state.reharmonizedChords.map((c) => c.symbol);

    // Slash bass /E must be preserved!
    expect(symbols[0]).toContain('/E');
    // Secondary dominant E7 must stay Dominant (not turned into Em7)
    expect(symbols[1].startsWith('E7')).toBe(true);
    // Borrowed minor iv (Fm in C major) must stay Minor (Fm7), NOT Major Fadd9!
    expect(symbols[3].startsWith('Fm')).toBe(true);
  });

  it('reharmonizes Minor Keys (Am) accurately without empty transposed roots or turning VII into m7b5', () => {
    const state = buildProgressionState('1 - 6 - 7 - 1', 'pop-ballad', 2, 'Am');
    const symbols = state.reharmonizedChords.map((c) => c.symbol);

    // None of the chords may start with empty root or bare slash
    expect(symbols.every((s) => /^[A-G]/.test(s))).toBe(true);
    // Degree 1 in Am must be Minor (Am...)
    expect(symbols[0].startsWith('Am')).toBe(true);
    // Degree 7 in Am (G Major VII) must NOT become Gm7b5, and must remain Major (e.g. Gmaj9 / Gadd9)!
    expect(symbols.some((s) => s === 'Gm7b5')).toBe(false);
    expect(symbols.some((s) => /^G($|maj|add|6|7|9)/.test(s))).toBe(true);
  });
});
