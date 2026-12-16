import React, { useState } from 'react';
import { BridgeCandidate, GroovePatternId, Language, VibeId, VoicedChord } from '../types/harmony';
import { getBridgeCandidates } from '../engine/bridgeSuggester';
import { t } from '../i18n/translations';
import { MiniPianoPopover } from './MiniPianoPopover';
import {
  Play,
  Plus,
  X,
  Download,
  Share2,
  BookmarkPlus,
  Sparkles,
} from 'lucide-react';

interface ChordTimelineProps {
  originalChords: VoicedChord[];
  reharmonizedChords: VoicedChord[];
  activeChordIndex: number;
  onSelectChord: (index: number) => void;
  isPlaying: boolean;
  playingIndex: number | null;
  playingMode: 'original' | 'reharmonized' | null;
  onPlayOriginal: () => void;
  onPlayReharmonized: () => void;
  onStop: () => void;
  groove: GroovePatternId;
  onGrooveChange: (g: GroovePatternId) => void;
  bpm: number;
  onBpmChange: (bpm: number) => void;
  onInsertBridge: (indexAfter: number, candidate: BridgeCandidate) => void;
  onRemoveChordAt?: (index: number) => void;
  onExportMidi?: () => void;
  onShareUrl?: () => void;
  onSaveSong?: () => void;
  keyRoot: string;
  vibe: VibeId;
  lang: Language;
  onHoverChord?: (chord: VoicedChord, multiChords?: VoicedChord[], label?: string) => void;
  onLeaveHover?: () => void;
}

export const ChordTimeline: React.FC<ChordTimelineProps> = ({
  reharmonizedChords,
  activeChordIndex,
  onSelectChord,
  isPlaying,
  playingIndex,
  onPlayOriginal,
  onInsertBridge,
  onRemoveChordAt,
  onExportMidi,
  onShareUrl,
  onSaveSong,
  keyRoot,
  vibe,
  lang,
  onHoverChord,
  onLeaveHover,
}) => {
  const [selectedBridgeSlot, setSelectedBridgeSlot] = useState<number | null>(null);
  const [hoveredTimelineIdx, setHoveredTimelineIdx] = useState<number | null>(null);

  const openBridgeModal = (idx: number) => {
    setSelectedBridgeSlot(idx);
  };

  const closeBridgeModal = () => {
    setSelectedBridgeSlot(null);
    onLeaveHover?.();
  };

  const bridgeCandidates: BridgeCandidate[] =
    selectedBridgeSlot !== null && selectedBridgeSlot < reharmonizedChords.length - 1
      ? getBridgeCandidates(
          reharmonizedChords[selectedBridgeSlot],
          reharmonizedChords[selectedBridgeSlot + 1],
          keyRoot,
          vibe
        )
      : [];

  return (
    <div className="space-y-3 overflow-visible">
      {/* Clean Hardware Chord Pads Row + Minimal Right Utility Icons */}
      <div className="flex items-center justify-between gap-3">
        {/* Tactile Chord Pads */}
        <div className="flex items-center gap-2 overflow-x-auto py-1.5 scrollbar-thin flex-1">
          {reharmonizedChords.map((chord, idx) => {
            const isActive = activeChordIndex === idx;
            const isChordPlaying = isPlaying && playingIndex === idx;
            const isBridge = chord.functionRole === 'passing-bridge';
            const isHovered = hoveredTimelineIdx === idx;

            return (
              <React.Fragment key={chord.id || idx}>
                <div
                  onClick={() => onSelectChord(idx)}
                  onMouseEnter={() => {
                    setHoveredTimelineIdx(idx);
                    onHoverChord?.(chord, undefined, chord.symbol);
                  }}
                  onMouseLeave={() => {
                    setHoveredTimelineIdx(null);
                    onLeaveHover?.();
                  }}
                  className={`group pressable relative flex-shrink-0 cursor-pointer rounded-xl px-4 py-2.5 border transition-all duration-150 select-none min-w-[96px] ${
                    isChordPlaying
                      ? 'bg-[#F59E0B] text-black border-[#FBBF24] shadow-[0_0_24px_rgba(245,158,11,0.45)] scale-[1.03]'
                      : isActive
                      ? 'bg-[#18181B] dark:bg-white/[0.12] text-white border-[#18181B] dark:border-amber-400/70 shadow-sm'
                      : 'bg-[#FFFFFF]/80 dark:bg-[#111420]/80 text-[#18181B] dark:text-[#E4E4E7] border-black/[0.08] dark:border-white/[0.08] hover:border-black/20 dark:hover:border-white/25'
                  }`}
                >
                  {/* Hover Delete Button */}
                  {onRemoveChordAt && reharmonizedChords.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveChordAt(idx);
                      }}
                      title={lang === 'vi' ? 'Xóa hợp âm' : 'Remove chord'}
                      className="opacity-0 group-hover:opacity-100 absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-rose-500 text-white flex items-center justify-center shadow transition z-20"
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  )}

                  {isHovered && !isActive && (
                    <MiniPianoPopover chord={chord} align="top" className="left-0" />
                  )}

                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono font-bold mb-0.5">
                    <span
                      className={
                        isChordPlaying
                          ? 'text-black/75'
                          : isBridge
                          ? 'text-emerald-500 dark:text-emerald-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }
                    >
                      {chord.romanDegree}
                    </span>
                    {isBridge && (
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" title="Passing chord" />
                    )}
                  </div>

                  <div className="text-lg font-extrabold tracking-tight font-mono leading-tight">
                    {chord.symbol}
                  </div>
                </div>

                {/* Minimal [+] Bridge Slot */}
                {idx < reharmonizedChords.length - 1 && (
                  <button
                    type="button"
                    onClick={() => openBridgeModal(idx)}
                    title={t('bridgeTooltip', lang)}
                    className="pressable flex-shrink-0 w-6 h-6 rounded-full bg-black/[0.04] dark:bg-white/[0.04] hover:bg-amber-500/20 hover:text-amber-500 text-[#A1A1AA] border border-black/[0.07] dark:border-white/[0.08] flex items-center justify-center transition"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Minimal Compact Action Icons (Zero Clutter) */}
        <div className="hidden sm:flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onPlayOriginal}
            title={lang === 'vi' ? 'So sánh bản gốc (A)' : 'Play Original'}
            className="h-8 px-2.5 rounded-lg bg-black/[0.04] dark:bg-white/[0.04] hover:bg-black/[0.08] dark:hover:bg-white/[0.1] border border-black/[0.07] dark:border-white/[0.08] text-[11px] font-semibold text-[#71717A] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white flex items-center gap-1 transition"
          >
            <Play className="w-3 h-3" />
            <span>A</span>
          </button>

          {onSaveSong && (
            <button
              type="button"
              onClick={onSaveSong}
              title={lang === 'vi' ? 'Lưu bài' : 'Save'}
              className="w-8 h-8 rounded-lg bg-black/[0.04] dark:bg-white/[0.04] hover:bg-amber-500/15 hover:text-amber-500 border border-black/[0.07] dark:border-white/[0.08] text-[#71717A] dark:text-[#A1A1AA] flex items-center justify-center transition"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
            </button>
          )}

          {onExportMidi && (
            <button
              type="button"
              onClick={onExportMidi}
              title={lang === 'vi' ? 'Xuất file .MID' : 'Export .MID'}
              className="h-8 px-2 rounded-lg bg-black/[0.04] dark:bg-white/[0.04] hover:bg-black/[0.08] dark:hover:bg-white/[0.1] border border-black/[0.07] dark:border-white/[0.08] text-[11px] font-mono font-bold text-[#71717A] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white flex items-center gap-1 transition"
            >
              <Download className="w-3 h-3" />
              <span>MID</span>
            </button>
          )}

          {onShareUrl && (
            <button
              type="button"
              onClick={onShareUrl}
              title={lang === 'vi' ? 'Chia sẻ link' : 'Share'}
              className="w-8 h-8 rounded-lg bg-black/[0.04] dark:bg-white/[0.04] hover:bg-black/[0.08] dark:hover:bg-white/[0.1] border border-black/[0.07] dark:border-white/[0.08] text-[#71717A] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white flex items-center justify-center transition"
            >
              <Share2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Bridge Candidates Picker Popover */}
      {selectedBridgeSlot !== null && (
        <div className="p-4 rounded-2xl bg-[#FFFFFF] dark:bg-[#141722] border border-amber-500/40 shadow-2xl space-y-3 popover-spring">
          <div className="flex items-center justify-between pb-2 border-b border-black/10 dark:border-white/10">
            <div className="flex items-center gap-2 text-xs font-bold text-[#18181B] dark:text-white">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>
                {reharmonizedChords[selectedBridgeSlot]?.symbol} → {reharmonizedChords[selectedBridgeSlot + 1]?.symbol}
              </span>
            </div>
            <button
              type="button"
              onClick={closeBridgeModal}
              className="p-1 rounded-lg text-[#71717A] hover:text-[#18181B] dark:hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 max-h-[240px] overflow-y-auto pr-1">
            {bridgeCandidates.map((cand) => (
              <div
                key={cand.id}
                onMouseEnter={() => onHoverChord?.(cand.previewChord, undefined, cand.symbol)}
                onMouseLeave={() => onLeaveHover?.()}
                className="p-3 rounded-xl bg-black/[0.02] dark:bg-white/[0.04] border border-black/[0.07] dark:border-white/[0.08] hover:border-amber-500/60 transition flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-extrabold font-mono text-amber-600 dark:text-amber-400">
                      {cand.symbol}
                    </span>
                    <span className="text-[10px] font-mono text-[#71717A] dark:text-[#A1A1AA]">
                      {cand.romanDegree}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] line-clamp-2 mt-1">
                    {lang === 'vi' ? cand.whySmooth : cand.whySmoothEn}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onInsertBridge(selectedBridgeSlot, cand);
                    closeBridgeModal();
                  }}
                  className="pressable w-full py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold transition"
                >
                  {t('insertBridgeBtn', lang)}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
