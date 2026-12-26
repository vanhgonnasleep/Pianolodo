import { Note } from '@tonaljs/tonal';
import { PlayAlongMelody, PlayKeyboardLayout } from '../types/harmony';

export interface QwertyKeyBinding {
  code: string;
  label: string;
  midi: number;
}

export interface ResolvedQwertyMap {
  codeToMidi: Map<string, number>;
  midiToLabel: Map<number, string>;
  anchorNoteName: string;
}

// 1. Two-Hand Chords Layout:
//    - Digits 1..6 trigger One-Finger Chord Pads (handled separately in hook)
//    - Bottom row Z..M plays Bass / Left Hand (C3..B3 at octaveShift = 0)
//    - Middle row A..' + top black keys W E T Y U O P plays Right Hand (C4..F5 at octaveShift = 0)
const TWO_HAND_BASE_BINDINGS: Array<{ code: string; label: string; baseMidi: number }> = [
  // Left Hand Bass row (C3..B3)
  { code: 'KeyZ', label: 'Z', baseMidi: 48 }, // C3
  { code: 'KeyX', label: 'X', baseMidi: 50 }, // D3
  { code: 'KeyC', label: 'C', baseMidi: 52 }, // E3
  { code: 'KeyV', label: 'V', baseMidi: 53 }, // F3
  { code: 'KeyB', label: 'B', baseMidi: 55 }, // G3
  { code: 'KeyN', label: 'N', baseMidi: 57 }, // A3
  { code: 'KeyM', label: 'M', baseMidi: 59 }, // B3

  // Right Hand White Keys (C4..F5)
  { code: 'KeyA', label: 'A', baseMidi: 60 }, // C4
  { code: 'KeyS', label: 'S', baseMidi: 62 }, // D4
  { code: 'KeyD', label: 'D', baseMidi: 64 }, // E4
  { code: 'KeyF', label: 'F', baseMidi: 65 }, // F4
  { code: 'KeyG', label: 'G', baseMidi: 67 }, // G4
  { code: 'KeyH', label: 'H', baseMidi: 69 }, // A4
  { code: 'KeyJ', label: 'J', baseMidi: 71 }, // B4
  { code: 'KeyK', label: 'K', baseMidi: 72 }, // C5
  { code: 'KeyL', label: 'L', baseMidi: 74 }, // D5
  { code: 'Semicolon', label: ';', baseMidi: 76 }, // E5
  { code: 'Quote', label: "'", baseMidi: 77 }, // F5

  // Right Hand Black Keys (C#4..D#5)
  { code: 'KeyW', label: 'W', baseMidi: 61 }, // C#4
  { code: 'KeyE', label: 'E', baseMidi: 63 }, // D#4
  { code: 'KeyT', label: 'T', baseMidi: 66 }, // F#4
  { code: 'KeyY', label: 'Y', baseMidi: 68 }, // G#4
  { code: 'KeyU', label: 'U', baseMidi: 70 }, // A#4
  { code: 'KeyO', label: 'O', baseMidi: 73 }, // C#5
  { code: 'KeyP', label: 'P', baseMidi: 75 }, // D#5
];

// 2. Full 3-Octave Virtual Piano Layout (C3 -> E6 across 3 rows!)
const FULL_3_OCTAVE_BASE_BINDINGS: Array<{ code: string; label: string; baseMidi: number }> = [
  // Row 1 (Bottom): C3..E4 white keys
  { code: 'KeyZ', label: 'Z', baseMidi: 48 }, // C3
  { code: 'KeyX', label: 'X', baseMidi: 50 }, // D3
  { code: 'KeyC', label: 'C', baseMidi: 52 }, // E3
  { code: 'KeyV', label: 'V', baseMidi: 53 }, // F3
  { code: 'KeyB', label: 'B', baseMidi: 55 }, // G3
  { code: 'KeyN', label: 'N', baseMidi: 57 }, // A3
  { code: 'KeyM', label: 'M', baseMidi: 59 }, // B3
  { code: 'Comma', label: ',', baseMidi: 60 }, // C4
  { code: 'Period', label: '.', baseMidi: 62 }, // D4
  { code: 'Slash', label: '/', baseMidi: 64 }, // E4

  // Row 2 (Middle): C4..F5 white keys
  { code: 'KeyA', label: 'A', baseMidi: 60 }, // C4
  { code: 'KeyS', label: 'S', baseMidi: 62 }, // D4
  { code: 'KeyD', label: 'D', baseMidi: 64 }, // E4
  { code: 'KeyF', label: 'F', baseMidi: 65 }, // F4
  { code: 'KeyG', label: 'G', baseMidi: 67 }, // G4
  { code: 'KeyH', label: 'H', baseMidi: 69 }, // A4
  { code: 'KeyJ', label: 'J', baseMidi: 71 }, // B4
  { code: 'KeyK', label: 'K', baseMidi: 72 }, // C5
  { code: 'KeyL', label: 'L', baseMidi: 74 }, // D5
  { code: 'Semicolon', label: ';', baseMidi: 76 }, // E5
  { code: 'Quote', label: "'", baseMidi: 77 }, // F5

  // Row 3 (Top): C5..E6 white keys
  { code: 'KeyQ', label: 'Q', baseMidi: 72 }, // C5
  { code: 'KeyW', label: 'W', baseMidi: 74 }, // D5
  { code: 'KeyE', label: 'E', baseMidi: 76 }, // E5
  { code: 'KeyR', label: 'R', baseMidi: 77 }, // F5
  { code: 'KeyT', label: 'T', baseMidi: 79 }, // G5
  { code: 'KeyY', label: 'Y', baseMidi: 81 }, // A5
  { code: 'KeyU', label: 'U', baseMidi: 83 }, // B5
  { code: 'KeyI', label: 'I', baseMidi: 84 }, // C6
  { code: 'KeyO', label: 'O', baseMidi: 86 }, // D6
  { code: 'KeyP', label: 'P', baseMidi: 88 }, // E6
];

// 3. Scale-Jam Keys: Bottom Z..M (low octave), Middle A..' (main octave), Top Q..P (high octave)
const SCALE_JAM_LOWER_KEYS: Array<{ code: string; label: string }> = [
  { code: 'KeyZ', label: 'Z' },
  { code: 'KeyX', label: 'X' },
  { code: 'KeyC', label: 'C' },
  { code: 'KeyV', label: 'V' },
  { code: 'KeyB', label: 'B' },
  { code: 'KeyN', label: 'N' },
  { code: 'KeyM', label: 'M' },
];

const SCALE_JAM_MID_KEYS: Array<{ code: string; label: string }> = [
  { code: 'KeyA', label: 'A' },
  { code: 'KeyS', label: 'S' },
  { code: 'KeyD', label: 'D' },
  { code: 'KeyF', label: 'F' },
  { code: 'KeyG', label: 'G' },
  { code: 'KeyH', label: 'H' },
  { code: 'KeyJ', label: 'J' },
  { code: 'KeyK', label: 'K' },
  { code: 'KeyL', label: 'L' },
  { code: 'Semicolon', label: ';' },
  { code: 'Quote', label: "'" },
];

const SCALE_JAM_UPPER_KEYS: Array<{ code: string; label: string }> = [
  { code: 'KeyQ', label: 'Q' },
  { code: 'KeyW', label: 'W' },
  { code: 'KeyE', label: 'E' },
  { code: 'KeyR', label: 'R' },
  { code: 'KeyT', label: 'T' },
  { code: 'KeyY', label: 'Y' },
  { code: 'KeyU', label: 'U' },
  { code: 'KeyI', label: 'I' },
  { code: 'KeyO', label: 'O' },
  { code: 'KeyP', label: 'P' },
];

export const CHORD_PAD_DIGIT_CODES = [
  'Digit1',
  'Digit2',
  'Digit3',
  'Digit4',
  'Digit5',
  'Digit6',
] as const;

/**
 * Resolve exact code -> MIDI and MIDI -> visible keycap label for any Play Stage layout & octave shift.
 * Guarantees 100% parity between what plays and what label renders on the piano keys!
 */
export function resolveQwertyLayoutMap(
  layout: PlayKeyboardLayout,
  octaveShift: number,
  scaleNotesByMidi?: Map<number, unknown> | null,
  scaleRootMidiC4: number = 60
): ResolvedQwertyMap {
  const codeToMidi = new Map<string, number>();
  const midiToLabel = new Map<number, string>();
  const shiftSemis = octaveShift * 12;

  if (layout === 'scale-jam' && scaleNotesByMidi && scaleNotesByMidi.size > 0) {
    // Collect sorted scale MIDI notes
    const allScaleMidis = Array.from(scaleNotesByMidi.keys()).sort((a, b) => a - b);
    const targetAnchor = Math.max(24, Math.min(96, scaleRootMidiC4 + shiftSemis));
    let anchorIdx = allScaleMidis.findIndex((m) => m >= targetAnchor);
    if (anchorIdx === -1) anchorIdx = Math.max(0, allScaleMidis.length - 10);

    // Middle row A..' starts right at anchorIdx
    SCALE_JAM_MID_KEYS.forEach((k, i) => {
      const m = allScaleMidis[anchorIdx + i];
      if (m !== undefined && m >= 21 && m <= 108) {
        codeToMidi.set(k.code, m);
        midiToLabel.set(m, k.label);
      }
    });

    // Lower row Z..M goes 7 scale steps below anchorIdx
    const lowerStart = Math.max(0, anchorIdx - SCALE_JAM_LOWER_KEYS.length);
    SCALE_JAM_LOWER_KEYS.forEach((k, i) => {
      const idx = lowerStart + i;
      if (idx < anchorIdx) {
        const m = allScaleMidis[idx];
        if (m !== undefined && m >= 21 && m <= 108) {
          codeToMidi.set(k.code, m);
          if (!midiToLabel.has(m)) midiToLabel.set(m, k.label);
        }
      }
    });

    // Upper row Q..P continues above middle row (or 1 octave above anchor)
    const upperAnchor = Math.min(96, targetAnchor + 12);
    let upperIdx = allScaleMidis.findIndex((m) => m >= upperAnchor);
    if (upperIdx === -1) upperIdx = anchorIdx;
    SCALE_JAM_UPPER_KEYS.forEach((k, i) => {
      const m = allScaleMidis[upperIdx + i];
      if (m !== undefined && m >= 21 && m <= 108) {
        codeToMidi.set(k.code, m);
        if (!midiToLabel.has(m)) midiToLabel.set(m, k.label);
      }
    });

    const aMidi = codeToMidi.get('KeyA') ?? targetAnchor;
    return {
      codeToMidi,
      midiToLabel,
      anchorNoteName: Note.fromMidi(aMidi) || 'C4',
    };
  }

  const bindings =
    layout === 'full-3-octave' ? FULL_3_OCTAVE_BASE_BINDINGS : TWO_HAND_BASE_BINDINGS;

  for (const b of bindings) {
    const midi = b.baseMidi + shiftSemis;
    if (midi >= 21 && midi <= 108) {
      codeToMidi.set(b.code, midi);
      // Prefer middle-row A..' labels when octaves overlap on full-3-octave
      if (!midiToLabel.has(midi) || b.code === 'KeyA' || b.code === 'KeyS' || b.code === 'KeyD') {
        midiToLabel.set(midi, b.label);
      }
    }
  }

  const aMidi = codeToMidi.get('KeyA') ?? (60 + shiftSemis);
  return {
    codeToMidi,
    midiToLabel,
    anchorNoteName: Note.fromMidi(aMidi) || 'C4',
  };
}

/**
 * 5 Play-Along Mini Melodies for fun, zero-pressure Follow-the-Lights recreation in C Major (white keys!).
 */
export const PLAY_ALONG_MELODIES: PlayAlongMelody[] = [
  {
    id: 'canon-melody',
    titleVi: 'Canon in C (Giai điệu bất hủ)',
    titleEn: 'Canon in C (Timeless Motif)',
    tagVi: 'Dễ · Phím trắng',
    tagEn: 'Easy · White keys',
    notes: [
      { midi: 76, noteName: 'E5' },
      { midi: 74, noteName: 'D5' },
      { midi: 72, noteName: 'C5' },
      { midi: 71, noteName: 'B4' },
      { midi: 69, noteName: 'A4' },
      { midi: 67, noteName: 'G4' },
      { midi: 69, noteName: 'A4' },
      { midi: 71, noteName: 'B4' },
      { midi: 72, noteName: 'C5' },
    ],
  },
  {
    id: 'river-ballad',
    titleVi: 'River Ballad (Lãng mạn nhẹ nhàng)',
    titleEn: 'River Ballad (Romantic Motif)',
    tagVi: 'Ballad',
    tagEn: 'Ballad',
    notes: [
      { midi: 69, noteName: 'A4' },
      { midi: 67, noteName: 'G4' },
      { midi: 69, noteName: 'A4' },
      { midi: 67, noteName: 'G4' },
      { midi: 69, noteName: 'A4' },
      { midi: 64, noteName: 'E4' },
      { midi: 69, noteName: 'A4' },
      { midi: 62, noteName: 'D4' },
      { midi: 64, noteName: 'E4' },
      { midi: 60, noteName: 'C4' },
    ],
  },
  {
    id: 'ghibli-dream',
    titleVi: 'Ghibli Dream (Mơ màng bay bổng)',
    titleEn: 'Ghibli Dream (Floating Motif)',
    tagVi: 'Anime',
    tagEn: 'Anime',
    notes: [
      { midi: 64, noteName: 'E4' },
      { midi: 67, noteName: 'G4' },
      { midi: 72, noteName: 'C5' },
      { midi: 71, noteName: 'B4' },
      { midi: 69, noteName: 'A4' },
      { midi: 67, noteName: 'G4' },
      { midi: 65, noteName: 'F4' },
      { midi: 64, noteName: 'E4' },
      { midi: 62, noteName: 'D4' },
      { midi: 60, noteName: 'C4' },
    ],
  },
  {
    id: 'happy-birthday',
    titleVi: 'Happy Birthday (Giải trí kinh điển)',
    titleEn: 'Happy Birthday (Classic)',
    tagVi: 'Vui vẻ',
    tagEn: 'Fun',
    notes: [
      { midi: 60, noteName: 'C4' },
      { midi: 60, noteName: 'C4' },
      { midi: 62, noteName: 'D4' },
      { midi: 60, noteName: 'C4' },
      { midi: 65, noteName: 'F4' },
      { midi: 64, noteName: 'E4' },
      { midi: 60, noteName: 'C4' },
      { midi: 60, noteName: 'C4' },
      { midi: 62, noteName: 'D4' },
      { midi: 60, noteName: 'C4' },
      { midi: 67, noteName: 'G4' },
      { midi: 65, noteName: 'F4' },
    ],
  },
  {
    id: 'blues-riff',
    titleVi: 'Blues C Riff (Ngẫu hứng quán bar)',
    titleEn: 'C Blues Riff (Lounge Groove)',
    tagVi: 'Có phím đen',
    tagEn: 'With black keys',
    notes: [
      { midi: 60, noteName: 'C4' },
      { midi: 63, noteName: 'Eb4' },
      { midi: 65, noteName: 'F4' },
      { midi: 66, noteName: 'Gb4' },
      { midi: 67, noteName: 'G4' },
      { midi: 65, noteName: 'F4' },
      { midi: 63, noteName: 'Eb4' },
      { midi: 60, noteName: 'C4' },
    ],
  },
];
