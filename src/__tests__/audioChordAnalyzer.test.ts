import { describe, it, expect } from 'vitest';
import {
  cosineSimilarity,
  matchChromaToChord,
  detectKeyFromChromaSum,
  calculateRomanDegree,
  generateAccompanimentOptions,
  createFallbackDemoResult,
  extractThreeLayerNotesFromPcm,
  mergePcmChunks,
  analyzeAudioBuffer,
  extractChromagramFromPcm,
  detectBpmFromPcm,
  smoothChordSequenceViterbi,
  ScoredChordCandidate,
} from '../core/audioChordAnalyzer';

describe('Audio & Melody-to-Chord Analyzer DSP Engine', () => {
  it('calculates cosine similarity correctly for orthogonal and parallel vectors', () => {
    const vecA = [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    const vecB = [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    const vecC = [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];

    expect(cosineSimilarity(vecA, vecB)).toBeCloseTo(1.0, 4);
    expect(cosineSimilarity(vecA, vecC)).toBeCloseTo(0.0, 4);
  });

  it('accurately identifies C Major and A Minor from synthetic chromagram vectors', () => {
    const cMajorChroma = new Array(12).fill(0);
    cMajorChroma[0] = 1.0;
    cMajorChroma[4] = 0.8;
    cMajorChroma[7] = 0.8;

    const matchC = matchChromaToChord(cMajorChroma);
    expect(matchC.symbol).toBe('C');
    expect(matchC.confidence).toBeGreaterThan(80);

    const aMinorChroma = new Array(12).fill(0);
    aMinorChroma[9] = 1.0;
    aMinorChroma[0] = 0.8;
    aMinorChroma[4] = 0.8;

    const matchAm = matchChromaToChord(aMinorChroma);
    expect(matchAm.symbol).toBe('Am');
    expect(matchAm.confidence).toBeGreaterThan(80);
  });

  it('determines the global musical key from aggregate chroma distribution', () => {
    const cMajorPieceChroma = [
      1.0, 0.1, 0.6, 0.1, 0.8, 0.7, 0.1, 0.9, 0.1, 0.6, 0.1, 0.5,
    ];

    const detectedKey = detectKeyFromChromaSum(cMajorPieceChroma);
    expect(detectedKey).toBe('C');
  });

  it('correctly maps chord symbols (including slash inversions) to Roman numeral degrees', () => {
    expect(calculateRomanDegree('C', 'C')).toBe('I');
    expect(calculateRomanDegree('C/E', 'C')).toBe('I');
    expect(calculateRomanDegree('Dm', 'C')).toBe('ii');
    expect(calculateRomanDegree('F', 'C')).toBe('IV');
    expect(calculateRomanDegree('G', 'C')).toBe('V');
    expect(calculateRomanDegree('Am', 'C')).toBe('vi');
    expect(calculateRomanDegree('Db7', 'C')).toBe('bII');
  });

  it('generates 3 distinct rich accompaniment variations (Ballad, R&B, Jazz)', () => {
    const rawChords = ['C', 'Am', 'F', 'G'];
    const options = generateAccompanimentOptions(rawChords, 'C');

    expect(options).toHaveLength(3);

    const [ballad, rnb, jazz] = options;

    expect(ballad.id).toBe('pop-ballad');
    expect(ballad.chordSymbols[0]).toContain('add9');
    expect(ballad.titleVi).toContain('Ballad');

    expect(rnb.id).toBe('rnb-neosoul');
    expect(rnb.chordSymbols.some((c) => c.includes('maj9') || c.includes('m11') || c.includes('m9'))).toBe(true);
    expect(rnb.titleVi).toContain('R&B');

    expect(jazz.id).toBe('jazz-lounge');
    expect(jazz.chordSymbols.some((c) => c.includes('7') || c.includes('9'))).toBe(true);
    expect(jazz.titleVi).toContain('Jazz');
  });

  it('extracts 3-layer notes (Bass, Right-Hand Arpeggio sequence, Vocal Melody, and Slash Inversion) from synthetic PCM', () => {
    const sampleRate = 22050;
    const durationSec = 1.2;
    const numSamples = Math.floor(sampleRate * durationSec);
    const pcm = new Float32Array(numSamples);

    // Synthesize E2 Bass (82.41 Hz = MIDI 40) + C4 (261.63 Hz = MIDI 60) -> G4 (392.00 Hz = MIDI 67)
    for (let i = 0; i < numSamples; i++) {
      const t = i / sampleRate;
      const bassE2 = Math.sin(2 * Math.PI * 82.41 * t) * 0.6;
      const midNote =
        i < numSamples / 2
          ? Math.sin(2 * Math.PI * 261.63 * t) * 0.45 // C4 in first half
          : Math.sin(2 * Math.PI * 392.0 * t) * 0.45; // G4 in second half
      pcm[i] = bassE2 + midNote;
    }

    const layers = extractThreeLayerNotesFromPcm(pcm, sampleRate, 0, numSamples, 0, 'C');

    expect(layers.bassNote).toBe('E2');
    expect(layers.slashChordSymbol).toBe('C/E');
    expect(layers.arpeggioSequence[0]).toBe('E2');
    expect(layers.arpeggioSequence).toContain('C4');
    expect(layers.arpeggioSequence).toContain('G4');
    expect(layers.noteEvents.length).toBeGreaterThanOrEqual(3);
  });

  it('provides a deterministic fallback demo result with 3-layer notes and synced lyrics', () => {
    const demo = createFallbackDemoResult('C', 85);
    expect(demo.detectedKey).toBe('C');
    expect(demo.detectedBpm).toBe(85);
    expect(demo.segments).toHaveLength(4);
    expect(demo.segments[0].bassNote).toBe('C2');
    expect(demo.segments[0].arpeggioSequence.length).toBeGreaterThanOrEqual(4);
    expect(demo.segments[0].vocalMelodyNotes.length).toBeGreaterThanOrEqual(1);
    expect(demo.lyricLines).toHaveLength(4);
  });

  it('merges unlimited streaming PCM chunks seamlessly and analyzes long multi-segment tracks', async () => {
    const chunk1 = new Float32Array([0.1, 0.2, 0.3]);
    const chunk2 = new Float32Array([0.4, 0.5]);
    const merged = mergePcmChunks([chunk1, chunk2], 5);
    expect(merged[0]).toBeCloseTo(0.1, 4);
    expect(merged[4]).toBeCloseTo(0.5, 4);

    // Simulate a 30-second track at 8000Hz -> should produce 15 distinct 2.0s measure segments (not capped at 4s/8s!)
    const sampleRate = 8000;
    const duration = 30.0;
    const totalSamples = sampleRate * duration;
    const pcm = new Float32Array(totalSamples);
    for (let i = 0; i < totalSamples; i++) {
      const t = i / sampleRate;
      pcm[i] = Math.sin(2 * Math.PI * 130.81 * t) * 0.4 + Math.sin(2 * Math.PI * 261.63 * t) * 0.3;
    }

    const fakeAudioBuffer = {
      sampleRate,
      duration,
      length: totalSamples,
      numberOfChannels: 1,
      getChannelData: () => pcm,
    } as unknown as AudioBuffer;

    const result = await analyzeAudioBuffer(fakeAudioBuffer);
    expect(result.duration).toBe(30);
    expect(result.segments).toHaveLength(15);
  });

  it('rejects sus4 false positives on F Major audio rich in bass harmonic overtones (DSP v2.0)', () => {
    const sampleRate = 16000;
    const duration = 1.5;
    const totalSamples = Math.floor(sampleRate * duration);
    const pcm = new Float32Array(totalSamples);

    // Synthesize realistic piano F Major with strong bass F2 (87.31Hz) + 2nd harmonic F3 + 3rd harmonic C4 + C3 + C3's 3rd harmonic G4 + A3
    for (let i = 0; i < totalSamples; i++) {
      const t = i / sampleRate;
      const f2 = Math.sin(2 * Math.PI * 87.31 * t) * 0.55;
      const f3Overtone = Math.sin(2 * Math.PI * 174.61 * t) * 0.25;
      const c4Overtone = Math.sin(2 * Math.PI * 261.63 * t) * 0.3;
      const a3Third = Math.sin(2 * Math.PI * 220.0 * t) * 0.35;
      const g4WeakOvertone = Math.sin(2 * Math.PI * 392.0 * t) * 0.1;
      pcm[i] = f2 + f3Overtone + c4Overtone + a3Third + g4WeakOvertone;
    }

    const chroma = extractChromagramFromPcm(pcm, sampleRate, 0, totalSamples);
    const match = matchChromaToChord(chroma, true);
    expect(match.symbol).toBe('F');
  });

  it('detects genuine tempo via Onset Autocorrelation (90 BPM & 120 BPM) instead of static 70 BPM', () => {
    const sampleRate = 8000;
    const duration = 8.0;
    const totalSamples = sampleRate * duration;

    const synthPulseAtBpm = (targetBpm: number) => {
      const pcm = new Float32Array(totalSamples);
      const beatSec = 60 / targetBpm;
      for (let beat = 0; beat * beatSec < duration; beat++) {
        const start = Math.floor(beat * beatSec * sampleRate);
        const len = Math.floor(0.12 * sampleRate);
        for (let j = 0; j < len && start + j < totalSamples; j++) {
          const t = j / sampleRate;
          pcm[start + j] += Math.sin(2 * Math.PI * 180 * t) * Math.exp(-t * 25);
        }
      }
      return pcm;
    };

    const detected120 = detectBpmFromPcm(synthPulseAtBpm(120), sampleRate);
    expect(Math.abs(detected120 - 120)).toBeLessThanOrEqual(3);

    const detected90 = detectBpmFromPcm(synthPulseAtBpm(90), sampleRate);
    expect(Math.abs(detected90 - 90)).toBeLessThanOrEqual(3);
  });

  it('smooths transient 1-frame chord flicker using Viterbi HMM temporal smoothing', () => {
    const makeFrame = (top: [string, number], alt: [string, number]): ScoredChordCandidate[] => [
      { symbol: top[0], rootIndex: 0, score: top[1], confidence: 85 },
      { symbol: alt[0], rootIndex: 5, score: alt[1], confidence: 80 },
    ];

    // Frame 2 has a slight transient noise spike for Fsus4 (0.78) over C (0.74), surrounded by strong C frames
    const frames: ScoredChordCandidate[][] = [
      makeFrame(['C', 0.92], ['Fsus4', 0.4]),
      makeFrame(['C', 0.9], ['Fsus4', 0.45]),
      makeFrame(['Fsus4', 0.78], ['C', 0.74]),
      makeFrame(['C', 0.91], ['Fsus4', 0.42]),
      makeFrame(['C', 0.92], ['Fsus4', 0.4]),
    ];

    const smoothed = smoothChordSequenceViterbi(frames, 'C');
    expect(smoothed.map((s) => s.symbol)).toEqual(['C', 'C', 'C', 'C', 'C']);
  });
});
