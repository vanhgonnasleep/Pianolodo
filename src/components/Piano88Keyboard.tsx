import React, { useEffect, useRef, useMemo, useState } from 'react';
import { Language, ScaleNoteInfo, VoicedChord } from '../types/harmony';
import { pianoAudioEngine } from '../audio/pianoAudioEngine';
import { t } from '../i18n/translations';
import { Lock, Eye, Sparkles, Hand, Music } from 'lucide-react';

export interface ScaleOverlayConfig {
  enabled: boolean;
  label: string;
  notesByMidi: Map<number, ScaleNoteInfo>;
  dimOutOfScale: boolean;
  activeRunnerMidi?: number | null;
  activeRunnerMidis?: number[];
  qwertyLabelsByMidi?: Map<number, string>;
}

interface Piano88KeyboardProps {
  activeChord: VoicedChord | null;
  previewChord?: VoicedChord | null;
  previewSource?: 'hover' | 'audition' | null;
  liveMidis?: number[];
  lang?: Language;
  scaleOverlay?: ScaleOverlayConfig;
  onToggleScaleOverlay?: () => void;
}

interface KeyData {
  midi: number;
  noteName: string;
  isBlack: boolean;
  whiteIndex: number;
}

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const ALL_88_KEYS: KeyData[] = [];

let whiteCount = 0;
for (let midi = 21; midi <= 108; midi++) {
  const pc = midi % 12;
  const octave = Math.floor(midi / 12) - 1;
  const name = `${NOTE_NAMES[pc]}${octave}`;
  const isBlack = [1, 3, 6, 8, 10].includes(pc);
  ALL_88_KEYS.push({
    midi,
    noteName: name,
    isBlack,
    whiteIndex: isBlack ? -1 : whiteCount++,
  });
}

export const Piano88Keyboard: React.FC<Piano88KeyboardProps> = ({
  activeChord,
  previewChord = null,
  previewSource = null,
  liveMidis = [],
  lang = 'vi',
  scaleOverlay,
  onToggleScaleOverlay,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [showFingering, setShowFingering] = useState<boolean>(true);

  const whiteKeyWidth = 24;
  const whiteKeyHeight = 132;
  const blackKeyWidth = 14;
  const blackKeyHeight = 84;

  // Active Chord Note Sets
  const lhMidis = useMemo(
    () => new Set(activeChord?.leftHand.map((n) => n.midi) || []),
    [activeChord]
  );
  const rhMidis = useMemo(
    () => new Set(activeChord?.rightHand.map((n) => n.midi) || []),
    [activeChord]
  );

  // Preview Chord Note Sets (Ghost Voicing)
  const previewLhMidis = useMemo(
    () => new Set(previewChord?.leftHand.map((n) => n.midi) || []),
    [previewChord]
  );
  const previewRhMidis = useMemo(
    () => new Set(previewChord?.rightHand.map((n) => n.midi) || []),
    [previewChord]
  );

  const liveMidiSet = useMemo(() => new Set(liveMidis), [liveMidis]);

  // Suggested Finger Numbering Map
  const fingerMap = useMemo(() => {
    const map = new Map<number, { finger: number; hand: 'L' | 'R' }>();
    if (!activeChord) return map;

    // Left hand fingering (supports 1-5, 1-5-8, 1-5-10, and 5-note 1-5-8-9-10 cross-over roll)
    const lhSorted = [...activeChord.leftHand].sort((a, b) => a.midi - b.midi);
    if (lhSorted.length === 1) {
      map.set(lhSorted[0].midi, { finger: 5, hand: 'L' });
    } else if (lhSorted.length === 2) {
      map.set(lhSorted[0].midi, { finger: 5, hand: 'L' }); // 5 on bass
      map.set(lhSorted[1].midi, { finger: 1, hand: 'L' }); // 1 on fifth/octave
    } else if (lhSorted.length === 3) {
      map.set(lhSorted[0].midi, { finger: 5, hand: 'L' });
      map.set(lhSorted[1].midi, { finger: 2, hand: 'L' });
      map.set(lhSorted[2].midi, { finger: 1, hand: 'L' });
    } else if (lhSorted.length >= 4) {
      const pattern = [5, 2, 1, 2, 1];
      lhSorted.forEach((n, idx) => {
        map.set(n.midi, { finger: pattern[idx] ?? 1, hand: 'L' });
      });
    }

    // Right hand fingering
    const rhSorted = [...activeChord.rightHand].sort((a, b) => a.midi - b.midi);
    if (rhSorted.length === 1) {
      map.set(rhSorted[0].midi, { finger: 1, hand: 'R' });
    } else if (rhSorted.length === 2) {
      map.set(rhSorted[0].midi, { finger: 1, hand: 'R' });
      map.set(rhSorted[1].midi, { finger: 5, hand: 'R' });
    } else if (rhSorted.length === 3) {
      map.set(rhSorted[0].midi, { finger: 1, hand: 'R' });
      map.set(rhSorted[1].midi, { finger: 3, hand: 'R' });
      map.set(rhSorted[2].midi, { finger: 5, hand: 'R' });
    } else if (rhSorted.length === 4) {
      map.set(rhSorted[0].midi, { finger: 1, hand: 'R' });
      map.set(rhSorted[1].midi, { finger: 2, hand: 'R' });
      map.set(rhSorted[2].midi, { finger: 4, hand: 'R' });
      map.set(rhSorted[3].midi, { finger: 5, hand: 'R' });
    } else if (rhSorted.length >= 5) {
      rhSorted.forEach((n, idx) => {
        map.set(n.midi, { finger: Math.min(5, idx + 1), hand: 'R' });
      });
    }

    return map;
  }, [activeChord]);

  // Auto-scroll piano container to center active / preview chord
  useEffect(() => {
    if (!containerRef.current) return;
    const targetChord = previewChord || activeChord;
    if (!targetChord) return;

    const allNotes = [...targetChord.leftHand, ...targetChord.rightHand];
    if (allNotes.length === 0) return;

    const avgMidi =
      allNotes.reduce((acc, curr) => acc + curr.midi, 0) / allNotes.length;

    const keyObj = ALL_88_KEYS.find((k) => k.midi === Math.round(avgMidi));
    if (keyObj) {
      const whiteIdx =
        keyObj.whiteIndex !== -1
          ? keyObj.whiteIndex
          : (ALL_88_KEYS.find((k) => k.midi === keyObj.midi - 1)?.whiteIndex ?? 20);

      const targetX = whiteIdx * whiteKeyWidth - containerRef.current.clientWidth / 2 + 50;
      if (typeof containerRef.current.scrollTo === 'function') {
        containerRef.current.scrollTo({
          left: Math.max(0, targetX),
          behavior: 'smooth',
        });
      } else {
        containerRef.current.scrollLeft = Math.max(0, targetX);
      }
    }
  }, [activeChord?.id, previewChord?.id]);

  const keptMidis = new Set<number>();
  const movedMap = new Map<number, number>();

  if (activeChord) {
    const diff = activeChord.voiceLeading;
    diff.keptNotes.forEach((nStr) => {
      const found = activeChord.rightHand.find((n) => n.noteName === nStr);
      if (found) keptMidis.add(found.midi);
    });

    diff.movedNotes.forEach((m) => {
      const found = activeChord.rightHand.find((n) => n.noteName === m.toNote);
      if (found) movedMap.set(found.midi, m.semitones);
    });
  }

  // Calculate Voice-Leading Vector Arcs (Current -> Preview)
  const voiceLeadingArcs = useMemo(() => {
    if (!activeChord || !previewChord || activeChord.id === previewChord.id) return [];

    const arcs: Array<{
      x1: number;
      x2: number;
      color: string;
      isKept: boolean;
      semitones: number;
    }> = [];

    const getKeyCenter = (midi: number) => {
      const keyObj = ALL_88_KEYS.find((k) => k.midi === midi);
      if (!keyObj) return 0;
      if (!keyObj.isBlack) {
        return keyObj.whiteIndex * whiteKeyWidth + whiteKeyWidth / 2;
      }
      const prevWhite = ALL_88_KEYS.filter((k) => !k.isBlack && k.midi < midi).pop();
      const prevWhiteIdx = prevWhite ? prevWhite.whiteIndex : 0;
      return (prevWhiteIdx + 1) * whiteKeyWidth;
    };

    const previewDiff = previewChord.voiceLeading;
    if (previewDiff) {
      previewDiff.keptNotes.forEach((noteStr) => {
        const found = previewChord.rightHand.find((n) => n.noteName === noteStr);
        if (found) {
          const x = getKeyCenter(found.midi);
          arcs.push({
            x1: x,
            x2: x,
            color: '#10B981',
            isKept: true,
            semitones: 0,
          });
        }
      });

      previewDiff.movedNotes.forEach((move) => {
        const fromFound = activeChord.rightHand.find((n) => n.noteName === move.fromNote);
        const toFound = previewChord.rightHand.find((n) => n.noteName === move.toNote);
        if (fromFound && toFound) {
          const x1 = getKeyCenter(fromFound.midi);
          const x2 = getKeyCenter(toFound.midi);
          const color = Math.abs(move.semitones) <= 2 ? '#3B82F6' : '#EF4444';
          arcs.push({
            x1,
            x2,
            color,
            isKept: false,
            semitones: move.semitones,
          });
        }
      });
    }

    return arcs;
  }, [activeChord, previewChord]);

  const handlePlayKey = (midi: number) => {
    const keyObj = ALL_88_KEYS.find((k) => k.midi === midi);
    if (!keyObj) return;
    pianoAudioEngine.playNote(keyObj.noteName, '4n');
  };

  return (
    <div className="rounded-2xl border border-black/[0.08] dark:border-white/[0.09] bg-[#FFFFFF]/90 dark:bg-[#0D101B] p-3.5 md:p-4 shadow-xl space-y-2.5 transition-colors">
      {/* Ultra-Clean Minimal Keyboard Header (Zero Text Clutter!) */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs px-1">
        <div className="flex flex-wrap items-center gap-3.5">
          <span className="flex items-center gap-1.5 font-semibold text-blue-600 dark:text-blue-400">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block" />
            {t('leftHand', lang)}
          </span>
          <span className="flex items-center gap-1.5 font-semibold text-amber-600 dark:text-amber-400">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" />
            {t('rightHand', lang)}
          </span>
          <span className="hidden sm:flex items-center gap-1 text-[#71717A] dark:text-[#A1A1AA]">
            <Lock className="w-3 h-3 text-amber-500" />
            {t('keptNotesLegend', lang)}
          </span>
          {scaleOverlay?.enabled && (
            <div className="hidden md:flex items-center gap-2.5 pl-2 border-l border-black/10 dark:border-white/10 text-[11px]">
              <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                {scaleOverlay.label}
              </span>
              <span className="flex items-center gap-1 text-[#71717A] dark:text-[#A1A1AA]">
                <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" />
                {lang === 'vi' ? 'Nốt chủ' : 'Root'}
              </span>
              <span className="flex items-center gap-1 text-[#71717A] dark:text-[#A1A1AA]">
                <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
                {lang === 'vi' ? 'An toàn' : 'Safe'}
              </span>
              <span className="flex items-center gap-1 text-[#71717A] dark:text-[#A1A1AA]">
                <span className="w-2 h-2 rounded-full bg-violet-400 inline-block" />
                {lang === 'vi' ? 'Luyến' : 'Spice'}
              </span>
            </div>
          )}
          {previewChord && (
            <span className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-500/15 text-sky-600 dark:text-sky-400 font-mono text-[11px] font-bold">
              {previewSource === 'audition' ? (
                <Sparkles className="w-3 h-3" />
              ) : (
                <Eye className="w-3 h-3" />
              )}
              <span>{previewChord.symbol}</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {onToggleScaleOverlay && (
            <button
              type="button"
              onClick={onToggleScaleOverlay}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
                scaleOverlay?.enabled
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/45'
                  : 'bg-black/[0.03] dark:bg-white/[0.04] text-[#71717A] dark:text-[#A1A1AA] border-black/[0.08] dark:border-white/[0.08] hover:text-[#18181B] dark:hover:text-white'
              }`}
              title={lang === 'vi' ? 'Bật/tắt đèn dẫn đường Scale trên phím' : 'Toggle Scale Guide Overlay'}
            >
              <Music className="w-3 h-3" />
              <span>Scale</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowFingering((prev) => !prev)}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
              showFingering
                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40'
                : 'bg-black/[0.03] dark:bg-white/[0.04] text-[#71717A] dark:text-[#A1A1AA] border-black/[0.08] dark:border-white/[0.08]'
            }`}
            title="Số ngón tay (1-5)"
          >
            <Hand className="w-3 h-3" />
            <span>{lang === 'vi' ? 'Số ngón' : 'Fingers'}</span>
          </button>
        </div>
      </div>

      {/* Hardware Piano Frame with Subtle Steinway Crimson Felt Strip */}
      <div className="rounded-xl overflow-hidden border border-black/15 dark:border-white/10 bg-[#ECEAE4] dark:bg-[#06070B] shadow-inner">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#581C1C] via-[#991B1B] to-[#581C1C] opacity-85" />
        <div
          ref={containerRef}
          className="overflow-x-auto px-3 pb-3 pt-1 scrollbar-thin relative"
        >
        <div
          className="relative select-none mx-auto"
          style={{ width: `${whiteCount * whiteKeyWidth}px`, height: `${whiteKeyHeight + 24}px` }}
        >
          {/* SVG Voice-Leading Arcs Overlay */}
          {voiceLeadingArcs.length > 0 && (
            <svg
              className="absolute top-0 left-0 w-full h-[24px] pointer-events-none z-30"
              style={{ width: `${whiteCount * whiteKeyWidth}px` }}
            >
              {voiceLeadingArcs.map((arc, i) => {
                if (arc.isKept) {
                  return (
                    <circle
                      key={`arc-${i}`}
                      cx={arc.x1}
                      cy={12}
                      r={4}
                      fill={arc.color}
                      stroke="#FFFFFF"
                      strokeWidth={1.5}
                    />
                  );
                }
                const midX = (arc.x1 + arc.x2) / 2;
                return (
                  <g key={`arc-${i}`}>
                    <path
                      d={`M ${arc.x1} 22 Q ${midX} 2 ${arc.x2} 22`}
                      fill="none"
                      stroke={arc.color}
                      strokeWidth={2}
                      strokeDasharray="3,2"
                      opacity={0.85}
                    />
                    <circle cx={arc.x2} cy={20} r={3} fill={arc.color} />
                  </g>
                );
              })}
            </svg>
          )}

          {/* Keys Canvas offset by 24px for Voice Leading Arcs */}
          <div className="relative" style={{ top: '24px' }}>
            {/* 1. White keys */}
            {ALL_88_KEYS.filter((k) => !k.isBlack).map((k) => {
              const isLH = lhMidis.has(k.midi);
              const isRH = rhMidis.has(k.midi);
              const isGhostLH = !isLH && previewLhMidis.has(k.midi);
              const isGhostRH = !isRH && previewRhMidis.has(k.midi);
              const isLive = liveMidiSet.has(k.midi);
              const isRunnerActive =
                scaleOverlay?.activeRunnerMidi === k.midi ||
                Boolean(scaleOverlay?.activeRunnerMidis?.includes(k.midi));
              const scaleNote = scaleOverlay?.enabled ? scaleOverlay.notesByMidi.get(k.midi) : undefined;
              const isDimmed = Boolean(
                scaleOverlay?.enabled &&
                  scaleOverlay.dimOutOfScale &&
                  !scaleNote &&
                  !isLH &&
                  !isRH &&
                  !isLive &&
                  !isRunnerActive
              );
              const qwertyCap = scaleOverlay?.qwertyLabelsByMidi?.get(k.midi);
              const isKept = keptMidis.has(k.midi);
              const moved = movedMap.get(k.midi);
              const fingering = fingerMap.get(k.midi);

              let keyClasses = 'key-3d-white text-[#44403C] hover:bg-[#F5F1EB]';
              if (isRunnerActive) keyClasses = 'bg-emerald-400 text-black font-extrabold shadow-[0_0_18px_rgba(16,185,129,0.75)]';
              else if (isLive) keyClasses = 'bg-[#10B981] text-white font-bold shadow-md';
              else if (isLH) keyClasses = 'key-3d-active-lh text-white font-bold';
              else if (isRH) keyClasses = 'key-3d-active-rh text-white font-bold';
              else if (isGhostLH) keyClasses = 'bg-[#DBEAFE] text-[#1E40AF] font-bold border-2 border-dashed border-[#2563EB] ghost-key-anim';
              else if (isGhostRH) keyClasses = 'bg-[#FEF3C7] text-[#92400E] font-bold border-2 border-dashed border-[#D97706] ghost-key-anim';

              const scaleDotClass =
                scaleNote?.role === 'root'
                  ? 'bg-amber-400 ring-2 ring-amber-400/35'
                  : scaleNote?.role === 'spice'
                  ? 'bg-violet-500 ring-2 ring-violet-400/40'
                  : scaleNote?.role === 'chord-tone'
                  ? 'bg-amber-300'
                  : 'bg-emerald-400';

              return (
                <div
                  key={k.midi}
                  onClick={() => handlePlayKey(k.midi)}
                  style={{
                    left: `${k.whiteIndex * whiteKeyWidth}px`,
                    width: `${whiteKeyWidth}px`,
                    height: `${whiteKeyHeight}px`,
                  }}
                  className={`absolute top-0 rounded-b-md border-r border-l cursor-pointer flex flex-col justify-end items-center pb-2 transition duration-75 active:scale-y-[0.98] origin-top ${keyClasses} ${
                    isDimmed ? 'opacity-35' : ''
                  }`}
                >
                  {/* Finger Number Badge */}
                  {showFingering && fingering && (
                    <div className="absolute top-1 bg-white/90 dark:bg-black/80 text-[#1C1917] dark:text-[#F5F5F4] text-[10px] font-mono font-bold px-1 rounded-full shadow-xs">
                      {fingering.finger}
                    </div>
                  )}

                  {isKept && !showFingering && (
                    <div className="absolute top-1 bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A] text-[10px] rounded-full p-0.5 shadow-xs">
                      <Lock className="w-2.5 h-2.5" />
                    </div>
                  )}
                  {moved !== undefined && !showFingering && (
                    <div className="absolute top-1 bg-[#1C1917] text-[#FDE68A] font-mono text-[10px] font-bold px-1 rounded shadow-xs">
                      {moved > 0 ? `+${moved}` : moved}
                    </div>
                  )}

                  {/* Smart QWERTY Scale-Lock Keycap Badge */}
                  {qwertyCap && (
                    <span className="mb-1 px-1 py-0.5 rounded bg-[#18181B] text-amber-300 font-mono text-[9px] font-extrabold leading-none shadow-xs">
                      {qwertyCap}
                    </span>
                  )}

                  {/* Subtle Scale Guide LED Dot */}
                  {scaleNote && !isRunnerActive && (
                    <span
                      className={`mb-1 w-2 h-2 rounded-full ${scaleDotClass}`}
                      title={`Scale ${scaleNote.noteName} (${scaleNote.role})`}
                    />
                  )}
                  <span className="text-xs font-bold leading-none">{k.noteName}</span>
                </div>
              );
            })}

            {/* 2. Black keys */}
            {ALL_88_KEYS.map((k, idx) => {
              if (!k.isBlack) return null;

              const prevWhite = ALL_88_KEYS.slice(0, idx)
                .reverse()
                .find((item) => !item.isBlack);
              if (!prevWhite) return null;

              const isLH = lhMidis.has(k.midi);
              const isRH = rhMidis.has(k.midi);
              const isGhostLH = !isLH && previewLhMidis.has(k.midi);
              const isGhostRH = !isRH && previewRhMidis.has(k.midi);
              const isLive = liveMidiSet.has(k.midi);
              const isRunnerActive =
                scaleOverlay?.activeRunnerMidi === k.midi ||
                Boolean(scaleOverlay?.activeRunnerMidis?.includes(k.midi));
              const scaleNote = scaleOverlay?.enabled ? scaleOverlay.notesByMidi.get(k.midi) : undefined;
              const isDimmed = Boolean(
                scaleOverlay?.enabled &&
                  scaleOverlay.dimOutOfScale &&
                  !scaleNote &&
                  !isLH &&
                  !isRH &&
                  !isLive &&
                  !isRunnerActive
              );
              const qwertyCap = scaleOverlay?.qwertyLabelsByMidi?.get(k.midi);
              const isKept = keptMidis.has(k.midi);
              const moved = movedMap.get(k.midi);
              const fingering = fingerMap.get(k.midi);

              const leftPos = (prevWhite.whiteIndex + 1) * whiteKeyWidth - blackKeyWidth / 2;

              let keyClasses = 'key-3d-black text-[#E7E5E4]';
              if (isRunnerActive) keyClasses = 'bg-emerald-400 text-black font-extrabold shadow-[0_0_18px_rgba(16,185,129,0.85)]';
              else if (isLive) keyClasses = 'bg-[#10B981] text-white font-bold shadow-md';
              else if (isLH) keyClasses = 'key-3d-active-lh text-white';
              else if (isRH) keyClasses = 'key-3d-active-rh text-white';
              else if (isGhostLH) keyClasses = 'bg-[#1E3A8A] text-white border-2 border-dashed border-[#60A5FA] ghost-key-anim';
              else if (isGhostRH) keyClasses = 'bg-[#78350F] text-white border-2 border-dashed border-[#FBBF24] ghost-key-anim';

              const scaleDotClass =
                scaleNote?.role === 'root'
                  ? 'bg-amber-400'
                  : scaleNote?.role === 'spice'
                  ? 'bg-violet-400'
                  : scaleNote?.role === 'chord-tone'
                  ? 'bg-amber-300'
                  : 'bg-emerald-400';

              return (
                <div
                  key={k.midi}
                  onClick={() => handlePlayKey(k.midi)}
                  style={{
                    left: `${leftPos}px`,
                    width: `${blackKeyWidth}px`,
                    height: `${blackKeyHeight}px`,
                  }}
                  className={`absolute top-0 z-10 rounded-b cursor-pointer flex flex-col justify-end items-center pb-1.5 transition duration-75 origin-top ${keyClasses} ${
                    isDimmed ? 'opacity-30' : ''
                  }`}
                >
                  {/* Finger Number Badge */}
                  {showFingering && fingering && (
                    <div className="absolute top-0.5 bg-white/90 dark:bg-black/80 text-[#1C1917] dark:text-[#F5F5F4] text-[9px] font-mono font-bold px-0.5 rounded shadow-xs">
                      {fingering.finger}
                    </div>
                  )}

                  {isKept && !showFingering && (
                    <div className="absolute top-0.5 bg-[#FEF3C7] text-[#B45309] text-[9px] rounded-full p-0.5">
                      <Lock className="w-2 h-2" />
                    </div>
                  )}
                  {moved !== undefined && !showFingering && (
                    <div className="absolute top-0.5 bg-[#1C1917] text-[#FDE68A] font-mono text-[9px] font-bold px-0.5 rounded">
                      {moved > 0 ? `+${moved}` : moved}
                    </div>
                  )}

                  {qwertyCap && (
                    <span className="mb-0.5 px-0.5 rounded bg-amber-400 text-black font-mono text-[8px] font-extrabold leading-none">
                      {qwertyCap}
                    </span>
                  )}

                  {scaleNote && !isRunnerActive && (
                    <span
                      className={`mb-1 w-1.5 h-1.5 rounded-full ${scaleDotClass}`}
                      title={`Scale ${scaleNote.noteName} (${scaleNote.role})`}
                    />
                  )}

                  <span className="text-[10px] font-semibold leading-none">{k.noteName}</span>
                </div>
              );
            })}
          </div>
        </div>
        </div>
      </div>
    </div>
  );
};
