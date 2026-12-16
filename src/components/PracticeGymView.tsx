import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { Key, Note } from '@tonaljs/tonal';
import { Language, VoicedChord } from '../types/harmony';
import { pianoAudioEngine } from '../audio/pianoAudioEngine';
import { voiceSingleChord } from '../engine/voiceLeadingSolver';
import { midiToNoteName, isFlatKeyName } from '../core/audioChordAnalyzer';
import {
  Target,
  Ear,
  Volume2,
  CheckCircle2,
  XCircle,
  Trophy,
  Flame,
  ArrowRight,
  Keyboard,
  Music,
  RotateCcw,
  Sparkles,
  Turtle,
} from 'lucide-react';

interface PracticeGymViewProps {
  chords: VoicedChord[];
  keyRoot: string;
  lang?: Language;
  liveMidis?: number[];
}

type GymSubTab = 'wait-for-note' | 'note-dictation' | 'ear-training';
type DictationLevel = 'single-note' | 'melody-phrase';

interface ChordColorSpec {
  id: string;
  suffix: string;
  titleVi: string;
  titleEn: string;
  colorVi: string;
  colorEn: string;
}

const CHORD_COLOR_POOL: ChordColorSpec[] = [
  {
    id: 'maj9',
    suffix: 'maj9',
    titleVi: 'Hợp Âm Trưởng 9 (Maj9)',
    titleEn: 'Major 9th Chord (Maj9)',
    colorVi: 'Mơ màng, lãng mạn, ấm áp phong cách Ballad / Lo-Fi',
    colorEn: 'Dreamy, lush, modern romantic acoustic warmth',
  },
  {
    id: 'm11',
    suffix: 'm11',
    titleVi: 'Hợp Âm Thứ 11 (m11)',
    titleEn: 'Minor 11th (m11)',
    colorVi: 'Sâu lắng, mở rộng, không gian Neo-Soul Chill',
    colorEn: 'Deep open modal quartal space and calm melancholy',
  },
  {
    id: 'dom13',
    suffix: '13',
    titleVi: 'Hợp Âm Dominant 13 (V13)',
    titleEn: 'Dominant 13th (V13)',
    colorVi: 'Sang trọng, rực rỡ, tinh tế phong cách Jazz / Bossa',
    colorEn: 'Sophisticated, sparkling, rich dominant extension',
  },
  {
    id: '7#11',
    suffix: '7#11',
    titleVi: 'Lydian Dominant / Tritone Sub (7#11)',
    titleEn: 'Lydian Dominant (7#11)',
    colorVi: 'Sắc sảo, ảo diệu, màu phim điện ảnh hiện đại',
    colorEn: 'Sharp, iridescent, exotic modern cinematic mystery',
  },
  {
    id: '7b9',
    suffix: '7b9',
    titleVi: 'Dominant 7b9 (Căng Thẳng Hút Về Chủ)',
    titleEn: 'Dominant 7b9 (Tense Pull)',
    colorVi: 'Gắt gỏng, giàu kịch tính, dẫn mạnh về hợp âm Thứ',
    colorEn: 'Tense, biting harmonic pull resolving to minor',
  },
  {
    id: 'dim7',
    suffix: 'dim7',
    titleVi: 'Hợp Âm Giảm 7 (dim7)',
    titleEn: 'Diminished 7th (dim7)',
    colorVi: 'Bí ẩn, hồi hộp, cầu nối nửa cung đầy cảm xúc',
    colorEn: 'Suspenseful, symmetrical film noir passing color',
  },
  {
    id: 'm7b5',
    suffix: 'm7b5',
    titleVi: 'Hợp Âm Nửa Giảm (Half-Diminished m7b5)',
    titleEn: 'Half-Diminished (m7b5)',
    colorVi: 'U sầu, mong manh, điểm khởi đầu vòng 2-5-1 Thứ',
    colorEn: 'Fragile, bittersweet longing starting minor 2-5-1',
  },
  {
    id: '9sus4',
    suffix: '9sus4',
    titleVi: 'Hợp Âm Treo 9sus4 (V9sus4)',
    titleEn: 'Suspended 9sus4',
    colorVi: 'Bay bổng, lơ lửng, thanh thoát phong cách Pop Ballad',
    colorEn: 'Floating, open, yearning modern ballad suspension',
  },
];

const QUIZ_ROOTS = ['C', 'D', 'Eb', 'F', 'G', 'Ab', 'Bb'];
const BLACK_OFFSETS = new Set([1, 3, 6, 8, 10]);

function buildDynamicQuizQuestion(roundIndex: number) {
  const targetSpec = CHORD_COLOR_POOL[roundIndex % CHORD_COLOR_POOL.length];
  const root = QUIZ_ROOTS[(roundIndex * 3) % QUIZ_ROOTS.length];
  const symbol = `${root}${targetSpec.suffix}`;

  // Pick 3 deterministic distinct distractors
  const others = CHORD_COLOR_POOL.filter((c) => c.id !== targetSpec.id);
  const distractors = [
    others[roundIndex % others.length],
    others[(roundIndex + 2) % others.length],
    others[(roundIndex + 4) % others.length],
  ];

  // Rotate answer position deterministically so answer isn't always first
  const options = [
    { ...targetSpec, isCorrect: true },
    ...distractors.map((d) => ({ ...d, isCorrect: false })),
  ];
  const shift = roundIndex % 4;
  const rotated = [...options.slice(shift), ...options.slice(0, shift)];

  return { symbol, root, targetSpec, options: rotated };
}

function generateDictationTarget(
  keyRoot: string,
  level: DictationLevel,
  round: number,
  includeChromatic: boolean
): number[] {
  const cleanKey = keyRoot.replace('m', '');
  const isMinor = keyRoot.endsWith('m');
  const scaleNames = isMinor
    ? [...Key.minorKey(cleanKey).natural.scale]
    : [...Key.majorKey(cleanKey).scale];

  const poolMidis: number[] = includeChromatic
    ? Array.from({ length: 13 }, (_, i) => 60 + i) // C4..C5 chromatic
    : scaleNames
        .map((pc) => {
          const m = Note.midi(`${pc}4`);
          if (m === null) return 60;
          return m < 60 ? m + 12 : m > 72 ? m - 12 : m;
        })
        .sort((a, b) => a - b);

  const safePool = poolMidis.length >= 5 ? poolMidis : [60, 62, 64, 65, 67, 69, 71, 72];

  if (level === 'single-note') {
    const idx = (round * 5 + 2) % safePool.length;
    return [safePool[idx]];
  }

  // 3-note or 4-note musical melody phrase
  const phraseLen = round % 2 === 0 ? 3 : 4;
  const notes: number[] = [];
  let cursor = (round * 2) % safePool.length;
  for (let i = 0; i < phraseLen; i++) {
    notes.push(safePool[cursor]);
    const step = ((round + i * 3) % 3) - 1; // -1, 0, or +1 scale step for singable contour
    cursor = Math.max(0, Math.min(safePool.length - 1, cursor + (step === 0 ? 1 : step)));
  }
  return notes;
}

export const PracticeGymView: React.FC<PracticeGymViewProps> = ({
  chords,
  keyRoot,
  lang = 'vi',
  liveMidis = [],
}) => {
  const [activeTab, setActiveTab] = useState<GymSubTab>('wait-for-note');
  const preferFlat = isFlatKeyName(keyRoot);

  // =========================================================================
  // MODE 1: LIVE WAIT-FOR-NOTE PRACTICE (QWERTY + MIDI + ON-SCREEN PIANO)
  // =========================================================================
  const [practiceChordIndex, setPracticeChordIndex] = useState<number>(0);
  const [completedRounds, setCompletedRounds] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [hitPitchClasses, setHitPitchClasses] = useState<Set<number>>(new Set());

  const safeChords = chords.length > 0 ? chords : [];
  const currentPracticeChord = safeChords[practiceChordIndex % Math.max(1, safeChords.length)] || null;

  const targetChordPitchClasses = useMemo(() => {
    if (!currentPracticeChord) return new Set<number>();
    const all = [...currentPracticeChord.leftHand, ...currentPracticeChord.rightHand];
    return new Set(all.map((n) => ((n.midi % 12) + 12) % 12));
  }, [currentPracticeChord]);

  const advanceWaitForNoteChord = useCallback(() => {
    if (!currentPracticeChord) return;
    pianoAudioEngine.playVoicedChord(currentPracticeChord, 'block');
    setStreak((prev) => prev + 1);
    setFeedback(
      lang === 'vi'
        ? '🎉 Chính xác tuyệt đối! Chuyển mượt sang hợp âm tiếp theo...'
        : '🎉 Perfect hit! Advancing to next chord...'
    );

    setTimeout(() => {
      setFeedback(null);
      setHitPitchClasses(new Set());
      setPracticeChordIndex((prev) => {
        if (prev + 1 >= safeChords.length) {
          setCompletedRounds((r) => r + 1);
          return 0;
        }
        return prev + 1;
      });
    }, 750);
  }, [currentPracticeChord, safeChords.length, lang]);

  // Listen to REAL QWERTY & USB MIDI key presses in Wait-for-Note mode!
  useEffect(() => {
    if (activeTab !== 'wait-for-note' || !currentPracticeChord || feedback || liveMidis.length === 0) {
      return;
    }

    setHitPitchClasses((prev) => {
      const next = new Set(prev);
      let changed = false;
      for (const m of liveMidis) {
        const pc = ((m % 12) + 12) % 12;
        if (targetChordPitchClasses.has(pc) && !next.has(pc)) {
          next.add(pc);
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [liveMidis, activeTab, currentPracticeChord, targetChordPitchClasses, feedback]);

  // Check if all target pitch classes of the chord have been hit!
  useEffect(() => {
    if (
      activeTab === 'wait-for-note' &&
      !feedback &&
      targetChordPitchClasses.size > 0 &&
      hitPitchClasses.size >= Math.min(targetChordPitchClasses.size, 3)
    ) {
      let matchedCount = 0;
      targetChordPitchClasses.forEach((pc) => {
        if (hitPitchClasses.has(pc)) matchedCount += 1;
      });
      if (matchedCount >= targetChordPitchClasses.size) {
        advanceWaitForNoteChord();
      }
    }
  }, [hitPitchClasses, targetChordPitchClasses, activeTab, feedback, advanceWaitForNoteChord]);

  const handlePracticeMiniKeyClick = (midi: number) => {
    const noteName = midiToNoteName(midi, preferFlat);
    pianoAudioEngine.playNote(noteName, '4n');
    const pc = ((midi % 12) + 12) % 12;
    if (targetChordPitchClasses.has(pc)) {
      setHitPitchClasses((prev) => {
        const next = new Set(prev);
        next.add(pc);
        return next;
      });
    }
  };

  const handleAuditionCurrent = () => {
    if (currentPracticeChord) {
      pianoAudioEngine.playVoicedChord(currentPracticeChord, 'ballad-arpeggio');
    }
  };

  // =========================================================================
  // MODE 2: NOTE & MELODY EAR DICTATION TRAINER ("LUYỆN NGHE CHÉP NỐT")
  // =========================================================================
  const [dictationLevel, setDictationLevel] = useState<DictationLevel>('single-note');
  const [includeChromatic, setIncludeChromatic] = useState<boolean>(false);
  const [dictationRound, setDictationRound] = useState<number>(0);
  const [dictationGuesses, setDictationGuesses] = useState<number[]>([]);
  const [dictationScore, setDictationScore] = useState<number>(0);
  const [dictationStreak, setDictationStreak] = useState<number>(0);
  const [dictationStatus, setDictationStatus] = useState<'playing' | 'correct' | 'wrong'>('playing');

  const targetDictationMidis = useMemo(
    () => generateDictationTarget(keyRoot, dictationLevel, dictationRound, includeChromatic),
    [keyRoot, dictationLevel, dictationRound, includeChromatic]
  );

  const playDictationPrompt = useCallback(
    (speedMultiplier = 1.0) => {
      // 1. Play quick tonic grounding reference chord
      const tonicRoot = keyRoot.replace('m', '');
      const refChord = voiceSingleChord(keyRoot, tonicRoot);
      const fakeTonic: VoicedChord = {
        id: 'ref-tonic',
        symbol: keyRoot,
        romanDegree: 'I',
        functionRole: 'primary',
        leftHand: refChord.leftHand,
        rightHand: refChord.rightHand,
        voiceLeading: refChord.voiceLeading,
        explanation: {
          ruleId: 'ref',
          title: '',
          titleEn: '',
          whySmooth: '',
          whySmoothEn: '',
          fingerTip: '',
          fingerTipEn: '',
          emotionTag: '',
          emotionTagEn: '',
        },
        beats: 2,
      };
      pianoAudioEngine.playVoicedChord(fakeTonic, 'block');

      // 2. After 650ms, play mystery note(s) at normal (1.0x) or slow (0.6x) tempo
      const stepMs = Math.round(480 / speedMultiplier);
      targetDictationMidis.forEach((m, idx) => {
        setTimeout(() => {
          pianoAudioEngine.playNote(midiToNoteName(m, preferFlat), '4n');
        }, 680 + idx * stepMs);
      });
    },
    [keyRoot, targetDictationMidis, preferFlat]
  );

  const handleDictationKeyGuess = (midi: number) => {
    pianoAudioEngine.playNote(midiToNoteName(midi, preferFlat), '4n');
    if (dictationStatus !== 'playing') return;

    const nextGuesses = [...dictationGuesses, midi];
    setDictationGuesses(nextGuesses);

    if (nextGuesses.length >= targetDictationMidis.length) {
      const isExact = targetDictationMidis.every((targetM, idx) => targetM === nextGuesses[idx]);
      if (isExact) {
        setDictationStatus('correct');
        setDictationScore((s) => s + (dictationLevel === 'melody-phrase' ? 20 : 10));
        setDictationStreak((st) => st + 1);
      } else {
        setDictationStatus('wrong');
        setDictationStreak(0);
      }
    }
  };

  const handleNextDictationRound = () => {
    setDictationGuesses([]);
    setDictationStatus('playing');
    setDictationRound((r) => r + 1);
  };

  // =========================================================================
  // MODE 3: DYNAMIC INFINITE CHORD COLOR EAR TRAINING QUIZ
  // =========================================================================
  const [quizIndex, setQuizIndex] = useState<number>(0);
  const [quizScore, setQuizScore] = useState<number>(0);
  const [quizStreak, setQuizStreak] = useState<number>(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [isAnswerRevealed, setIsAnswerRevealed] = useState<boolean>(false);

  const currentQuiz = useMemo(() => buildDynamicQuizQuestion(quizIndex), [quizIndex]);

  const playChordSymbolPreview = useCallback((symbol: string, root: string) => {
    const voiced = voiceSingleChord(symbol, root);
    const fakeChord: VoicedChord = {
      id: `quiz-${symbol}`,
      symbol,
      romanDegree: '',
      functionRole: 'primary',
      leftHand: voiced.leftHand,
      rightHand: voiced.rightHand,
      voiceLeading: voiced.voiceLeading,
      explanation: {
        ruleId: 'quiz',
        title: symbol,
        titleEn: symbol,
        whySmooth: '',
        whySmoothEn: '',
        fingerTip: '',
        fingerTipEn: '',
        emotionTag: '',
        emotionTagEn: '',
      },
      beats: 4,
    };
    pianoAudioEngine.playVoicedChord(fakeChord, 'ballad-arpeggio');
  }, []);

  const playQuizAudio = useCallback(() => {
    playChordSymbolPreview(currentQuiz.symbol, currentQuiz.root);
  }, [currentQuiz, playChordSymbolPreview]);

  const handleSelectAnswer = (id: string, isCorrect: boolean) => {
    if (isAnswerRevealed) return;
    setSelectedAnswer(id);
    setIsAnswerRevealed(true);

    if (isCorrect) {
      setQuizScore((prev) => prev + 10);
      setQuizStreak((prev) => prev + 1);
    } else {
      setQuizStreak(0);
    }
  };

  const handleNextQuiz = () => {
    setSelectedAnswer(null);
    setIsAnswerRevealed(false);
    setQuizIndex((prev) => prev + 1);
  };

  // Helper: Render compact realistic 1-octave or 2-octave interactive keyboard (with 3D Black Keys!)
  const renderInteractiveKeyboard = (
    startMidi: number,
    endMidi: number,
    onKeyPress: (midi: number) => void,
    highlightTargetPcs?: Set<number>,
    highlightHitPcs?: Set<number>,
    revealedMidis?: number[]
  ) => {
    const whites: number[] = [];
    const blacks: Array<{ midi: number; leftWhiteIdx: number }> = [];
    for (let m = startMidi; m <= endMidi; m++) {
      if (!BLACK_OFFSETS.has(m % 12)) {
        whites.push(m);
      } else {
        blacks.push({ midi: m, leftWhiteIdx: whites.length - 1 });
      }
    }
    const wPct = 100 / whites.length;
    const bPct = wPct * 0.65;
    const revealedSet = new Set(revealedMidis || []);
    const liveSet = new Set(liveMidis);

    return (
      <div className="overflow-x-auto pb-1 select-none">
        <div className="relative h-32 flex min-w-[420px] w-full">
          {whites.map((midi) => {
            const label = midiToNoteName(midi, preferFlat);
            const pc = midi % 12;
            const isHit = highlightHitPcs?.has(pc);
            const isTarget = highlightTargetPcs?.has(pc);
            const isRevealed = revealedSet.has(midi);
            const isLive = liveSet.has(midi);

            let cls = 'bg-[#F8FAFC] hover:bg-slate-200 text-slate-800';
            if (isHit || isRevealed) cls = 'bg-emerald-400 text-black font-extrabold shadow-[0_0_12px_#34D399]';
            else if (isLive) cls = 'bg-cyan-400 text-black font-extrabold';
            else if (isTarget) cls = 'bg-amber-300 text-black font-extrabold shadow-[0_0_10px_#F59E0B]';

            return (
              <button
                key={midi}
                type="button"
                onClick={() => onKeyPress(midi)}
                className={`flex-1 h-full rounded-b-lg border border-slate-400/60 flex flex-col items-center justify-end pb-1.5 text-[10px] font-mono transition z-10 ${cls}`}
              >
                <span>{label}</span>
              </button>
            );
          })}

          {blacks.map(({ midi, leftWhiteIdx }) => {
            const label = midiToNoteName(midi, preferFlat);
            const pc = midi % 12;
            const isHit = highlightHitPcs?.has(pc);
            const isTarget = highlightTargetPcs?.has(pc);
            const isRevealed = revealedSet.has(midi);
            const isLive = liveSet.has(midi);
            const left = (leftWhiteIdx + 1) * wPct - bPct / 2;

            let cls =
              'bg-gradient-to-b from-[#252A40] to-[#0A0C14] hover:from-[#363E5E] text-slate-300 border border-white/20 shadow-md';
            if (isHit || isRevealed) cls = 'bg-emerald-400 text-black font-extrabold border-white shadow-[0_0_12px_#34D399]';
            else if (isLive) cls = 'bg-cyan-400 text-black font-extrabold border-white';
            else if (isTarget) cls = 'bg-amber-400 text-black font-extrabold border-amber-100 shadow-[0_0_10px_#F59E0B]';

            return (
              <button
                key={midi}
                type="button"
                onClick={() => onKeyPress(midi)}
                style={{ left: `${left}%`, width: `${bPct}%` }}
                className={`absolute top-0 h-[62%] z-20 rounded-b-md flex flex-col items-center justify-end pb-1 text-[9px] font-mono transition ${cls}`}
              >
                <span className="tracking-tighter leading-none">{label}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header with 3-Mode Navigation Pills */}
      <div className="p-4 md:p-6 rounded-3xl bg-[#FFFFFF]/90 dark:bg-[#1C203B]/80 backdrop-blur-xl border border-[#E5DFD7] dark:border-white/12 shadow-sm flex flex-wrap items-center justify-between gap-4 transition-colors">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FEF3C7] dark:bg-[#F59E0B]/15 border border-[#FDE68A] dark:border-[#F59E0B]/30 flex items-center justify-center text-[#D97706] dark:text-[#F59E0B] glow-amber">
            <Target className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg md:text-xl font-extrabold text-[#1C1917] dark:text-[#F8FAFC] tracking-tight">
              {lang === 'vi' ? 'Phòng Luyện Phím & Cảm Âm Thực Chiến (Gym 2.0)' : 'Interactive Practice Gym & Ear Studio'}
            </h2>
            <p className="text-xs text-[#78716C] dark:text-[#CBD5E1]">
              {lang === 'vi'
                ? 'Tập bấm hợp âm chờ nốt thật (QWERTY / MIDI), luyện tai nghe chép nốt & cảm âm màu hòa thanh không giới hạn'
                : 'Live QWERTY/MIDI Wait-for-Note practice, melodic note dictation, and infinite chord color ear training'}
            </p>
          </div>
        </div>

        {/* 3 Sub-tab Pills */}
        <div className="flex flex-wrap items-center bg-[#FAF8F5] dark:bg-[#15192C] p-1 rounded-xl border border-[#E5DFD7] dark:border-white/10 text-xs font-semibold gap-1">
          <button
            onClick={() => setActiveTab('wait-for-note')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition ${
              activeTab === 'wait-for-note'
                ? 'bg-[#FFFFFF] dark:bg-[#232946] text-[#D97706] dark:text-[#F59E0B] font-bold shadow-xs border border-transparent dark:border-white/15'
                : 'text-[#78716C] dark:text-[#CBD5E1] hover:text-[#1C1917] dark:hover:text-[#F8FAFC]'
            }`}
          >
            <Keyboard className="w-3.5 h-3.5" />
            <span>{lang === 'vi' ? 'Luyện Phím Chờ Nốt' : 'Wait-for-Note'}</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('note-dictation');
              playDictationPrompt(1.0);
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition ${
              activeTab === 'note-dictation'
                ? 'bg-[#FFFFFF] dark:bg-[#232946] text-[#059669] dark:text-[#34D399] font-bold shadow-xs border border-transparent dark:border-white/15'
                : 'text-[#78716C] dark:text-[#CBD5E1] hover:text-[#1C1917] dark:hover:text-[#F8FAFC]'
            }`}
          >
            <Music className="w-3.5 h-3.5" />
            <span>{lang === 'vi' ? 'Luyện Nghe Chép Nốt' : 'Note & Melody Dictation'}</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('ear-training');
              playQuizAudio();
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition ${
              activeTab === 'ear-training'
                ? 'bg-[#FFFFFF] dark:bg-[#232946] text-[#2563EB] dark:text-[#38BDF8] font-bold shadow-xs border border-transparent dark:border-white/15'
                : 'text-[#78716C] dark:text-[#CBD5E1] hover:text-[#1C1917] dark:hover:text-[#F8FAFC]'
            }`}
          >
            <Ear className="w-3.5 h-3.5" />
            <span>{lang === 'vi' ? 'Cảm Âm Màu Sắc' : 'Chord Color Quiz'}</span>
          </button>
        </div>
      </div>

      {/* ================================================================= */}
      {/* MODE 1: LIVE WAIT FOR NOTE (CONNECTED TO REAL QWERTY / MIDI)      */}
      {/* ================================================================= */}
      {activeTab === 'wait-for-note' && (
        <div className="space-y-4">
          <div className="p-5 md:p-6 rounded-3xl bg-[#FFFFFF]/90 dark:bg-[#1C203B]/80 backdrop-blur-xl border border-[#E5DFD7] dark:border-white/12 shadow-sm space-y-5 transition-colors">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F5F1EB] dark:border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold text-[#78716C] dark:text-[#CBD5E1] uppercase tracking-wider">
                  {lang === 'vi' ? 'Luyện Phím Theo Hợp Âm:' : 'Follow Chord Target:'}
                </span>
                <span className="text-xl md:text-2xl font-extrabold text-[#D97706] dark:text-[#F59E0B]">
                  {currentPracticeChord?.symbol || 'Dm9'}
                </span>
                <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-[#FAF8F5] dark:bg-[#15192C] text-[#2563EB] dark:text-[#38BDF8] border border-[#E5DFD7] dark:border-white/10">
                  {currentPracticeChord?.romanDegree || 'ii9'}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#FEF3C7] dark:bg-[#F59E0B]/20 border border-[#FDE68A] dark:border-[#F59E0B]/40 text-xs font-bold text-[#B45309] dark:text-[#FBBF24]">
                  <Flame className="w-4 h-4 text-[#D97706] dark:text-[#F59E0B]" />
                  <span>Streak: {streak}</span>
                </div>
                <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#EFF6FF] dark:bg-[#3B82F6]/20 border border-[#BFDBFE] dark:border-[#3B82F6]/40 text-xs font-bold text-[#1D4ED8] dark:text-[#93C5FD]">
                  <Trophy className="w-4 h-4 text-[#2563EB] dark:text-[#38BDF8]" />
                  <span>Rounds: {completedRounds}</span>
                </div>
              </div>
            </div>

            {currentPracticeChord && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-[#EFF6FF] dark:bg-[#15192C]/90 border border-[#BFDBFE] dark:border-blue-500/30 space-y-2">
                  <span className="text-xs font-bold text-[#1D4ED8] dark:text-blue-400 uppercase tracking-wider flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                    {lang === 'vi' ? 'Tay trái (Bass):' : 'Left Hand (Bass):'}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {currentPracticeChord.leftHand.map((n, idx) => {
                      const isHit = hitPitchClasses.has(((n.midi % 12) + 12) % 12);
                      return (
                        <span
                          key={idx}
                          className={`px-3 py-1.5 rounded-xl font-mono font-bold text-sm border transition flex items-center gap-1.5 ${
                            isHit
                              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400'
                              : 'bg-white dark:bg-[#1C203B] text-[#1D4ED8] dark:text-blue-300 border-[#BFDBFE] dark:border-white/10'
                          }`}
                        >
                          {isHit && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                          {n.noteName} ({n.role})
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-[#FEF3C7] dark:bg-[#15192C]/90 border border-[#FDE68A] dark:border-amber-500/30 space-y-2">
                  <span className="text-xs font-bold text-[#B45309] dark:text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                    {lang === 'vi' ? 'Tay phải (Thế bấm):' : 'Right Hand (Voicing):'}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {currentPracticeChord.rightHand.map((n, idx) => {
                      const isHit = hitPitchClasses.has(((n.midi % 12) + 12) % 12);
                      return (
                        <span
                          key={idx}
                          className={`px-3 py-1.5 rounded-xl font-mono font-bold text-sm border transition flex items-center gap-1.5 ${
                            isHit
                              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400'
                              : 'bg-white dark:bg-[#1C203B] text-[#92400E] dark:text-amber-200 border-[#FDE68A] dark:border-white/10'
                          }`}
                        >
                          {isHit && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                          {n.noteName} ({n.role})
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Live Interactive Practice Keyboard */}
            <div className="p-4 rounded-2xl bg-[#ECEAE4] dark:bg-[#0C0E1A] border border-[#E5DFD7] dark:border-white/12 space-y-2">
              <div className="flex items-center justify-between text-xs text-[#44403C] dark:text-[#CBD5E1]">
                <span className="font-bold flex items-center gap-1.5">
                  <Keyboard className="w-3.5 h-3.5 text-[#F59E0B]" />
                  {lang === 'vi'
                    ? 'Bấm đúng các phím màu Vàng trên đàn MIDI, bàn phím máy tính (A-S-D-F-G-H-J-K) hoặc click trực tiếp bên dưới:'
                    : 'Press the highlighted Amber notes via MIDI, QWERTY keyboard, or click keys below:'}
                </span>
                <span className="font-mono text-emerald-400 font-bold">
                  {hitPitchClasses.size} / {targetChordPitchClasses.size} nốt
                </span>
              </div>
              {renderInteractiveKeyboard(48, 72, handlePracticeMiniKeyClick, targetChordPitchClasses, hitPitchClasses)}
            </div>

            {feedback && (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300 text-sm font-bold flex items-center gap-2 animate-bounce">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <span>{feedback}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                onClick={handleAuditionCurrent}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAF8F5] dark:bg-[#15192C] text-[#1C1917] dark:text-[#F8FAFC] border border-[#E5DFD7] dark:border-white/10 text-xs font-bold hover:bg-[#EDE8E1] dark:hover:bg-[#232946] transition shadow-xs"
              >
                <Volume2 className="w-4 h-4 text-[#D97706] dark:text-[#F59E0B]" />
                <span>{lang === 'vi' ? 'Nghe Mẫu Hợp Âm Này' : 'Listen to Target Voicing'}</span>
              </button>

              <button
                onClick={advanceWaitForNoteChord}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#F59E0B] to-[#D97706] text-black font-extrabold text-sm shadow-md hover:from-[#FBBF24] hover:to-[#F59E0B] transition"
              >
                <span>{lang === 'vi' ? 'Đã Bấm Xong (Tiếp Theo →)' : 'Hit Notes (Next Chord →)'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODE 2: NOTE & MELODY EAR DICTATION TRAINER                       */}
      {/* ================================================================= */}
      {activeTab === 'note-dictation' && (
        <div className="p-5 md:p-6 rounded-3xl bg-[#FFFFFF]/90 dark:bg-[#1C203B]/80 backdrop-blur-xl border border-[#E5DFD7] dark:border-white/12 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F5F1EB] dark:border-white/10 pb-4">
            <div>
              <h3 className="text-base md:text-lg font-extrabold text-[#1C1917] dark:text-[#F8FAFC] flex items-center gap-2">
                <Music className="w-4 h-4 text-[#34D399]" />
                <span>
                  {lang === 'vi'
                    ? 'Luyện Tai Nghe Bắt Nốt & Chép Câu Giai Điệu (Audio Ear Dictation)'
                    : 'Single-Note & Melody Phrase Ear Dictation'}
                </span>
              </h3>
              <p className="text-xs text-[#78716C] dark:text-[#CBD5E1]">
                {lang === 'vi'
                  ? `Đang luyện trong giọng Tone ${keyRoot}: Nghe hợp âm chủ lấy tông → Nghe nốt bí ẩn → Bấm lại đúng phím đàn!`
                  : `Training in Key ${keyRoot}: Hear tonic reference -> Listen to mystery note(s) -> Play back on keys!`}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="px-3 py-1 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs font-bold text-emerald-600 dark:text-emerald-300">
                Điểm: {dictationScore}
              </div>
              <div className="px-3 py-1 rounded-xl bg-amber-500/15 border border-amber-500/30 text-xs font-bold text-amber-600 dark:text-amber-300">
                🔥 {dictationStreak}
              </div>
            </div>
          </div>

          {/* Level & Difficulty Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center bg-[#FAF8F5] dark:bg-[#15192C] p-1 rounded-xl border border-[#E5DFD7] dark:border-white/10 text-xs font-bold gap-1">
              <button
                onClick={() => {
                  setDictationLevel('single-note');
                  setDictationGuesses([]);
                  setDictationStatus('playing');
                }}
                className={`px-3 py-1.5 rounded-lg transition ${
                  dictationLevel === 'single-note'
                    ? 'bg-[#34D399] text-black font-extrabold'
                    : 'text-[#78716C] dark:text-[#CBD5E1]'
                }`}
              >
                {lang === 'vi' ? 'Cấp 1: Nghe 1 Nốt Đơn' : 'Level 1: Single Note'}
              </button>
              <button
                onClick={() => {
                  setDictationLevel('melody-phrase');
                  setDictationGuesses([]);
                  setDictationStatus('playing');
                }}
                className={`px-3 py-1.5 rounded-lg transition ${
                  dictationLevel === 'melody-phrase'
                    ? 'bg-[#34D399] text-black font-extrabold'
                    : 'text-[#78716C] dark:text-[#CBD5E1]'
                }`}
              >
                {lang === 'vi' ? 'Cấp 2: Chép Câu 3–4 Nốt' : 'Level 2: 3–4 Note Melody'}
              </button>
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold text-[#78716C] dark:text-[#CBD5E1] cursor-pointer">
              <input
                type="checkbox"
                checked={includeChromatic}
                onChange={(e) => {
                  setIncludeChromatic(e.target.checked);
                  setDictationGuesses([]);
                  setDictationStatus('playing');
                }}
                className="accent-[#34D399]"
              />
              <span>{lang === 'vi' ? 'Bật nốt thăng/giáng (Phím đen nâng cao)' : 'Include Chromatic Black Keys'}</span>
            </label>
          </div>

          {/* Audio Play Triggers & Answer Slots */}
          <div className="p-4 rounded-2xl bg-[#FAF8F5] dark:bg-[#15192C]/90 border border-[#E5DFD7] dark:border-white/10 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => playDictationPrompt(1.0)}
                className="pressable px-4 py-2 rounded-xl bg-gradient-to-r from-[#34D399] to-[#059669] text-black font-extrabold text-xs flex items-center gap-1.5 shadow-md"
              >
                <Volume2 className="w-4 h-4" />
                <span>{lang === 'vi' ? 'Nghe Nốt Bí Ẩn (1.0x)' : 'Play Mystery Note(s)'}</span>
              </button>

              {dictationLevel === 'melody-phrase' && (
                <button
                  onClick={() => playDictationPrompt(0.6)}
                  className="pressable px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-[#1C1917] dark:text-[#F8FAFC] flex items-center gap-1.5"
                >
                  <Turtle className="w-4 h-4 text-[#38BDF8]" />
                  <span>{lang === 'vi' ? 'Nghe Chậm 0.6x' : 'Slow 0.6x'}</span>
                </button>
              )}

              <button
                onClick={() => {
                  setDictationGuesses([]);
                  setDictationStatus('playing');
                }}
                className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-[#94A3B8] flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{lang === 'vi' ? 'Xóa chọn lại' : 'Reset'}</span>
              </button>
            </div>

            {/* Mystery Note Slots */}
            <div className="flex items-center gap-2">
              {targetDictationMidis.map((targetMidi, idx) => {
                const guessed = dictationGuesses[idx];
                const isDone = dictationStatus !== 'playing';
                const isMatch = guessed === targetMidi;

                return (
                  <div
                    key={idx}
                    className={`w-14 h-12 rounded-xl border-2 flex flex-col items-center justify-center font-mono font-extrabold text-xs transition ${
                      isDone
                        ? isMatch
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                          : 'bg-rose-500/20 border-rose-400 text-rose-300'
                        : guessed !== undefined
                        ? 'bg-[#38BDF8]/20 border-[#38BDF8] text-[#38BDF8]'
                        : 'bg-[#F5F1EB] dark:bg-[#1C203B]/60 border-dashed border-[#D6CFC5] dark:border-white/25 text-[#78716C] dark:text-[#94A3B8]'
                    }`}
                  >
                    <span>
                      {guessed !== undefined
                        ? midiToNoteName(guessed, preferFlat)
                        : isDone
                        ? midiToNoteName(targetMidi, preferFlat)
                        : '?'}
                    </span>
                    {isDone && !isMatch && (
                      <span className="text-[9px] text-emerald-300">
                        Đúng: {midiToNoteName(targetMidi, preferFlat)}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 13-Key Octave Piano (C4..C5 with all 5 Black Keys) */}
          <div className="p-4 rounded-2xl bg-[#ECEAE4] dark:bg-[#0C0E1A] border border-[#E5DFD7] dark:border-white/12">
            {renderInteractiveKeyboard(
              60,
              72,
              handleDictationKeyGuess,
              undefined,
              undefined,
              dictationStatus !== 'playing' ? targetDictationMidis : undefined
            )}
          </div>

          {/* Feedback & Next Button */}
          {dictationStatus !== 'playing' && (
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#FAF8F5] dark:bg-[#15192C] border border-[#E5DFD7] dark:border-white/15">
              <div className="flex items-center gap-2 text-sm font-bold">
                {dictationStatus === 'correct' ? (
                  <>
                    <CheckCircle2 className="w-5 h-5 text-emerald-500 dark:text-emerald-400" />
                    <span className="text-emerald-700 dark:text-emerald-300">
                      {lang === 'vi'
                        ? `🎯 Tai quá chuẩn! Đáp án chính xác: ${targetDictationMidis.map((m) => midiToNoteName(m, preferFlat)).join(' → ')}`
                        : `🎯 Spot on! Notes: ${targetDictationMidis.map((m) => midiToNoteName(m, preferFlat)).join(' → ')}`}
                    </span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-5 h-5 text-rose-500 dark:text-rose-400" />
                    <span className="text-rose-700 dark:text-rose-300">
                      {lang === 'vi'
                        ? `Chưa khớp rồi! Chuỗi nốt đúng là: ${targetDictationMidis.map((m) => midiToNoteName(m, preferFlat)).join(' → ')} (đã tô xanh trên đàn)`
                        : `Close! Correct notes: ${targetDictationMidis.map((m) => midiToNoteName(m, preferFlat)).join(' → ')}`}
                    </span>
                  </>
                )}
              </div>

              <button
                onClick={handleNextDictationRound}
                className="pressable px-4 py-2 rounded-xl bg-gradient-to-r from-[#34D399] to-[#059669] text-black font-extrabold text-xs flex items-center gap-1.5"
              >
                <span>{lang === 'vi' ? 'Câu Tiếp Theo →' : 'Next Exercise →'}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* MODE 3: INFINITE DYNAMIC CHORD COLOR EAR TRAINING QUIZ            */}
      {/* ================================================================= */}
      {activeTab === 'ear-training' && (
        <div className="space-y-4">
          <div className="p-6 rounded-3xl bg-[#FFFFFF]/90 dark:bg-[#1C203B]/80 backdrop-blur-xl border border-[#E5DFD7] dark:border-white/12 shadow-sm space-y-6 transition-colors">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F5F1EB] dark:border-white/10 pb-4">
              <div>
                <h3 className="text-base font-extrabold text-[#1C1917] dark:text-[#F8FAFC] flex items-center gap-2">
                  <Ear className="w-4 h-4 text-[#2563EB] dark:text-[#38BDF8]" />
                  <span>{lang === 'vi' ? 'Nghe & Nhận Diện Màu Sắc Hợp Âm' : 'Listen & Identify Harmonic Color'}</span>
                </h3>
                <p className="text-xs text-[#78716C] dark:text-[#CBD5E1]">
                  {lang === 'vi'
                    ? `Câu hỏi #${quizIndex + 1} (Vô hạn trên 12 giọng) — Lắng nghe hợp âm bí ẩn và đoán đúng họ màu`
                    : `Question #${quizIndex + 1} (Infinite procedural) — Listen and identify the harmonic color`}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div className="px-3 py-1 rounded-xl bg-blue-500/15 border border-blue-500/30 text-xs font-bold text-blue-600 dark:text-blue-300">
                  Score: {quizScore}
                </div>
                <div className="px-3 py-1 rounded-xl bg-amber-500/15 border border-amber-500/30 text-xs font-bold text-amber-600 dark:text-amber-300">
                  🔥 {quizStreak}
                </div>
              </div>
            </div>

            {/* Mystery Audio Box */}
            <div className="flex flex-col items-center justify-center p-6 rounded-2xl bg-[#FAF8F5] dark:bg-[#15192C]/90 border border-[#E5DFD7] dark:border-white/10 space-y-3">
              <button
                onClick={playQuizAudio}
                className="pressable px-6 py-3 rounded-2xl bg-gradient-to-r from-[#38BDF8] to-[#2563EB] hover:from-[#60A5FA] hover:to-[#3B82F6] text-white font-extrabold text-sm shadow-lg shadow-sky-500/25 flex items-center gap-2 transition"
              >
                <Volume2 className="w-5 h-5" />
                <span>{lang === 'vi' ? '🔊 Nghe Lại Âm Thanh' : '🔊 Replay Mystery Chord'}</span>
              </button>
              <span className="text-xs text-[#78716C] dark:text-[#94A3B8]">
                {isAnswerRevealed
                  ? `✨ Đáp án: ${currentQuiz.symbol} (${lang === 'vi' ? currentQuiz.targetSpec.titleVi : currentQuiz.targetSpec.titleEn})`
                  : lang === 'vi'
                  ? 'Ngân nga và cảm nhận độ sáng / tối / căng / mở của hợp âm vừa vang lên...'
                  : 'Feel the brightness, tension, and lushness of the chord...'}
              </span>
            </div>

            {/* 4 Answer Choices */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {currentQuiz.options.map((opt) => {
                const isSelected = selectedAnswer === opt.id;
                let cardStyle =
                  'bg-[#FAF8F5] dark:bg-[#15192C] border-[#E5DFD7] dark:border-white/10 hover:border-[#38BDF8]/60';
                if (isAnswerRevealed) {
                  if (opt.isCorrect) {
                    cardStyle = 'bg-emerald-500/20 border-emerald-400 ring-1 ring-emerald-400';
                  } else if (isSelected && !opt.isCorrect) {
                    cardStyle = 'bg-rose-500/20 border-rose-400';
                  } else {
                    cardStyle = 'bg-[#15192C]/40 border-white/5 opacity-60';
                  }
                }

                return (
                  <div
                    key={opt.id}
                    onClick={() => handleSelectAnswer(opt.id, opt.isCorrect)}
                    className={`p-4 rounded-2xl border text-left transition cursor-pointer flex flex-col justify-between gap-2 ${cardStyle}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-extrabold text-[#1C1917] dark:text-[#F8FAFC]">
                        {lang === 'vi' ? opt.titleVi : opt.titleEn}
                      </span>
                      {isAnswerRevealed && opt.isCorrect && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      )}
                      {isAnswerRevealed && isSelected && !opt.isCorrect && (
                        <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-[#78716C] dark:text-[#CBD5E1]">
                      {lang === 'vi' ? opt.colorVi : opt.colorEn}
                    </p>
                    {isAnswerRevealed && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          playChordSymbolPreview(`${currentQuiz.root}${opt.suffix}`, currentQuiz.root);
                        }}
                        className="self-start mt-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-mono font-bold text-[#38BDF8] flex items-center gap-1"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>Nghe thử {currentQuiz.root}{opt.suffix}</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {isAnswerRevealed && (
              <div className="flex justify-end pt-2">
                <button
                  onClick={handleNextQuiz}
                  className="pressable px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#F59E0B] to-[#D97706] text-black font-extrabold text-sm flex items-center gap-2 shadow-md"
                >
                  <span>{lang === 'vi' ? 'Câu Hỏi Tiếp Theo →' : 'Next Mystery Chord →'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default PracticeGymView;
