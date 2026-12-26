import React, { useState } from 'react';
import {
  ComputedScaleState,
  Language,
  ScaleLickPattern,
  ScaleMoodId,
  VoicedChord,
} from '../types/harmony';
import { SCALE_PROFILES } from '../engine/scaleEngine';
import { pianoAudioEngine } from '../audio/pianoAudioEngine';
import { SCALE_LOCK_LABELS } from '../hooks/useQwertyPiano';
import {
  Play,
  Square,
  Keyboard,
  EyeOff,
  Sparkles,
  Wand2,
  Music2,
  CornerRightDown,
} from 'lucide-react';

interface ScaleStudioPanelProps {
  scaleState: ComputedScaleState;
  selectedMoodId: ScaleMoodId;
  onSelectMood: (moodId: ScaleMoodId) => void;
  matchMode: 'key' | 'chord';
  onChangeMatchMode: (mode: 'key' | 'chord') => void;
  matchReason?: string;
  activeChord: VoicedChord | null;
  isScaleOverlayOn: boolean;
  onToggleScaleOverlay: () => void;
  dimOutOfScale: boolean;
  onToggleDimOutOfScale: () => void;
  isQwertyScaleLock: boolean;
  onToggleQwertyScaleLock: () => void;
  runnerActiveMidi: number | null;
  onRunnerMidiChange: (midi: number | null) => void;
  lang: Language;
}

export const ScaleStudioPanel: React.FC<ScaleStudioPanelProps> = ({
  scaleState,
  selectedMoodId,
  onSelectMood,
  matchMode,
  onChangeMatchMode,
  matchReason,
  activeChord,
  isScaleOverlayOn,
  onToggleScaleOverlay,
  dimOutOfScale,
  onToggleDimOutOfScale,
  isQwertyScaleLock,
  onToggleQwertyScaleLock,
  runnerActiveMidi,
  onRunnerMidiChange,
  lang,
}) => {
  const [practiceSpeed, setPracticeSpeed] = useState<0.6 | 1.0>(1.0);
  const [playingId, setPlayingId] = useState<string | null>(null);

  const ascendingLength = scaleState.pitchClasses.length + 1;
  const ascendingSteps = scaleState.runnerSteps.slice(0, ascendingLength);

  const handleStopSequence = () => {
    pianoAudioEngine.stopNoteSequence();
    setPlayingId(null);
    onRunnerMidiChange(null);
  };

  const handleRunScale = () => {
    if (playingId === 'runner') {
      handleStopSequence();
      return;
    }
    if (!isScaleOverlayOn) {
      onToggleScaleOverlay();
    }
    setPlayingId('runner');
    pianoAudioEngine.playNoteSequence(
      scaleState.runnerSteps.map((s) => ({
        midi: s.midi,
        delaySec: s.delaySec,
        durationSec: s.durationSec,
      })),
      (midi) => onRunnerMidiChange(midi),
      () => {
        setPlayingId(null);
        onRunnerMidiChange(null);
      },
      practiceSpeed
    );
  };

  const handlePlayLick = (lick: ScaleLickPattern) => {
    if (playingId === lick.id) {
      handleStopSequence();
      return;
    }
    if (!isScaleOverlayOn) {
      onToggleScaleOverlay();
    }
    setPlayingId(lick.id);
    pianoAudioEngine.playNoteSequence(
      lick.steps.map((s) => ({
        midi: s.midi,
        delaySec: s.delaySec,
        durationSec: s.durationSec,
      })),
      (midi) => onRunnerMidiChange(midi),
      () => {
        setPlayingId(null);
        onRunnerMidiChange(null);
      },
      practiceSpeed
    );
  };

  return (
    <div className="space-y-4">
      {/* 1. Control Header + Smart Jam Switches */}
      <div className="rounded-2xl border border-black/[0.08] dark:border-white/[0.08] bg-[#FFFFFF]/90 dark:bg-[#111420]/90 p-4 md:p-5 space-y-4 transition-colors">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-lg md:text-xl font-black font-mono text-[#18181B] dark:text-[#FAFAFA]">
                {scaleState.rootNote} {scaleState.profile.academicName}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
                {lang === 'vi' ? scaleState.profile.moodTitleVi : scaleState.profile.moodTitleEn}
              </span>
            </div>
            <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] mt-1">
              {matchMode === 'chord' && matchReason
                ? matchReason
                : lang === 'vi'
                ? scaleState.profile.tipVi
                : scaleState.profile.tipEn}
            </p>
          </div>

          {/* Match Mode Switch + Hardware Action Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Key vs Chord Match Segmented Control */}
            <div
              role="group"
              aria-label="Scale Match Mode"
              className="flex items-center p-0.5 rounded-lg bg-black/[0.05] dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.09]"
            >
              <button
                type="button"
                onClick={() => onChangeMatchMode('key')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition ${
                  matchMode === 'key'
                    ? 'bg-white dark:bg-[#1F2438] text-[#18181B] dark:text-white shadow-xs'
                    : 'text-[#71717A] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white'
                }`}
              >
                {lang === 'vi' ? '1 Scale cả bài' : 'Key Scale'}
              </button>
              <button
                type="button"
                onClick={() => onChangeMatchMode('chord')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition flex items-center gap-1 ${
                  matchMode === 'chord'
                    ? 'bg-white dark:bg-[#1F2438] text-[#18181B] dark:text-white shadow-xs'
                    : 'text-[#71717A] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white'
                }`}
              >
                <Wand2 className="w-3 h-3 text-amber-500" />
                <span>
                  {lang === 'vi'
                    ? `Tự khớp ${activeChord?.symbol || 'hợp âm'}`
                    : `Match ${activeChord?.symbol || 'Chord'}`}
                </span>
              </button>
            </div>

            {/* Smart QWERTY Scale Lock (Hero Feature for Self-Taught Players!) */}
            <button
              type="button"
              onClick={onToggleQwertyScaleLock}
              aria-pressed={isQwertyScaleLock}
              className={`pressable h-8 px-3 rounded-lg border text-xs font-bold flex items-center gap-1.5 transition ${
                isQwertyScaleLock
                  ? 'bg-amber-500 text-black border-amber-400 shadow-sm'
                  : 'bg-black/[0.04] dark:bg-white/[0.05] border-black/[0.08] dark:border-white/[0.09] text-[#18181B] dark:text-[#E4E4E7] hover:border-amber-500/50'
              }`}
            >
              <Keyboard className="w-3.5 h-3.5" />
              <span>
                {lang === 'vi' ? 'Khóa phím A–;' : 'Lock Keys A–;'}
              </span>
            </button>

            {/* Dim Out-of-Scale Keys Toggle */}
            <button
              type="button"
              onClick={onToggleDimOutOfScale}
              aria-pressed={dimOutOfScale}
              className={`h-8 px-2.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition ${
                dimOutOfScale
                  ? 'bg-indigo-500/15 border-indigo-500/45 text-indigo-700 dark:text-indigo-300'
                  : 'bg-black/[0.04] dark:bg-white/[0.05] border-black/[0.08] dark:border-white/[0.09] text-[#71717A] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white'
              }`}
              title={lang === 'vi' ? 'Làm mờ các phím ngoài Scale để dễ nhìn' : 'Dim out-of-scale piano keys'}
            >
              <EyeOff className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{lang === 'vi' ? 'Mờ phím sai' : 'Dim Others'}</span>
            </button>

            {/* Scale Runner Play / Stop */}
            <button
              type="button"
              onClick={handleRunScale}
              className={`pressable h-8 px-3.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition ${
                playingId === 'runner'
                  ? 'bg-rose-500 text-white'
                  : 'bg-[#18181B] dark:bg-emerald-500 text-white dark:text-black hover:opacity-90'
              }`}
            >
              {playingId === 'runner' ? (
                <>
                  <Square className="w-3 h-3 fill-current" />
                  <span>{lang === 'vi' ? 'Dừng' : 'Stop'}</span>
                </>
              ) : (
                <>
                  <Play className="w-3 h-3 fill-current" />
                  <span>{lang === 'vi' ? 'Chạy Scale' : 'Run Scale'}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Smart QWERTY Scale Lock Active Helper Strip */}
        {isQwertyScaleLock && (
          <div className="px-3.5 py-2.5 rounded-xl bg-amber-500/12 border border-amber-500/35 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-amber-800 dark:text-amber-200 font-semibold">
              <Keyboard className="w-4 h-4 text-amber-500 shrink-0" />
              <span>
                {lang === 'vi'
                  ? 'Đang khóa phím máy tính vào Scale — Bật Phát + Loop vòng hợp âm rồi gõ bừa hàng A–; là phiêu 100% đúng tông!'
                  : 'QWERTY Scale Lock active — Loop the chord backing and play A–; freely with zero wrong notes!'}
              </span>
            </div>
            <div className="flex items-center gap-1 font-mono text-[10px]">
              {SCALE_LOCK_LABELS.slice(0, Math.min(8, scaleState.qwertyLockMidis.length)).map((keyCap, idx) => {
                const midi = scaleState.qwertyLockMidis[idx];
                const info = scaleState.notesByMidi.get(midi);
                return (
                  <span
                    key={keyCap}
                    className="px-1.5 py-0.5 rounded bg-black/10 dark:bg-white/10 text-[#18181B] dark:text-white font-bold"
                  >
                    {keyCap}={info?.pitchClass || ''}
                  </span>
                );
              })}
            </div>
          </div>
        )}

        {/* Thumb-Under 1-Octave Interactive Fingering Strip */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[11px] font-semibold text-[#71717A] dark:text-[#A1A1AA] mr-1 flex items-center gap-1">
            <Music2 className="w-3.5 h-3.5 text-emerald-500" />
            {lang === 'vi' ? 'Ngón tay (bấm nghe):' : 'Fingering (click):'}
          </span>
          {ascendingSteps.map((step, idx) => {
            const isHighlighted = runnerActiveMidi === step.midi;
            const dotColor =
              step.role === 'root'
                ? 'bg-amber-400'
                : step.role === 'spice'
                ? 'bg-violet-500'
                : 'bg-emerald-400';

            return (
              <button
                key={`${step.midi}-${idx}`}
                type="button"
                onClick={() => pianoAudioEngine.playNote(step.noteName, '4n')}
                className={`pressable px-2.5 py-1.5 rounded-xl border text-xs font-mono transition flex items-center gap-1.5 ${
                  isHighlighted
                    ? 'bg-emerald-500 text-black border-emerald-400 font-extrabold scale-105 shadow-sm'
                    : step.isThumbUnder
                    ? 'bg-amber-500/10 border-amber-500/45 text-[#18181B] dark:text-white font-bold'
                    : 'bg-black/[0.03] dark:bg-white/[0.04] border-black/[0.07] dark:border-white/[0.08] text-[#18181B] dark:text-[#E4E4E7] hover:border-emerald-500/50'
                }`}
                title={
                  step.isThumbUnder
                    ? lang === 'vi'
                      ? 'Vắt ngón cái (ngón 1) luồn xuống dưới để chạy mượt'
                      : 'Thumb-under pivot (finger 1)'
                    : `${step.noteName} — Finger ${step.finger}`
                }
              >
                <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
                <span className="font-bold">{step.noteName}</span>
                <span
                  className={`text-[10px] px-1 rounded ${
                    step.isThumbUnder
                      ? 'bg-amber-500 text-black font-extrabold'
                      : 'bg-black/10 dark:bg-white/10 text-[#52525B] dark:text-[#A1A1AA]'
                  }`}
                >
                  {step.finger}
                  {step.isThumbUnder ? '⤵' : ''}
                </span>
              </button>
            );
          })}
          <span className="text-[10px] text-[#71717A] dark:text-[#A1A1AA] ml-1 flex items-center gap-0.5">
            <CornerRightDown className="w-3 h-3 text-amber-500" />
            <span>{lang === 'vi' ? 'Vắt ngón cái' : 'Thumb-under'}</span>
          </span>
        </div>
      </div>

      {/* 2. Mood-First 9-Scale Picker Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {SCALE_PROFILES.map((profile) => {
          const isSelected = scaleState.profile.id === profile.id;
          return (
            <button
              key={profile.id}
              type="button"
              onClick={() => {
                onSelectMood(profile.id);
                if (matchMode === 'chord') {
                  onChangeMatchMode('key');
                }
              }}
              className={`pressable text-left p-3.5 rounded-2xl border transition flex flex-col justify-between gap-1.5 ${
                isSelected
                  ? 'bg-[#18181B] dark:bg-white/[0.11] text-white border-[#18181B] dark:border-emerald-400/70 shadow-sm'
                  : 'bg-[#FFFFFF]/85 dark:bg-[#111420]/80 text-[#18181B] dark:text-[#E4E4E7] border-black/[0.08] dark:border-white/[0.08] hover:border-black/20 dark:hover:border-white/25'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-extrabold leading-snug">
                  {lang === 'vi' ? profile.moodTitleVi : profile.moodTitleEn}
                </span>
                <span
                  className={`shrink-0 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md ${
                    isSelected
                      ? 'bg-emerald-400/20 text-emerald-300'
                      : profile.spiceDegreeIndex !== null
                      ? 'bg-violet-500/12 text-violet-700 dark:text-violet-300'
                      : 'bg-amber-500/12 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {lang === 'vi' ? profile.tagVi : profile.tagEn}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-[11px] font-mono ${
                    isSelected ? 'text-white/70' : 'text-[#71717A] dark:text-[#A1A1AA]'
                  }`}
                >
                  {selectedMoodId === profile.id && matchMode === 'key'
                    ? `${scaleState.rootNote} ${profile.academicName}`
                    : profile.academicName}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* 3. Instant 4 Piano Fills / Licks Generator (Watch keys light up & imitate!) */}
      <div className="rounded-2xl border border-black/[0.08] dark:border-white/[0.08] bg-[#FFFFFF]/90 dark:bg-[#111420]/90 p-4 md:p-5 space-y-3 transition-colors">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#18181B] dark:text-[#FAFAFA]">
              {lang === 'vi'
                ? '4 Câu Chạy Ngón Mẫu (Bấm Nghe & Xem Đèn Chạy Đuổi Trên Đàn)'
                : '4 Instant Piano Fills & Licks (Listen & Follow Piano LEDs)'}
            </h3>
          </div>

          {/* 0.6x Slow Practice vs 1.0x Normal Speed */}
          <div className="flex items-center p-0.5 rounded-lg bg-black/[0.05] dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.09] text-[11px] font-mono font-bold">
            <button
              type="button"
              onClick={() => setPracticeSpeed(0.6)}
              className={`px-2 py-0.5 rounded-md transition ${
                practiceSpeed === 0.6
                  ? 'bg-amber-500 text-black'
                  : 'text-[#71717A] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white'
              }`}
            >
              0.6x {lang === 'vi' ? 'Chậm' : 'Slow'}
            </button>
            <button
              type="button"
              onClick={() => setPracticeSpeed(1.0)}
              className={`px-2 py-0.5 rounded-md transition ${
                practiceSpeed === 1.0
                  ? 'bg-amber-500 text-black'
                  : 'text-[#71717A] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white'
              }`}
            >
              1.0x {lang === 'vi' ? 'Chuẩn' : 'Normal'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {scaleState.licks.map((lick) => {
            const isLickPlaying = playingId === lick.id;
            return (
              <div
                key={lick.id}
                className={`p-3.5 rounded-xl border transition flex flex-col justify-between gap-2.5 ${
                  isLickPlaying
                    ? 'bg-emerald-500/10 border-emerald-500/50'
                    : 'bg-black/[0.02] dark:bg-white/[0.03] border-black/[0.07] dark:border-white/[0.08]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold text-[#18181B] dark:text-white">
                      {lang === 'vi' ? lick.titleVi : lick.titleEn}
                    </span>
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-black/[0.05] dark:bg-white/[0.08] text-[#52525B] dark:text-[#A1A1AA]">
                      {lang === 'vi' ? lick.tagVi : lick.tagEn}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handlePlayLick(lick)}
                    className={`pressable h-7 px-2.5 rounded-lg text-[11px] font-bold flex items-center gap-1 transition ${
                      isLickPlaying
                        ? 'bg-rose-500 text-white'
                        : 'bg-[#18181B] dark:bg-[#F59E0B] text-white dark:text-black'
                    }`}
                  >
                    {isLickPlaying ? (
                      <>
                        <Square className="w-2.5 h-2.5 fill-current" />
                        <span>{lang === 'vi' ? 'Dừng' : 'Stop'}</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-2.5 h-2.5 fill-current" />
                        <span>{lang === 'vi' ? 'Tập theo' : 'Play'}</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1 font-mono text-[11px]">
                  {lick.steps.map((step, sIdx) => {
                    const active = isLickPlaying && runnerActiveMidi === step.midi;
                    return (
                      <React.Fragment key={`${lick.id}-${sIdx}`}>
                        <span
                          className={`px-1.5 py-0.5 rounded font-bold transition ${
                            active
                              ? 'bg-emerald-400 text-black scale-110'
                              : step.role === 'spice'
                              ? 'bg-violet-500/15 text-violet-700 dark:text-violet-300'
                              : step.role === 'root'
                              ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                              : 'bg-black/[0.05] dark:bg-white/[0.07] text-[#3F3F46] dark:text-[#D4D4D8]'
                          }`}
                        >
                          {step.noteName}
                        </span>
                        {sIdx < lick.steps.length - 1 && (
                          <span className="text-[#A1A1AA] text-[10px]">→</span>
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
