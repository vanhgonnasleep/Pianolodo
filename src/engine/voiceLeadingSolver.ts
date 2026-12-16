import { Chord, Note } from '@tonaljs/tonal';
import { NoteInfo, VoiceLeadingDiff, VoicedChord, VoicingTopology } from '../types/harmony';
import { spellNoteInKey } from './progressionParser';
import { getRuleById } from '../data/curriculum';

export function getRightHandPitchClasses(
  symbol: string,
  topology: VoicingTopology = 'ergonomic-split'
): string[] {
  const parts = symbol.split('/');
  const main = parts[0];
  const c = Chord.get(main);
  const root = c.tonic || main.replace(/[^A-G#b]/g, '');
  if (!root) return ['C', 'E', 'G'];

  const isMinor = main.includes('m') && !main.includes('maj');
  const isDom =
    (main.includes('7') || main.includes('9') || main.includes('13')) &&
    !main.includes('maj') &&
    !isMinor;

  if (topology === 'rootless-a') {
    // Bill Evans Type A: 3 - 5/13 - 7 - 9
    if (isMinor) {
      const b3 = Note.transpose(root, '3m');
      const p5 = Note.transpose(root, '5P');
      const b7 = Note.transpose(root, '7m');
      const m9 = Note.transpose(root, '9M');
      return [b3, p5, b7, m9].map((n) => Note.pitchClass(n));
    }
    if (isDom) {
      const m3 = Note.transpose(root, '3M');
      const m13 = Note.transpose(root, '13M');
      const b7 = Note.transpose(root, '7m');
      const m9 = Note.transpose(root, '9M');
      return [m3, m13, b7, m9].map((n) => Note.pitchClass(n));
    }
    // Major
    const m3 = Note.transpose(root, '3M');
    const p5 = Note.transpose(root, '5P');
    const m7 = Note.transpose(root, '7M');
    const m9 = Note.transpose(root, '9M');
    return [m3, p5, m7, m9].map((n) => Note.pitchClass(n));
  }

  if (topology === 'rootless-b') {
    // Bill Evans Type B: 7 - 9 - 3 - 5/13
    if (isMinor) {
      const b7 = Note.transpose(root, '7m');
      const m9 = Note.transpose(root, '9M');
      const b3 = Note.transpose(root, '3m');
      const p5 = Note.transpose(root, '5P');
      return [b7, m9, b3, p5].map((n) => Note.pitchClass(n));
    }
    if (isDom) {
      const b7 = Note.transpose(root, '7m');
      const m9 = Note.transpose(root, '9M');
      const m3 = Note.transpose(root, '3M');
      const m13 = Note.transpose(root, '13M');
      return [b7, m9, m3, m13].map((n) => Note.pitchClass(n));
    }
    // Major
    const m7 = Note.transpose(root, '7M');
    const m9 = Note.transpose(root, '9M');
    const m3 = Note.transpose(root, '3M');
    const p5 = Note.transpose(root, '5P');
    return [m7, m9, m3, p5].map((n) => Note.pitchClass(n));
  }

  if (topology === 'quartal') {
    // McCoy Tyner Stacked 4ths
    if (isMinor) {
      const n1 = Note.transpose(root, '9M');
      const n2 = Note.transpose(n1, '4P');
      const n3 = Note.transpose(n2, '4P');
      const n4 = Note.transpose(n3, '4P');
      return [n1, n2, n3, n4].map((n) => Note.pitchClass(n));
    }
    if (isDom) {
      const n1 = Note.transpose(root, '7m');
      const n2 = Note.transpose(n1, '4P');
      const n3 = Note.transpose(n2, '4P');
      const n4 = Note.transpose(n3, '4P');
      return [n1, n2, n3, n4].map((n) => Note.pitchClass(n));
    }
    // Major
    const n1 = Note.transpose(root, '7M');
    const n2 = Note.transpose(n1, '4P');
    const n3 = Note.transpose(n2, '4P');
    const n4 = Note.transpose(n3, '4P');
    return [n1, n2, n3, n4].map((n) => Note.pitchClass(n));
  }

  // Default ergonomic-split: Special Bill Evans / Berklee rootless / color voicings
  // Always inspect `main` (without slash bass) and check half-dim / dim / minor BEFORE dominant!
  if (main.includes('m7b5') || main.includes('ø')) {
    // Half-diminished: 1, b3, b5, b7
    const b3 = Note.transpose(root, '3m');
    const d5 = Note.transpose(root, '5d');
    const b7 = Note.transpose(root, '7m');
    return [root, b3, d5, b7].map((n) => Note.pitchClass(n));
  }
  if (main.includes('dim7')) {
    // Diminished 7th: 1, b3, b5, bb7
    const m3 = Note.transpose(root, '3m');
    const d5 = Note.transpose(root, '5d');
    const d7 = Note.transpose(root, '7d');
    return [root, m3, d5, d7].map((n) => Note.pitchClass(n));
  }
  if (main.includes('9sus4') || main.includes('sus4')) {
    // 4, 5, b7, 9
    const p4 = Note.transpose(root, '4P');
    const p5 = Note.transpose(root, '5P');
    const b7 = Note.transpose(root, '7m');
    const m9 = Note.transpose(root, '9M');
    return [p4, p5, b7, m9].map((n) => Note.pitchClass(n));
  }
  if (main.includes('m11') || main.includes('min11')) {
    // Minor 11: b3, b7, 9, 11
    const b3 = Note.transpose(root, '3m');
    const b7 = Note.transpose(root, '7m');
    const m9 = Note.transpose(root, '9M');
    const p11 = Note.transpose(root, '4P');
    return [b3, b7, m9, p11].map((n) => Note.pitchClass(n));
  }
  if (main.includes('m13') || main.includes('min13')) {
    // Minor 13: b3, b7, 9, 13
    const b3 = Note.transpose(root, '3m');
    const b7 = Note.transpose(root, '7m');
    const m9 = Note.transpose(root, '9M');
    const m13 = Note.transpose(root, '13M');
    return [b3, b7, m9, m13].map((n) => Note.pitchClass(n));
  }
  if (main.includes('m9') || main.includes('min9')) {
    // Minor 9: b3, 5, b7, 9
    const b3 = Note.transpose(root, '3m');
    const p5 = Note.transpose(root, '5P');
    const b7 = Note.transpose(root, '7m');
    const m9 = Note.transpose(root, '9M');
    return [b3, p5, b7, m9].map((n) => Note.pitchClass(n));
  }
  if (main.includes('m7') || main.includes('min7')) {
    // Minor 7: b3, 5, b7, 1 (MUST run before dominant `endsWith('7')`!)
    const b3 = Note.transpose(root, '3m');
    const p5 = Note.transpose(root, '5P');
    const b7 = Note.transpose(root, '7m');
    return [b3, p5, b7, root].map((n) => Note.pitchClass(n));
  }
  if (main.includes('m6') || main.includes('min6')) {
    // Minor 6: 1, b3, 5, 6
    const m3 = Note.transpose(root, '3m');
    const p5 = Note.transpose(root, '5P');
    const m6 = Note.transpose(root, '6M');
    return [root, m3, p5, m6].map((n) => Note.pitchClass(n));
  }
  if (main.includes('maj9')) {
    // Major 9: 3, 5, 7, 9
    const m3 = Note.transpose(root, '3M');
    const p5 = Note.transpose(root, '5P');
    const m7 = Note.transpose(root, '7M');
    const m9 = Note.transpose(root, '9M');
    return [m3, p5, m7, m9].map((n) => Note.pitchClass(n));
  }
  if (main.includes('maj7')) {
    // Major 7: 3, 5, 7, 1
    const m3 = Note.transpose(root, '3M');
    const p5 = Note.transpose(root, '5P');
    const m7 = Note.transpose(root, '7M');
    return [m3, p5, m7, root].map((n) => Note.pitchClass(n));
  }
  if (main.includes('13')) {
    // Dominant 13: b7, 9, 3, 13
    const b7 = Note.transpose(root, '7m');
    const m9 = Note.transpose(root, '9M');
    const m3 = Note.transpose(root, '3M');
    const m13 = Note.transpose(root, '13M');
    return [b7, m9, m3, m13].map((n) => Note.pitchClass(n));
  }
  if (main.includes('7b9')) {
    // Dominant 7b9: 3, 5, b7, b9
    const m3 = Note.transpose(root, '3M');
    const p5 = Note.transpose(root, '5P');
    const b7 = Note.transpose(root, '7m');
    const b9 = Note.transpose(root, '9m');
    return [m3, p5, b7, b9].map((n) => Note.pitchClass(n));
  }
  if (main.includes('7#11')) {
    // Dominant 7#11: 3, b7, 9, #11
    const m3 = Note.transpose(root, '3M');
    const b7 = Note.transpose(root, '7m');
    const m9 = Note.transpose(root, '9M');
    const a11 = Note.transpose(root, '11A');
    return [m3, b7, m9, a11].map((n) => Note.pitchClass(n));
  }
  if (main.endsWith('7')) {
    // Dominant 7: b7, 1, 3, 5
    const m3 = Note.transpose(root, '3M');
    const p5 = Note.transpose(root, '5P');
    const b7 = Note.transpose(root, '7m');
    return [b7, root, m3, p5].map((n) => Note.pitchClass(n));
  }

  // Fallback: take chord notes from Tonal
  const notes = c.notes.length > 0 ? c.notes : [main];
  return notes.map((n) => Note.pitchClass(n));
}

function generateCandidateVoicings(
  pcs: string[],
  topology: VoicingTopology = 'ergonomic-split'
): number[][] {
  const candidates: number[][] = [];
  const basePcs = pcs
    .map((p) => Note.midi(`${p}4`))
    .filter((m): m is number => m !== null)
    .map((m) => ((m % 12) + 12) % 12);
  if (basePcs.length === 0) {
    return [[60, 64, 67]];
  }
  const n = basePcs.length;

  for (let rot = 0; rot < n; rot++) {
    const rotated: number[] = [];
    for (let i = 0; i < n; i++) {
      rotated.push(basePcs[(rot + i) % n]);
    }

    for (let baseOct = 3; baseOct <= 4; baseOct++) {
      const pitches: number[] = [];
      const first = rotated[0] + (baseOct + 1) * 12;
      pitches.push(first);
      let valid = true;

      for (let i = 1; i < n; i++) {
        let p = rotated[i] + (baseOct + 1) * 12;
        while (p <= pitches[pitches.length - 1]) {
          p += 12;
        }
        if (p - pitches[0] > 16) {
          valid = false;
          break;
        }
        pitches.push(p);
      }

      if (valid && pitches[0] >= 50 && pitches[pitches.length - 1] <= 84) {
        if (topology === 'drop-2' && pitches.length >= 4) {
          // Drop-2: take second note from top, drop it down one octave
          const sortedPitches = [...pitches].sort((a, b) => a - b);
          const secondFromTop = sortedPitches[sortedPitches.length - 2];
          const dropped = secondFromTop - 12;
          const remaining = sortedPitches.filter((_, idx) => idx !== sortedPitches.length - 2);
          const drop2Candidate = [dropped, ...remaining].sort((a, b) => a - b);
          if (drop2Candidate[0] >= 40 && drop2Candidate[drop2Candidate.length - 1] <= 84) {
            candidates.push(drop2Candidate);
          }
        } else {
          candidates.push(pitches);
        }
      }
    }
  }

  if (candidates.length === 0) {
    // Fallback safe voicing in middle register
    const fallback = basePcs.map((pc, idx) => pc + 60 + idx);
    candidates.push(fallback);
  }

  return candidates;
}

function solveOptimalVoicing(
  candidates: number[][],
  prevRightHandMidi?: number[]
): number[] {
  if (!prevRightHandMidi || prevRightHandMidi.length === 0) {
    // Pick candidate closest to sweet spot center MIDI 64 (E4)
    const sorted = [...candidates].sort((a, b) => {
      const avgA = a.reduce((sum, n) => sum + n, 0) / a.length;
      const avgB = b.reduce((sum, n) => sum + n, 0) / b.length;
      return Math.abs(avgA - 64) - Math.abs(avgB - 64);
    });
    return sorted[0];
  }

  let best = candidates[0];
  let minCost = Infinity;

  for (const cand of candidates) {
    let cost = 0;
    let totalSemitones = 0;

    // Calculate minimum voice-to-voice distance with guide-tone & common-tone affinity
    const usedCand = new Set<number>();
    for (const pMidi of prevRightHandMidi) {
      let closestDist = Infinity;
      let closestIdx = -1;
      for (let cIdx = 0; cIdx < cand.length; cIdx++) {
        if (usedCand.has(cIdx)) continue;
        const dist = Math.abs(cand[cIdx] - pMidi);
        if (dist < closestDist) {
          closestDist = dist;
          closestIdx = cIdx;
        }
      }
      if (closestIdx !== -1) {
        usedCand.add(closestIdx);
        totalSemitones += closestDist;
        if (closestDist === 0) {
          cost -= 4; // Reward kept common tone
        } else if (closestDist <= 2) {
          cost -= 2; // Reward smooth stepwise resolution (guide-tone 7th -> 3rd)
        } else if (closestDist > 4) {
          cost += 10; // Penalize wide leap
        }
      }
    }

    // Cost function: minimal semitone distance + gentle center-of-gravity anchor around 64
    const avgMidi = cand.reduce((sum, n) => sum + n, 0) / cand.length;
    cost += totalSemitones + 0.35 * Math.abs(avgMidi - 64);

    if (cost < minCost) {
      minCost = cost;
      best = cand;
    }
  }

  return best;
}

function computeVoiceLeadingDiff(
  prevMidis: number[] | undefined,
  currMidis: number[],
  keyRoot: string,
  symbol?: string
): VoiceLeadingDiff {
  if (!prevMidis || prevMidis.length === 0) {
    return {
      keptNotes: [],
      movedNotes: [],
      smoothnessScore: 100,
    };
  }

  const keptNotes: string[] = [];
  const movedNotes: Array<{ fromNote: string; toNote: string; semitones: number }> = [];

  const prevUsed = new Set<number>();
  const currUsed = new Set<number>();

  // 1. Identify common tones (kept notes)
  for (let cIdx = 0; cIdx < currMidis.length; cIdx++) {
    const cMidi = currMidis[cIdx];
    const pIdx = prevMidis.findIndex((pMidi, idx) => !prevUsed.has(idx) && pMidi === cMidi);
    if (pIdx !== -1) {
      keptNotes.push(spellNoteInKey(cMidi, keyRoot, symbol));
      prevUsed.add(pIdx);
      currUsed.add(cIdx);
    }
  }

  // 2. Pair remaining moving notes with minimal distance
  let totalShift = 0;
  for (let cIdx = 0; cIdx < currMidis.length; cIdx++) {
    if (currUsed.has(cIdx)) continue;
    const cMidi = currMidis[cIdx];

    let bestPIdx = -1;
    let bestDist = Infinity;
    for (let pIdx = 0; pIdx < prevMidis.length; pIdx++) {
      if (prevUsed.has(pIdx)) continue;
      const dist = Math.abs(cMidi - prevMidis[pIdx]);
      if (dist < bestDist) {
        bestDist = dist;
        bestPIdx = pIdx;
      }
    }

    if (bestPIdx !== -1) {
      const pMidi = prevMidis[bestPIdx];
      const semitones = cMidi - pMidi;
      totalShift += Math.abs(semitones);
      movedNotes.push({
        fromNote: spellNoteInKey(pMidi, keyRoot),
        toNote: spellNoteInKey(cMidi, keyRoot, symbol),
        semitones,
      });
      prevUsed.add(bestPIdx);
    }
  }

  // Calculate smoothness score (0 - 100)
  const smoothnessScore = Math.max(0, Math.min(100, 100 - totalShift * 5));

  return {
    keptNotes,
    movedNotes,
    smoothnessScore,
  };
}

export function voiceSingleChord(
  symbol: string,
  keyRoot: string,
  prevRightHandMidi?: number[],
  topology: VoicingTopology = 'ergonomic-split'
): {
  leftHand: NoteInfo[];
  rightHand: NoteInfo[];
  voiceLeading: VoiceLeadingDiff;
} {
  const parts = symbol.split('/');
  const main = parts[0];
  const slashBass = parts[1] || undefined;
  const chordInfo = Chord.get(main);
  const rootName = chordInfo.tonic || main.replace(/[^A-G#b]/g, '');

  // 1. Left Hand Voicing
  const bassPitchClass = slashBass ? slashBass : rootName;
  const bassMidiRef = Note.midi(`${bassPitchClass}2`);
  const bassMidi = bassMidiRef !== null ? bassMidiRef : 36;

  const leftHand: NoteInfo[] = [];

  const isDim =
    main.includes('dim') ||
    main.includes('m7b5') ||
    main.includes('b5') ||
    main.includes('°') ||
    main.includes('ø') ||
    chordInfo.quality === 'Diminished';
  const isAug =
    main.includes('aug') ||
    main.includes('+') ||
    main.includes('#5') ||
    chordInfo.quality === 'Augmented';

  if (slashBass) {
    // Slash chord: clean single bass note or bass + octave to avoid muddy cluster
    leftHand.push({
      noteName: spellNoteInKey(bassMidi, keyRoot, symbol),
      pitchClass: bassPitchClass,
      midi: bassMidi,
      hand: 'left',
      role: 'root',
    });
  } else {
    // Normal chord: Root
    leftHand.push({
      noteName: spellNoteInKey(bassMidi, keyRoot, symbol),
      pitchClass: bassPitchClass,
      midi: bassMidi,
      hand: 'left',
      role: 'root',
    });

    const fifthInterval = isDim ? '5d' : isAug ? '5A' : '5P';
    const fifthSemitones = isDim ? 6 : isAug ? 8 : 7;
    const fifthPitchClass = Note.pitchClass(Note.transpose(bassPitchClass, fifthInterval));
    const fifthMidi = bassMidi + fifthSemitones;

    leftHand.push({
      noteName: spellNoteInKey(fifthMidi, keyRoot, symbol),
      pitchClass: fifthPitchClass,
      midi: fifthMidi,
      hand: 'left',
      role: 'fifth',
    });
  }

  // 2. Right Hand Voicing
  const rightPcs = getRightHandPitchClasses(symbol, topology);
  const candidates = generateCandidateVoicings(rightPcs, topology);
  const bestRightMidis = solveOptimalVoicing(candidates, prevRightHandMidi);

  const rightHand: NoteInfo[] = bestRightMidis.map((midi) => {
    const pc = Note.pitchClass(Note.fromMidi(midi));
    let role: NoteInfo['role'] = 'extension';
    if (pc === rootName) role = 'root';
    else if (
      pc === Note.pitchClass(Note.transpose(rootName, '3M')) ||
      pc === Note.pitchClass(Note.transpose(rootName, '3m'))
    )
      role = 'third';
    else if (pc === Note.pitchClass(Note.transpose(rootName, '5P'))) role = 'fifth';
    else if (
      pc === Note.pitchClass(Note.transpose(rootName, '7M')) ||
      pc === Note.pitchClass(Note.transpose(rootName, '7m'))
    )
      role = 'seventh';

    return {
      noteName: spellNoteInKey(midi, keyRoot, symbol),
      pitchClass: pc,
      midi,
      hand: 'right',
      role,
    };
  });

  // 3. Voice Leading Diff
  const voiceLeading = computeVoiceLeadingDiff(prevRightHandMidi, bestRightMidis, keyRoot, symbol);

  return {
    leftHand,
    rightHand,
    voiceLeading,
  };
}

export function voiceChordSequence(
  chords: Array<{
    symbol: string;
    originalSymbol?: string;
    romanDegree: string;
    functionRole: 'primary' | 'passing-bridge' | 'modal-borrow';
    ruleId: string;
    beats?: number;
  }>,
  keyRoot: string,
  topology: VoicingTopology = 'ergonomic-split'
): VoicedChord[] {
  const result: VoicedChord[] = [];
  let prevRightMidi: number[] | undefined = undefined;

  chords.forEach((ch, idx) => {
    const voiced = voiceSingleChord(ch.symbol, keyRoot, prevRightMidi, topology);
    prevRightMidi = voiced.rightHand.map((n) => n.midi);

    const rule = getRuleById(ch.ruleId);

    result.push({
      id: `chord-${idx}-${ch.symbol}`,
      symbol: ch.symbol,
      originalSymbol: ch.originalSymbol,
      romanDegree: ch.romanDegree,
      functionRole: ch.functionRole,
      leftHand: voiced.leftHand,
      rightHand: voiced.rightHand,
      voiceLeading: voiced.voiceLeading,
      explanation: {
        ruleId: rule.id,
        title: rule.titleVi,
        titleEn: rule.titleEn,
        whySmooth: rule.whySmoothVi,
        whySmoothEn: rule.whySmoothEn,
        fingerTip: rule.fingerTipVi,
        fingerTipEn: rule.fingerTipEn,
        emotionTag: rule.emotionTagVi,
        emotionTagEn: rule.emotionTagEn,
      },
      beats: ch.beats ?? 4,
    });
  });

  return result;
}
