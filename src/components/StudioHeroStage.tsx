import React from 'react';
import {
  Language,
  PresetProgression,
  SpiceLevel,
  VibeId,
  VoicedChord,
  VoicingTopology,
} from '../types/harmony';
import { PRESET_PROGRESSIONS } from '../data/presetProgressions';
import { DetectedChordResult } from '../engine/reverseChordDetector';
import { Headphones, Plus, Keyboard } from 'lucide-react';

interface StudioHeroStageProps {
  activeChord: VoicedChord | null;
  rawInput: string;
  onInputChange: (val: string) => void;
  vibe: VibeId;
  onVibeChange: (vibe: VibeId) => void;
  spiceLevel: SpiceLevel;
  onSpiceChange: (level: SpiceLevel) => void;
  voicingTopology: VoicingTopology;
  onVoicingTopologyChange: (topology: VoicingTopology) => void;
  onSelectPreset: (preset: PresetProgression) => void;
  onOpenSongAnalyzer?: () => void;
  detectedChord?: DetectedChordResult | null;
  onAppendDetectedChord?: (symbol: string) => void;
  lang: Language;
}

const COMPACT_VIBES: Array<{ id: VibeId; label: string }> = [
  { id: 'pop-ballad', label: 'Ballad' },
  { id: 'rnb-neosoul', label: 'R&B' },
  { id: 'jazz-bossa', label: 'Jazz' },
  { id: 'cinematic-sad', label: 'Cinema' },
];

function getMoodSpotlightColor(chord: VoicedChord | null): string {
  if (!chord) return 'rgba(245, 158, 11, 0.16)';
  if (chord.functionRole === 'passing-bridge') return 'rgba(16, 185, 129, 0.18)';
  const roman = chord.romanDegree.toLowerCase();
  if (roman.startsWith('v') && !roman.startsWith('vi')) return 'rgba(244, 63, 94, 0.18)'; // Dominant tension -> Warm Rose
  if (roman.startsWith('ii') || roman.startsWith('vi') || roman.startsWith('iii')) {
    return 'rgba(99, 102, 241, 0.20)'; // Minor color -> Dreamy Indigo
  }
  if (roman.startsWith('iv')) return 'rgba(56, 189, 248, 0.18)'; // Subdominant -> Sky
  return 'rgba(245, 158, 11, 0.20)'; // Tonic -> Warm Gold
}

export const StudioHeroStage: React.FC<StudioHeroStageProps> = ({
  activeChord,
  rawInput,
  onInputChange,
  vibe,
  onVibeChange,
  spiceLevel,
  onSpiceChange,
  voicingTopology,
  onVoicingTopologyChange,
  onSelectPreset,
  onOpenSongAnalyzer,
  detectedChord,
  onAppendDetectedChord,
  lang,
}) => {
  const moodGlow = getMoodSpotlightColor(activeChord);
  const lhText = activeChord?.leftHand.map((n) => n.noteName).join(' · ') || '—';
  const rhText = activeChord?.rightHand.map((n) => n.noteName).join(' · ') || '—';

  // Keep only 6 concise quick-pick presets with ultra-short numeric labels (zero text clutter!)
  const quickPresets = PRESET_PROGRESSIONS.slice(0, 6);

  return (
    <section
      aria-label="Trợ Lý Hòa Thanh"
      className="relative rounded-2xl overflow-hidden border border-black/[0.07] dark:border-white/[0.08] bg-[#FFFFFF]/80 dark:bg-[#111420]/90 backdrop-blur-xl px-5 py-4 md:px-7 md:py-5 transition-all duration-500"
    >
      {/* Dynamic Mood-Reactive Spotlight behind the Hero Chord */}
      <div
        className="pointer-events-none absolute -left-16 -top-20 w-80 h-80 rounded-full blur-[90px] transition-all duration-700"
        style={{ background: `radial-gradient(circle, ${moodGlow} 0%, transparent 70%)` }}
        aria-hidden="true"
      />

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        {/* LEFT (5 cols): GIANT Editorial Chord Spotlight — Instrument First! */}
        <div className="lg:col-span-5 flex items-center justify-between lg:justify-start gap-5">
          <div>
            <div className="flex items-baseline gap-2.5">
              <span className="text-4xl md:text-5xl font-black tracking-tight text-[#18181B] dark:text-[#FAFAFA] font-mono leading-none">
                {activeChord?.symbol || 'Cmaj9'}
              </span>
              <span className="text-sm font-mono font-bold text-amber-600 dark:text-amber-400">
                {activeChord?.romanDegree || 'I'}
              </span>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs font-mono">
              <span className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                {lhText}
              </span>
              <span className="text-black/15 dark:text-white/15">|</span>
              <span className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                {rhText}
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT (7 cols): Crisp Command Bar (Input + Vibe + Spice + Clean Short Presets) */}
        <div className="lg:col-span-7 space-y-2.5">
          {/* Row 1: Progression Input + Voicing Select */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                value={rawInput}
                onChange={(e) => onInputChange(e.target.value)}
                aria-label="Nhập vòng hợp âm"
                placeholder="2 - 5 - 1  hoặc  C - Am - F - G"
                className="w-full h-10 bg-black/[0.03] dark:bg-[#090B12] border border-black/[0.09] dark:border-white/[0.1] rounded-xl pl-3.5 pr-28 text-sm md:text-base font-bold font-mono tracking-wide text-[#18181B] dark:text-[#FAFAFA] focus:outline-none focus:border-amber-500 transition"
              />
              {onOpenSongAnalyzer && (
                <button
                  type="button"
                  onClick={onOpenSongAnalyzer}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 h-7 px-2.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-600 dark:text-sky-400 text-[11px] font-bold flex items-center gap-1 transition"
                >
                  <Headphones className="w-3.5 h-3.5" />
                  <span>{lang === 'vi' ? 'Tách Nhạc' : 'Audio'}</span>
                </button>
              )}
            </div>

            <select
              value={voicingTopology}
              onChange={(e) => onVoicingTopologyChange(e.target.value as VoicingTopology)}
              aria-label="Voicing"
              className="h-10 bg-black/[0.03] dark:bg-[#090B12] border border-black/[0.09] dark:border-white/[0.1] rounded-xl px-3 text-xs font-semibold text-[#18181B] dark:text-[#E4E4E7] focus:outline-none focus:border-amber-500 cursor-pointer shrink-0"
            >
              <option value="ergonomic-split" className="bg-white text-[#18181B] dark:bg-[#111420] dark:text-white">Split Voicing</option>
              <option value="rootless-a" className="bg-white text-[#18181B] dark:bg-[#111420] dark:text-white">Rootless A</option>
              <option value="rootless-b" className="bg-white text-[#18181B] dark:bg-[#111420] dark:text-white">Rootless B</option>
              <option value="drop-2" className="bg-white text-[#18181B] dark:bg-[#111420] dark:text-white">Drop-2</option>
              <option value="quartal" className="bg-white text-[#18181B] dark:bg-[#111420] dark:text-white">Quartal 4ths</option>
            </select>
          </div>

          {/* Row 2: Ultra-Clean Vibe Switcher + Spice + Short Preset Chips */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {/* 4 One-Word Vibe Pills */}
              <div className="flex items-center bg-black/[0.04] dark:bg-white/[0.04] p-0.5 rounded-lg border border-black/[0.06] dark:border-white/[0.07]">
                {COMPACT_VIBES.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => onVibeChange(v.id)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition ${
                      vibe === v.id
                        ? 'bg-[#18181B] dark:bg-white text-white dark:text-black shadow-xs'
                        : 'text-[#71717A] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white'
                    }`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>

              {/* Minimal Spice Level 1-2-3 */}
              <div className="flex items-center bg-black/[0.04] dark:bg-white/[0.04] p-0.5 rounded-lg border border-black/[0.06] dark:border-white/[0.07]" title="Độ màu hợp âm (1-3)">
                {([1, 2, 3] as SpiceLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => onSpiceChange(lvl)}
                    className={`w-6 py-1 rounded-md text-[11px] font-mono font-bold transition ${
                      spiceLevel === lvl
                        ? 'bg-amber-500 text-black'
                        : 'text-[#71717A] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            {/* Clean Numeric-Only Preset Chips (Zero Verbose Parenthetical Slop!) */}
            <div className="flex flex-wrap items-center gap-1">
              {quickPresets.map((preset) => {
                const isSelected = rawInput.trim() === preset.degreeInput.trim();
                const shortLabel = preset.id === 'preset-canon' ? 'Canon' : preset.degreeInput;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    title={lang === 'vi' ? preset.nameVi : preset.nameEn}
                    onClick={() => onSelectPreset(preset)}
                    className={`px-2 py-1 rounded-md text-[11px] font-mono font-semibold transition border ${
                      isSelected
                        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/50'
                        : 'bg-transparent text-[#71717A] dark:text-[#A1A1AA] border-black/[0.08] dark:border-white/[0.08] hover:border-black/20 dark:hover:border-white/25 hover:text-[#18181B] dark:hover:text-white'
                    }`}
                  >
                    {shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live QWERTY / MIDI Detected Chord Strip (Only appears while pressing keys!) */}
          {detectedChord && (
            <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs">
              <div className="flex items-center gap-2 font-mono">
                <Keyboard className="w-3.5 h-3.5 text-amber-500" />
                <strong className="text-amber-600 dark:text-amber-400">{detectedChord.chordSymbol}</strong>
                <span className="text-[#71717A] dark:text-[#A1A1AA] text-[11px]">
                  {detectedChord.notes.join(' · ')}
                </span>
              </div>
              {onAppendDetectedChord && (
                <button
                  type="button"
                  onClick={() => onAppendDetectedChord(detectedChord.chordSymbol)}
                  className="px-2 py-0.5 rounded-md bg-amber-500 text-black font-bold text-[11px] flex items-center gap-0.5"
                >
                  <Plus className="w-3 h-3" />
                  <span>{lang === 'vi' ? 'Thêm' : 'Add'}</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
