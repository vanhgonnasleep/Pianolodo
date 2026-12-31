import React, { useMemo, useState, useEffect } from 'react';
import {
  Language,
  LeftHandSpreadStyle,
  RightHandFullness,
  SpreadSuggestionItem,
  VoicedChord,
} from '../types/harmony';
import {
  buildSpreadSuggestionsForChord,
  RH_FULLNESS_PROFILES,
} from '../engine/chordSpreadEngine';
import { pianoAudioEngine } from '../audio/pianoAudioEngine';
import {
  Play,
  Square,
  Check,
  Sparkles,
  Layers,
  Flame,
  Moon,
  Waves,
} from 'lucide-react';

interface ChordThickeningPanelProps {
  activeChord: VoicedChord | null;
  keyRoot: string;
  bpm: number;
  leftHandSpread: LeftHandSpreadStyle;
  onChangeLeftHandSpread: (style: LeftHandSpreadStyle) => void;
  rightHandFullness: RightHandFullness;
  onChangeRightHandFullness: (fullness: RightHandFullness) => void;
  runnerActiveMidis: number[];
  onRunnerMidisChange: (midis: number[]) => void;
  lang: Language;
}

export const ChordThickeningPanel: React.FC<ChordThickeningPanelProps> = ({
  activeChord,
  keyRoot,
  bpm,
  leftHandSpread,
  onChangeLeftHandSpread,
  rightHandFullness,
  onChangeRightHandFullness,
  runnerActiveMidis,
  onRunnerMidisChange,
  lang,
}) => {
  const [practiceSpeed, setPracticeSpeed] = useState<0.7 | 1.0>(1.0);
  const [playingStyleId, setPlayingStyleId] = useState<LeftHandSpreadStyle | null>(null);

  const suggestions = useMemo(
    () => buildSpreadSuggestionsForChord(activeChord, keyRoot, rightHandFullness, bpm),
    [activeChord, keyRoot, rightHandFullness, bpm]
  );

  useEffect(() => {
    return () => {
      pianoAudioEngine.stopNoteSequence();
    };
  }, []);

  const handleStopAudition = () => {
    pianoAudioEngine.stopNoteSequence();
    setPlayingStyleId(null);
    onRunnerMidisChange([]);
  };

  const handleAuditionSpread = (item: SpreadSuggestionItem) => {
    if (playingStyleId === item.style) {
      handleStopAudition();
      return;
    }
    setPlayingStyleId(item.style);
    pianoAudioEngine.playMultiNoteSequence(
      item.rollSteps.map((s) => ({
        midis: s.midis,
        delaySec: s.delaySec,
        durationSec: s.durationSec,
      })),
      (midis) => onRunnerMidisChange(midis),
      () => {
        setPlayingStyleId(null);
        onRunnerMidisChange([]);
      },
      practiceSpeed
    );
  };

  const applySectionPreset = (lh: LeftHandSpreadStyle, rh: RightHandFullness) => {
    onChangeLeftHandSpread(lh);
    onChangeRightHandFullness(rh);
  };

  return (
    <div className="space-y-4">
      {/* 1. Top Control Strip: 3 Arrangement Presets + Right-Hand Fullness + Practice Speed */}
      <div className="rounded-2xl border border-black/[0.08] dark:border-white/[0.08] bg-[#FFFFFF]/90 dark:bg-[#111420]/90 p-4 md:p-5 space-y-3.5 transition-colors">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-amber-500" />
              <h3 className="text-sm md:text-base font-black text-[#18181B] dark:text-[#FAFAFA]">
                {lang === 'vi'
                  ? `Làm Dày & Rải Hợp Âm ${activeChord?.symbol || 'C'}`
                  : `Chord Spread & Thickening — ${activeChord?.symbol || 'C'}`}
              </h3>
            </div>
            <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] mt-0.5">
              {lang === 'vi'
                ? 'Nghe so sánh A/B từ mỏng (Phiên khúc) đến rải 1–5–8–9–10 dày như nhạc phim, rồi áp dụng ngay cho cả bài.'
                : 'Audition A/B from thin Verse 1–5 to lush 1–5–8–9–10 cinematic rolls, then apply to your full progression.'}
            </p>
          </div>

          {/* Practice Roll Speed (0.7x Slow vs 1.0x Normal) */}
          <div className="flex items-center p-0.5 rounded-lg bg-black/[0.05] dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.09] text-[11px] font-mono font-bold">
            <button
              type="button"
              onClick={() => setPracticeSpeed(0.7)}
              className={`px-2.5 py-1 rounded-md transition ${
                practiceSpeed === 0.7
                  ? 'bg-amber-500 text-black'
                  : 'text-[#71717A] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white'
              }`}
            >
              0.7x {lang === 'vi' ? 'Chậm' : 'Slow'}
            </button>
            <button
              type="button"
              onClick={() => setPracticeSpeed(1.0)}
              className={`px-2.5 py-1 rounded-md transition ${
                practiceSpeed === 1.0
                  ? 'bg-amber-500 text-black'
                  : 'text-[#71717A] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white'
              }`}
            >
              1.0x {lang === 'vi' ? 'Chuẩn' : 'Normal'}
            </button>
          </div>
        </div>

        {/* 1-Click Song Section Presets + Right-Hand Fullness */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-black/[0.06] dark:border-white/[0.07]">
          {/* Song Section Quick Presets */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-[#71717A] dark:text-[#A1A1AA] mr-1">
              {lang === 'vi' ? 'Bố cục đoạn:' : 'Section:'}
            </span>
            <button
              type="button"
              onClick={() => applySectionPreset('power-1-5', 'standard')}
              className={`pressable px-2.5 py-1 rounded-lg border text-xs font-bold flex items-center gap-1.5 transition ${
                leftHandSpread === 'power-1-5' && rightHandFullness === 'standard'
                  ? 'bg-[#18181B] dark:bg-white text-white dark:text-black border-transparent'
                  : 'bg-black/[0.03] dark:bg-white/[0.04] text-[#52525B] dark:text-[#D4D4D8] border-black/[0.08] dark:border-white/[0.08]'
              }`}
            >
              <Moon className="w-3 h-3 text-sky-400" />
              <span>{lang === 'vi' ? 'Phiên khúc (Mỏng)' : 'Verse (Light)'}</span>
            </button>
            <button
              type="button"
              onClick={() => applySectionPreset('ballad-1-5-8-9-10', 'standard')}
              className={`pressable px-2.5 py-1 rounded-lg border text-xs font-bold flex items-center gap-1.5 transition ${
                leftHandSpread === 'ballad-1-5-8-9-10' && rightHandFullness === 'standard'
                  ? 'bg-[#18181B] dark:bg-white text-white dark:text-black border-transparent'
                  : 'bg-black/[0.03] dark:bg-white/[0.04] text-[#52525B] dark:text-[#D4D4D8] border-black/[0.08] dark:border-white/[0.08]'
              }`}
            >
              <Waves className="w-3 h-3 text-emerald-400" />
              <span>{lang === 'vi' ? 'Ballad Rải 10 (Sâu)' : 'Ballad 10th Roll'}</span>
            </button>
            <button
              type="button"
              onClick={() => applySectionPreset('octave-bass-roll', 'octave-double')}
              className={`pressable px-2.5 py-1 rounded-lg border text-xs font-bold flex items-center gap-1.5 transition ${
                leftHandSpread === 'octave-bass-roll' && rightHandFullness === 'octave-double'
                  ? 'bg-[#18181B] dark:bg-white text-white dark:text-black border-transparent'
                  : 'bg-black/[0.03] dark:bg-white/[0.04] text-[#52525B] dark:text-[#D4D4D8] border-black/[0.08] dark:border-white/[0.08]'
              }`}
            >
              <Flame className="w-3 h-3 text-amber-500" />
              <span>{lang === 'vi' ? 'Điệp khúc ([1+8] + Kẹp 8)' : 'Chorus ([1+8] + Double)'}</span>
            </button>
          </div>

          {/* Right-Hand Fullness Selector */}
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold text-[#71717A] dark:text-[#A1A1AA] flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-500" />
              <span>{lang === 'vi' ? 'Tay phải:' : 'Right Hand:'}</span>
            </span>
            <div className="flex items-center p-0.5 rounded-lg bg-black/[0.05] dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.09]">
              {RH_FULLNESS_PROFILES.map((rh) => (
                <button
                  key={rh.id}
                  type="button"
                  title={lang === 'vi' ? rh.tipVi : rh.tipEn}
                  onClick={() => onChangeRightHandFullness(rh.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition ${
                    rightHandFullness === rh.id
                      ? 'bg-amber-500 text-black'
                      : 'text-[#71717A] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white'
                  }`}
                >
                  {lang === 'vi' ? rh.labelVi : rh.labelEn}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 2. 5 Left-Hand Spread & Roll A/B Suggestion Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {suggestions.map((item) => {
          const isApplied = leftHandSpread === item.style;
          const isPlayingThis = playingStyleId === item.style;

          return (
            <div
              key={item.style}
              className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition ${
                isApplied
                  ? 'bg-[#18181B]/[0.04] dark:bg-white/[0.08] border-amber-500/60 shadow-sm'
                  : 'bg-[#FFFFFF]/85 dark:bg-[#111420]/85 border-black/[0.08] dark:border-white/[0.08] hover:border-black/20 dark:hover:border-white/25'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-extrabold text-[#18181B] dark:text-[#FAFAFA]">
                      {lang === 'vi' ? item.profile.titleVi : item.profile.titleEn}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 text-[10px] font-mono font-bold px-2 py-0.5 rounded-md ${
                      isApplied
                        ? 'bg-amber-500 text-black'
                        : 'bg-blue-500/12 text-blue-700 dark:text-blue-300'
                    }`}
                  >
                    {lang === 'vi' ? item.profile.levelTagVi : item.profile.levelTagEn}
                  </span>
                </div>

                {/* Exact Left-Hand Roll Steps (supports grouped [C1+C2] strike + rising roll!) */}
                <div className="flex flex-wrap items-center gap-1 pt-0.5">
                  {item.lhRollDisplaySteps.map((step, idx) => {
                    const isLit =
                      isPlayingThis &&
                      step.midis.length > 0 &&
                      step.midis.every((m) => runnerActiveMidis.includes(m));
                    const isChordGroup = step.midis.length > 1;

                    return (
                      <React.Fragment key={`${item.style}-lh-${idx}`}>
                        <button
                          type="button"
                          onClick={() =>
                            pianoAudioEngine.playMultiNoteSequence([
                              { midis: step.midis, delaySec: 0, durationSec: 0.7 },
                            ])
                          }
                          className={`px-2 py-1 rounded-lg border font-mono text-[11px] font-bold flex items-center gap-1 transition ${
                            isLit
                              ? 'bg-emerald-400 text-black border-emerald-300 scale-105'
                              : isChordGroup
                              ? 'bg-amber-500/15 border-amber-500/45 text-amber-700 dark:text-amber-300 hover:bg-amber-500/25'
                              : 'bg-blue-500/10 border-blue-500/30 text-blue-700 dark:text-blue-300 hover:bg-blue-500/20'
                          }`}
                          title={`${step.label} — Ngón ${step.fingerLabel}`}
                        >
                          <span>{step.label}</span>
                          <span className="text-[9px] px-1 rounded bg-black/10 dark:bg-white/15">
                            {step.fingerLabel}
                          </span>
                        </button>
                        {idx < item.lhRollDisplaySteps.length - 1 && (
                          <span className="text-[#A1A1AA] text-[10px]">→</span>
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>

                <p className="text-[11px] text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
                  {lang === 'vi' ? item.profile.tipVi : item.profile.tipEn}
                </p>
              </div>

              {/* Action Buttons: Audition Roll + Apply to Whole Song */}
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleAuditionSpread(item)}
                  className={`pressable flex-1 h-8 px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition ${
                    isPlayingThis
                      ? 'bg-rose-500 text-white border-rose-400'
                      : 'bg-black/[0.04] dark:bg-white/[0.06] border-black/[0.08] dark:border-white/[0.1] text-[#18181B] dark:text-white hover:border-amber-500/50'
                  }`}
                >
                  {isPlayingThis ? (
                    <>
                      <Square className="w-3 h-3 fill-current" />
                      <span>{lang === 'vi' ? 'Dừng' : 'Stop'}</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3 h-3 fill-current" />
                      <span>{lang === 'vi' ? 'Nghe & Rải' : 'Audition Roll'}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onChangeLeftHandSpread(item.style)}
                  className={`pressable h-8 px-3 rounded-xl text-xs font-extrabold flex items-center gap-1 transition ${
                    isApplied
                      ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/45'
                      : 'bg-[#18181B] dark:bg-[#F59E0B] text-white dark:text-black hover:opacity-90'
                  }`}
                >
                  {isApplied && <Check className="w-3.5 h-3.5" />}
                  <span>
                    {isApplied
                      ? lang === 'vi'
                        ? 'Đang dùng'
                        : 'Active'
                      : lang === 'vi'
                      ? 'Áp dụng'
                      : 'Apply'}
                  </span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
