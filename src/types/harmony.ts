export type VibeId = 'pop-ballad' | 'rnb-neosoul' | 'jazz-bossa' | 'cinematic-sad';
export type SpiceLevel = 1 | 2 | 3;
export type GroovePatternId =
  | 'block'
  | 'ballad-arpeggio'
  | 'rnb-pulse'
  | 'bossa-nova'
  | 'dilla-swing'
  | 'gospel-walk'
  | 'cinematic-wave';
export type VoicingTopology =
  | 'ergonomic-split'
  | 'rootless-a'
  | 'rootless-b'
  | 'drop-2'
  | 'quartal';
export type Language = 'vi' | 'en';

export type RuleCategory =
  | 'extension'
  | 'slash-bass'
  | 'secondary-dominant'
  | 'diminished-passing'
  | 'tritone-sub'
  | 'modal-interchange';

export interface CurriculumRule {
  id: string;
  category: RuleCategory;
  titleVi: string;
  titleEn: string;
  sourceBook: string;
  formulaSummary: string;
  whySmoothVi: string;
  whySmoothEn: string;
  fingerTipVi: string;
  fingerTipEn: string;
  emotionTagVi: string;
  emotionTagEn: string;
  exampleInC: {
    before: string;
    after: string;
  };
}

export interface VibeProfile {
  id: VibeId;
  nameVi: string;
  nameEn: string;
  subtitleVi: string;
  subtitleEn: string;
  preferredMajorI: string;
  preferredMajorIV: string;
  preferredMinorII: string;
  preferredMinorIII: string;
  preferredMinorVI: string;
  preferredDomV: string;
  defaultGroove: GroovePatternId;
}

export interface NoteInfo {
  noteName: string;
  pitchClass: string;
  midi: number;
  hand: 'left' | 'right';
  role: 'root' | 'fifth' | 'seventh' | 'third' | 'extension' | 'guide';
}

export interface VoiceLeadingDiff {
  keptNotes: string[];
  movedNotes: Array<{
    fromNote: string;
    toNote: string;
    semitones: number;
  }>;
  smoothnessScore: number;
}

export interface VoicedChord {
  id: string;
  symbol: string;
  originalSymbol?: string;
  romanDegree: string;
  functionRole: 'primary' | 'passing-bridge' | 'modal-borrow';
  leftHand: NoteInfo[];
  /** Optional grouped left-hand roll steps (e.g. [[C1,C2], [C2], [G2], [C3]]) for Octave Bass Anchor + Roll */
  leftHandRollGroups?: number[][];
  rightHand: NoteInfo[];
  voiceLeading: VoiceLeadingDiff;
  explanation: {
    ruleId: string;
    title: string;
    titleEn: string;
    whySmooth: string;
    whySmoothEn: string;
    fingerTip: string;
    fingerTipEn: string;
    emotionTag: string;
    emotionTagEn: string;
  };
  beats: number;
}

export interface BridgeCandidate {
  id: string;
  symbol: string;
  romanDegree: string;
  techniqueName: string;
  techniqueNameEn: string;
  whySmooth: string;
  whySmoothEn: string;
  ruleId: string;
  previewChord: VoicedChord;
}

export interface PresetProgression {
  id: string;
  nameVi: string;
  nameEn: string;
  degreeInput: string;
  defaultKey: string;
  defaultVibe: VibeId;
  descriptionVi: string;
  descriptionEn: string;
}

export interface ParsedChordItem {
  symbol: string;
  root: string;
  quality: string;
  bass?: string;
  degreeNumber: number; // 1..7 (hoặc 0 nếu chromatic)
  romanDegree: string;
}

export type LeftHandSpreadStyle =
  | 'power-1-5'
  | 'octave-1-5-8'
  | 'octave-bass-roll'
  | 'ballad-1-5-8-9-10'
  | 'open-1-5-10'
  | 'octave-1-8';

export type RightHandFullness = 'standard' | 'octave-double' | 'high-sparkle';

export interface LeftHandSpreadProfile {
  id: LeftHandSpreadStyle;
  shortLabel: string;
  titleVi: string;
  titleEn: string;
  levelTagVi: string;
  levelTagEn: string;
  tipVi: string;
  tipEn: string;
  fingeringPattern: number[];
}

export interface SpreadSuggestionItem {
  style: LeftHandSpreadStyle;
  profile: LeftHandSpreadProfile;
  lhNotes: NoteInfo[];
  rhNotes: NoteInfo[];
  lhFingering: number[];
  /** Grouped display tokens for LH roll (e.g. ["[C1+C2]", "C2", "G2", "C3"]) */
  lhRollDisplaySteps: Array<{
    midis: number[];
    label: string;
    fingerLabel: string;
  }>;
  rollSteps: Array<{
    midis: number[];
    noteName: string;
    hand: 'left' | 'right';
    delaySec: number;
    durationSec: number;
  }>;
}

export interface ProgressionState {
  keyRoot: string;
  keyMode: 'major' | 'minor';
  rawInput: string;
  vibe: VibeId;
  spiceLevel: SpiceLevel;
  voicingTopology?: VoicingTopology;
  leftHandSpread?: LeftHandSpreadStyle;
  rightHandFullness?: RightHandFullness;
  originalChords: VoicedChord[];
  reharmonizedChords: VoicedChord[];
  scaleNotes: string[];
}

export type FocusProfileId =
  | 'deep-coding'
  | 'analytical-felt'
  | 'chillsynth-sprint'
  | 'alpha-reset';

export interface FocusSoundscapeProfile {
  id: FocusProfileId;
  nameVi: string;
  nameEn: string;
  targetBpm: number;
  descriptionVi: string;
  descriptionEn: string;
  noiseType: 'vinyl' | 'brown' | 'rain' | 'drone';
  hasAlphaWave: boolean;
}

export interface ProgressionOption {
  id: string;
  titleVi: string;
  titleEn: string;
  badgeVi: string;
  badgeEn: string;
  vibe: VibeId;
  spiceLevel: SpiceLevel;
  formula: string;
  chordsSummary: string;
  smoothnessScore: number;
  rationaleVi: string;
  rationaleEn: string;
  emotionTagVi: string;
  emotionTagEn: string;
  progressionState: ProgressionState;
}

export type CadenceCategory =
  | 'target-251'
  | 'tritone-sub'
  | 'backdoor'
  | 'diminished'
  | 'turnaround'
  | 'ballad';

export interface CadenceOption {
  id: string;
  titleVi: string;
  titleEn: string;
  badgeVi: string;
  badgeEn: string;
  category: CadenceCategory;
  insertedFormula: string;
  resultingFormula: string;
  targetChordSymbol: string;
  rationaleVi: string;
  rationaleEn: string;
  actionType: 'insert-before' | 'replace-target' | 'append' | 'replace-all';
  previewChords: VoicedChord[];
}

export interface HoverPreviewState {
  chord: VoicedChord | null;
  multiChords?: VoicedChord[];
  source: 'hover' | 'audition' | null;
  label?: string;
  targetIndex?: number;
}

export type NavTabId = 'studio' | 'play' | 'practice' | 'curriculum' | 'focus' | 'presets' | 'midi';

export type PlayKeyboardLayout = 'two-hand-chords' | 'scale-jam' | 'full-3-octave';

export interface RecordedNoteEvent {
  midi: number;
  timeSec: number;
  durationSec: number;
}

export interface PlayAlongMelody {
  id: string;
  titleVi: string;
  titleEn: string;
  tagVi: string;
  tagEn: string;
  notes: Array<{
    midi: number;
    noteName: string;
  }>;
}

export interface SavedSongBookmark {
  id: string;
  title: string;
  rawInput: string;
  keyRoot: string;
  vibe: VibeId;
  bpm: number;
  createdAt: number;
}

export type ScaleMoodId =
  | 'major-pentatonic'
  | 'minor-pentatonic'
  | 'blues'
  | 'major'
  | 'dorian'
  | 'lydian'
  | 'mixolydian'
  | 'hirajoshi'
  | 'harmonic-minor';

export type ScaleNoteRole = 'root' | 'chord-tone' | 'safe' | 'spice';

export interface ScaleProfile {
  id: ScaleMoodId;
  tonalName: string;
  moodTitleVi: string;
  moodTitleEn: string;
  academicName: string;
  tagVi: string;
  tagEn: string;
  tipVi: string;
  tipEn: string;
  /** 0-based scale degree index of the signature "spice / color" note, if any */
  spiceDegreeIndex: number | null;
  /** Right-hand 1-octave ascending fingering (length = scale length + 1 for top octave) */
  fingerPattern: number[];
  /** Indices in the 1-octave ascending run where thumb crosses under (Thumb-Under) */
  thumbUnderIndices: number[];
}

export interface ScaleNoteInfo {
  midi: number;
  noteName: string;
  pitchClass: string;
  degreeIndex: number; // 0..N-1
  role: ScaleNoteRole;
}

export interface ScaleRunnerStep {
  midi: number;
  noteName: string;
  pitchClass: string;
  finger: number;
  isThumbUnder: boolean;
  role: ScaleNoteRole;
  delaySec: number;
  durationSec: number;
}

export interface ScaleLickPattern {
  id: string;
  titleVi: string;
  titleEn: string;
  tagVi: string;
  tagEn: string;
  steps: Array<{
    midi: number;
    noteName: string;
    delaySec: number;
    durationSec: number;
    role: ScaleNoteRole;
  }>;
}

export interface ComputedScaleState {
  profile: ScaleProfile;
  rootNote: string;
  pitchClasses: string[];
  notesByMidi: Map<number, ScaleNoteInfo>;
  /** 10 consecutive scale MIDI notes starting near C4 for Smart QWERTY Scale Lock */
  qwertyLockMidis: number[];
  /** 1-octave ascending + descending steps with fingering for Scale Runner */
  runnerSteps: ScaleRunnerStep[];
  /** 4 playable musical fills/licks generated dynamically in this root & scale */
  licks: ScaleLickPattern[];
}
