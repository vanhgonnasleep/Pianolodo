import React, { useState, useRef, useEffect } from 'react';
import { InstrumentToneType } from '../audio/pianoAudioEngine';
import { GroovePatternId, Language, NavTabId, SavedSongBookmark } from '../types/harmony';
import {
  Play,
  Square,
  Sliders,
  Repeat,
  Sun,
  Moon,
  Timer,
  AudioLines,
  Headphones,
  Target,
  ChevronDown,
  BookOpen,
  Sparkles,
  Bookmark,
  Trash2,
  Globe,
  Music2,
  Keyboard,
} from 'lucide-react';

const MAJOR_KEYS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const MINOR_KEYS = ['Am', 'Bbm', 'Bm', 'Cm', 'C#m', 'Dm', 'Ebm', 'Em', 'Fm', 'F#m', 'Gm', 'G#m'];

interface ClarionTopNavProps {
  currentTab?: NavTabId;
  onSelectTab?: (tab: NavTabId) => void;
  keyRoot: string;
  onKeyChange?: (newKey: string) => void;
  onTranspose: (semi: number) => void;
  instrumentTone: InstrumentToneType;
  onInstrumentChange: (tone: InstrumentToneType) => void;
  isPlaying: boolean;
  playingMode: 'original' | 'reharmonized' | null;
  onPlayOriginal: () => void;
  onPlayReharmonized: () => void;
  onStop: () => void;
  groove: GroovePatternId;
  onGrooveChange: (g: GroovePatternId) => void;
  bpm: number;
  onBpmChange: (bpm: number) => void;
  isLooping: boolean;
  onToggleLoop: () => void;
  isMetronomeOn?: boolean;
  onToggleMetronome?: () => void;
  lang: Language;
  onToggleLang?: (lang: Language) => void;
  onToggleMobileMenu?: () => void;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
  onSetTheme?: (theme: 'light' | 'dark') => void;
  theoryDepth?: 'beginner' | 'pro';
  onToggleTheoryDepth?: () => void;
  onExportMidi?: () => void;
  onShareUrl?: () => void;
  onOpenSongAnalyzer?: () => void;
  savedSongs?: SavedSongBookmark[];
  onLoadSavedSong?: (song: SavedSongBookmark) => void;
  onDeleteSavedSong?: (id: string) => void;
}

export const ClarionTopNav: React.FC<ClarionTopNavProps> = ({
  currentTab = 'studio',
  onSelectTab,
  keyRoot,
  onKeyChange,
  onTranspose,
  isPlaying,
  onPlayReharmonized,
  onStop,
  groove,
  onGrooveChange,
  bpm,
  onBpmChange,
  isLooping,
  onToggleLoop,
  isMetronomeOn = false,
  onToggleMetronome,
  lang,
  onToggleLang,
  theme = 'dark',
  onToggleTheme,
  onSetTheme,
  onOpenSongAnalyzer,
  savedSongs = [],
  onLoadSavedSong,
  onDeleteSavedSong,
}) => {
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsLibraryOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <header className="sticky top-0 z-40 bg-[#F8F7F4]/92 dark:bg-[#0B0D14]/88 backdrop-blur-2xl border-b border-black/[0.07] dark:border-white/[0.08] select-none transition-colors">
      <div className="h-14 px-3 md:px-6 flex items-center justify-between gap-2">
      {/* 1. LEFT: Brand Mark + Ultra-Clean 4-Item Segmented Navigation */}
      <div className="flex items-center gap-3 md:gap-5 shrink-0">
        <button
          type="button"
          onClick={() => onSelectTab?.('studio')}
          className="flex items-center gap-2 group"
        >
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#F59E0B] to-[#D97706] flex items-center justify-center text-black shadow-sm">
            <AudioLines className="w-4 h-4" />
          </div>
          <span className="text-sm font-extrabold tracking-tight text-[#18181B] dark:text-[#FAFAFA] hidden sm:inline">
            Pianolodo
          </span>
        </button>

        {/* Minimal Navigation Strip (Replaces bulky 256px Admin Sidebar!) */}
        <nav className="flex items-center gap-1" aria-label="Primary Navigation">
          <button
            type="button"
            onClick={() => onSelectTab?.('studio')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              currentTab === 'studio'
                ? 'bg-black/[0.07] dark:bg-white/[0.11] text-[#18181B] dark:text-white'
                : 'text-[#71717A] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white'
            }`}
          >
            Studio
          </button>

          <button
            type="button"
            onClick={() => onSelectTab?.('play')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
              currentTab === 'play'
                ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/40'
                : 'text-[#71717A] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white'
            }`}
          >
            <Keyboard className="w-3.5 h-3.5 hidden sm:inline" />
            <span>{lang === 'vi' ? 'Đánh Đàn' : 'Play'}</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab?.('practice')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
              currentTab === 'practice'
                ? 'bg-black/[0.07] dark:bg-white/[0.11] text-[#18181B] dark:text-white'
                : 'text-[#71717A] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white'
            }`}
          >
            <Target className="w-3.5 h-3.5 hidden sm:inline" />
            <span>{lang === 'vi' ? 'Luyện tập' : 'Gym'}</span>
          </button>

          {onOpenSongAnalyzer && (
            <button
              type="button"
              onClick={onOpenSongAnalyzer}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:bg-sky-500/10 transition flex items-center gap-1.5"
            >
              <Headphones className="w-3.5 h-3.5" />
              <span>{lang === 'vi' ? 'Tách Nhạc' : 'Audio'}</span>
            </button>
          )}

          {/* Compact Library & Settings Popover */}
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setIsLibraryOpen((prev) => !prev)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1 ${
                ['curriculum', 'presets', 'focus', 'midi'].includes(currentTab)
                  ? 'bg-black/[0.07] dark:bg-white/[0.11] text-[#18181B] dark:text-white'
                  : 'text-[#71717A] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white'
              }`}
            >
              <span>{lang === 'vi' ? 'Khác' : 'More'}</span>
              <ChevronDown className="w-3 h-3 opacity-70" />
            </button>

            {isLibraryOpen && (
              <div className="absolute left-0 mt-2 w-64 rounded-2xl bg-[#FFFFFF] dark:bg-[#141722] border border-black/10 dark:border-white/10 shadow-2xl p-2 space-y-1 z-50">
                {[
                  { id: 'presets' as NavTabId, icon: Sparkles, label: lang === 'vi' ? 'Kho vòng mẫu' : 'Presets' },
                  { id: 'curriculum' as NavTabId, icon: BookOpen, label: lang === 'vi' ? 'Giáo trình 12 quy tắc' : '12 Harmony Rules' },
                  { id: 'focus' as NavTabId, icon: Music2, label: lang === 'vi' ? 'Nhạc tập trung' : 'Focus Soundscape' },
                  { id: 'midi' as NavTabId, icon: Sliders, label: lang === 'vi' ? 'Âm sắc & Web MIDI' : 'Tone & MIDI' },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectTab?.(item.id);
                        setIsLibraryOpen(false);
                      }}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition ${
                        currentTab === item.id
                          ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                          : 'text-[#3F3F46] dark:text-[#D4D4D8] hover:bg-black/5 dark:hover:bg-white/5'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}

                {savedSongs.length > 0 && onLoadSavedSong && (
                  <div className="pt-2 mt-1 border-t border-black/10 dark:border-white/10 space-y-1">
                    <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#71717A] flex items-center gap-1">
                      <Bookmark className="w-3 h-3 text-amber-500" />
                      <span>{lang === 'vi' ? 'Tủ bài đã lưu' : 'Saved Songs'}</span>
                    </div>
                    <div className="max-h-36 overflow-y-auto space-y-0.5">
                      {savedSongs.map((s) => (
                        <div key={s.id} className="flex items-center justify-between px-2 py-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/5">
                          <button
                            type="button"
                            onClick={() => {
                              onLoadSavedSong(s);
                              setIsLibraryOpen(false);
                            }}
                            className="flex-1 text-left text-xs text-[#18181B] dark:text-[#E4E4E7] truncate"
                          >
                            <span className="font-mono text-amber-500 mr-1.5">{s.keyRoot}</span>
                            {s.title}
                          </button>
                          {onDeleteSavedSong && (
                            <button
                              type="button"
                              onClick={() => onDeleteSavedSong(s.id)}
                              className="p-1 text-rose-400 hover:text-rose-300"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {onToggleLang && (
                  <div className="pt-2 mt-1 border-t border-black/10 dark:border-white/10 flex items-center gap-1 px-1">
                    <button
                      type="button"
                      onClick={() => onToggleLang(lang === 'vi' ? 'en' : 'vi')}
                      className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs font-semibold text-[#71717A] dark:text-[#A1A1AA] hover:bg-black/5 dark:hover:bg-white/5"
                    >
                      <span className="flex items-center gap-1.5">
                        <Globe className="w-3.5 h-3.5" />
                        {lang === 'vi' ? 'Ngôn ngữ' : 'Language'}
                      </span>
                      <span className="font-mono font-bold text-[#18181B] dark:text-white">
                        {lang === 'vi' ? 'VI → EN' : 'EN → VI'}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </nav>
      </div>

      {/* 2. CENTER: Hardware Transport Controls (Tone, Groove, BPM, Click, Loop) */}
      <div className="hidden lg:flex items-center gap-2 shrink-0">
        {/* Tone Selector + Transpose */}
        <div className="flex items-center h-8 bg-black/[0.04] dark:bg-white/[0.05] rounded-lg border border-black/[0.07] dark:border-white/[0.08] px-1">
          {onKeyChange ? (
            <select
              value={keyRoot}
              onChange={(e) => onKeyChange(e.target.value)}
              aria-label="Key"
              className="bg-transparent font-mono font-bold text-xs text-[#18181B] dark:text-[#FAFAFA] focus:outline-none cursor-pointer px-1.5"
            >
              <optgroup label="Major" className="bg-white text-[#18181B] dark:bg-[#141722] dark:text-white">
                {MAJOR_KEYS.map((k) => (
                  <option key={k} value={k} className="bg-white text-[#18181B] dark:bg-[#141722] dark:text-white">
                    {k} Maj
                  </option>
                ))}
              </optgroup>
              <optgroup label="Minor" className="bg-white text-[#18181B] dark:bg-[#141722] dark:text-white">
                {MINOR_KEYS.map((k) => (
                  <option key={k} value={k} className="bg-white text-[#18181B] dark:bg-[#141722] dark:text-white">
                    {k}
                  </option>
                ))}
              </optgroup>
            </select>
          ) : (
            <span className="font-mono font-bold text-xs px-2">{keyRoot}</span>
          )}
          <span className="w-px h-3.5 bg-black/10 dark:bg-white/10" />
          <button
            type="button"
            onClick={() => onTranspose(-1)}
            className="px-1.5 text-[11px] font-mono font-bold text-[#71717A] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white"
            title="-1 semitone"
          >
            -1
          </button>
          <button
            type="button"
            onClick={() => onTranspose(1)}
            className="px-1.5 text-[11px] font-mono font-bold text-[#71717A] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white"
            title="+1 semitone"
          >
            +1
          </button>
        </div>

        {/* Groove Compact Select */}
        <select
          value={groove}
          onChange={(e) => onGrooveChange(e.target.value as GroovePatternId)}
          className="h-8 bg-black/[0.04] dark:bg-white/[0.05] rounded-lg border border-black/[0.07] dark:border-white/[0.08] px-2.5 text-xs font-medium text-[#18181B] dark:text-[#E4E4E7] focus:outline-none cursor-pointer"
        >
          <option value="ballad-arpeggio" className="bg-white text-[#18181B] dark:bg-[#141722] dark:text-white">Ballad Arpeggio</option>
          <option value="block" className="bg-white text-[#18181B] dark:bg-[#141722] dark:text-white">Block Chords</option>
          <option value="rnb-pulse" className="bg-white text-[#18181B] dark:bg-[#141722] dark:text-white">R&B Pulse</option>
          <option value="bossa-nova" className="bg-white text-[#18181B] dark:bg-[#141722] dark:text-white">Bossa Nova</option>
          <option value="dilla-swing" className="bg-white text-[#18181B] dark:bg-[#141722] dark:text-white">Dilla Swing</option>
          <option value="gospel-walk" className="bg-white text-[#18181B] dark:bg-[#141722] dark:text-white">Gospel Walk</option>
          <option value="cinematic-wave" className="bg-white text-[#18181B] dark:bg-[#141722] dark:text-white">Cinematic Wave</option>
        </select>

        {/* BPM Hardware Stepper */}
        <div className="flex items-center h-8 bg-black/[0.04] dark:bg-white/[0.05] rounded-lg border border-black/[0.07] dark:border-white/[0.08] px-1">
          <button
            type="button"
            onClick={() => onBpmChange(Math.max(50, bpm - 5))}
            className="px-1.5 text-xs font-mono text-[#71717A] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white"
          >
            −
          </button>
          <span className="px-1.5 font-mono font-bold text-xs text-amber-600 dark:text-amber-400">
            {bpm}
          </span>
          <button
            type="button"
            onClick={() => onBpmChange(Math.min(160, bpm + 5))}
            className="px-1.5 text-xs font-mono text-[#71717A] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white"
          >
            +
          </button>
        </div>

        {/* Click & Loop Icon Toggles */}
        {onToggleMetronome && (
          <button
            type="button"
            onClick={onToggleMetronome}
            title="Metronome Click"
            className={`w-8 h-8 rounded-lg flex items-center justify-center border transition ${
              isMetronomeOn
                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-600 dark:text-emerald-400'
                : 'bg-black/[0.04] dark:bg-white/[0.05] border-black/[0.07] dark:border-white/[0.08] text-[#71717A] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white'
            }`}
          >
            <Timer className="w-3.5 h-3.5" />
          </button>
        )}

        <button
          type="button"
          onClick={onToggleLoop}
          title="Loop"
          className={`w-8 h-8 rounded-lg flex items-center justify-center border transition ${
            isLooping
              ? 'bg-amber-500/20 border-amber-500/50 text-amber-600 dark:text-amber-400'
              : 'bg-black/[0.04] dark:bg-white/[0.05] border-black/[0.07] dark:border-white/[0.08] text-[#71717A] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white'
          }`}
        >
          <Repeat className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 3. RIGHT: Unmistakable 2-State Segmented Light/Dark Switch + Play/Stop */}
      <div className="flex items-center gap-2 shrink-0">
        {(onToggleTheme || onSetTheme) && (
          <div
            role="group"
            aria-label={lang === 'vi' ? 'Chế độ giao diện Sáng Tối' : 'Theme Appearance'}
            className="flex items-center h-8 p-0.5 rounded-lg bg-black/[0.05] dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.09]"
          >
            <button
              type="button"
              onClick={() => (onSetTheme ? onSetTheme('light') : theme !== 'light' && onToggleTheme?.())}
              aria-label={lang === 'vi' ? 'Giao diện Sáng' : 'Light Mode'}
              aria-pressed={theme === 'light'}
              className={`h-7 px-2 rounded-md flex items-center gap-1 text-[11px] font-bold transition ${
                theme === 'light'
                  ? 'bg-white text-[#18181B] shadow-xs'
                  : 'text-[#71717A] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white'
              }`}
            >
              <Sun className={`w-3.5 h-3.5 ${theme === 'light' ? 'text-amber-500' : ''}`} />
              <span className="hidden xl:inline">{lang === 'vi' ? 'Sáng' : 'Light'}</span>
            </button>
            <button
              type="button"
              onClick={() => (onSetTheme ? onSetTheme('dark') : theme !== 'dark' && onToggleTheme?.())}
              aria-label={lang === 'vi' ? 'Giao diện Tối' : 'Dark Mode'}
              aria-pressed={theme === 'dark'}
              className={`h-7 px-2 rounded-md flex items-center gap-1 text-[11px] font-bold transition ${
                theme === 'dark'
                  ? 'bg-[#1F2438] text-white shadow-xs'
                  : 'text-[#71717A] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white'
              }`}
            >
              <Moon className={`w-3.5 h-3.5 ${theme === 'dark' ? 'text-indigo-300' : ''}`} />
              <span className="hidden xl:inline">{lang === 'vi' ? 'Tối' : 'Dark'}</span>
            </button>
          </div>
        )}

        {isPlaying ? (
          <button
            type="button"
            onClick={onStop}
            className="pressable h-8 px-4 rounded-lg bg-rose-500 hover:bg-rose-600 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition"
          >
            <Square className="w-3 h-3 fill-current" />
            <span>{lang === 'vi' ? 'Dừng' : 'Stop'}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onPlayReharmonized}
            className="pressable h-8 px-4 rounded-lg bg-[#18181B] dark:bg-[#F59E0B] hover:bg-[#27272A] dark:hover:bg-[#FBBF24] text-white dark:text-black font-extrabold text-xs flex items-center gap-1.5 shadow-sm transition"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{lang === 'vi' ? 'Phát' : 'Play'}</span>
          </button>
        )}
      </div>
      </div>

      {/* Compact Responsive Transport Strip for Mobile & Tablet (< lg) */}
      <div className="flex lg:hidden items-center justify-between gap-2 px-3 py-1.5 border-t border-black/[0.06] dark:border-white/[0.06] overflow-x-auto scrollbar-none">
        <div className="flex items-center gap-1.5 shrink-0">
          {onKeyChange && (
            <select
              value={keyRoot}
              onChange={(e) => onKeyChange(e.target.value)}
              aria-label="Key Mobile"
              className="h-7 bg-black/[0.04] dark:bg-white/[0.05] rounded-md border border-black/[0.07] dark:border-white/[0.08] px-1.5 font-mono font-bold text-[11px] text-[#18181B] dark:text-[#FAFAFA]"
            >
              <optgroup label="Major" className="bg-white text-[#18181B] dark:bg-[#141722] dark:text-white">
                {MAJOR_KEYS.map((k) => (
                  <option key={k} value={k} className="bg-white text-[#18181B] dark:bg-[#141722] dark:text-white">
                    {k} Maj
                  </option>
                ))}
              </optgroup>
              <optgroup label="Minor" className="bg-white text-[#18181B] dark:bg-[#141722] dark:text-white">
                {MINOR_KEYS.map((k) => (
                  <option key={k} value={k} className="bg-white text-[#18181B] dark:bg-[#141722] dark:text-white">
                    {k}
                  </option>
                ))}
              </optgroup>
            </select>
          )}
          <select
            value={groove}
            onChange={(e) => onGrooveChange(e.target.value as GroovePatternId)}
            aria-label="Groove Mobile"
            className="h-7 bg-black/[0.04] dark:bg-white/[0.05] rounded-md border border-black/[0.07] dark:border-white/[0.08] px-2 text-[11px] font-medium text-[#18181B] dark:text-[#E4E4E7]"
          >
            <option value="ballad-arpeggio" className="bg-white text-[#18181B] dark:bg-[#141722] dark:text-white">Ballad</option>
            <option value="block" className="bg-white text-[#18181B] dark:bg-[#141722] dark:text-white">Block</option>
            <option value="rnb-pulse" className="bg-white text-[#18181B] dark:bg-[#141722] dark:text-white">R&B</option>
            <option value="bossa-nova" className="bg-white text-[#18181B] dark:bg-[#141722] dark:text-white">Bossa</option>
            <option value="dilla-swing" className="bg-white text-[#18181B] dark:bg-[#141722] dark:text-white">Dilla</option>
            <option value="gospel-walk" className="bg-white text-[#18181B] dark:bg-[#141722] dark:text-white">Gospel</option>
            <option value="cinematic-wave" className="bg-white text-[#18181B] dark:bg-[#141722] dark:text-white">Cinema</option>
          </select>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center h-7 bg-black/[0.04] dark:bg-white/[0.05] rounded-md border border-black/[0.07] dark:border-white/[0.08] px-1">
            <button
              type="button"
              onClick={() => onBpmChange(Math.max(50, bpm - 5))}
              className="px-1 text-xs font-mono text-[#71717A] dark:text-[#A1A1AA]"
            >
              −
            </button>
            <span className="px-1 font-mono font-bold text-[11px] text-amber-600 dark:text-amber-400">
              {bpm}
            </span>
            <button
              type="button"
              onClick={() => onBpmChange(Math.min(160, bpm + 5))}
              className="px-1 text-xs font-mono text-[#71717A] dark:text-[#A1A1AA]"
            >
              +
            </button>
          </div>
          {onToggleMetronome && (
            <button
              type="button"
              onClick={onToggleMetronome}
              title="Metronome Click"
              className={`w-7 h-7 rounded-md flex items-center justify-center border ${
                isMetronomeOn
                  ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-600 dark:text-emerald-400'
                  : 'bg-black/[0.04] dark:bg-white/[0.05] border-black/[0.07] dark:border-white/[0.08] text-[#71717A]'
              }`}
            >
              <Timer className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onToggleLoop}
            title="Loop"
            className={`w-7 h-7 rounded-md flex items-center justify-center border ${
              isLooping
                ? 'bg-amber-500/20 border-amber-500/50 text-amber-600 dark:text-amber-400'
                : 'bg-black/[0.04] dark:bg-white/[0.05] border-black/[0.07] dark:border-white/[0.08] text-[#71717A]'
            }`}
          >
            <Repeat className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
};
