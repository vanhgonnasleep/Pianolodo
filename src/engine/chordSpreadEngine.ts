import { Chord, Note } from '@tonaljs/tonal';
import {
  LeftHandSpreadProfile,
  LeftHandSpreadStyle,
  NoteInfo,
  RightHandFullness,
  SpreadSuggestionItem,
  VoicedChord,
} from '../types/harmony';
import { spellNoteInKey } from './progressionParser';

export const LH_SPREAD_PROFILES: LeftHandSpreadProfile[] = [
  {
    id: 'power-1-5',
    shortLabel: '1–5',
    titleVi: 'Quãng 5 Gọn (1–5)',
    titleEn: 'Compact 5th (1–5)',
    levelTagVi: 'Phiên khúc',
    levelTagEn: 'Verse',
    tipVi: 'Nhẹ nhàng, sạch sẽ, giữ chỗ trống cho giọng hát ở đoạn mở đầu.',
    tipEn: 'Light and clean — leaves generous headroom for vocals in verses.',
    fingeringPattern: [5, 1],
  },
  {
    id: 'octave-1-5-8',
    shortLabel: '1–5–8',
    titleVi: 'Rải Quãng 8 Ballad (1–5–8)',
    titleEn: 'Ballad Octave Roll (1–5–8)',
    levelTagVi: 'Chuẩn vàng',
    levelTagEn: 'Essential',
    tipVi: 'Công thức kinh điển dễ bấm nhất: rải 1 → 5 → 8 giúp nền trầm dày gấp đôi mà không đục.',
    tipEn: 'The golden ballad pattern: rolling 1 → 5 → 8 doubles warmth with zero mud.',
    fingeringPattern: [5, 2, 1],
  },
  {
    id: 'ballad-1-5-8-9-10',
    shortLabel: '1–5–8–9–10',
    titleVi: 'Rải Quãng 10 Phim Hàn (1–5–8–9–10)',
    titleEn: 'Cinematic 10th Roll (1–5–8–9–10)',
    levelTagVi: 'Siêu dày',
    levelTagEn: 'Lush Ballad',
    tipVi: 'Vắt ngón trỏ qua ngón cái (5→2→1→2→1) lướt bậc 9 lên bậc 10 — nghe ấm và mênh mông như Yiruma!',
    tipEn: 'Cross finger 2 over thumb (5→2→1→2→1) through the 9th into the 10th for lush cinematic depth.',
    fingeringPattern: [5, 2, 1, 2, 1],
  },
  {
    id: 'open-1-5-10',
    shortLabel: '1–5–10',
    titleVi: 'Quãng 10 Mở Thoáng (1–5–10)',
    titleEn: 'Open 10th Shell (1–5–10)',
    levelTagVi: 'Rộng thoáng',
    levelTagEn: 'Open Wide',
    tipVi: 'Bỏ nốt trùng quãng 8, rải thẳng 1 → 5 → 10 tạo không gian cực thoáng kiểu Acoustic / Neo-Soul.',
    tipEn: 'Skips the duplicate octave for an airy, wide acoustic & Neo-Soul texture.',
    fingeringPattern: [5, 2, 1],
  },
  {
    id: 'octave-1-8',
    shortLabel: '1–8',
    titleVi: 'Octave Lực Điệp Khúc (1–8)',
    titleEn: 'Chorus Power Octave (1–8)',
    levelTagVi: 'Cao trào',
    levelTagEn: 'Chorus',
    tipVi: 'Đánh quãng 8 chắc nịch (5 + 1) tạo lực trầm bùng nổ cho đoạn điệp khúc cao trào.',
    tipEn: 'Strong octave bass anchor (5 + 1) driving full-power chorus energy.',
    fingeringPattern: [5, 1],
  },
];

export const RH_FULLNESS_PROFILES: Array<{
  id: RightHandFullness;
  labelVi: string;
  labelEn: string;
  tipVi: string;
  tipEn: string;
}> = [
  {
    id: 'standard',
    labelVi: 'Gọn (Chuẩn)',
    labelEn: 'Standard',
    tipVi: 'Thế bấm mượt nhất, dễ giữ chuyển giọng tối thiểu.',
    tipEn: 'Cleanest ergonomic voicing with minimal finger movement.',
  },
  {
    id: 'octave-double',
    labelVi: 'Kẹp Quãng 8',
    labelEn: 'Octave Double',
    tipVi: 'Nhân đôi nốt trụ kẹp 2 đầu quãng 8 — làm dày tiếng cho điệp khúc.',
    tipEn: 'Doubles outer anchor note an octave apart for bold chorus fullness.',
  },
  {
    id: 'high-sparkle',
    labelVi: 'Lấp Lánh Cao',
    labelEn: 'High Sparkle',
    tipVi: 'Bổ sung nốt màu bậc 9 trên quãng cao tạo độ lung linh phía trên nền tay trái.',
    tipEn: 'Adds shimmering upper-register 9th sparkle above the left-hand roll.',
  },
];

export function getLeftHandSpreadProfile(style: LeftHandSpreadStyle): LeftHandSpreadProfile {
  return LH_SPREAD_PROFILES.find((p) => p.id === style) || LH_SPREAD_PROFILES[0];
}

function makeLeftNote(
  midi: number,
  keyRoot: string,
  symbol: string,
  role: NoteInfo['role']
): NoteInfo {
  const noteName = spellNoteInKey(midi, keyRoot, symbol);
  const pc = Note.pitchClass(noteName) || Note.pitchClass(Note.fromMidi(midi));
  return {
    noteName,
    pitchClass: pc,
    midi,
    hand: 'left',
    role,
  };
}

/**
 * Build musically accurate Left-Hand spread notes with Low-Interval mud protection & Slash Bass support.
 */
export function buildLeftHandSpreadNotes(
  symbol: string,
  keyRoot: string,
  style: LeftHandSpreadStyle = 'power-1-5'
): NoteInfo[] {
  const parts = symbol.split('/');
  const main = parts[0];
  const slashBass = parts[1] || undefined;
  const chordInfo = Chord.get(main);
  const rootName = chordInfo.tonic || main.replace(/[^A-G#b]/g, '') || 'C';

  const bassPitchClass = slashBass || rootName;
  const rawBassMidi = Note.midi(`${bassPitchClass}2`);
  let bassMidi = rawBassMidi !== null ? rawBassMidi : 36;

  // Low-Interval Guard: for wide 5-note rolls (1-5-8-9-10), keep root >= A1 (33) and <= E3 (52)
  // For A/Bb/B, octave 1 (A1=33, Bb1=34, B1=35) sounds much richer and avoids colliding with RH C4!
  if (
    (style === 'ballad-1-5-8-9-10' || style === 'octave-1-5-8' || style === 'open-1-5-10') &&
    bassMidi >= 45 // A2 or higher -> drop to A1/Bb1/B1 so the 10th sits cleanly below C4!
  ) {
    bassMidi -= 12;
  }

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
  const isSus4 = main.includes('sus4') || main.includes('sus');
  const isMinor =
    (main.includes('m') && !main.includes('maj')) ||
    isDim ||
    chordInfo.quality === 'Minor';

  // Slash Bass handling: always preserve the exact bass note on bottom!
  if (slashBass) {
    if (style === 'power-1-5') {
      return [makeLeftNote(bassMidi, keyRoot, symbol, 'root')];
    }
    if (style === 'octave-1-8') {
      return [
        makeLeftNote(bassMidi, keyRoot, symbol, 'root'),
        makeLeftNote(bassMidi + 12, keyRoot, symbol, 'root'),
      ];
    }
    // For rolling styles on slash chords (e.g. C/E): Bass -> Chord Root (above bass) -> Bass Octave!
    const rootMidi4 = Note.midi(`${rootName}4`);
    const bassPc = ((bassMidi % 12) + 12) % 12;
    const rootPc = rootMidi4 !== null ? ((rootMidi4 % 12) + 12) % 12 : bassPc;
    const diffToRoot = (rootPc - bassPc + 12) % 12;
    const innerRootMidi = diffToRoot > 0 && diffToRoot < 12 ? bassMidi + diffToRoot : bassMidi + 7;

    if (style === 'ballad-1-5-8-9-10') {
      return [
        makeLeftNote(bassMidi, keyRoot, symbol, 'root'),
        makeLeftNote(innerRootMidi, keyRoot, symbol, 'fifth'),
        makeLeftNote(bassMidi + 12, keyRoot, symbol, 'root'),
      ];
    }
    return [
      makeLeftNote(bassMidi, keyRoot, symbol, 'root'),
      makeLeftNote(bassMidi + 12, keyRoot, symbol, 'root'),
    ];
  }

  const fifthSemi = isDim ? 6 : isAug ? 8 : 7;
  const tenthSemi = isSus4 ? 17 : isMinor ? 15 : 16; // sus4 -> 11th (F3), minor -> b10 (Eb3/C3), major -> M10 (E3)

  switch (style) {
    case 'octave-1-8':
      return [
        makeLeftNote(bassMidi, keyRoot, symbol, 'root'),
        makeLeftNote(bassMidi + 12, keyRoot, symbol, 'root'),
      ];

    case 'octave-1-5-8':
      return [
        makeLeftNote(bassMidi, keyRoot, symbol, 'root'),
        makeLeftNote(bassMidi + fifthSemi, keyRoot, symbol, 'fifth'),
        makeLeftNote(bassMidi + 12, keyRoot, symbol, 'root'),
      ];

    case 'open-1-5-10':
      return [
        makeLeftNote(bassMidi, keyRoot, symbol, 'root'),
        makeLeftNote(bassMidi + fifthSemi, keyRoot, symbol, 'fifth'),
        makeLeftNote(bassMidi + tenthSemi, keyRoot, symbol, 'third'),
      ];

    case 'ballad-1-5-8-9-10':
      return [
        makeLeftNote(bassMidi, keyRoot, symbol, 'root'),
        makeLeftNote(bassMidi + fifthSemi, keyRoot, symbol, 'fifth'),
        makeLeftNote(bassMidi + 12, keyRoot, symbol, 'root'),
        makeLeftNote(bassMidi + 14, keyRoot, symbol, 'extension'), // 9th
        makeLeftNote(bassMidi + tenthSemi, keyRoot, symbol, 'third'), // 10th (or 11th for sus4)
      ];

    case 'power-1-5':
    default:
      return [
        makeLeftNote(bassMidi, keyRoot, symbol, 'root'),
        makeLeftNote(bassMidi + fifthSemi, keyRoot, symbol, 'fifth'),
      ];
  }
}

/**
 * Optionally thicken Right-Hand voicing (Octave Doubling for Chorus or High 9th Sparkle).
 * Keeps total playable span ergonomic (<= 12 semitones for octave-double).
 */
export function applyRightHandFullness(
  rightHand: NoteInfo[],
  rootName: string,
  keyRoot: string,
  symbol: string,
  fullness: RightHandFullness = 'standard'
): NoteInfo[] {
  if (fullness === 'standard' || rightHand.length === 0) {
    return rightHand;
  }

  const sorted = [...rightHand].sort((a, b) => a.midi - b.midi);
  const existingMidis = new Set(sorted.map((n) => n.midi));

  if (fullness === 'octave-double') {
    const lowest = sorted[0];
    const highest = sorted[sorted.length - 1];
    // Add octave above lowest note if it stays within <= 12 semitones of lowest and <= C6 (84)
    const doubledMidi = lowest.midi + 12;
    if (!existingMidis.has(doubledMidi) && doubledMidi <= 84 && doubledMidi - lowest.midi <= 12) {
      const noteName = spellNoteInKey(doubledMidi, keyRoot, symbol);
      const pc = Note.pitchClass(noteName) || lowest.pitchClass;
      const extra: NoteInfo = {
        noteName,
        pitchClass: pc,
        midi: doubledMidi,
        hand: 'right',
        role: lowest.role,
      };
      return [...sorted, extra].sort((a, b) => a.midi - b.midi);
    }
    // Otherwise try octave below highest note if it stays >= C4 (60)
    const lowerDouble = highest.midi - 12;
    if (!existingMidis.has(lowerDouble) && lowerDouble >= 60 && highest.midi - lowerDouble <= 12) {
      const noteName = spellNoteInKey(lowerDouble, keyRoot, symbol);
      const pc = Note.pitchClass(noteName) || highest.pitchClass;
      const extra: NoteInfo = {
        noteName,
        pitchClass: pc,
        midi: lowerDouble,
        hand: 'right',
        role: highest.role,
      };
      return [extra, ...sorted].sort((a, b) => a.midi - b.midi);
    }
    return sorted;
  }

  if (fullness === 'high-sparkle') {
    const ninthPc = Note.pitchClass(Note.transpose(rootName, '9M'));
    const ninthMidi4 = Note.midi(`${ninthPc}4`);
    if (ninthMidi4 === null) return sorted;
    const highestMidi = sorted[sorted.length - 1].midi;
    let targetMidi = ninthMidi4;
    while (targetMidi <= highestMidi) {
      targetMidi += 12;
    }
    if (targetMidi <= 88 && !existingMidis.has(targetMidi)) {
      const noteName = spellNoteInKey(targetMidi, keyRoot, symbol);
      const extra: NoteInfo = {
        noteName,
        pitchClass: Note.pitchClass(noteName) || ninthPc,
        midi: targetMidi,
        hand: 'right',
        role: 'extension',
      };
      return [...sorted, extra].sort((a, b) => a.midi - b.midi);
    }
  }

  return sorted;
}

/**
 * Generate all 5 A/B Spread & Roll suggestions for the currently selected chord with animated playback sequence.
 */
export function buildSpreadSuggestionsForChord(
  chord: VoicedChord | null,
  keyRoot: string,
  rhFullness: RightHandFullness = 'standard',
  bpm: number = 85
): SpreadSuggestionItem[] {
  if (!chord) return [];

  const main = chord.symbol.split('/')[0];
  const rootName = Chord.get(main).tonic || main.replace(/[^A-G#b]/g, '') || 'C';
  const beatSec = 60 / Math.max(55, Math.min(150, bpm));
  const eighthSec = beatSec * 0.48;

  const rhNotes = applyRightHandFullness(chord.rightHand, rootName, keyRoot, chord.symbol, rhFullness);

  return LH_SPREAD_PROFILES.map((profile) => {
    const lhNotes = buildLeftHandSpreadNotes(chord.symbol, keyRoot, profile.id);
    const lhFingering = lhNotes.map((_, idx) => profile.fingeringPattern[idx] ?? 1);

    const rollSteps: SpreadSuggestionItem['rollSteps'] = [];

    if (profile.id === 'power-1-5' || profile.id === 'octave-1-8') {
      // Firm bass hit together, then gentle right-hand shimmer
      lhNotes.forEach((n) => {
        rollSteps.push({
          midi: n.midi,
          noteName: n.noteName,
          hand: 'left',
          delaySec: 0,
          durationSec: Number((beatSec * 2.4).toFixed(3)),
        });
      });
      rhNotes.forEach((n, idx) => {
        rollSteps.push({
          midi: n.midi,
          noteName: n.noteName,
          hand: 'right',
          delaySec: Number((0.08 + idx * 0.05).toFixed(3)),
          durationSec: Number((beatSec * 1.9).toFixed(3)),
        });
      });
    } else {
      // Rolling left-hand arpeggio (1 -> 5 -> 8 -> 9 -> 10) flowing directly into the right hand!
      lhNotes.forEach((n, idx) => {
        rollSteps.push({
          midi: n.midi,
          noteName: n.noteName,
          hand: 'left',
          delaySec: Number((idx * eighthSec).toFixed(3)),
          durationSec: Number(Math.max(0.6, beatSec * 2.6 - idx * eighthSec).toFixed(3)),
        });
      });
      const rhStart = Math.max(eighthSec * 2, lhNotes.length * eighthSec);
      rhNotes.forEach((n, idx) => {
        rollSteps.push({
          midi: n.midi,
          noteName: n.noteName,
          hand: 'right',
          delaySec: Number((rhStart + idx * 0.06).toFixed(3)),
          durationSec: Number((beatSec * 1.8).toFixed(3)),
        });
      });
    }

    return {
      style: profile.id,
      profile,
      lhNotes,
      rhNotes,
      lhFingering,
      rollSteps,
    };
  });
}
