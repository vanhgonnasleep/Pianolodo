import { Note, Scale } from '@tonaljs/tonal';
import {
  ComputedScaleState,
  ScaleLickPattern,
  ScaleMoodId,
  ScaleNoteInfo,
  ScaleNoteRole,
  ScaleProfile,
  ScaleRunnerStep,
  VoicedChord,
} from '../types/harmony';
import { spellNoteInKey } from './progressionParser';

export const SCALE_PROFILES: ScaleProfile[] = [
  {
    id: 'major-pentatonic',
    tonalName: 'major pentatonic',
    moodTitleVi: '5 Nốt Vàng (V-Pop / Ballad)',
    moodTitleEn: 'Golden 5-Note (Pop / Ballad)',
    academicName: 'Major Pentatonic',
    tagVi: '0% sai nốt',
    tagEn: 'Zero wrong notes',
    tipVi: '5 nốt êm nhất — bấm bất kỳ nốt nào cũng hợp tai, hoàn hảo để tập phiêu lần đầu.',
    tipEn: 'The 5 safest notes — press almost anything and it sounds sweet and melodic.',
    spiceDegreeIndex: null,
    fingerPattern: [1, 2, 3, 1, 2, 5],
    thumbUnderIndices: [3],
  },
  {
    id: 'minor-pentatonic',
    tonalName: 'minor pentatonic',
    moodTitleVi: 'Sầu Lắng / Lofi Chill',
    moodTitleEn: 'Sad Ballad / Lofi Chill',
    academicName: 'Minor Pentatonic',
    tagVi: 'Ballad buồn',
    tagEn: 'Soulful',
    tipVi: '5 nốt thứ sâu lắng — cực hợp chạy câu tay phải cho Lofi, Acoustic & nhạc buồn.',
    tipEn: '5 expressive minor notes — effortless right-hand phrasing for Lofi and sad ballads.',
    spiceDegreeIndex: null,
    fingerPattern: [1, 2, 3, 1, 2, 5],
    thumbUnderIndices: [3],
  },
  {
    id: 'blues',
    tonalName: 'blues',
    moodTitleVi: 'Blues / R&B Bụi',
    moodTitleEn: 'Blues / Neo-Soul R&B',
    academicName: 'Blues Scale',
    tagVi: 'Nốt luyến b5',
    tagEn: 'Blue note b5',
    tipVi: 'Lướt nhanh qua nốt tím (b5) rồi rơi về bậc 4 hoặc bậc 5 là ra ngay chất R&B.',
    tipEn: 'Slide quickly through the purple b5 "blue note" into the 4th or 5th for instant soul.',
    spiceDegreeIndex: 3, // b5 blue note
    fingerPattern: [1, 2, 3, 4, 1, 2, 5],
    thumbUnderIndices: [4],
  },
  {
    id: 'major',
    tonalName: 'major',
    moodTitleVi: 'Pop Chuẩn (7 Nốt)',
    moodTitleEn: 'Classic Pop (7 Notes)',
    academicName: 'Major (Ionian)',
    tagVi: 'Nền tảng',
    tagEn: 'Essential',
    tipVi: 'Thang âm 7 nốt chuẩn cho mọi bài Pop — dừng ở nốt Vàng (1-3-5) để kết câu êm.',
    tipEn: 'The 7-note foundation for Pop — rest on golden chord tones (1-3-5) to land smoothly.',
    spiceDegreeIndex: null,
    fingerPattern: [1, 2, 3, 1, 2, 3, 4, 5],
    thumbUnderIndices: [3],
  },
  {
    id: 'dorian',
    tonalName: 'dorian',
    moodTitleVi: 'City Pop / Jazz Mượt',
    moodTitleEn: 'City Pop / Smooth Jazz',
    academicName: 'Dorian Mode',
    tagVi: 'Hợp âm ii7',
    tagEn: 'Over ii7/m9',
    tipVi: 'Thứ nhưng có nốt tím (bậc 6 trưởng) sáng nhẹ — cực mượt khi chạy trên Dm7 / Dm9.',
    tipEn: 'Minor with a bright major 6th (purple) — silky smooth over minor 7th/9th chords.',
    spiceDegreeIndex: 5, // M6
    fingerPattern: [1, 2, 3, 1, 2, 3, 4, 5],
    thumbUnderIndices: [3],
  },
  {
    id: 'lydian',
    tonalName: 'lydian',
    moodTitleVi: 'Mơ Màng / Anime Ghibli',
    moodTitleEn: 'Dreamy / Anime Ghibli',
    academicName: 'Lydian Mode',
    tagVi: 'Nốt bay #4',
    tagEn: 'Floating #4',
    tipVi: 'Nốt tím (#4) nâng cao nửa cung tạo cảm giác phép màu, bay bổng kiểu phim Ghibli.',
    tipEn: 'The raised #4 (purple) unlocks instant floating, cinematic Anime & Ghibli magic.',
    spiceDegreeIndex: 3, // #4
    fingerPattern: [1, 2, 3, 4, 1, 2, 3, 5],
    thumbUnderIndices: [4],
  },
  {
    id: 'mixolydian',
    tonalName: 'mixolydian',
    moodTitleVi: 'Phiêu Hợp Âm V7 / Funk',
    moodTitleEn: 'Dominant Groove / Funk',
    academicName: 'Mixolydian Mode',
    tagVi: 'Hợp âm V7',
    tagEn: 'Over V7/13',
    tipVi: 'Bậc b7 (tím) cho cảm giác phóng khoáng, chạy fill cực cháy trên hợp âm G7 / G13.',
    tipEn: 'The relaxed b7 (purple) creates groovy fills over dominant V7 and 13th chords.',
    spiceDegreeIndex: 6, // b7
    fingerPattern: [1, 2, 3, 1, 2, 3, 4, 5],
    thumbUnderIndices: [3],
  },
  {
    id: 'hirajoshi',
    tonalName: 'hirajoshi',
    moodTitleVi: 'Cổ Trang / Nhật Bản',
    moodTitleEn: 'Japanese / East Asian',
    academicName: 'Hirajoshi Pentatonic',
    tagVi: 'Á Đông',
    tagEn: 'Cinematic',
    tipVi: '5 nốt với bước nhảy đặc trưng Á Đông — rải chậm tay phải ra ngay nhạc phim Nhật/kiếm hiệp.',
    tipEn: '5 evocative East Asian notes — arpeggiate slowly for instant Japanese film atmosphere.',
    spiceDegreeIndex: 4, // b6
    fingerPattern: [1, 2, 3, 1, 2, 5],
    thumbUnderIndices: [3],
  },
  {
    id: 'harmonic-minor',
    tonalName: 'harmonic minor',
    moodTitleVi: 'Kịch Tính / Ma Mị',
    moodTitleEn: 'Dramatic / Classical',
    academicName: 'Harmonic Minor',
    tagVi: 'Bước 1.5 cung',
    tagEn: 'Dramatic V7',
    tipVi: 'Nốt tím (bậc 7 trưởng) hút cực mạnh về nốt chủ — tạo kịch tính kiểu Tango / cổ điển.',
    tipEn: 'The raised 7th (purple) creates magnetic dramatic tension resolving straight home.',
    spiceDegreeIndex: 6, // M7
    fingerPattern: [1, 2, 3, 1, 2, 3, 4, 5],
    thumbUnderIndices: [3],
  },
];

export function getScaleProfile(id: ScaleMoodId): ScaleProfile {
  return SCALE_PROFILES.find((p) => p.id === id) || SCALE_PROFILES[0];
}

export function cleanTonicRoot(keyOrChordRoot: string): string {
  const stripped = keyOrChordRoot.split('/')[0].replace(/m$/, '').trim();
  const match = stripped.match(/^([A-G][#b]?)/);
  return match ? match[1] : 'C';
}

/**
 * Recommend the most musical, self-taught-friendly scale & root for a given VoicedChord.
 */
export function recommendScaleForChord(
  chord: VoicedChord | null,
  keyRoot: string
): {
  rootNote: string;
  scaleId: ScaleMoodId;
  reasonVi: string;
  reasonEn: string;
} {
  const keyTonic = cleanTonicRoot(keyRoot);
  const isMinorKey = keyRoot.endsWith('m');

  if (!chord) {
    return {
      rootNote: keyTonic,
      scaleId: isMinorKey ? 'minor-pentatonic' : 'major-pentatonic',
      reasonVi: `Khớp thẳng theo Tone ${keyRoot} — bấm an toàn toàn bài.`,
      reasonEn: `Matches Key ${keyRoot} cleanly across the whole song.`,
    };
  }

  const main = chord.symbol.split('/')[0];
  const chordRoot = cleanTonicRoot(main);
  const romanLower = chord.romanDegree.toLowerCase();

  // 1. Half-diminished / Diminished / Altered dominant (7b9) -> Harmonic Minor flavor
  if (main.includes('dim') || main.includes('7b9')) {
    const resolvedTarget = Note.pitchClass(Note.transpose(chordRoot, '4P')) || keyTonic;
    return {
      rootNote: main.includes('7b9') ? resolvedTarget : chordRoot,
      scaleId: 'harmonic-minor',
      reasonVi: `${chord.symbol} mang sức căng kịch tính — Harmonic Minor dẫn về nốt chủ cực ngọt.`,
      reasonEn: `${chord.symbol} carries dramatic tension — Harmonic Minor pulls cleanly into resolution.`,
    };
  }

  // 2. Minor chords (Dm7, Dm9, Am7, Em7...)
  const isMinorChord = main.includes('m') && !main.includes('maj');
  if (isMinorChord) {
    if (romanLower.startsWith('ii')) {
      return {
        rootNote: chordRoot,
        scaleId: 'dorian',
        reasonVi: `${chord.symbol} là bậc ii — ${chordRoot} Dorian cho màu City Pop / Jazz sáng mượt.`,
        reasonEn: `${chord.symbol} is the ii chord — ${chordRoot} Dorian brings silky Jazz/City Pop color.`,
      };
    }
    return {
      rootNote: chordRoot,
      scaleId: 'minor-pentatonic',
      reasonVi: `${chord.symbol} là hợp âm thứ — ${chordRoot} Minor Pentatonic phiêu êm, không lo chói.`,
      reasonEn: `${chord.symbol} is minor — ${chordRoot} Minor Pentatonic keeps melodies soulful and safe.`,
    };
  }

  // 3. Dominant 7 / 9 / 13 / sus4 (G7, G13, G9sus4...)
  const isDominant =
    (main.includes('7') || main.includes('9') || main.includes('13') || main.includes('sus')) &&
    !main.includes('maj');
  if (isDominant) {
    return {
      rootNote: chordRoot,
      scaleId: 'mixolydian',
      reasonVi: `${chord.symbol} là hợp âm át (V7) — ${chordRoot} Mixolydian chạy fill cực phóng khoáng.`,
      reasonEn: `${chord.symbol} is dominant — ${chordRoot} Mixolydian glides naturally over V7/13.`,
    };
  }

  // 4. IVmaj7 / IVmaj9 -> Lydian magic!
  if (romanLower.startsWith('iv') || main.includes('#11')) {
    return {
      rootNote: chordRoot,
      scaleId: 'lydian',
      reasonVi: `${chord.symbol} (bậc IV) cực hợp ${chordRoot} Lydian — nốt #4 nghe bay bổng kiểu Ghibli.`,
      reasonEn: `${chord.symbol} (IV chord) shines with ${chordRoot} Lydian — dreamy #4 Ghibli shimmer.`,
    };
  }

  // 5. Default Major Tonic (I / Cmaj9 / Cadd9) -> Major Pentatonic
  return {
    rootNote: chordRoot,
    scaleId: 'major-pentatonic',
    reasonVi: `${chord.symbol} là điểm dừng trưởng — ${chordRoot} 5 Nốt Vàng bấm thoải mái 0% lạc tông.`,
    reasonEn: `${chord.symbol} is a major home chord — ${chordRoot} Major Pentatonic is 100% safe and bright.`,
  };
}

/**
 * Generate 4 musical, rhythmically varied right-hand licks/fills in C4..C6 using only notes from the active scale.
 */
function buildScaleLicks(
  rootMidiC4: number,
  scaleIntervals: number[],
  keyContext: string,
  spiceDegreeIndex: number | null,
  bpm: number
): ScaleLickPattern[] {
  const n = scaleIntervals.length;
  const beatSec = 60 / Math.max(55, Math.min(150, bpm));

  // Build 2 octaves of consecutive scale MIDI notes starting from rootMidiC4
  const pool: Array<{ midi: number; degreeIndex: number }> = [];
  for (let oct = 0; oct < 2; oct++) {
    for (let deg = 0; deg < n; deg++) {
      const m = rootMidiC4 + oct * 12 + scaleIntervals[deg];
      if (m >= 58 && m <= 86) {
        pool.push({ midi: m, degreeIndex: deg });
      }
    }
  }
  // Ensure top octave root
  const topRoot = rootMidiC4 + 12;
  if (!pool.some((p) => p.midi === topRoot) && topRoot <= 86) {
    pool.push({ midi: topRoot, degreeIndex: 0 });
  }

  const pickAt = (idx: number) => {
    const safeIdx = Math.max(0, Math.min(pool.length - 1, idx));
    const entry = pool[safeIdx];
    const role: ScaleNoteRole =
      entry.degreeIndex === 0
        ? 'root'
        : spiceDegreeIndex !== null && entry.degreeIndex === spiceDegreeIndex
        ? 'spice'
        : 'safe';
    return {
      midi: entry.midi,
      noteName: spellNoteInKey(entry.midi, keyContext),
      role,
    };
  };

  const makeSteps = (pattern: Array<{ idx: number; beatOffset: number; durBeats: number }>) =>
    pattern.map((item) => {
      const note = pickAt(item.idx);
      return {
        ...note,
        delaySec: Number((item.beatOffset * beatSec).toFixed(3)),
        durationSec: Number((item.durBeats * beatSec).toFixed(3)),
      };
    });

  // Lick 1: Ascending Opening Motif (0 -> 1 -> 2 -> 4 -> top)
  const lick1Indices = n <= 5 ? [0, 1, 2, 3, 5, 4] : [0, 1, 2, 4, 5, 7];
  // Lick 2: Emotional Turn / Spice Note Highlight
  const spiceIdx = spiceDegreeIndex !== null ? spiceDegreeIndex : Math.min(2, n - 1);
  const lick2Indices = [
    Math.min(n, spiceIdx + 2),
    Math.min(n, spiceIdx + 1),
    spiceIdx,
    Math.max(0, spiceIdx - 1),
    Math.min(n, spiceIdx + 1),
    0,
  ];
  // Lick 3: Ballad Resolution Fill (landing smoothly home on root)
  const lick3Indices = n <= 5 ? [5, 4, 3, 2, 1, 0] : [7, 5, 4, 2, 1, 0];
  // Lick 4: Wide Sparkling Arpeggio (Anime / Cinematic)
  const lick4Indices = n <= 5 ? [0, 2, 4, 5, 7, 5, 4] : [0, 2, 4, 6, 7, 9, 7];

  return [
    {
      id: 'lick-open-asc',
      titleVi: 'Lướt Mở Câu',
      titleEn: 'Ascending Opener',
      tagVi: 'Dễ tập',
      tagEn: 'Easy',
      steps: makeSteps([
        { idx: lick1Indices[0], beatOffset: 0, durBeats: 0.5 },
        { idx: lick1Indices[1], beatOffset: 0.5, durBeats: 0.5 },
        { idx: lick1Indices[2], beatOffset: 1.0, durBeats: 0.5 },
        { idx: lick1Indices[3], beatOffset: 1.5, durBeats: 0.5 },
        { idx: lick1Indices[4], beatOffset: 2.0, durBeats: 0.75 },
        { idx: lick1Indices[5], beatOffset: 2.75, durBeats: 1.25 },
      ]),
    },
    {
      id: 'lick-spice-turn',
      titleVi: spiceDegreeIndex !== null ? 'Câu Luyến Nốt Tím' : 'Câu Luyến Cảm Xúc',
      titleEn: spiceDegreeIndex !== null ? 'Signature Spice Lick' : 'Soulful Turn',
      tagVi: spiceDegreeIndex !== null ? 'Chất riêng' : 'Mượt tai',
      tagEn: spiceDegreeIndex !== null ? 'Signature' : 'Expressive',
      steps: makeSteps([
        { idx: lick2Indices[0], beatOffset: 0, durBeats: 0.5 },
        { idx: lick2Indices[1], beatOffset: 0.5, durBeats: 0.35 },
        { idx: lick2Indices[2], beatOffset: 0.85, durBeats: 0.35 },
        { idx: lick2Indices[3], beatOffset: 1.2, durBeats: 0.55 },
        { idx: lick2Indices[4], beatOffset: 1.75, durBeats: 0.5 },
        { idx: lick2Indices[5], beatOffset: 2.25, durBeats: 1.5 },
      ]),
    },
    {
      id: 'lick-cadence-home',
      titleVi: 'Câu Nối Về Nốt Chủ',
      titleEn: 'Home Cadence Fill',
      tagVi: 'Đệm hát',
      tagEn: 'Pop Fill',
      steps: makeSteps([
        { idx: lick3Indices[0], beatOffset: 0, durBeats: 0.5 },
        { idx: lick3Indices[1], beatOffset: 0.5, durBeats: 0.5 },
        { idx: lick3Indices[2], beatOffset: 1.0, durBeats: 0.5 },
        { idx: lick3Indices[3], beatOffset: 1.5, durBeats: 0.5 },
        { idx: lick3Indices[4], beatOffset: 2.0, durBeats: 0.5 },
        { idx: lick3Indices[5], beatOffset: 2.5, durBeats: 1.5 },
      ]),
    },
    {
      id: 'lick-sparkle-wide',
      titleVi: 'Rải Quãng Rộng Lung Linh',
      titleEn: 'Wide Anime Sparkle',
      tagVi: 'Bay bổng',
      tagEn: 'Dreamy',
      steps: makeSteps([
        { idx: lick4Indices[0], beatOffset: 0, durBeats: 0.45 },
        { idx: lick4Indices[1], beatOffset: 0.45, durBeats: 0.45 },
        { idx: lick4Indices[2], beatOffset: 0.9, durBeats: 0.45 },
        { idx: lick4Indices[3], beatOffset: 1.35, durBeats: 0.45 },
        { idx: lick4Indices[4], beatOffset: 1.8, durBeats: 0.6 },
        { idx: lick4Indices[5], beatOffset: 2.4, durBeats: 0.6 },
        { idx: lick4Indices[6], beatOffset: 3.0, durBeats: 1.0 },
      ]),
    },
  ];
}

/**
 * Compute full 88-key safe-note map, QWERTY scale-lock mapping, Thumb-Under runner, and 4 musical licks.
 */
export function buildScaleState(
  rootNoteInput: string,
  scaleId: ScaleMoodId,
  activeChord: VoicedChord | null = null,
  bpm: number = 85
): ComputedScaleState {
  const profile = getScaleProfile(scaleId);
  const rootNote = cleanTonicRoot(rootNoteInput);
  const scaleObj = Scale.get(`${rootNote} ${profile.tonalName}`);
  const rawPitchClasses =
    scaleObj.notes.length > 0 ? scaleObj.notes : ['C', 'D', 'E', 'G', 'A'];

  const rootMidiRef = Note.midi(`${rootNote}4`) ?? 60;
  // Normalize root into C4..B4 (60..71) for comfortable right-hand runner & QWERTY range
  const rootPc = ((rootMidiRef % 12) + 12) % 12;
  const rootMidiC4 = 60 + rootPc;

  // Map each pitch class mod-12 to its scale degree index & semitone offset from root
  const pcToDegree = new Map<number, { degreeIndex: number; spelledPc: string }>();
  const scaleIntervals: number[] = [];
  const pitchClasses: string[] = [];

  rawPitchClasses.forEach((rawNote, idx) => {
    const m = Note.midi(`${rawNote}4`);
    if (m === null) return;
    const pc = ((m % 12) + 12) % 12;
    const offset = (pc - rootPc + 12) % 12;
    scaleIntervals.push(offset);
    const cleanedPc = Note.pitchClass(rawNote) || rawNote;
    pitchClasses.push(cleanedPc);
    pcToDegree.set(pc, { degreeIndex: idx, spelledPc: cleanedPc });
  });

  // Active chord pitch classes (for highlighting sweet landing chord tones inside the scale)
  const chordPcSet = new Set<number>();
  if (activeChord) {
    [...activeChord.leftHand, ...activeChord.rightHand].forEach((n) => {
      chordPcSet.add(((n.midi % 12) + 12) % 12);
    });
  }

  // Build 88-key lookup map (MIDI 21..108)
  const notesByMidi = new Map<number, ScaleNoteInfo>();
  for (let midi = 21; midi <= 108; midi++) {
    const pc = ((midi % 12) + 12) % 12;
    const match = pcToDegree.get(pc);
    if (!match) continue;

    let role: ScaleNoteRole = 'safe';
    if (match.degreeIndex === 0) {
      role = 'root';
    } else if (
      profile.spiceDegreeIndex !== null &&
      match.degreeIndex === profile.spiceDegreeIndex
    ) {
      role = 'spice';
    } else if (chordPcSet.has(pc)) {
      role = 'chord-tone';
    }

    const octave = Math.floor(midi / 12) - 1;
    notesByMidi.set(midi, {
      midi,
      noteName: `${match.spelledPc}${octave}`,
      pitchClass: match.spelledPc,
      degreeIndex: match.degreeIndex,
      role,
    });
  }

  // Build 10 consecutive scale MIDI notes starting at rootMidiC4 for Smart QWERTY Scale Lock (A-S-D-F-G-H-J-K-L-;)
  const qwertyLockMidis: number[] = [];
  for (let oct = 0; oct < 3 && qwertyLockMidis.length < 10; oct++) {
    for (let i = 0; i < scaleIntervals.length && qwertyLockMidis.length < 10; i++) {
      const m = rootMidiC4 + oct * 12 + scaleIntervals[i];
      if (m <= 108) {
        qwertyLockMidis.push(m);
      }
    }
  }

  // Build 1-octave ascending + descending Scale Runner with Thumb-Under fingering
  const ascMidis = [...scaleIntervals.map((off) => rootMidiC4 + off), rootMidiC4 + 12];
  const stepSec = Math.max(0.18, Math.min(0.45, (60 / Math.max(55, bpm)) * 0.5));
  const thumbUnderSet = new Set(profile.thumbUnderIndices);

  const ascSteps: ScaleRunnerStep[] = ascMidis.map((midi, idx) => {
    const info = notesByMidi.get(midi);
    const finger = profile.fingerPattern[idx] ?? ((idx % 5) + 1);
    return {
      midi,
      noteName: info?.noteName || spellNoteInKey(midi, rootNote),
      pitchClass: info?.pitchClass || rootNote,
      finger,
      isThumbUnder: thumbUnderSet.has(idx),
      role: info?.role || (idx === 0 || idx === ascMidis.length - 1 ? 'root' : 'safe'),
      delaySec: Number((idx * stepSec).toFixed(3)),
      durationSec: Number((stepSec * 0.92).toFixed(3)),
    };
  });

  // Descending return (skip duplicate top note)
  const descSteps: ScaleRunnerStep[] = [];
  for (let i = ascMidis.length - 2; i >= 0; i--) {
    const base = ascSteps[i];
    const stepPos = ascSteps.length + (ascMidis.length - 2 - i);
    descSteps.push({
      ...base,
      isThumbUnder: false,
      delaySec: Number((stepPos * stepSec).toFixed(3)),
      durationSec: Number((stepSec * (i === 0 ? 1.6 : 0.92)).toFixed(3)),
    });
  }

  const runnerSteps = [...ascSteps, ...descSteps];

  const licks = buildScaleLicks(
    rootMidiC4,
    scaleIntervals,
    rootNote,
    profile.spiceDegreeIndex,
    bpm
  );

  return {
    profile,
    rootNote,
    pitchClasses,
    notesByMidi,
    qwertyLockMidis,
    runnerSteps,
    licks,
  };
}
