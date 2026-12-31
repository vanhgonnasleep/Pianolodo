import React, { useState, useMemo, useEffect, useCallback, useRef, Suspense, lazy } from 'react';
import {
  BridgeCandidate,
  GroovePatternId,
  Language,
  LeftHandSpreadStyle,
  NavTabId,
  PlayKeyboardLayout,
  PresetProgression,
  ProgressionOption,
  RightHandFullness,
  SavedSongBookmark,
  ScaleMoodId,
  SpiceLevel,
  VibeId,
  VoicingTopology,
} from './types/harmony';
import { buildProgressionState } from './engine/reharmonizer';
import { insertBridgeChordAt } from './engine/bridgeSuggester';
import { transposeKeyRoot } from './engine/progressionParser';
import { generateProgressionOptions } from './engine/progressionSuggester';
import { buildScaleState, cleanTonicRoot, recommendScaleForChord } from './engine/scaleEngine';
import { InstrumentToneType, pianoAudioEngine } from './audio/pianoAudioEngine';
import { initWebMidi } from './audio/webMidiService';
import { VIBE_PROFILES } from './data/curriculum';
import { t } from './i18n/translations';
import { ClarionTopNav } from './components/ClarionTopNav';
import { StudioHeroStage } from './components/StudioHeroStage';
import { ChordTimeline } from './components/ChordTimeline';
import { Piano88Keyboard } from './components/Piano88Keyboard';
import { NotationAndNotesPanel } from './components/NotationAndNotesPanel';
import { ExplanationAndCurriculum } from './components/ExplanationAndCurriculum';
import { ChordCadenceWorkbench } from './components/ChordCadenceWorkbench';
import { AiProgressionSuggester } from './components/AiProgressionSuggester';
import { CircleOfFifths } from './components/CircleOfFifths';
import { ScaleStudioPanel } from './components/ScaleStudioPanel';
import { ChordThickeningPanel } from './components/ChordThickeningPanel';
import { SongChordAnalyzerModal } from './components/SongChordAnalyzerModal';
import { useHoverPreview } from './hooks/useHoverPreview';
import { downloadMidiFile } from './engine/midiExporter';
import { serializeStudioStateToUrl, parseStudioStateFromUrl } from './engine/urlStateSync';
import { Check, Wand2, Compass, Sparkles, Music, Volume2, Layers, SlidersHorizontal } from 'lucide-react';
import { Note } from '@tonaljs/tonal';

// Code-split Lazy Secondary Views for Optimized Bundle Size
const PlayStageView = lazy(() => import('./components/PlayStageView'));
const CurriculumView = lazy(() => import('./components/CurriculumView'));
const PresetsView = lazy(() => import('./components/PresetsView'));
const FocusMusicView = lazy(() => import('./components/FocusMusicView'));
const MidiSettingsView = lazy(() => import('./components/MidiSettingsView'));
const PracticeGymView = lazy(() => import('./components/PracticeGymView'));

const SESSION_STORAGE_KEY = 'pianolodo_session_v4';
const SAVED_SONGS_STORAGE_KEY = 'pianolodo_saved_songs_v4';

function loadInitialSession(): Partial<{
  rawInput: string;
  keyRoot: string;
  vibe: VibeId;
  bpm: number;
  groove: GroovePatternId;
}> {
  if (typeof window === 'undefined' || !window.localStorage) return {};
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export const App: React.FC = () => {
  const initialSession = useMemo(() => loadInitialSession(), []);
  const [lang, setLang] = useState<Language>('vi');
  const [activeTab, setActiveTab] = useState<NavTabId>('studio');
  const [rawInput, setRawInput] = useState<string>(initialSession.rawInput || '2 - 5 - 1');
  const [keyRoot, setKeyRoot] = useState<string>(initialSession.keyRoot || 'C');
  const [vibe, setVibe] = useState<VibeId>(initialSession.vibe || 'pop-ballad');
  const [spiceLevel, setSpiceLevel] = useState<SpiceLevel>(1);
  const [voicingTopology, setVoicingTopology] = useState<VoicingTopology>('ergonomic-split');
  const [leftHandSpread, setLeftHandSpread] = useState<LeftHandSpreadStyle>('octave-1-5-8');
  const [rightHandFullness, setRightHandFullness] = useState<RightHandFullness>('standard');
  const [theoryDepth, setTheoryDepth] = useState<'beginner' | 'pro'>('pro');
  const [activeChordIndex, setActiveChordIndex] = useState<number>(0);
  const [studioDockTab, setStudioDockTab] = useState<'sheet' | 'spread' | 'scale' | 'cadence' | 'compass' | 'ai'>('sheet');
  const [playInitialLayout, setPlayInitialLayout] = useState<PlayKeyboardLayout>('two-hand-chords');
  const [isScaleOverlayOn, setIsScaleOverlayOn] = useState<boolean>(false);
  const [scaleMoodId, setScaleMoodId] = useState<ScaleMoodId>('major-pentatonic');
  const [scaleMatchMode, setScaleMatchMode] = useState<'key' | 'chord'>('key');
  const [dimOutOfScale, setDimOutOfScale] = useState<boolean>(false);
  const [runnerActiveMidi, setRunnerActiveMidi] = useState<number | null>(null);
  const [runnerActiveMidis, setRunnerActiveMidis] = useState<number[]>([]);
  const [isMetronomeOn, setIsMetronomeOn] = useState<boolean>(false);
  const [midiLiveMidis, setMidiLiveMidis] = useState<number[]>([]);
  const [savedSongs, setSavedSongs] = useState<SavedSongBookmark[]>(() => {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    try {
      const raw = window.localStorage.getItem(SAVED_SONGS_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  // Midnight Synth Studio Default Theme
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('pianolodo_theme');
      if (saved === 'dark' || saved === 'light') return saved;
    }
    return 'dark'; // Midnight Synth Studio as the primary flagship experience
  });

  useEffect(() => {
    if (typeof document !== 'undefined') {
      if (theme === 'dark') {
        document.documentElement.classList.add('dark');
        document.documentElement.setAttribute('data-theme', 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        document.documentElement.setAttribute('data-theme', 'light');
      }
      localStorage.setItem('pianolodo_theme', theme);
    }
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleToggleTheoryDepth = () => {
    setTheoryDepth((prev) => (prev === 'beginner' ? 'pro' : 'beginner'));
  };

  // Playback, Groove & Loop State
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playingIndex, setPlayingIndex] = useState<number | null>(null);
  const [playingMode, setPlayingMode] = useState<'original' | 'reharmonized' | null>(null);
  const [groove, setGroove] = useState<GroovePatternId>(initialSession.groove || 'ballad-arpeggio');
  const [bpm, setBpm] = useState<number>(initialSession.bpm || 85);
  const [instrumentTone, setInstrumentTone] = useState<InstrumentToneType>('grand-piano');
  const [isLooping, setIsLooping] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Modals
  const [isCurriculumDrawerOpen, setIsCurriculumDrawerOpen] = useState<boolean>(false);
  const [isSongAnalyzerOpen, setIsSongAnalyzerOpen] = useState<boolean>(false);
  const toastTimerRef = useRef<number | null>(null);

  // Stop audio & timers cleanly on unmount
  useEffect(() => {
    return () => {
      pianoAudioEngine.stopPlayback();
      pianoAudioEngine.stopStandaloneMetronome();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Hover Preview & Live Audition State (QWERTY playing lives exclusively in the dedicated Play Stage tab!)
  const {
    previewState,
    hoverScrubEnabled,
    startHover,
    endHover,
    setAuditionPreview,
    toggleHoverScrub,
  } = useHoverPreview();

  // Read URL query parameters on initial mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const parsed = parseStudioStateFromUrl(new URLSearchParams(window.location.search));
      if (parsed.key) setKeyRoot(parsed.key);
      if (parsed.input) setRawInput(parsed.input);
      if (parsed.vibe) setVibe(parsed.vibe);
      if (parsed.spice) setSpiceLevel(parsed.spice);
      if (parsed.bpm) setBpm(parsed.bpm);
      if (parsed.groove) setGroove(parsed.groove);
      if (parsed.voicing) setVoicingTopology(parsed.voicing);
    }
  }, []);

  // Computed Progression State
  const [customState, setCustomState] = useState<ReturnType<typeof buildProgressionState> | null>(null);

  const progressionState = useMemo(() => {
    if (
      customState &&
      customState.rawInput === rawInput &&
      customState.vibe === vibe &&
      customState.spiceLevel === spiceLevel &&
      customState.keyRoot === keyRoot &&
      customState.voicingTopology === voicingTopology &&
      customState.leftHandSpread === leftHandSpread &&
      customState.rightHandFullness === rightHandFullness
    ) {
      return customState;
    }
    return buildProgressionState(
      rawInput,
      vibe,
      spiceLevel,
      keyRoot,
      voicingTopology,
      leftHandSpread,
      rightHandFullness
    );
  }, [rawInput, vibe, spiceLevel, keyRoot, voicingTopology, leftHandSpread, rightHandFullness, customState]);

  useEffect(() => {
    if (progressionState.keyRoot && progressionState.keyRoot !== keyRoot) {
      setKeyRoot(progressionState.keyRoot);
    }
  }, [progressionState.keyRoot, keyRoot]);

  useEffect(() => {
    if (activeChordIndex >= progressionState.reharmonizedChords.length) {
      setActiveChordIndex(Math.max(0, progressionState.reharmonizedChords.length - 1));
    }
  }, [activeChordIndex, progressionState.reharmonizedChords.length]);

  // Auto-persist Studio session in localStorage so refreshing never loses work
  useEffect(() => {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem(
          SESSION_STORAGE_KEY,
          JSON.stringify({ rawInput, keyRoot, vibe, bpm, groove })
        );
      } catch {
        // ignore quota error
      }
    }
  }, [rawInput, keyRoot, vibe, bpm, groove]);

  useEffect(() => {
    initWebMidi(
      (noteMidi) => {
        pianoAudioEngine.playNote(Note.fromMidi(noteMidi), '4n');
        setMidiLiveMidis((prev) => Array.from(new Set([...prev, noteMidi])));
      },
      (noteMidi) => {
        setMidiLiveMidis((prev) => prev.filter((m) => m !== noteMidi));
      }
    );
  }, []);

  const combinedLiveMidis = useMemo(() => [...midiLiveMidis], [midiLiveMidis]);

  const handleToggleMetronome = () => {
    setIsMetronomeOn((prev) => {
      const next = !prev;
      pianoAudioEngine.setMetronomeEnabled(next);
      if (next && !isPlaying) {
        pianoAudioEngine.startStandaloneMetronome(bpm);
      } else {
        pianoAudioEngine.stopStandaloneMetronome();
      }
      return next;
    });
  };

  useEffect(() => {
    if (isMetronomeOn && !isPlaying) {
      pianoAudioEngine.startStandaloneMetronome(bpm);
    } else if (isPlaying) {
      pianoAudioEngine.stopStandaloneMetronome();
    }
  }, [bpm, isMetronomeOn, isPlaying]);

  const handleSaveCurrentSong = () => {
    const newBookmark: SavedSongBookmark = {
      id: `song-${Date.now()}`,
      title: `${rawInput.slice(0, 26)}${rawInput.length > 26 ? '…' : ''}`,
      rawInput,
      keyRoot,
      vibe,
      bpm,
      createdAt: Date.now(),
    };
    setSavedSongs((prev) => {
      const updated = [newBookmark, ...prev.filter((s) => s.rawInput !== rawInput || s.keyRoot !== keyRoot)].slice(0, 20);
      try {
        window.localStorage.setItem(SAVED_SONGS_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
    showToast(lang === 'vi' ? '⭐ Đã lưu bản phối vào Tủ bài cá nhân!' : '⭐ Saved song to your library!');
  };

  const handleLoadSavedSong = (song: SavedSongBookmark) => {
    setCustomState(null);
    setRawInput(song.rawInput);
    setKeyRoot(song.keyRoot);
    setVibe(song.vibe);
    setBpm(song.bpm);
    setActiveTab('studio');
    showToast(lang === 'vi' ? `Đã mở bài: ${song.title}` : `Loaded: ${song.title}`);
  };

  const handleDeleteSavedSong = (id: string) => {
    setSavedSongs((prev) => {
      const updated = prev.filter((s) => s.id !== id);
      try {
        window.localStorage.setItem(SAVED_SONGS_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
  };

  const handleRemoveChordAt = (idx: number) => {
    const remaining = progressionState.reharmonizedChords.filter((_, i) => i !== idx);
    if (remaining.length === 0) return;
    setCustomState(null);
    setRawInput(remaining.map((c) => c.originalSymbol || c.symbol).join(' - '));
    setActiveChordIndex((prev) => Math.min(prev, remaining.length - 1));
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 2500);
  };

  const handleInputChange = (val: string) => {
    setCustomState(null);
    setRawInput(val);
  };

  const handleKeyChange = (newKey: string) => {
    setCustomState(null);
    setKeyRoot(newKey);
  };

  const handleTranspose = (semitones: number) => {
    setCustomState(null);
    const newKey = transposeKeyRoot(keyRoot, semitones);
    setKeyRoot(newKey);
  };

  const handleVibeChange = (newVibe: VibeId) => {
    setCustomState(null);
    setVibe(newVibe);
    setGroove(VIBE_PROFILES[newVibe].defaultGroove);
  };

  const handleSpiceChange = (newSpice: SpiceLevel) => {
    setCustomState(null);
    setSpiceLevel(newSpice);
  };

  const handleVoicingTopologyChange = (newTopology: VoicingTopology) => {
    setCustomState(null);
    setVoicingTopology(newTopology);
  };

  const handleSelectPreset = (preset: PresetProgression) => {
    setCustomState(null);
    setRawInput(preset.degreeInput);
    setKeyRoot(preset.defaultKey);
    setVibe(preset.defaultVibe);
    setGroove(VIBE_PROFILES[preset.defaultVibe].defaultGroove);
    setActiveChordIndex(0);
  };

  const progressionOptions = useMemo(() => {
    return generateProgressionOptions(rawInput, keyRoot);
  }, [rawInput, keyRoot]);

  const handleSelectProgressionOption = (opt: ProgressionOption) => {
    setCustomState(opt.progressionState);
    setRawInput(opt.formula);
    setVibe(opt.vibe);
    setSpiceLevel(opt.spiceLevel);
    setActiveChordIndex(0);
  };

  const handleInstrumentChange = (tone: InstrumentToneType) => {
    setInstrumentTone(tone);
    pianoAudioEngine.setInstrumentTone(tone);
  };

  const handlePlayOriginal = useCallback(() => {
    if (progressionState.originalChords.length === 0) return;
    setIsPlaying(true);
    setPlayingMode('original');

    pianoAudioEngine.playProgression(
      progressionState.originalChords,
      groove,
      bpm,
      (idx) => {
        setPlayingIndex(idx);
        setActiveChordIndex(idx);
      },
      () => {
        setIsPlaying(false);
        setPlayingIndex(null);
        setPlayingMode(null);
      },
      isLooping
    );
  }, [progressionState.originalChords, groove, bpm, isLooping]);

  const handlePlayReharmonized = useCallback(() => {
    if (progressionState.reharmonizedChords.length === 0) return;
    setIsPlaying(true);
    setPlayingMode('reharmonized');

    pianoAudioEngine.playProgression(
      progressionState.reharmonizedChords,
      groove,
      bpm,
      (idx) => {
        setPlayingIndex(idx);
        setActiveChordIndex(idx);
      },
      () => {
        setIsPlaying(false);
        setPlayingIndex(null);
        setPlayingMode(null);
      },
      isLooping
    );
  }, [progressionState.reharmonizedChords, groove, bpm, isLooping]);

  const handleStop = useCallback(() => {
    pianoAudioEngine.stopPlayback();
    setIsPlaying(false);
    setPlayingIndex(null);
    setPlayingMode(null);
  }, []);

  const handleSelectChord = (idx: number) => {
    if (isPlaying) {
      setIsPlaying(false);
      setPlayingIndex(null);
      setPlayingMode(null);
    }
    setActiveChordIndex(idx);
    const chord = progressionState.reharmonizedChords[idx];
    if (chord) {
      pianoAudioEngine.playVoicedChord(chord, 'block');
    }
  };

  const handleInsertBridge = (indexAfter: number, candidate: BridgeCandidate) => {
    const updated = insertBridgeChordAt(progressionState, indexAfter, candidate);
    setCustomState(updated);
  };

  const handleExportMidi = () => {
    const filename = `pianolodo-${keyRoot}-${rawInput.replace(/[^a-zA-Z0-9]/g, '_')}.mid`;
    downloadMidiFile(progressionState.reharmonizedChords, bpm, filename);
    showToast(t('exportedMidiToast', lang));
  };

  const handleShareUrl = () => {
    const url = serializeStudioStateToUrl({
      key: keyRoot,
      input: rawInput,
      vibe,
      spice: spiceLevel,
      bpm,
      groove,
      voicing: voicingTopology,
    });
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).catch(() => {});
    }
    showToast(t('sharedUrlToast', lang));
  };

  const handleAppendDetectedChord = (chordSymbol: string) => {
    const nextInput = rawInput.trim() ? `${rawInput.trim()} - ${chordSymbol}` : chordSymbol;
    handleInputChange(nextInput);
    showToast(
      lang === 'vi'
        ? `Đã thêm hợp âm ${chordSymbol} sang Studio!`
        : `Added ${chordSymbol} to Studio!`
    );
  };

  // Studio Keyboard Shortcuts (Only active in Theory Studio; yields Space & Keys cleanly to Play Stage!)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isSongAnalyzerOpen || activeTab === 'play') return;
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement ||
        (e.target as HTMLElement).isContentEditable
      ) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        if (isPlaying) {
          handleStop();
        } else {
          handlePlayReharmonized();
        }
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        setActiveChordIndex((prev) => {
          const next = Math.max(0, prev - 1);
          const ch = progressionState.reharmonizedChords[next];
          if (ch) pianoAudioEngine.playVoicedChord(ch, 'block');
          return next;
        });
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        setActiveChordIndex((prev) => {
          const next = Math.min(progressionState.reharmonizedChords.length - 1, prev + 1);
          const ch = progressionState.reharmonizedChords[next];
          if (ch) pianoAudioEngine.playVoicedChord(ch, 'block');
          return next;
        });
      } else if (e.altKey && e.code === 'KeyH') {
        // Alt+H toggles Hover Scrub so plain KeyH stays 100% dedicated to Piano Note A4!
        e.preventDefault();
        toggleHoverScrub();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTab, isSongAnalyzerOpen, isPlaying, handleStop, handlePlayReharmonized, progressionState.reharmonizedChords, toggleHoverScrub]);

  const activeChord = progressionState.reharmonizedChords[activeChordIndex] || null;
  const progressionChordsStr = progressionState.reharmonizedChords.map((c) => c.symbol).join(' - ');

  // Compute Active Scale & Improvisation State (Key Mode vs Auto Chord-Scale Match)
  const chordScaleRec = useMemo(
    () => recommendScaleForChord(activeChord, keyRoot),
    [activeChord, keyRoot]
  );

  const effectiveScaleRoot =
    scaleMatchMode === 'chord' ? chordScaleRec.rootNote : cleanTonicRoot(keyRoot);
  const effectiveScaleMood: ScaleMoodId =
    scaleMatchMode === 'chord' ? chordScaleRec.scaleId : scaleMoodId;

  const computedScaleState = useMemo(
    () => buildScaleState(effectiveScaleRoot, effectiveScaleMood, activeChord, bpm),
    [effectiveScaleRoot, effectiveScaleMood, activeChord, bpm]
  );

  const handleOpenPlayStageScaleJam = () => {
    setScaleMoodId(effectiveScaleMood);
    setPlayInitialLayout('scale-jam');
    setActiveTab('play');
  };

  const handleApplySongAccompaniment = (formula: string, newKey: string, newVibe: VibeId) => {
    setCustomState(null);
    setRawInput(formula);
    setKeyRoot(newKey);
    setVibe(newVibe);
    setActiveChordIndex(0);
    setActiveTab('studio');
    showToast(
      lang === 'vi'
        ? `Đã nạp chuỗi hợp âm ${formula} (Tone ${newKey}) lên Studio!`
        : `Loaded progression ${formula} (Key ${newKey}) into Studio!`
    );
  };

  return (
    <div className="min-h-screen relative bg-[#F8F7F4] dark:bg-[#0B0D14] text-[#18181B] dark:text-[#FAFAFA] flex flex-col font-sans selection:bg-amber-300 selection:text-black transition-colors overflow-x-hidden">
      {/* Subtle Single Ambient Studio Wash (Zero Neon Slop) */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute -top-[20%] left-[15%] w-[70vw] h-[55vh] rounded-full blur-[130px] opacity-40 dark:opacity-55"
          style={{
            background: 'radial-gradient(ellipse, rgba(99, 102, 241, 0.18) 0%, rgba(245, 158, 11, 0.08) 45%, transparent 75%)',
          }}
        />
      </div>

      {/* Unified Floating Studio Top Header (Zero Bulky Sidebar!) */}
      <ClarionTopNav
        currentTab={activeTab}
        onSelectTab={setActiveTab}
        keyRoot={keyRoot}
        onKeyChange={handleKeyChange}
        onTranspose={handleTranspose}
        instrumentTone={instrumentTone}
        onInstrumentChange={handleInstrumentChange}
        isPlaying={isPlaying}
        playingMode={playingMode}
        onPlayOriginal={handlePlayOriginal}
        onPlayReharmonized={handlePlayReharmonized}
        onStop={handleStop}
        groove={groove}
        onGrooveChange={setGroove}
        bpm={bpm}
        onBpmChange={setBpm}
        isLooping={isLooping}
        onToggleLoop={() => setIsLooping((prev) => !prev)}
        isMetronomeOn={isMetronomeOn}
        onToggleMetronome={handleToggleMetronome}
        lang={lang}
        onToggleLang={setLang}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onSetTheme={setTheme}
        theoryDepth={theoryDepth}
        onToggleTheoryDepth={handleToggleTheoryDepth}
        onExportMidi={handleExportMidi}
        onShareUrl={handleShareUrl}
        onOpenSongAnalyzer={() => setIsSongAnalyzerOpen(true)}
        savedSongs={savedSongs}
        onLoadSavedSong={handleLoadSavedSong}
        onDeleteSavedSong={handleDeleteSavedSong}
      />

      {/* Global Toast Notification */}
      {toastMessage && (
        <div className="fixed top-16 right-5 z-50 bg-[#18181B] dark:bg-[#1C203B] text-white px-4 py-2 rounded-xl shadow-xl border border-white/15 text-xs font-bold flex items-center gap-2">
          <Check className="w-3.5 h-3.5 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Full-Width Widescreen Studio Stage */}
      <main className="relative z-10 flex-1 w-full max-w-[1380px] mx-auto px-3 sm:px-6 py-4 md:py-5 space-y-4">
        {/* TAB 1: HERO PIANO STUDIO */}
        {activeTab === 'studio' && (
          <div className="space-y-4">
            {/* 1. Hero Chord Spotlight + Crisp Command Strip */}
            <StudioHeroStage
              activeChord={activeChord}
              rawInput={rawInput}
              onInputChange={handleInputChange}
              vibe={vibe}
              onVibeChange={handleVibeChange}
              spiceLevel={spiceLevel}
              onSpiceChange={handleSpiceChange}
              voicingTopology={voicingTopology}
              onVoicingTopologyChange={handleVoicingTopologyChange}
              onSelectPreset={handleSelectPreset}
              onOpenSongAnalyzer={() => setIsSongAnalyzerOpen(true)}
              lang={lang}
            />

            {/* 2. Hardware Chord Pads Strip */}
            <ChordTimeline
              originalChords={progressionState.originalChords}
              reharmonizedChords={progressionState.reharmonizedChords}
              activeChordIndex={activeChordIndex}
              onSelectChord={handleSelectChord}
              isPlaying={isPlaying}
              playingIndex={playingIndex}
              playingMode={playingMode}
              onPlayOriginal={handlePlayOriginal}
              onPlayReharmonized={handlePlayReharmonized}
              onStop={handleStop}
              groove={groove}
              onGrooveChange={setGroove}
              bpm={bpm}
              onBpmChange={setBpm}
              onInsertBridge={handleInsertBridge}
              onRemoveChordAt={handleRemoveChordAt}
              onExportMidi={handleExportMidi}
              onShareUrl={handleShareUrl}
              onSaveSong={handleSaveCurrentSong}
              keyRoot={keyRoot}
              vibe={vibe}
              lang={lang}
              onHoverChord={startHover}
              onLeaveHover={endHover}
            />

            {/* 3. HERO 3D PIANO KEYBOARD — ALWAYS ABOVE THE FOLD! */}
            <Piano88Keyboard
              activeChord={activeChord}
              previewChord={previewState?.chord}
              previewSource={previewState?.source}
              liveMidis={combinedLiveMidis}
              lang={lang}
              scaleOverlay={{
                enabled: isScaleOverlayOn,
                label: `${computedScaleState.rootNote} ${computedScaleState.profile.academicName}`,
                notesByMidi: computedScaleState.notesByMidi,
                dimOutOfScale,
                activeRunnerMidi: runnerActiveMidi,
                activeRunnerMidis: runnerActiveMidis,
              }}
              onToggleScaleOverlay={() => setIsScaleOverlayOn((prev) => !prev)}
            />

            {/* 4. BELOW THE FOLD: Clean Single-Row Tool Switcher (Zero Text Walls!) */}
            <div className="pt-2 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/[0.07] dark:border-white/[0.08] pb-2.5">
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setStudioDockTab('sheet')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                      studioDockTab === 'sheet'
                        ? 'bg-[#18181B] dark:bg-white text-white dark:text-black'
                        : 'text-[#71717A] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white'
                    }`}
                  >
                    <Music className="w-3.5 h-3.5" />
                    <span>{lang === 'vi' ? 'Khuông nhạc & Giải thích' : 'Sheet & Notes'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setStudioDockTab('spread')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                      studioDockTab === 'spread'
                        ? 'bg-[#18181B] dark:bg-white text-white dark:text-black'
                        : 'text-[#71717A] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white'
                    }`}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>{lang === 'vi' ? 'Làm Dày & Rải' : 'Spread & Roll'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setStudioDockTab('scale');
                      setIsScaleOverlayOn(true);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                      studioDockTab === 'scale'
                        ? 'bg-[#18181B] dark:bg-white text-white dark:text-black'
                        : 'text-[#71717A] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>{lang === 'vi' ? 'Thang Âm & Phiêu' : 'Scales & Licks'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setStudioDockTab('cadence')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                      studioDockTab === 'cadence'
                        ? 'bg-[#18181B] dark:bg-white text-white dark:text-black'
                        : 'text-[#71717A] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white'
                    }`}
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                    <span>{lang === 'vi' ? 'Chèn 2-5-1' : '2-5-1 Builder'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setStudioDockTab('compass')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                      studioDockTab === 'compass'
                        ? 'bg-[#18181B] dark:bg-white text-white dark:text-black'
                        : 'text-[#71717A] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white'
                    }`}
                  >
                    <Compass className="w-3.5 h-3.5" />
                    <span>{lang === 'vi' ? 'Vòng Bậc 5' : 'Circle of 5ths'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setStudioDockTab('ai')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                      studioDockTab === 'ai'
                        ? 'bg-[#18181B] dark:bg-white text-white dark:text-black'
                        : 'text-[#71717A] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{lang === 'vi' ? 'AI 5 Phong Cách' : '5 Styles AI'}</span>
                  </button>
                </div>

                {/* Subtle Hover Scrub Toggle */}
                <button
                  type="button"
                  onClick={toggleHoverScrub}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 border transition ${
                    hoverScrubEnabled
                      ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/40'
                      : 'text-[#71717A] dark:text-[#A1A1AA] border-black/[0.08] dark:border-white/[0.08]'
                  }`}
                >
                  <Volume2 className="w-3 h-3" />
                  <span>{lang === 'vi' ? 'Rê chuột nghe' : 'Hover Sound'}</span>
                </button>
              </div>

              {studioDockTab === 'sheet' && (
                <div className="space-y-4">
                  <NotationAndNotesPanel activeChord={activeChord} lang={lang} />
                  <ExplanationAndCurriculum
                    activeChord={activeChord}
                    isCurriculumOpen={isCurriculumDrawerOpen}
                    onCloseCurriculum={() => setIsCurriculumDrawerOpen(false)}
                    onSelectProgressionFormula={(formula) => handleInputChange(formula)}
                    lang={lang}
                  />
                </div>
              )}

              {studioDockTab === 'spread' && (
                <ChordThickeningPanel
                  activeChord={activeChord}
                  keyRoot={keyRoot}
                  bpm={bpm}
                  leftHandSpread={leftHandSpread}
                  onChangeLeftHandSpread={(style) => {
                    setCustomState(null);
                    setLeftHandSpread(style);
                  }}
                  rightHandFullness={rightHandFullness}
                  onChangeRightHandFullness={(fullness) => {
                    setCustomState(null);
                    setRightHandFullness(fullness);
                  }}
                  runnerActiveMidis={runnerActiveMidis}
                  onRunnerMidisChange={setRunnerActiveMidis}
                  lang={lang}
                />
              )}

              {studioDockTab === 'scale' && (
                <ScaleStudioPanel
                  scaleState={computedScaleState}
                  selectedMoodId={scaleMoodId}
                  onSelectMood={(moodId) => {
                    setScaleMoodId(moodId);
                    setIsScaleOverlayOn(true);
                  }}
                  matchMode={scaleMatchMode}
                  onChangeMatchMode={(mode) => {
                    setScaleMatchMode(mode);
                    setIsScaleOverlayOn(true);
                  }}
                  matchReason={lang === 'vi' ? chordScaleRec.reasonVi : chordScaleRec.reasonEn}
                  activeChord={activeChord}
                  isScaleOverlayOn={isScaleOverlayOn}
                  onToggleScaleOverlay={() => setIsScaleOverlayOn((prev) => !prev)}
                  dimOutOfScale={dimOutOfScale}
                  onToggleDimOutOfScale={() => setDimOutOfScale((prev) => !prev)}
                  onOpenPlayStageScaleJam={handleOpenPlayStageScaleJam}
                  runnerActiveMidi={runnerActiveMidi}
                  onRunnerMidiChange={setRunnerActiveMidi}
                  lang={lang}
                />
              )}

              {studioDockTab === 'cadence' && (
                <ChordCadenceWorkbench
                  rawInput={rawInput}
                  onInputChange={handleInputChange}
                  keyRoot={keyRoot}
                  lang={lang}
                  onHoverChord={startHover}
                  onLeaveHover={endHover}
                  onAuditionChord={setAuditionPreview}
                />
              )}

              {studioDockTab === 'compass' && (
                <CircleOfFifths
                  currentKey={keyRoot}
                  onSelectKey={handleKeyChange}
                  activeChordSymbol={activeChord?.symbol}
                  lang={lang}
                />
              )}

              {studioDockTab === 'ai' && (
                <AiProgressionSuggester
                  options={progressionOptions}
                  currentRawInput={rawInput}
                  onSelectOption={handleSelectProgressionOption}
                  lang={lang}
                  onHoverChord={startHover}
                  onLeaveHover={endHover}
                  onAuditionChord={setAuditionPreview}
                />
              )}
            </div>
          </div>
        )}

          {/* TAB 1B: DEDICATED QWERTY PIANO PLAY STAGE ("THÚ TIÊU KHIỂN" SESSION!) */}
          {activeTab === 'play' && (
            <Suspense fallback={<div className="p-12 text-center text-sm text-[#78716C] dark:text-[#A8A29E]">Loading Play Stage...</div>}>
              <PlayStageView
                studioChords={progressionState.reharmonizedChords}
                keyRoot={keyRoot}
                vibe={vibe}
                bpm={bpm}
                groove={groove}
                instrumentTone={instrumentTone}
                onInstrumentChange={handleInstrumentChange}
                isBackingPlaying={isPlaying}
                onStartBacking={handlePlayReharmonized}
                onStopBacking={handleStop}
                scaleMoodId={scaleMoodId}
                onChangeScaleMood={setScaleMoodId}
                midiLiveMidis={midiLiveMidis}
                onSendChordToStudio={handleAppendDetectedChord}
                lang={lang}
                initialLayout={playInitialLayout}
              />
            </Suspense>
          )}

          {/* TAB 2: PRACTICE GYM & EAR TRAINING */}
          {activeTab === 'practice' && (
            <Suspense fallback={<div className="p-12 text-center text-sm text-[#78716C] dark:text-[#A8A29E]">Loading Practice Gym...</div>}>
              <PracticeGymView
                chords={progressionState.reharmonizedChords}
                keyRoot={keyRoot}
                lang={lang}
                liveMidis={combinedLiveMidis}
              />
            </Suspense>
          )}

          {/* TAB 3: CURRICULUM */}
          {activeTab === 'curriculum' && (
            <Suspense fallback={<div className="p-12 text-center text-sm text-[#78716C] dark:text-[#A8A29E]">Loading Curriculum...</div>}>
              <CurriculumView
                lang={lang}
                onSelectFormula={(formula) => {
                  handleInputChange(formula);
                  setActiveTab('studio');
                }}
              />
            </Suspense>
          )}

          {/* TAB 4: FOCUS MUSIC */}
          {activeTab === 'focus' && (
            <Suspense fallback={<div className="p-12 text-center text-sm text-[#78716C] dark:text-[#A8A29E]">Loading Focus Music...</div>}>
              <FocusMusicView
                keyRoot={keyRoot}
                progressionChordsStr={progressionChordsStr}
                lang={lang}
              />
            </Suspense>
          )}

          {/* TAB 5: PRESETS */}
          {activeTab === 'presets' && (
            <Suspense fallback={<div className="p-12 text-center text-sm text-[#78716C] dark:text-[#A8A29E]">Loading Presets...</div>}>
              <PresetsView
                lang={lang}
                onSelectPreset={(preset) => {
                  handleSelectPreset(preset);
                  setActiveTab('studio');
                }}
                activeRawInput={rawInput}
              />
            </Suspense>
          )}

          {/* TAB 6: MIDI & SOUND */}
          {activeTab === 'midi' && (
            <Suspense fallback={<div className="p-12 text-center text-sm text-[#78716C] dark:text-[#A8A29E]">Loading MIDI Settings...</div>}>
              <MidiSettingsView
                instrumentTone={instrumentTone}
                onInstrumentChange={handleInstrumentChange}
                lang={lang}
              />
            </Suspense>
          )}
        </main>

        {/* Modal: Audio & Melody Song Analyzer Modal */}
        <SongChordAnalyzerModal
          isOpen={isSongAnalyzerOpen}
          onClose={() => setIsSongAnalyzerOpen(false)}
          onApplyProgression={handleApplySongAccompaniment}
          lang={lang}
        />

        {/* Minimal Quiet Studio Footer */}
        <footer className="relative z-10 mt-auto py-3 px-6 border-t border-black/[0.06] dark:border-white/[0.06] text-[11px] text-[#71717A] dark:text-[#71717A] flex items-center justify-between">
          <span className="font-mono">Pianolodo</span>
          <span className="font-mono hidden sm:inline">
            {activeTab === 'play'
              ? '1–6: Đệm hợp âm · A–\': Tay phải · Z–M: Trầm · [ / ]: Đổi quãng · Space: Pedal'
              : 'Space: Play/Stop · ←/→: Step Chord · Gõ phím chơi đàn tại tab "Đánh Đàn"'}
          </span>
        </footer>
    </div>
  );
};

export default App;
