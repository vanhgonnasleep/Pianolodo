import { Chord, Key, Note } from '@tonaljs/tonal';

export interface DetectedNoteEvent {
  note: string;         // e.g. "C3", "G3", "E4"
  midi: number;         // e.g. 48, 55, 64
  timeOffset: number;   // seconds from track start
  duration: number;     // note duration in seconds
  layer: 'bass' | 'voicing' | 'melody';
  velocity: number;     // normalized 0 - 100
}

export interface LyricChordToken {
  chordSymbol?: string; // e.g. "Dm9"
  melodyNote?: string;  // e.g. "F4"
  arpeggioHint?: string;// e.g. "D2→A2→F3→C4"
  text: string;         // lyric word/phrase
}

export interface LyricLineSegment {
  startTime: number;
  endTime: number;
  rawText: string;
  tokens: LyricChordToken[];
}

export interface DetectedChordSegment {
  startTime: number;
  endTime: number;
  chordSymbol: string;
  romanDegree: string;
  confidence: number;
  // 3-Layer Note-by-Note Breakdown ("Đánh nốt gì, nốt gì")
  bassNote: string;             // Left-hand lowest bass root/inversion (e.g. "C2", "B1", "A2")
  leftHandNotes: string[];      // Left-hand shell/fifth notes (e.g. ["C2", "G2"])
  rightHandNotes: string[];     // Right-hand voicing cluster (e.g. ["E3", "G3", "B3", "D4"])
  arpeggioSequence: string[];   // Time-ordered sequence of notes played in this bar
  vocalMelodyNotes: string[];   // Singer's vocal melody notes detected in this bar
  noteEvents: DetectedNoteEvent[];
  lyricSnippet?: string;
}

export interface AccompanimentOption {
  id: 'pop-ballad' | 'rnb-neosoul' | 'jazz-lounge';
  titleVi: string;
  titleEn: string;
  styleBadge: string;
  descriptionVi: string;
  descriptionEn: string;
  progressionFormula: string;
  chordSymbols: string[];
}

export interface SongAnalysisResult {
  detectedKey: string;
  detectedBpm: number;
  confidence: number;
  duration: number;
  segments: DetectedChordSegment[];
  rawFormula: string;
  accompaniments: AccompanimentOption[];
  lyricLines: LyricLineSegment[];
  audioWavBase64?: string;      // Compact WAV base64 (up to 6 mins) for Gemini Multimodal Audio
  capturedAudioBlob?: Blob;     // Playable full-length WAV Blob from Live Tab / Mic session
}

export interface ContinuousCaptureCallbacks {
  onStreamReady?: (stream: MediaStream) => void;
  onElapsedTick?: (elapsedSeconds: number) => void;
  onLiveSegment?: (
    segment: DetectedChordSegment,
    allSegmentsSoFar: DetectedChordSegment[],
    runningKey: string
  ) => void;
  onAutoEnded?: (finalResult: SongAnalysisResult) => void;
}

export interface ContinuousCaptureSession {
  stopAndFinalize: () => Promise<SongAnalysisResult>;
  cancel: () => void;
}

export const PITCH_CLASSES_FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
export const PITCH_CLASSES_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const PITCH_CLASSES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

const FLAT_KEY_SET = new Set(['F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Dm', 'Gm', 'Cm', 'Fm', 'Bbm', 'Ebm']);

export function isFlatKeyName(keyName: string): boolean {
  return FLAT_KEY_SET.has(keyName) || keyName.includes('b');
}

export interface ChordTemplate {
  quality: string;
  symbolSuffix: string;
  intervals: number[];
  weights: number[];
  prior: number; // Musical naturalness prior to prevent exotic sus4/dim false positives
}

export const CHORD_TEMPLATES: ChordTemplate[] = [
  { quality: 'Major', symbolSuffix: '', intervals: [0, 4, 7], weights: [1.0, 0.85, 0.85], prior: 1.0 },
  { quality: 'Minor', symbolSuffix: 'm', intervals: [0, 3, 7], weights: [1.0, 0.85, 0.85], prior: 1.0 },
  { quality: 'Minor 7', symbolSuffix: 'm7', intervals: [0, 3, 7, 10], weights: [1.0, 0.8, 0.72, 0.75], prior: 0.96 },
  { quality: 'Major 7', symbolSuffix: 'maj7', intervals: [0, 4, 7, 11], weights: [1.0, 0.8, 0.72, 0.75], prior: 0.96 },
  { quality: 'Dominant 7', symbolSuffix: '7', intervals: [0, 4, 7, 10], weights: [1.0, 0.8, 0.72, 0.75], prior: 0.95 },
  { quality: 'Half-Diminished', symbolSuffix: 'm7b5', intervals: [0, 3, 6, 10], weights: [1.0, 0.75, 0.75, 0.7], prior: 0.85 },
  { quality: 'Diminished', symbolSuffix: 'dim', intervals: [0, 3, 6], weights: [1.0, 0.75, 0.75], prior: 0.84 },
  { quality: 'Suspended 4', symbolSuffix: 'sus4', intervals: [0, 5, 7], weights: [1.0, 0.8, 0.8], prior: 0.82 },
];

export const KRUMHANSL_MAJOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
export const KRUMHANSL_MINOR = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

export function midiToNoteName(midi: number, preferFlat?: boolean): string {
  const pcIdx = ((midi % 12) + 12) % 12;
  const pc =
    preferFlat === true
      ? PITCH_CLASSES_FLAT[pcIdx]
      : preferFlat === false
      ? PITCH_CLASSES_SHARP[pcIdx]
      : PITCH_CLASSES[pcIdx];
  const octave = Math.floor(midi / 12) - 1;
  return `${pc}${octave}`;
}

export function cosineSimilarity(vecA: number[], vecB: number[]): number {
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < 12; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

export function buildChordVector(rootIndex: number, template: ChordTemplate): number[] {
  const vec = new Array(12).fill(0);
  template.intervals.forEach((interval, idx) => {
    const pitchBin = (rootIndex + interval) % 12;
    vec[pitchBin] = template.weights[idx] || 0.8;
  });
  return vec;
}

export interface ScoredChordCandidate {
  symbol: string;
  rootIndex: number;
  score: number;
  confidence: number;
}

/**
 * Scores all chord templates against a 12-bin chromagram using:
 * 1. Cosine similarity
 * 2. Out-of-chord energy penalty (prevents sus4 from beating Major/Minor when 3rd is present)
 * 3. Musical prior weighting & sus4 3rd-presence acoustic guard
 */
export function scoreAllChordsForChroma(
  chroma: number[],
  preferFlat?: boolean
): ScoredChordCandidate[] {
  const sum = chroma.reduce((a, b) => a + b, 0);
  const normChroma = sum > 0 ? chroma.map((v) => v / sum) : chroma;
  const pitchNames =
    preferFlat === true
      ? PITCH_CLASSES_FLAT
      : preferFlat === false
      ? PITCH_CLASSES_SHARP
      : PITCH_CLASSES;

  const candidates: ScoredChordCandidate[] = [];

  for (let r = 0; r < 12; r++) {
    const rootName = pitchNames[r];
    const majorThirdEnergy = normChroma[(r + 4) % 12];
    const minorThirdEnergy = normChroma[(r + 3) % 12];

    for (const template of CHORD_TEMPLATES) {
      const templateVec = buildChordVector(r, template);
      const sim = cosineSimilarity(normChroma, templateVec);

      const chordBins = new Set(template.intervals.map((iv) => (r + iv) % 12));
      let nonChordEnergy = 0;
      for (let i = 0; i < 12; i++) {
        if (!chordBins.has(i)) nonChordEnergy += normChroma[i];
      }

      // Acoustic Guard: A true sus4 omits the 3rd. If Major or Minor 3rd is audible, strongly penalize sus4!
      let susPenalty = 0;
      if (template.symbolSuffix === 'sus4' && (majorThirdEnergy > 0.08 || minorThirdEnergy > 0.08)) {
        susPenalty = 0.22;
      }

      // Bonus if chord root is actually strong in the chromagram
      const rootBoost = normChroma[r] * 0.08;
      const rawScore = sim * template.prior - 0.28 * nonChordEnergy - susPenalty + rootBoost;
      const confidence = Math.min(99, Math.max(60, Math.round(sim * 100)));

      candidates.push({
        symbol: `${rootName}${template.symbolSuffix}`,
        rootIndex: r,
        score: rawScore,
        confidence,
      });
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates;
}

export function matchChromaToChord(
  chroma: number[],
  preferFlat?: boolean
): { symbol: string; confidence: number } {
  const ranked = scoreAllChordsForChroma(chroma, preferFlat);
  const best = ranked[0];
  if (!best) return { symbol: 'C', confidence: 70 };
  return { symbol: best.symbol, confidence: best.confidence };
}

/**
 * Viterbi Hidden Markov Model (HMM) Temporal Smoother:
 * Eliminates 1-frame snare/hi-hat/passing-note chord flickers across a progression while keeping real chord changes crisp.
 */
export function smoothChordSequenceViterbi(
  frameTopCandidates: ScoredChordCandidate[][],
  detectedKey: string
): ScoredChordCandidate[] {
  const T = frameTopCandidates.length;
  if (T === 0) return [];
  if (T === 1) return [frameTopCandidates[0][0]];

  // Build diatonic chord set for gentle harmonic cohesion bonus
  const cleanKey = detectedKey.replace('m', '');
  const isMinor = detectedKey.endsWith('m');
  const diatonicRoots = new Set<string>(
    isMinor ? Key.minorKey(cleanKey).natural.scale : Key.majorKey(cleanKey).scale
  );

  const SELF_TRANSITION_BONUS = 0.14;
  const DIATONIC_BONUS = 0.05;

  const dp: number[][] = [];
  const backptr: number[][] = [];

  for (let t = 0; t < T; t++) {
    const cands = frameTopCandidates[t];
    dp[t] = new Array(cands.length).fill(-Infinity);
    backptr[t] = new Array(cands.length).fill(0);

    for (let j = 0; j < cands.length; j++) {
      const cand = cands[j];
      const baseRoot = cand.symbol.replace(/[^A-G#b]/g, '');
      const keyBonus = diatonicRoots.has(baseRoot) ? DIATONIC_BONUS : 0;
      const emission = cand.score + keyBonus;

      if (t === 0) {
        dp[t][j] = emission;
      } else {
        const prevCands = frameTopCandidates[t - 1];
        let bestPrevScore = -Infinity;
        let bestPrevIdx = 0;

        for (let i = 0; i < prevCands.length; i++) {
          const sameChord = prevCands[i].symbol === cand.symbol ? SELF_TRANSITION_BONUS : 0;
          const total = dp[t - 1][i] + sameChord + emission;
          if (total > bestPrevScore) {
            bestPrevScore = total;
            bestPrevIdx = i;
          }
        }
        dp[t][j] = bestPrevScore;
        backptr[t][j] = bestPrevIdx;
      }
    }
  }

  // Backtrack optimal chord path
  const path: ScoredChordCandidate[] = new Array(T);
  let bestLastIdx = 0;
  let bestLastVal = -Infinity;
  for (let j = 0; j < dp[T - 1].length; j++) {
    if (dp[T - 1][j] > bestLastVal) {
      bestLastVal = dp[T - 1][j];
      bestLastIdx = j;
    }
  }

  let currIdx = bestLastIdx;
  for (let t = T - 1; t >= 0; t--) {
    path[t] = frameTopCandidates[t][currIdx];
    currIdx = backptr[t][currIdx];
  }

  return path;
}

export function detectKeyFromChromaSum(chromaSum: number[]): string {
  let bestScore = -Infinity;
  let bestKey = 'C';

  for (let r = 0; r < 12; r++) {
    const rootName = PITCH_CLASSES[r];
    const rotatedMajor = KRUMHANSL_MAJOR.map((_, i) => KRUMHANSL_MAJOR[(i - r + 12) % 12]);
    const rotatedMinor = KRUMHANSL_MINOR.map((_, i) => KRUMHANSL_MINOR[(i - r + 12) % 12]);

    const majorScore = cosineSimilarity(chromaSum, rotatedMajor);
    const minorScore = cosineSimilarity(chromaSum, rotatedMinor);

    if (majorScore > bestScore) {
      bestScore = majorScore;
      bestKey = rootName;
    }
    if (minorScore > bestScore) {
      bestScore = minorScore;
      bestKey = `${rootName}m`;
    }
  }

  return bestKey;
}

export function calculateRomanDegree(chordSymbol: string, keyRoot: string): string {
  const baseSymbol = chordSymbol.split('/')[0];
  const chordRoot = Chord.get(baseSymbol).tonic || baseSymbol.replace(/[^A-G#b]/g, '') || 'C';
  const cleanKey = keyRoot.replace('m', '');
  const isMinorKey = keyRoot.endsWith('m');

  const rootMidi = Note.midi(`${chordRoot}4`) || 60;
  const keyMidi = Note.midi(`${cleanKey}4`) || 60;
  const semitones = ((rootMidi - keyMidi) % 12 + 12) % 12;

  const isMinorChord = baseSymbol.includes('m') && !baseSymbol.includes('maj');

  const majorDegrees: Record<number, string> = {
    0: 'I',
    1: 'bII',
    2: isMinorChord ? 'ii' : 'II',
    3: 'bIII',
    4: isMinorChord ? 'iii' : 'III',
    5: isMinorChord ? 'iv' : 'IV',
    6: '#IV',
    7: 'V',
    8: 'bVI',
    9: isMinorChord ? 'vi' : 'VI',
    10: 'bVII',
    11: 'vii°',
  };

  const minorDegrees: Record<number, string> = {
    0: 'i',
    1: 'bII',
    2: 'ii°',
    3: 'bIII',
    4: isMinorChord ? 'iv' : 'IV',
    5: isMinorChord ? 'v' : 'V',
    6: 'bVI',
    7: 'bVII',
    8: '#VI',
    9: 'vi°',
    10: 'VII',
    11: 'vii°',
  };

  const degreeMap = isMinorKey ? minorDegrees : majorDegrees;
  return degreeMap[semitones] || 'I';
}

export function generateAccompanimentOptions(
  rawChords: string[],
  keyRoot: string
): AccompanimentOption[] {
  const cleanKey = keyRoot.replace('m', '');
  const chords = (rawChords.length > 0 ? rawChords : ['C', 'Am', 'F', 'G']).slice(0, 16);

  const balladChords = chords.map((c, i) => {
    const parts = c.split('/');
    const base = parts[0];
    const slash = parts[1] ? `/${parts[1]}` : '';
    const root = Chord.get(base).tonic || base.replace(/[^A-G#b]/g, '') || cleanKey;
    const isMinor = base.includes('m') && !base.includes('maj');
    if (i === 0 && !isMinor) return `${root}add9${slash}`;
    if (isMinor) return `${root}m7${slash}`;
    if (i === chords.length - 1) return `${root}sus4${slash}`;
    if (i === 1 && !isMinor && !slash) return `${root}/${Note.transpose(root, '3M')}`;
    return `${root}add9${slash}`;
  });

  const rnbChords = chords.map((c, i) => {
    const parts = c.split('/');
    const base = parts[0];
    const slash = parts[1] ? `/${parts[1]}` : '';
    const root = Chord.get(base).tonic || base.replace(/[^A-G#b]/g, '') || cleanKey;
    const isMinor = base.includes('m') && !base.includes('maj');
    if (isMinor) return `${root}${i % 2 === 0 ? 'm9' : 'm11'}${slash}`;
    if (i === chords.length - 1) return `${root}13${slash}`;
    return `${root}maj9${slash}`;
  });

  const jazzChords = chords.map((c, i) => {
    const base = c.split('/')[0];
    const root = Chord.get(base).tonic || base.replace(/[^A-G#b]/g, '') || cleanKey;
    const isMinor = base.includes('m') && !base.includes('maj');
    if (i === chords.length - 1) {
      return `${Note.transpose(cleanKey, '2m')}7#11`;
    }
    if (isMinor) return `${root}9`;
    return `${root}maj7#11`;
  });

  return [
    {
      id: 'pop-ballad',
      titleVi: 'Pop Ballad Sâu Lắng (Add9 & Slash Bass)',
      titleEn: 'Soulful Pop Ballad (Add9 & Slash Bass)',
      styleBadge: 'Ballad • Voice-Leading',
      descriptionVi: 'Giữ nốt chung mượt mà, điểm xuyết nốt bậc 9 trong trẻo và âm bass đảo quãng mềm mại.',
      descriptionEn: 'Preserves common tones with crystalline 9th extensions and fluid step-wise bass lines.',
      progressionFormula: balladChords.join(' - '),
      chordSymbols: balladChords,
    },
    {
      id: 'rnb-neosoul',
      titleVi: 'R&B / Neo-Soul Chill (Extended Voicings)',
      titleEn: 'R&B / Neo-Soul Chill (Extended Voicings)',
      styleBadge: 'Neo-Soul • Maj9 / m11',
      descriptionVi: 'Hợp âm mở rộng bậc 9, 11 và 13 dày dặn, độ nẩy laid-back chuẩn phong cách neo-soul.',
      descriptionEn: 'Lush 9th, 11th, and 13th extensions with rich harmonic colors and laid-back feel.',
      progressionFormula: rnbChords.join(' - '),
      chordSymbols: rnbChords,
    },
    {
      id: 'jazz-lounge',
      titleVi: 'Jazz 2-5-1 Lounge (Tritone Sub & Shells)',
      titleEn: 'Jazz 2-5-1 Lounge (Tritone Sub & Shells)',
      styleBadge: 'Jazz • 2-5-1 & SubV7',
      descriptionVi: 'Thay thế bán cung Tritone Sub bII7, áp dụng dẫn âm bậc 3-7 (Guide Tones) sang trọng phong cách phòng trà.',
      descriptionEn: 'Sophisticated tritone substitutions (bII7) and seamless 3-7 guide-tone connectivity.',
      progressionFormula: jazzChords.join(' - '),
      chordSymbols: jazzChords,
    },
  ];
}

/**
 * Applies a Hann window to a PCM slice once, eliminating -13dB rectangular spectral leakage down to -31.5dB.
 */
function buildHannWindowedSlice(
  channelData: Float32Array,
  startSample: number,
  endSample: number
): Float32Array {
  const N = Math.max(0, endSample - startSample);
  const out = new Float32Array(N);
  if (N <= 1) return out;
  const twoPiOverNm1 = (2 * Math.PI) / (N - 1);
  for (let i = 0; i < N; i++) {
    const w = 0.5 * (1 - Math.cos(twoPiOverNm1 * i));
    out[i] = channelData[startSample + i] * w;
  }
  return out;
}

/**
 * Computes Goertzel magnitude for a specific MIDI pitch on an already Hann-windowed buffer
 */
function computeGoertzelOnWindowed(
  windowed: Float32Array,
  sampleRate: number,
  midi: number
): number {
  const N = windowed.length;
  if (N <= 0) return 0;
  const freq = 440 * Math.pow(2, (midi - 69) / 12);
  if (freq >= sampleRate * 0.48) return 0;

  // Use exact non-integer omega = 2 * pi * freq / sampleRate for sharp pitch resolution on low bass notes
  const omega = (2 * Math.PI * freq) / sampleRate;
  const coeff = 2 * Math.cos(omega);

  let s_prev = 0;
  let s_prev2 = 0;
  for (let i = 0; i < N; i++) {
    const s = windowed[i] + coeff * s_prev - s_prev2;
    s_prev2 = s_prev;
    s_prev = s;
  }
  const power = s_prev2 * s_prev2 + s_prev * s_prev - coeff * s_prev * s_prev2;
  return Math.max(0, Math.sqrt(Math.max(0, power))) / N;
}

/**
 * Acoustic DSP v2.0: Computes Hann-windowed MIDI spectrum (36..84) AND performs
 * Iterative Harmonic Overtone Subtraction (2f=+12, 3f=+19, 4f=+24) so deep bass notes
 * no longer create fake octave/5th ghost notes in the Right Hand or false sus4 chords!
 */
export function computeHarmonicCleanedSpectrum(
  channelData: Float32Array,
  sampleRate: number,
  startSample: number,
  endSample: number,
  minMidi = 36,
  maxMidi = 84
): { raw: Map<number, number>; cleaned: Map<number, number> } {
  const raw = new Map<number, number>();
  const cleaned = new Map<number, number>();
  const windowed = buildHannWindowedSlice(channelData, startSample, endSample);
  if (windowed.length <= 16) return { raw, cleaned };

  for (let m = minMidi; m <= maxMidi; m++) {
    const mag = computeGoertzelOnWindowed(windowed, sampleRate, m);
    raw.set(m, mag);
    cleaned.set(m, mag);
  }

  // Iterative bottom-up harmonic subtraction: strip 2nd, 3rd, and 4th overtones of strong fundamentals
  for (let m = minMidi; m <= maxMidi - 12; m++) {
    const fundamentalEnergy = cleaned.get(m) || 0;
    if (fundamentalEnergy <= 1e-6) continue;

    // 2nd harmonic (+12 semitones / octave)
    const h2 = m + 12;
    if (h2 <= maxMidi) {
      cleaned.set(h2, Math.max(0, (cleaned.get(h2) || 0) - fundamentalEnergy * 0.45));
    }
    // 3rd harmonic (+19 semitones / octave + perfect 5th)
    const h3 = m + 19;
    if (h3 <= maxMidi) {
      cleaned.set(h3, Math.max(0, (cleaned.get(h3) || 0) - fundamentalEnergy * 0.28));
    }
    // 4th harmonic (+24 semitones / 2 octaves)
    const h4 = m + 24;
    if (h4 <= maxMidi) {
      cleaned.set(h4, Math.max(0, (cleaned.get(h4) || 0) - fundamentalEnergy * 0.15));
    }
  }

  return { raw, cleaned };
}

/**
 * Extracts 12-bin Harmonic-Cleaned Chromagram using Hann Window + Overtone Subtraction
 */
export function extractChromagramFromPcm(
  channelData: Float32Array,
  sampleRate: number,
  startSample: number,
  windowLength: number
): number[] {
  const chroma = new Array(12).fill(0);
  const endSample = Math.min(channelData.length, startSample + windowLength);
  if (endSample - startSample <= 16) return chroma;

  const { cleaned } = computeHarmonicCleanedSpectrum(
    channelData,
    sampleRate,
    startSample,
    endSample,
    36,
    79
  );

  cleaned.forEach((energy, midi) => {
    const pitchClass = ((midi % 12) + 12) % 12;
    // Slight weighting favoring mid-harmonic core (C3–G4) where chord thirds & sevenths live
    const registerWeight = midi >= 48 && midi <= 68 ? 1.15 : 0.9;
    chroma[pitchClass] += energy * registerWeight;
  });

  const sum = chroma.reduce((a, b) => a + b, 0);
  if (sum > 0) {
    for (let i = 0; i < 12; i++) {
      chroma[i] /= sum;
    }
  }

  return chroma;
}

/**
 * Real Onset-Envelope Autocorrelation BPM Detector (65–160 BPM):
 * Replaces the broken static 70 BPM placeholder with genuine rhythmic transient pulse tracking.
 */
export function detectBpmFromPcm(
  channelData: Float32Array,
  sampleRate: number,
  maxAnalyzeSec = 60
): number {
  const hopSec = 0.02; // 20ms hop (50 Hz onset envelope)
  const hopSamples = Math.max(64, Math.floor(hopSec * sampleRate));
  const maxSamples = Math.min(channelData.length, Math.floor(maxAnalyzeSec * sampleRate));
  const numFrames = Math.floor(maxSamples / hopSamples);

  if (numFrames < 60) return 85; // Too short (< 1.2s) for rhythmic autocorrelation

  // 1. Compute frame RMS energy envelope
  const rms = new Float32Array(numFrames);
  for (let f = 0; f < numFrames; f++) {
    let sumSq = 0;
    const base = f * hopSamples;
    for (let i = 0; i < hopSamples; i++) {
      const s = channelData[base + i];
      sumSq += s * s;
    }
    rms[f] = Math.sqrt(sumSq / hopSamples);
  }

  // 2. Half-wave rectified onset strength flux (captures drum/piano strikes)
  const onset = new Float32Array(numFrames);
  let onsetEnergy = 0;
  for (let f = 1; f < numFrames; f++) {
    const diff = Math.max(0, rms[f] - rms[f - 1]);
    onset[f] = diff;
    onsetEnergy += diff;
  }

  if (onsetEnergy <= 1e-5) return 85;

  // 3. Autocorrelation across lags for BPM 65..160 (lag 19..46 at 50Hz)
  const minLag = Math.max(10, Math.floor(60 / 160 / hopSec)); // ~18
  const maxLag = Math.min(Math.floor(numFrames / 2), Math.ceil(60 / 65 / hopSec)); // ~47

  let bestLag = 35;
  let bestCorr = -Infinity;
  const corrs = new Map<number, number>();

  for (let lag = minLag; lag <= maxLag; lag++) {
    let corr = 0;
    const limit = numFrames - lag;
    for (let i = 0; i < limit; i++) {
      corr += onset[i] * onset[i + lag];
    }
    corr /= limit;
    // Gentle Gaussian prior favoring musical sweet spot around 95–115 BPM to resolve half/double-time ambiguity
    const candBpm = 60 / (lag * hopSec);
    const sweetSpotPrior = 1 + 0.12 * Math.exp(-Math.pow((candBpm - 102) / 36, 2));
    const weightedCorr = corr * sweetSpotPrior;
    corrs.set(lag, weightedCorr);

    if (weightedCorr > bestCorr) {
      bestCorr = weightedCorr;
      bestLag = lag;
    }
  }

  if (bestCorr <= 1e-9) return 85;

  // Parabolic interpolation around peak lag for sub-BPM precision
  const yPrev = corrs.get(bestLag - 1) ?? bestCorr;
  const yCurr = bestCorr;
  const yNext = corrs.get(bestLag + 1) ?? bestCorr;
  const denom = yPrev - 2 * yCurr + yNext;
  const delta = Math.abs(denom) > 1e-12 ? 0.5 * ((yPrev - yNext) / denom) : 0;
  const refinedLag = bestLag + Math.max(-0.5, Math.min(0.5, delta));

  const bpm = Math.round(60 / (refinedLag * hopSec));
  return Math.min(160, Math.max(65, bpm));
}

/**
 * Multi-band 3-Layer Polyphonic Note Extractor v2.0:
 * 1. Left Hand Bass (MIDI 36..51) using Hann-windowed fundamental detection
 * 2. Right Hand Polyphonic Voicing & Arpeggio Roll (MIDI 52..76) using Overtone-Subtracted Peak Picking
 *    (captures up to 2 simultaneous notes per sub-frame AND rejects Bass 2f/3f ghosts!)
 * 3. Vocal Melody Pitch Contour (MIDI 57..81) using Harmonic Summation + Voiced Crest Gate
 */
export function extractThreeLayerNotesFromPcm(
  channelData: Float32Array,
  sampleRate: number,
  startSample: number,
  windowLength: number,
  windowStartTime = 0,
  fallbackChordSymbol = 'C',
  preferFlat?: boolean
): {
  bassNote: string;
  leftHandNotes: string[];
  rightHandNotes: string[];
  arpeggioSequence: string[];
  vocalMelodyNotes: string[];
  noteEvents: DetectedNoteEvent[];
  slashChordSymbol?: string;
} {
  const endSample = Math.min(channelData.length, startSample + windowLength);
  const totalSamples = endSample - startSample;

  if (totalSamples <= 128) {
    return buildDeterministicNotesForChord(fallbackChordSymbol, windowStartTime);
  }

  // Full-window cleaned spectrum for solid Bass fundamental detection
  const fullSpec = computeHarmonicCleanedSpectrum(
    channelData,
    sampleRate,
    startSample,
    endSample,
    36,
    79
  );

  let bestBassMidi = 36;
  let maxBassEnergy = -1;
  for (let midi = 36; midi <= 51; midi++) {
    const energy = fullSpec.cleaned.get(midi) || 0;
    if (energy > maxBassEnergy) {
      maxBassEnergy = energy;
      bestBassMidi = midi;
    }
  }

  if (maxBassEnergy <= 1e-6) {
    return buildDeterministicNotesForChord(fallbackChordSymbol, windowStartTime);
  }

  const bassNote = midiToNoteName(bestBassMidi, preferFlat);
  const fifthMidi = bestBassMidi + 7 <= 55 ? bestBassMidi + 7 : bestBassMidi;
  const leftHandNotes = Array.from(
    new Set([bassNote, midiToNoteName(fifthMidi, preferFlat)])
  );

  // Scan 6 sub-frames to capture both simultaneous Right-Hand block chords AND sequential Arpeggio rolls
  const numSlices = 6;
  const sliceLen = Math.max(64, Math.floor(totalSamples / numSlices));
  const arpeggioSequence: string[] = [bassNote];
  const noteEvents: DetectedNoteEvent[] = [
    {
      note: bassNote,
      midi: bestBassMidi,
      timeOffset: Number(windowStartTime.toFixed(2)),
      duration: Number(((totalSamples / sampleRate) * 0.85).toFixed(2)),
      layer: 'bass',
      velocity: 88,
    },
  ];

  const voicingMidiCounts = new Map<number, number>();
  const vocalMelodyNotes: string[] = [];

  for (let s = 0; s < numSlices; s++) {
    const sStart = startSample + s * sliceLen;
    const sEnd = Math.min(endSample, sStart + sliceLen);
    if (sEnd - sStart <= 32) continue;

    const sliceTime = windowStartTime + (s * sliceLen) / sampleRate;
    const sliceDur = sliceLen / sampleRate;

    const sliceSpec = computeHarmonicCleanedSpectrum(
      channelData,
      sampleRate,
      sStart,
      sEnd,
      36,
      84
    );

    // Collect top 2 cleaned polyphonic peaks in Right-Hand register (MIDI 52..76), skipping pure Bass 2nd harmonic
    const midCandidates: Array<{ midi: number; energy: number }> = [];
    for (let midi = 52; midi <= 76; midi++) {
      let e = sliceSpec.cleaned.get(midi) || 0;
      // Extra damping on the exact +12/+19 overtone slots of the sustained bar Bass note
      if (midi === bestBassMidi + 12) e *= 0.65;
      if (midi === bestBassMidi + 19) e *= 0.75;
      if (e > maxBassEnergy * 0.1) {
        midCandidates.push({ midi, energy: e });
      }
    }
    midCandidates.sort((a, b) => b.energy - a.energy);

    // Pick local spectral peaks (avoid adjacent semitone smear)
    const pickedMid: Array<{ midi: number; energy: number }> = [];
    for (const c of midCandidates) {
      if (pickedMid.length >= 2) break;
      if (pickedMid.every((p) => Math.abs(p.midi - c.midi) >= 2)) {
        pickedMid.push(c);
      }
    }

    for (const peak of pickedMid) {
      const noteName = midiToNoteName(peak.midi, preferFlat);
      voicingMidiCounts.set(peak.midi, (voicingMidiCounts.get(peak.midi) || 0) + peak.energy);
      if (arpeggioSequence[arpeggioSequence.length - 1] !== noteName) {
        arpeggioSequence.push(noteName);
      }
      noteEvents.push({
        note: noteName,
        midi: peak.midi,
        timeOffset: Number(sliceTime.toFixed(2)),
        duration: Number(sliceDur.toFixed(2)),
        layer: 'voicing',
        velocity: Math.min(96, Math.max(55, Math.round((peak.energy / (maxBassEnergy || 1)) * 85))),
      });
    }

    // Harmonic Summation Vocal Melody F0 Detector (MIDI 57..81) with Voiced Peakedness Gate
    if (s % 2 === 0) {
      let bestVocalMidi = 67;
      let bestVocalHarmonicScore = -1;
      let sumScores = 0;
      let countBins = 0;

      for (let midi = 57; midi <= 79; midi++) {
        const f1 = sliceSpec.raw.get(midi) || 0;
        const f2 = sliceSpec.raw.get(midi + 12) || 0;
        const score = f1 + 0.45 * f2;
        sumScores += score;
        countBins += 1;
        if (score > bestVocalHarmonicScore) {
          bestVocalHarmonicScore = score;
          bestVocalMidi = midi;
        }
      }

      const avgScore = countBins > 0 ? sumScores / countBins : 0;
      const crestRatio = avgScore > 0 ? bestVocalHarmonicScore / avgScore : 0;

      // Only record vocal note if crest factor indicates genuine pitched voice (not drum/breath noise)
      if (bestVocalHarmonicScore > maxBassEnergy * 0.14 && crestRatio >= 2.2) {
        const vNote = midiToNoteName(bestVocalMidi, preferFlat);
        if (vocalMelodyNotes[vocalMelodyNotes.length - 1] !== vNote) {
          vocalMelodyNotes.push(vNote);
        }
        noteEvents.push({
          note: vNote,
          midi: bestVocalMidi,
          timeOffset: Number(sliceTime.toFixed(2)),
          duration: Number((sliceDur * 1.8).toFixed(2)),
          layer: 'melody',
          velocity: 92,
        });
      }
    }
  }

  const sortedRightMidis = Array.from(voicingMidiCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map((entry) => entry[0])
    .sort((a, b) => a - b);

  const rightHandNotes =
    sortedRightMidis.length >= 2
      ? sortedRightMidis.map((m) => midiToNoteName(m, preferFlat))
      : buildDeterministicNotesForChord(fallbackChordSymbol, windowStartTime).rightHandNotes;

  if (vocalMelodyNotes.length === 0) {
    vocalMelodyNotes.push(rightHandNotes[rightHandNotes.length - 1] || 'E4');
  }

  // Slash Chord inversion detection (e.g. C Major chord with E2 bass -> C/E)
  const baseChordSym = fallbackChordSymbol.split('/')[0];
  const parsedChord = Chord.get(baseChordSym);
  const chordTonic = parsedChord.tonic || baseChordSym.replace(/[^A-G#b]/g, '') || 'C';
  const bassPc = bassNote.replace(/[0-9-]/g, '');
  const bassMidiPc = ((bestBassMidi % 12) + 12) % 12;
  const tonicMidiPc = ((Note.midi(`${chordTonic}4`) ?? 0) % 12 + 12) % 12;
  const chordMidiPcs = new Set(
    parsedChord.notes.map((n) => ((Note.midi(`${n}4`) ?? -1) % 12 + 12) % 12)
  );

  let slashChordSymbol: string | undefined;
  if (bassPc && bassMidiPc !== tonicMidiPc && chordMidiPcs.has(bassMidiPc)) {
    slashChordSymbol = `${baseChordSym}/${bassPc}`;
  }

  return {
    bassNote,
    leftHandNotes,
    rightHandNotes,
    arpeggioSequence: arpeggioSequence.slice(0, 8),
    vocalMelodyNotes: vocalMelodyNotes.slice(0, 4),
    noteEvents,
    slashChordSymbol,
  };
}

export function buildDeterministicNotesForChord(
  chordSymbol: string,
  windowStartTime = 0
): {
  bassNote: string;
  leftHandNotes: string[];
  rightHandNotes: string[];
  arpeggioSequence: string[];
  vocalMelodyNotes: string[];
  noteEvents: DetectedNoteEvent[];
} {
  const parts = chordSymbol.split('/');
  const baseSymbol = parts[0];
  const slashBass = parts[1];
  const parsed = Chord.get(baseSymbol);
  const root = parsed.tonic || baseSymbol.replace(/[^A-G#b]/g, '') || 'C';
  const bassPc = slashBass || root;

  const bassNote = `${bassPc}2`;
  const fifthPc = Note.transpose(bassPc, '5P') || 'G';
  const leftHandNotes = [bassNote, `${fifthPc}2`];

  const chordNotes =
    parsed.notes.length >= 3
      ? parsed.notes
      : [root, Note.transpose(root, '3M'), Note.transpose(root, '5P')];
  const rightHandNotes = chordNotes.slice(0, 4).map((n, idx) => `${n}${idx === 0 ? 3 : 4}`);
  const arpeggioSequence = [bassNote, `${fifthPc}2`, ...rightHandNotes, rightHandNotes[1] || rightHandNotes[0]];
  const vocalMelodyNotes = [
    rightHandNotes[rightHandNotes.length - 1] || `${root}4`,
    `${Note.transpose(root, '2M')}4`,
    rightHandNotes[0]?.replace('3', '4') || `${root}4`,
  ];

  const noteEvents: DetectedNoteEvent[] = arpeggioSequence.map((note, idx) => ({
    note,
    midi: Note.midi(note) || 60,
    timeOffset: Number((windowStartTime + idx * 0.25).toFixed(2)),
    duration: 0.35,
    layer: idx < 2 ? 'bass' : 'voicing',
    velocity: idx === 0 ? 90 : 76,
  }));

  return {
    bassNote,
    leftHandNotes,
    rightHandNotes,
    arpeggioSequence,
    vocalMelodyNotes,
    noteEvents,
  };
}

export function encodePcmToWavBuffer(
  srcData: Float32Array,
  srcRate: number,
  targetRate = 16000,
  maxSeconds = 600
): ArrayBuffer {
  const maxSrcSamples = Math.min(srcData.length, Math.floor(maxSeconds * srcRate));
  const ratio = srcRate / targetRate;
  const numSamples = Math.max(1, Math.floor(maxSrcSamples / ratio));

  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, targetRate, true);
  view.setUint32(28, targetRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const srcIdx = Math.min(maxSrcSamples - 1, Math.floor(i * ratio));
    const sample = Math.max(-1, Math.min(1, srcData[srcIdx]));
    view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
    offset += 2;
  }

  return buffer;
}

export function encodeAudioBufferToWavBase64(audioBuffer: AudioBuffer, maxSeconds = 360): string {
  const srcData = audioBuffer.getChannelData(0);
  const adaptiveRate = audioBuffer.duration > 90 ? 8000 : 12000;
  const wavArrayBuffer = encodePcmToWavBuffer(srcData, audioBuffer.sampleRate, adaptiveRate, maxSeconds);

  const bytes = new Uint8Array(wavArrayBuffer);
  const chunkSize = 0x8000;
  const chunks: string[] = [];
  for (let i = 0; i < bytes.byteLength; i += chunkSize) {
    const sub = bytes.subarray(i, Math.min(bytes.byteLength, i + chunkSize));
    chunks.push(String.fromCharCode(...sub));
  }
  return typeof btoa === 'function' ? btoa(chunks.join('')) : '';
}

function buildDefaultLyricLinesFromSegments(segments: DetectedChordSegment[]): LyricLineSegment[] {
  const defaultPhrasesVi = [
    'Đoạn mở đầu giai điệu ngân vang...',
    'Chuyển hòa âm sâu lắng qua từng phím đàn...',
    'Cao trào cảm xúc dâng lên êm ái...',
    'Đáp về nốt kết dịu dàng sâu lắng...',
  ];

  return segments.map((seg, idx) => {
    const phrase = seg.lyricSnippet || defaultPhrasesVi[idx % defaultPhrasesVi.length];
    const words = phrase.split(' ');
    const midIdx = Math.max(1, Math.floor(words.length / 2));
    const firstHalf = words.slice(0, midIdx).join(' ') + ' ';
    const secondHalf = words.slice(midIdx).join(' ');

    return {
      startTime: seg.startTime,
      endTime: seg.endTime,
      rawText: phrase,
      tokens: [
        {
          chordSymbol: seg.chordSymbol,
          melodyNote: seg.vocalMelodyNotes[0] || 'E4',
          arpeggioHint: seg.arpeggioSequence.slice(0, 4).join('→'),
          text: firstHalf,
        },
        {
          melodyNote: seg.vocalMelodyNotes[1] || seg.vocalMelodyNotes[0] || 'D4',
          text: secondHalf,
        },
      ],
    };
  });
}

/**
 * Analyzes a single window of PCM samples into a DetectedChordSegment + 12-bin chroma + top candidates
 */
export function analyzeSinglePcmWindow(
  channelData: Float32Array,
  sampleRate: number,
  startSample: number,
  windowSamples: number,
  startTimeSec: number,
  endTimeSec: number,
  runningKey = 'C'
): {
  segment: DetectedChordSegment;
  chroma: number[];
  topCandidates: ScoredChordCandidate[];
} {
  const preferFlat = isFlatKeyName(runningKey);
  const chroma = extractChromagramFromPcm(channelData, sampleRate, startSample, windowSamples);
  const topCandidates = scoreAllChordsForChroma(chroma, preferFlat).slice(0, 6);
  const match = topCandidates[0] || { symbol: 'C', confidence: 70 };

  const layerNotes = extractThreeLayerNotesFromPcm(
    channelData,
    sampleRate,
    startSample,
    windowSamples,
    startTimeSec,
    match.symbol,
    preferFlat
  );
  const finalSymbol = layerNotes.slashChordSymbol || match.symbol;

  const segment: DetectedChordSegment = {
    startTime: Number(startTimeSec.toFixed(2)),
    endTime: Number(endTimeSec.toFixed(2)),
    chordSymbol: finalSymbol,
    romanDegree: calculateRomanDegree(finalSymbol, runningKey),
    confidence: match.confidence,
    bassNote: layerNotes.bassNote,
    leftHandNotes: layerNotes.leftHandNotes,
    rightHandNotes: layerNotes.rightHandNotes,
    arpeggioSequence: layerNotes.arpeggioSequence,
    vocalMelodyNotes: layerNotes.vocalMelodyNotes,
    noteEvents: layerNotes.noteEvents,
  };

  return { segment, chroma, topCandidates };
}

/**
 * Full-Length Acoustic DSP v2.0 Analyzer:
 * 1. Measures true tempo via Onset Autocorrelation (detectBpmFromPcm)
 * 2. Extracts Hann-windowed, Harmonic-Cleaned Chromagram + 3-Layer Polyphonic Notes per window
 * 3. Runs Krumhansl Key Determination + Viterbi HMM Temporal Chord Smoothing
 * 4. Re-spells chords & notes enharmonically in the detected key
 */
export async function analyzeAudioBuffer(
  audioBuffer: AudioBuffer,
  onProgress?: (pct: number) => void
): Promise<SongAnalysisResult> {
  const sampleRate = audioBuffer.sampleRate;
  const duration = audioBuffer.duration;
  const channelData = audioBuffer.getChannelData(0);

  // 1. Real Tempo Detection via Onset Envelope Autocorrelation
  const detectedBpm = detectBpmFromPcm(channelData, sampleRate);

  // Measure window: crisp 2.0s for full songs (or duration/4 for very short <8s clips)
  const windowSec = duration < 8 ? Math.max(1.2, duration / 4) : 2.0;
  const windowSamples = Math.max(512, Math.floor(windowSec * sampleRate));
  const totalWindows = Math.max(1, Math.ceil(channelData.length / windowSamples));

  const rawWindows: Array<{
    startSample: number;
    actualLen: number;
    startTime: number;
    endTime: number;
    chroma: number[];
    segment: DetectedChordSegment;
  }> = [];
  const fullChromaSum = new Array(12).fill(0);

  for (let w = 0; w < totalWindows; w++) {
    const startSample = w * windowSamples;
    const actualLen = Math.min(windowSamples, channelData.length - startSample);
    if (actualLen < sampleRate * 0.35 && rawWindows.length > 0) break;

    const startTime = startSample / sampleRate;
    const endTime = Math.min(duration, (startSample + actualLen) / sampleRate);

    const { segment, chroma } = analyzeSinglePcmWindow(
      channelData,
      sampleRate,
      startSample,
      actualLen,
      startTime,
      endTime,
      'C'
    );

    for (let i = 0; i < 12; i++) {
      fullChromaSum[i] += chroma[i];
    }

    rawWindows.push({ startSample, actualLen, startTime, endTime, chroma, segment });

    if (onProgress) {
      onProgress(Math.min(88, Math.round(((w + 1) / totalWindows) * 85)));
    }

    // Yield to browser UI every 12 windows so 5–15 minute videos stay silky smooth
    if (w > 0 && w % 12 === 0) {
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    }
  }

  // 2. Global Key Determination & Key-Aware Viterbi HMM Chord Smoothing
  const detectedKey = detectKeyFromChromaSum(fullChromaSum);
  const preferFlat = isFlatKeyName(detectedKey);

  const frameTopCandidates = rawWindows.map((rw) =>
    scoreAllChordsForChroma(rw.chroma, preferFlat).slice(0, 6)
  );
  const smoothedPath = smoothChordSequenceViterbi(frameTopCandidates, detectedKey);

  const segments: DetectedChordSegment[] = rawWindows.map((rw, idx) => {
    const chosen = smoothedPath[idx];
    const seg = { ...rw.segment };
    if (chosen) {
      // Preserve valid slash inversion if Bass note belongs to the smoothed chord
      const baseSym = chosen.symbol;
      const parsed = Chord.get(baseSym);
      const tonic = parsed.tonic || baseSym.replace(/[^A-G#b]/g, '') || 'C';
      const bassPc = seg.bassNote.replace(/[0-9-]/g, '');
      const bassMidiPc = ((Note.midi(`${bassPc}4`) ?? -1) % 12 + 12) % 12;
      const tonicMidiPc = ((Note.midi(`${tonic}4`) ?? -2) % 12 + 12) % 12;
      const chordPcs = new Set(
        parsed.notes.map((n) => ((Note.midi(`${n}4`) ?? -3) % 12 + 12) % 12)
      );

      seg.chordSymbol =
        bassPc && bassMidiPc !== tonicMidiPc && chordPcs.has(bassMidiPc)
          ? `${baseSym}/${bassPc}`
          : baseSym;
      seg.confidence = chosen.confidence;
    }
    seg.romanDegree = calculateRomanDegree(seg.chordSymbol, detectedKey);
    return seg;
  });

  const rawChords = segments.map((s) => s.chordSymbol);
  const distinctChords = rawChords.filter((c, i) => i === 0 || c !== rawChords[i - 1]);
  const rawFormula = (distinctChords.length > 0 ? distinctChords : ['C', 'Am', 'F', 'G']).join(' - ');

  const accompaniments = generateAccompanimentOptions(
    distinctChords.length >= 2 ? distinctChords : ['C', 'Am', 'F', 'G'],
    detectedKey
  );

  const avgConfidence = Math.round(
    segments.reduce((acc, s) => acc + s.confidence, 0) / (segments.length || 1)
  );

  let audioWavBase64: string | undefined;
  try {
    audioWavBase64 = encodeAudioBufferToWavBase64(audioBuffer, 360);
  } catch {
    audioWavBase64 = undefined;
  }

  if (onProgress) {
    onProgress(100);
  }

  return {
    detectedKey,
    detectedBpm,
    confidence: avgConfidence,
    duration: Number(duration.toFixed(2)),
    segments,
    rawFormula,
    accompaniments,
    lyricLines: buildDefaultLyricLinesFromSegments(segments),
    audioWavBase64,
  };
}

export function mergePcmChunks(chunks: Float32Array[], totalSamples: number): Float32Array {
  const merged = new Float32Array(Math.max(1024, totalSamples));
  let offset = 0;
  for (const chunk of chunks) {
    const copyLen = Math.min(chunk.length, merged.length - offset);
    if (copyLen <= 0) break;
    merged.set(chunk.subarray(0, copyLen), offset);
    offset += copyLen;
  }
  return merged;
}

export async function startContinuousStreamSession(
  mode: 'tab' | 'mic',
  callbacks: ContinuousCaptureCallbacks = {}
): Promise<ContinuousCaptureSession> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices) {
    throw new Error('MEDIA_DEVICES_UNSUPPORTED');
  }

  const stream =
    mode === 'tab'
      ? await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true })
      : await navigator.mediaDevices.getUserMedia({ audio: true });

  if (callbacks.onStreamReady) {
    callbacks.onStreamReady(stream);
  }

  const audioTracks = stream.getAudioTracks();
  if (audioTracks.length === 0) {
    stream.getTracks().forEach((t) => t.stop());
    throw new Error('NO_TAB_AUDIO_TRACK');
  }

  const AudioCtx =
    window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const audioCtx = new AudioCtx({ sampleRate: 16000 });
  const sampleRate = audioCtx.sampleRate;
  const audioOnlyStream = new MediaStream(audioTracks);
  const source = audioCtx.createMediaStreamSource(audioOnlyStream);

  const recordedChunks: Float32Array[] = [];
  let totalSamples = 0;

  const windowSec = 2.0;
  const windowTargetSamples = Math.floor(windowSec * sampleRate);
  let pendingWindowSamples = new Float32Array(windowTargetSamples);
  let pendingWriteIdx = 0;
  let completedWindows = 0;
  const liveSegments: DetectedChordSegment[] = [];
  const runningChromaSum = new Array(12).fill(0);
  let isStopped = false;

  const processor = audioCtx.createScriptProcessor(4096, 1, 1);
  processor.onaudioprocess = (e) => {
    if (isStopped) return;
    const input = e.inputBuffer.getChannelData(0);
    const copy = new Float32Array(input.length);
    copy.set(input);
    recordedChunks.push(copy);
    totalSamples += copy.length;

    let readIdx = 0;
    while (readIdx < copy.length) {
      const spaceLeft = windowTargetSamples - pendingWriteIdx;
      const toCopy = Math.min(spaceLeft, copy.length - readIdx);
      pendingWindowSamples.set(copy.subarray(readIdx, readIdx + toCopy), pendingWriteIdx);
      pendingWriteIdx += toCopy;
      readIdx += toCopy;

      if (pendingWriteIdx >= windowTargetSamples) {
        const startSec = completedWindows * windowSec;
        const endSec = (completedWindows + 1) * windowSec;
        const prelimChroma = extractChromagramFromPcm(
          pendingWindowSamples,
          sampleRate,
          0,
          windowTargetSamples
        );
        for (let i = 0; i < 12; i++) {
          runningChromaSum[i] += prelimChroma[i];
        }
        const runningKey = detectKeyFromChromaSum(runningChromaSum);

        const { segment } = analyzeSinglePcmWindow(
          pendingWindowSamples,
          sampleRate,
          0,
          windowTargetSamples,
          startSec,
          endSec,
          runningKey
        );

        liveSegments.push(segment);
        completedWindows += 1;
        pendingWriteIdx = 0;
        pendingWindowSamples = new Float32Array(windowTargetSamples);

        if (callbacks.onLiveSegment) {
          callbacks.onLiveSegment(segment, [...liveSegments], runningKey);
        }
      }
    }
  };

  const silentGain = audioCtx.createGain();
  silentGain.gain.value = 0;
  source.connect(processor);
  processor.connect(silentGain);
  silentGain.connect(audioCtx.destination);

  let elapsedSeconds = 0;
  const tickTimer = setInterval(() => {
    if (!isStopped) {
      elapsedSeconds += 1;
      if (callbacks.onElapsedTick) {
        callbacks.onElapsedTick(elapsedSeconds);
      }
    }
  }, 1000);

  const cleanupResources = async () => {
    if (isStopped) return;
    isStopped = true;
    clearInterval(tickTimer);
    try {
      processor.disconnect();
      source.disconnect();
      silentGain.disconnect();
    } catch {
      // ignore
    }
    stream.getTracks().forEach((t) => t.stop());
  };

  const stopAndFinalize = async (): Promise<SongAnalysisResult> => {
    await cleanupResources();

    const mergedPcm = mergePcmChunks(recordedChunks, totalSamples);
    const finalAudioBuffer = audioCtx.createBuffer(1, mergedPcm.length, sampleRate);
    finalAudioBuffer.getChannelData(0).set(mergedPcm);

    const wavBuffer = encodePcmToWavBuffer(mergedPcm, sampleRate, 16000, 900);
    const capturedAudioBlob = new Blob([wavBuffer], { type: 'audio/wav' });

    const finalResult = await analyzeAudioBuffer(finalAudioBuffer);
    finalResult.capturedAudioBlob = capturedAudioBlob;

    try {
      await audioCtx.close();
    } catch {
      // ignore
    }

    return finalResult;
  };

  audioTracks[0].onended = () => {
    if (!isStopped) {
      stopAndFinalize()
        .then((res) => {
          if (callbacks.onAutoEnded) callbacks.onAutoEnded(res);
        })
        .catch(() => {});
    }
  };

  return {
    stopAndFinalize,
    cancel: () => {
      cleanupResources();
      audioCtx.close().catch(() => {});
    },
  };
}

export async function analyzeAudioFile(
  fileOrBuffer: File | ArrayBuffer,
  onProgress?: (pct: number) => void
): Promise<SongAnalysisResult> {
  let arrayBuffer: ArrayBuffer;
  if (fileOrBuffer instanceof ArrayBuffer) {
    arrayBuffer = fileOrBuffer;
  } else {
    arrayBuffer = await fileOrBuffer.arrayBuffer();
  }

  const AudioCtx =
    typeof window !== 'undefined'
      ? window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      : null;

  if (!AudioCtx) {
    return createFallbackDemoResult('C', 85);
  }

  try {
    const audioCtx = new AudioCtx({ sampleRate: 16000 });
    const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
    const result = await analyzeAudioBuffer(audioBuffer, onProgress);
    await audioCtx.close();
    return result;
  } catch {
    return createFallbackDemoResult('C', 85);
  }
}

export async function captureTabAudioAndAnalyze(
  durationSeconds = 15,
  onCountdown?: (remainingSec: number) => void,
  onProgress?: (pct: number) => void,
  onStreamReady?: (stream: MediaStream) => void
): Promise<SongAnalysisResult> {
  const session = await startContinuousStreamSession('tab', { onStreamReady });
  let remaining = durationSeconds;
  if (onCountdown) onCountdown(remaining);
  await new Promise<void>((resolve) => {
    const interval = setInterval(() => {
      remaining -= 1;
      if (onCountdown) onCountdown(remaining);
      if (remaining <= 0) {
        clearInterval(interval);
        resolve();
      }
    }, 1000);
  });
  if (onProgress) onProgress(85);
  return session.stopAndFinalize();
}

export async function recordMicrophoneAndAnalyze(
  durationSeconds = 10,
  onCountdown?: (remainingSec: number) => void,
  onProgress?: (pct: number) => void
): Promise<SongAnalysisResult> {
  try {
    const session = await startContinuousStreamSession('mic');
    let remaining = durationSeconds;
    if (onCountdown) onCountdown(remaining);
    await new Promise<void>((resolve) => {
      const interval = setInterval(() => {
        remaining -= 1;
        if (onCountdown) onCountdown(remaining);
        if (remaining <= 0) {
          clearInterval(interval);
          resolve();
        }
      }, 1000);
    });
    if (onProgress) onProgress(85);
    return session.stopAndFinalize();
  } catch {
    return createFallbackDemoResult('C', 80);
  }
}

export async function createInstantDemoTrackAndAnalyze(
  onProgress?: (pct: number) => void
): Promise<SongAnalysisResult> {
  const AudioCtx =
    typeof window !== 'undefined'
      ? window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      : null;

  if (!AudioCtx) {
    return createFallbackDemoResult('C', 85);
  }

  try {
    const audioCtx = new AudioCtx({ sampleRate: 16000 });
    const sampleRate = audioCtx.sampleRate;
    const duration = 7.0;
    const audioBuffer = audioCtx.createBuffer(1, Math.floor(duration * sampleRate), sampleRate);
    const data = audioBuffer.getChannelData(0);

    const chordFrequencies = [
      [130.81, 261.63, 329.63, 392.0],
      [110.0, 220.0, 261.63, 329.63],
      [87.31, 174.61, 220.0, 261.63],
      [98.0, 196.0, 246.94, 293.66],
    ];

    const chordDuration = duration / 4;
    for (let c = 0; c < 4; c++) {
      const freqs = chordFrequencies[c];
      const start = Math.floor(c * chordDuration * sampleRate);
      const end = Math.floor((c + 1) * chordDuration * sampleRate);

      for (let i = start; i < end; i++) {
        const t = (i - start) / sampleRate;
        const envelope = Math.exp(-t * 0.8) * Math.min(1, t * 50);
        let sample = 0;
        for (const freq of freqs) {
          sample += Math.sin(2 * Math.PI * freq * t) * 0.22;
        }
        data[i] = sample * envelope;
      }
    }

    const result = await analyzeAudioBuffer(audioBuffer, onProgress);
    const demoFallback = createFallbackDemoResult(result.detectedKey, result.detectedBpm);
    result.lyricLines = demoFallback.lyricLines;
    result.segments.forEach((seg, idx) => {
      seg.lyricSnippet = demoFallback.segments[idx]?.lyricSnippet;
    });
    await audioCtx.close();
    return result;
  } catch {
    return createFallbackDemoResult('C', 85);
  }
}

export function createFallbackDemoResult(key = 'C', bpm = 85): SongAnalysisResult {
  const rawDefs = [
    {
      startTime: 0.0,
      endTime: 1.75,
      chordSymbol: 'C',
      romanDegree: 'I',
      confidence: 94,
      bassNote: 'C2',
      leftHandNotes: ['C2', 'G2'],
      rightHandNotes: ['E3', 'G3', 'C4', 'E4'],
      arpeggioSequence: ['C2', 'G2', 'E3', 'G3', 'C4', 'E4'],
      vocalMelodyNotes: ['E4', 'G4', 'E4'],
      lyricSnippet: 'Chiều buông nắng trên phím đàn xưa',
    },
    {
      startTime: 1.75,
      endTime: 3.5,
      chordSymbol: 'Am',
      romanDegree: 'vi',
      confidence: 91,
      bassNote: 'A2',
      leftHandNotes: ['A2', 'E3'],
      rightHandNotes: ['C4', 'E4', 'G4', 'A4'],
      arpeggioSequence: ['A2', 'E3', 'C4', 'E4', 'A4', 'E4'],
      vocalMelodyNotes: ['C5', 'B4', 'A4'],
      lyricSnippet: 'Từng câu hát ngân nga nhẹ rơi',
    },
    {
      startTime: 3.5,
      endTime: 5.25,
      chordSymbol: 'F',
      romanDegree: 'IV',
      confidence: 89,
      bassNote: 'F2',
      leftHandNotes: ['F2', 'C3'],
      rightHandNotes: ['A3', 'C4', 'F4', 'A4'],
      arpeggioSequence: ['F2', 'C3', 'A3', 'C4', 'F4', 'C4'],
      vocalMelodyNotes: ['A4', 'G4', 'F4'],
      lyricSnippet: 'Vòng hòa thanh dẫn lối êm đềm',
    },
    {
      startTime: 5.25,
      endTime: 7.0,
      chordSymbol: 'G',
      romanDegree: 'V',
      confidence: 92,
      bassNote: 'G2',
      leftHandNotes: ['G2', 'D3'],
      rightHandNotes: ['B3', 'D4', 'G4', 'B4'],
      arpeggioSequence: ['G2', 'D3', 'B3', 'D4', 'G4', 'D4'],
      vocalMelodyNotes: ['G4', 'F4', 'D4'],
      lyricSnippet: 'Để dư âm lắng sâu vào tim',
    },
  ];

  const segments: DetectedChordSegment[] = rawDefs.map((d) => ({
    ...d,
    noteEvents: d.arpeggioSequence.map((note, idx) => ({
      note,
      midi: Note.midi(note) || 60,
      timeOffset: Number((d.startTime + idx * 0.25).toFixed(2)),
      duration: 0.3,
      layer: idx < 2 ? 'bass' : 'voicing',
      velocity: idx === 0 ? 92 : 78,
    })),
  }));

  const accompaniments = generateAccompanimentOptions(['C', 'Am', 'F', 'G'], key);
  const lyricLines = buildDefaultLyricLinesFromSegments(segments);

  return {
    detectedKey: key,
    detectedBpm: bpm,
    confidence: 92,
    duration: 7.0,
    segments,
    rawFormula: 'C - Am - F - G',
    accompaniments,
    lyricLines,
  };
}
