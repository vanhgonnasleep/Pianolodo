import React, { useMemo, useState, useCallback, useEffect } from 'react';
import { Note } from '@tonaljs/tonal';
import {
  GroovePatternId,
  Language,
  PlayAlongMelody,
  PlayKeyboardLayout,
  ScaleMoodId,
  VibeId,
  VoicedChord,
} from '../types/harmony';
import { InstrumentToneType, pianoAudioEngine } from '../audio/pianoAudioEngine';
import { buildProgressionState } from '../engine/reharmonizer';
import { buildScaleState, cleanTonicRoot, SCALE_PROFILES } from '../engine/scaleEngine';
import { PLAY_ALONG_MELODIES } from '../engine/qwertyLayouts';
import { useQwertyPiano } from '../hooks/useQwertyPiano';
import { Piano88Keyboard } from './Piano88Keyboard';
import {
  Keyboard,
  Play,
  Square,
  Circle,
  RotateCcw,
  Plus,
  Sparkles,
  Music2,
  Repeat,
  CheckCircle2,
  Trash2,
  Volume2,
} from 'lucide-react';

interface PlayStageViewProps {
  studioChords: VoicedChord[];
  keyRoot: string;
  vibe: VibeId;
  bpm: number;
  groove: GroovePatternId;
  instrumentTone: InstrumentToneType;
  onInstrumentChange: (tone: InstrumentToneType) => void;
  isBackingPlaying: boolean;
  onStartBacking: () => void;
  onStopBacking: () => void;
  scaleMoodId: ScaleMoodId;
  onChangeScaleMood: (moodId: ScaleMoodId) => void;
  midiLiveMidis?: number[];
  onSendChordToStudio?: (symbol: string) => void;
  lang: Language;
  initialLayout?: PlayKeyboardLayout;
}

export const PlayStageView: React.FC<PlayStageViewProps> = ({
  studioChords,
  keyRoot,
  vibe,
  bpm,
  instrumentTone,
  onInstrumentChange,
  isBackingPlaying,
  onStartBacking,
  onStopBacking,
  scaleMoodId,
  onChangeScaleMood,
  midiLiveMidis = [],
  onSendChordToStudio,
  lang,
  initialLayout = 'two-hand-chords',
}) => {
  const [layout, setLayout] = useState<PlayKeyboardLayout>(initialLayout);
  const [padStyle, setPadStyle] = useState<'ballad-arpeggio' | 'block'>('ballad-arpeggio');
  const [activePadIndex, setActivePadIndex] = useState<number | null>(null);
  const [autoSustain, setAutoSustain] = useState<boolean>(false);
  const [isPlayingRecording, setIsPlayingRecording] = useState<boolean>(false);
  const [playbackHighlightMidi, setPlaybackHighlightMidi] = useState<number | null>(null);

  // Play-Along Follow-the-Lights state
  const [selectedMelodyId, setSelectedMelodyId] = useState<string | null>(null);
  const [melodyStepIndex, setMelodyStepIndex] = useState<number>(0);
  const [melodyCompleted, setMelodyCompleted] = useState<boolean>(false);

  // Sync if user jumped from Scale Studio directly into Scale Jam
  useEffect(() => {
    setLayout(initialLayout);
  }, [initialLayout]);

  // Build 6 One-Finger Chord Pads: use Studio's progression first, pad remaining slots up to 6 with diatonic key chords
  const chordPads: VoicedChord[] = useMemo(() => {
    const base = studioChords.slice(0, 6);
    if (base.length >= 6) return base;

    const fillerState = buildProgressionState('1 - 6 - 4 - 5 - 2 - 3', vibe, 1, keyRoot);
    const existingSymbols = new Set(base.map((c) => c.symbol));
    const extras = fillerState.reharmonizedChords.filter((c) => !existingSymbols.has(c.symbol));
    return [...base, ...extras].slice(0, 6);
  }, [studioChords, vibe, keyRoot]);

  // Scale state for Scale-Jam mode
  const tonicRoot = cleanTonicRoot(keyRoot);
  const scaleRootMidiC4 = useMemo(() => {
    const m = Note.midi(`${tonicRoot}4`) ?? 60;
    return 60 + (((m % 12) + 12) % 12);
  }, [tonicRoot]);

  const scaleState = useMemo(
    () => buildScaleState(tonicRoot, scaleMoodId, activePadIndex !== null ? chordPads[activePadIndex] : null, bpm),
    [tonicRoot, scaleMoodId, activePadIndex, chordPads, bpm]
  );

  const selectedMelody: PlayAlongMelody | null = useMemo(
    () => PLAY_ALONG_MELODIES.find((m) => m.id === selectedMelodyId) || null,
    [selectedMelodyId]
  );

  const expectedMelodyNote =
    selectedMelody && !melodyCompleted ? selectedMelody.notes[melodyStepIndex] : null;

  const handleTriggerChordPad = useCallback(
    (padIdx: number) => {
      const chord = chordPads[padIdx];
      if (!chord) return;
      setActivePadIndex(padIdx);
      pianoAudioEngine.playVoicedChord(chord, padStyle, false);
    },
    [chordPads, padStyle]
  );

  const handleNotePlayed = useCallback(
    (midi: number) => {
      if (!selectedMelody || melodyCompleted) return;
      const target = selectedMelody.notes[melodyStepIndex];
      if (!target) return;
      if (midi === target.midi || midi % 12 === target.midi % 12) {
        if (melodyStepIndex + 1 >= selectedMelody.notes.length) {
          setMelodyCompleted(true);
        } else {
          setMelodyStepIndex((prev) => prev + 1);
        }
      }
    },
    [selectedMelody, melodyCompleted, melodyStepIndex]
  );

  const {
    octaveShift,
    setOctaveShift,
    resetOctave,
    anchorNoteName,
    midiToLabel,
    isSustainActive,
    activeMidis: qwertyMidis,
    detectedChord,
    isRecording,
    recordedEvents,
    startRecording,
    stopRecording,
    clearRecording,
  } = useQwertyPiano({
    enabled: true,
    layout,
    scaleNotesByMidi: layout === 'scale-jam' ? scaleState.notesByMidi : null,
    scaleRootMidiC4,
    allowSpacePedal: true,
    autoSustain,
    onChordPadTrigger: handleTriggerChordPad,
    onNotePlayed: handleNotePlayed,
  });

  const combinedLiveMidis = useMemo(
    () => Array.from(new Set([...qwertyMidis, ...midiLiveMidis])),
    [qwertyMidis, midiLiveMidis]
  );

  const handlePlayRecording = () => {
    if (isPlayingRecording) {
      pianoAudioEngine.stopNoteSequence();
      setIsPlayingRecording(false);
      setPlaybackHighlightMidi(null);
      return;
    }
    if (recordedEvents.length === 0) return;
    setIsPlayingRecording(true);
    pianoAudioEngine.playRecordedEvents(
      recordedEvents,
      (midi) => setPlaybackHighlightMidi(midi),
      () => {
        setIsPlayingRecording(false);
        setPlaybackHighlightMidi(null);
      }
    );
  };

  const handleSelectMelody = (melodyId: string) => {
    if (selectedMelodyId === melodyId) {
      setSelectedMelodyId(null);
      setMelodyStepIndex(0);
      setMelodyCompleted(false);
      return;
    }
    setSelectedMelodyId(melodyId);
    setMelodyStepIndex(0);
    setMelodyCompleted(false);
    // Reset to C4 anchor in Two-Hand layout so every melody keycap lines up cleanly
    resetOctave();
    if (layout === 'scale-jam') {
      setLayout('two-hand-chords');
    }
  };

  // Stop any sequence playback cleanly on unmount
  useEffect(() => {
    return () => {
      pianoAudioEngine.stopNoteSequence();
    };
  }, []);

  const activeChordForBoard =
    activePadIndex !== null ? chordPads[activePadIndex] : null;

  const runnerOrTargetMidi =
    playbackHighlightMidi ?? (expectedMelodyNote ? expectedMelodyNote.midi : null);

  return (
    <div className="space-y-4">
      {/* 1. DEDICATED HARDWARE CONTROL BAR (Layout + Clear Octave Gauge + Pedal + Tone + Recorder) */}
      <section
        aria-label="Sân Khấu Đánh Đàn"
        className="rounded-2xl border border-black/[0.08] dark:border-white/[0.08] bg-[#FFFFFF]/90 dark:bg-[#111420]/90 backdrop-blur-xl p-4 md:p-5 space-y-3.5 transition-colors"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Layout Mode Segmented Control */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Chế độ bàn phím"
              className="flex items-center p-0.5 rounded-xl bg-black/[0.05] dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.09]"
            >
              {(
                [
                  {
                    id: 'two-hand-chords' as PlayKeyboardLayout,
                    vi: 'Đệm 2 Tay (1–6 + A–;)',
                    en: '2-Hand Chords',
                  },
                  {
                    id: 'scale-jam' as PlayKeyboardLayout,
                    vi: 'Khóa Scale Phiêu',
                    en: 'Scale Jam',
                  },
                  {
                    id: 'full-3-octave' as PlayKeyboardLayout,
                    vi: 'Full 3 Quãng',
                    en: 'Full 3-Octave',
                  },
                ] as const
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setLayout(mode.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    layout === mode.id
                      ? 'bg-[#18181B] dark:bg-white text-white dark:text-black shadow-xs'
                      : 'text-[#71717A] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white'
                  }`}
                >
                  {lang === 'vi' ? mode.vi : mode.en}
                </button>
              ))}
            </div>

            {/* Crystal-Clear Octave Gauge (Fixes hidden Z/X C2/C3 confusion forever!) */}
            <div className="flex items-center gap-1 h-9 px-2 rounded-xl bg-amber-500/10 border border-amber-500/35">
              <button
                type="button"
                onClick={() => setOctaveShift((prev) => Math.max(-2, prev - 1))}
                aria-label="Giảm 1 quãng 8"
                title="[ — Giảm 1 quãng 8"
                className="w-6 h-6 rounded-md bg-black/5 dark:bg-white/10 hover:bg-amber-500 hover:text-black font-mono font-bold text-xs flex items-center justify-center transition"
              >
                −
              </button>
              <span className="px-2 font-mono text-xs font-extrabold text-amber-700 dark:text-amber-300 whitespace-nowrap">
                {lang === 'vi' ? `Phím A = ${anchorNoteName}` : `Key A = ${anchorNoteName}`}
              </span>
              <button
                type="button"
                onClick={() => setOctaveShift((prev) => Math.min(2, prev + 1))}
                aria-label="Tăng 1 quãng 8"
                title="] — Tăng 1 quãng 8"
                className="w-6 h-6 rounded-md bg-black/5 dark:bg-white/10 hover:bg-amber-500 hover:text-black font-mono font-bold text-xs flex items-center justify-center transition"
              >
                +
              </button>
              {octaveShift !== 0 && (
                <button
                  type="button"
                  onClick={resetOctave}
                  title="Reset về C4"
                  className="ml-0.5 px-1.5 h-6 rounded-md bg-amber-500 text-black text-[10px] font-bold flex items-center gap-0.5"
                >
                  <RotateCcw className="w-2.5 h-2.5" />
                  <span>C4</span>
                </button>
              )}
            </div>
          </div>

          {/* Right Controls: Pedal + Tone + Mini Loop Recorder */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Sustain Pedal Live Indicator & Lock */}
            <button
              type="button"
              onClick={() => setAutoSustain((prev) => !prev)}
              aria-pressed={isSustainActive}
              title={lang === 'vi' ? 'Giữ phím Space hoặc bấm để khóa Pedal ngân' : 'Hold Space or click to lock Sustain Pedal'}
              className={`h-8 px-2.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 transition ${
                isSustainActive
                  ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-700 dark:text-emerald-300'
                  : 'bg-black/[0.04] dark:bg-white/[0.05] border-black/[0.08] dark:border-white/[0.09] text-[#71717A] dark:text-[#A1A1AA]'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isSustainActive ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-400/50'
                }`}
              />
              <span>Pedal</span>
              <span className="text-[10px] font-mono opacity-70 hidden sm:inline">(Space)</span>
            </button>

            {/* Tone Switcher (Grand vs Warm Rhodes) */}
            <div className="flex items-center p-0.5 rounded-lg bg-black/[0.05] dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.09] text-[11px] font-bold">
              <button
                type="button"
                onClick={() => onInstrumentChange('grand-piano')}
                className={`px-2 py-1 rounded-md transition ${
                  instrumentTone === 'grand-piano'
                    ? 'bg-white dark:bg-[#1F2438] text-[#18181B] dark:text-white shadow-xs'
                    : 'text-[#71717A] dark:text-[#A1A1AA]'
                }`}
              >
                Grand
              </button>
              <button
                type="button"
                onClick={() => onInstrumentChange('warm-rhodes')}
                className={`px-2 py-1 rounded-md transition ${
                  instrumentTone === 'warm-rhodes'
                    ? 'bg-white dark:bg-[#1F2438] text-[#18181B] dark:text-white shadow-xs'
                    : 'text-[#71717A] dark:text-[#A1A1AA]'
                }`}
              >
                Rhodes
              </button>
            </div>

            {/* Instant MIDI Loop Recorder */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={isRecording ? stopRecording : startRecording}
                className={`pressable h-8 px-2.5 rounded-lg text-xs font-bold flex items-center gap-1.5 border transition ${
                  isRecording
                    ? 'bg-rose-500 text-white border-rose-400 animate-pulse'
                    : 'bg-black/[0.04] dark:bg-white/[0.05] border-black/[0.08] dark:border-white/[0.09] text-[#18181B] dark:text-[#E4E4E7] hover:border-rose-500/50'
                }`}
              >
                {isRecording ? (
                  <>
                    <Square className="w-3 h-3 fill-current" />
                    <span>{lang === 'vi' ? 'Dừng thu' : 'Stop'}</span>
                  </>
                ) : (
                  <>
                    <Circle className="w-3 h-3 fill-rose-500 text-rose-500" />
                    <span>{lang === 'vi' ? 'Thu' : 'Rec'}</span>
                  </>
                )}
              </button>

              {recordedEvents.length > 0 && !isRecording && (
                <>
                  <button
                    type="button"
                    onClick={handlePlayRecording}
                    className={`pressable h-8 px-2.5 rounded-lg text-xs font-bold flex items-center gap-1 transition ${
                      isPlayingRecording
                        ? 'bg-emerald-500 text-black'
                        : 'bg-[#18181B] dark:bg-amber-500 text-white dark:text-black'
                    }`}
                  >
                    {isPlayingRecording ? (
                      <Square className="w-3 h-3 fill-current" />
                    ) : (
                      <Play className="w-3 h-3 fill-current" />
                    )}
                    <span>
                      {lang === 'vi'
                        ? `Nghe (${recordedEvents.length})`
                        : `Play (${recordedEvents.length})`}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={clearRecording}
                    title={lang === 'vi' ? 'Xóa bản thu' : 'Clear recording'}
                    className="w-8 h-8 rounded-lg bg-black/[0.04] dark:bg-white/[0.05] border border-black/[0.08] dark:border-white/[0.09] text-[#71717A] hover:text-rose-500 flex items-center justify-center transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Scale Mood Quick-Strip (Only shown in Scale-Jam Mode!) */}
        {layout === 'scale-jam' && (
          <div className="pt-2 border-t border-black/[0.06] dark:border-white/[0.07] flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 mr-1 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{tonicRoot} Scale:</span>
            </span>
            {SCALE_PROFILES.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onChangeScaleMood(p.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition border ${
                  scaleMoodId === p.id
                    ? 'bg-emerald-500 text-black border-emerald-400'
                    : 'bg-black/[0.03] dark:bg-white/[0.04] text-[#52525B] dark:text-[#A1A1AA] border-black/[0.07] dark:border-white/[0.08] hover:text-[#18181B] dark:hover:text-white'
                }`}
              >
                {lang === 'vi' ? p.moodTitleVi.split(' (')[0] : p.moodTitleEn.split(' (')[0]}
              </button>
            ))}
          </div>
        )}

        {/* Row 2: One-Finger Chord Pads (Digit Keys 1..6) + Auto-Loop Backing */}
        {layout !== 'full-3-octave' && (
          <div className="pt-2 border-t border-black/[0.06] dark:border-white/[0.07] flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-[#71717A] dark:text-[#A1A1AA] mr-1">
                {lang === 'vi' ? 'Đệm 1 phím:' : '1-Key Chords:'}
              </span>
              {chordPads.map((chord, idx) => {
                const isActive = activePadIndex === idx;
                return (
                  <button
                    key={`${chord.id}-${idx}`}
                    type="button"
                    onClick={() => handleTriggerChordPad(idx)}
                    className={`pressable px-3 py-1.5 rounded-xl border font-mono text-xs font-extrabold transition flex items-center gap-1.5 ${
                      isActive
                        ? 'bg-amber-500 text-black border-amber-400 shadow-sm scale-[1.03]'
                        : 'bg-black/[0.03] dark:bg-white/[0.05] text-[#18181B] dark:text-[#FAFAFA] border-black/[0.08] dark:border-white/[0.09] hover:border-amber-500/50'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded text-[10px] flex items-center justify-center font-extrabold ${
                        isActive
                          ? 'bg-black/20 text-black'
                          : 'bg-black/10 dark:bg-white/12 text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <span>{chord.symbol}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5">
              {/* Pad Style Toggle: Arpeggio vs Block */}
              <div className="flex items-center p-0.5 rounded-lg bg-black/[0.04] dark:bg-white/[0.05] border border-black/[0.07] dark:border-white/[0.08] text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setPadStyle('ballad-arpeggio')}
                  className={`px-2 py-0.5 rounded-md transition ${
                    padStyle === 'ballad-arpeggio'
                      ? 'bg-white dark:bg-[#1F2438] text-[#18181B] dark:text-white shadow-xs'
                      : 'text-[#71717A] dark:text-[#A1A1AA]'
                  }`}
                >
                  {lang === 'vi' ? 'Rải Ballad' : 'Arp'}
                </button>
                <button
                  type="button"
                  onClick={() => setPadStyle('block')}
                  className={`px-2 py-0.5 rounded-md transition ${
                    padStyle === 'block'
                      ? 'bg-white dark:bg-[#1F2438] text-[#18181B] dark:text-white shadow-xs'
                      : 'text-[#71717A] dark:text-[#A1A1AA]'
                  }`}
                >
                  {lang === 'vi' ? 'Chập êm' : 'Block'}
                </button>
              </div>

              {/* Loop Backing Button */}
              <button
                type="button"
                onClick={isBackingPlaying ? onStopBacking : onStartBacking}
                className={`pressable h-7 px-2.5 rounded-lg text-[11px] font-bold flex items-center gap-1 border transition ${
                  isBackingPlaying
                    ? 'bg-rose-500 text-white border-rose-400'
                    : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/25'
                }`}
              >
                {isBackingPlaying ? (
                  <>
                    <Square className="w-2.5 h-2.5 fill-current" />
                    <span>{lang === 'vi' ? 'Dừng nền' : 'Stop Loop'}</span>
                  </>
                ) : (
                  <>
                    <Repeat className="w-3 h-3" />
                    <span>{lang === 'vi' ? 'Chạy nền Studio' : 'Play Backing'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* 2. LIVE STAGE RADAR (Detected Chord or Play-Along Step Guide) */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl border border-black/[0.07] dark:border-white/[0.08] bg-[#FFFFFF]/75 dark:bg-[#111420]/75 text-xs">
        {selectedMelody ? (
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <span className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
              <Music2 className="w-4 h-4" />
              {lang === 'vi' ? selectedMelody.titleVi : selectedMelody.titleEn}
            </span>

            {melodyCompleted ? (
              <span className="flex items-center gap-1.5 font-bold text-amber-600 dark:text-amber-400">
                <CheckCircle2 className="w-4 h-4" />
                {lang === 'vi' ? 'Tuyệt vời! Bạn đã đánh trọn câu nhạc!' : 'Awesome! Melody completed!'}
                <button
                  type="button"
                  onClick={() => {
                    setMelodyStepIndex(0);
                    setMelodyCompleted(false);
                  }}
                  className="ml-2 px-2 py-0.5 rounded-md bg-amber-500 text-black font-bold text-[11px]"
                >
                  {lang === 'vi' ? 'Đánh lại' : 'Replay'}
                </button>
              </span>
            ) : (
              <div className="flex flex-wrap items-center gap-1 font-mono">
                {selectedMelody.notes.map((n, i) => {
                  const keyCap = midiToLabel.get(n.midi);
                  const isCurrent = i === melodyStepIndex;
                  const isDone = i < melodyStepIndex;
                  return (
                    <span
                      key={i}
                      className={`px-2 py-0.5 rounded-md text-[11px] font-bold transition ${
                        isCurrent
                          ? 'bg-emerald-500 text-black scale-110 shadow-xs'
                          : isDone
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 opacity-60'
                          : 'bg-black/[0.04] dark:bg-white/[0.06] text-[#71717A] dark:text-[#A1A1AA]'
                      }`}
                    >
                      {keyCap ? `${keyCap} (${n.noteName})` : n.noteName}
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2.5 flex-wrap">
            <Keyboard className="w-4 h-4 text-amber-500" />
            {detectedChord ? (
              <>
                <span className="font-mono font-black text-sm text-amber-600 dark:text-amber-400">
                  {detectedChord.chordSymbol}
                </span>
                <span className="font-mono text-[#71717A] dark:text-[#A1A1AA]">
                  {detectedChord.notes.join(' · ')}
                </span>
                {onSendChordToStudio && (
                  <button
                    type="button"
                    onClick={() => onSendChordToStudio(detectedChord.chordSymbol)}
                    className="px-2 py-0.5 rounded-md bg-amber-500 text-black font-bold text-[11px] flex items-center gap-0.5"
                  >
                    <Plus className="w-3 h-3" />
                    <span>{lang === 'vi' ? 'Gửi sang Studio' : 'Send to Studio'}</span>
                  </button>
                )}
              </>
            ) : (
              <span className="text-[#71717A] dark:text-[#A1A1AA]">
                {lang === 'vi'
                  ? layout === 'two-hand-chords'
                    ? 'Tay trái bấm 1–6 (hợp âm) hoặc Z–M (trầm) · Tay phải đánh A–\' & phím đen W E T Y U O P · Đổi quãng: [ / ]'
                    : layout === 'scale-jam'
                    ? `Đang khóa toàn bộ 3 hàng phím vào ${tonicRoot} ${scaleState.profile.academicName} — Gõ thoải mái không thể sai nốt!`
                    : 'Trải rộng 3 quãng 8 qua 3 hàng phím Z–/, A–\', Q–P · Đổi quãng: [ / ] · Pedal: Space'
                  : 'Press 1–6 for chords, A–; & Z–M for notes, [ / ] to shift octave, Space for Sustain Pedal.'}
              </span>
            )}
          </div>
        )}
      </div>

      {/* 3. HERO 3D PIANO KEYBOARD WITH 100% OCTAVE-SYNCED KEYCAP LABELS */}
      <Piano88Keyboard
        activeChord={activeChordForBoard}
        liveMidis={combinedLiveMidis}
        lang={lang}
        scaleOverlay={{
          enabled: layout === 'scale-jam',
          label: `${scaleState.rootNote} ${scaleState.profile.academicName}`,
          notesByMidi: scaleState.notesByMidi,
          dimOutOfScale: layout === 'scale-jam',
          activeRunnerMidi: runnerOrTargetMidi,
          qwertyLabelsByMidi: midiToLabel,
        }}
      />

      {/* 4. FUN PLAY-ALONG MINI MELODIES ("Gõ Theo Đèn Giải Trí") */}
      <section className="rounded-2xl border border-black/[0.08] dark:border-white/[0.08] bg-[#FFFFFF]/85 dark:bg-[#111420]/85 p-4 space-y-2.5 transition-colors">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#18181B] dark:text-[#FAFAFA]">
            <Volume2 className="w-4 h-4 text-emerald-500" />
            <span>
              {lang === 'vi'
                ? 'Gõ Theo Đèn Giải Trí (Chờ bạn bấm đúng phím)'
                : 'Follow-the-Lights Mini Melodies'}
            </span>
          </div>
          {selectedMelody && (
            <button
              type="button"
              onClick={() => setSelectedMelodyId(null)}
              className="text-[11px] font-semibold text-[#71717A] hover:text-[#18181B] dark:hover:text-white"
            >
              {lang === 'vi' ? 'Tắt dẫn đường' : 'Clear guide'}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
          {PLAY_ALONG_MELODIES.map((song) => {
            const isSelected = selectedMelodyId === song.id;
            return (
              <button
                key={song.id}
                type="button"
                onClick={() => handleSelectMelody(song.id)}
                className={`pressable text-left p-3 rounded-xl border transition space-y-1 ${
                  isSelected
                    ? 'bg-[#18181B] dark:bg-emerald-500/20 text-white dark:text-emerald-200 border-[#18181B] dark:border-emerald-400/70'
                    : 'bg-black/[0.02] dark:bg-white/[0.03] text-[#18181B] dark:text-[#E4E4E7] border-black/[0.07] dark:border-white/[0.08] hover:border-emerald-500/45'
                }`}
              >
                <div className="text-xs font-extrabold leading-snug">
                  {lang === 'vi' ? song.titleVi : song.titleEn}
                </div>
                <div
                  className={`text-[10px] font-mono ${
                    isSelected ? 'text-emerald-300' : 'text-[#71717A] dark:text-[#A1A1AA]'
                  }`}
                >
                  {lang === 'vi' ? song.tagVi : song.tagEn} · {song.notes.length} nốt
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};

export default PlayStageView;
