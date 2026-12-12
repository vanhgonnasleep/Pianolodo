import React from 'react';
import { Language, VibeId } from '../types/harmony';
import {
  AudioLines,
  BookOpen,
  Headphones,
  LayoutDashboard,
  Sparkles,
  Sliders,
  Globe,
  Music,
  Target,
  X,
  Bookmark,
  Trash2,
} from 'lucide-react';

export type NavTabId = 'studio' | 'practice' | 'curriculum' | 'focus' | 'presets' | 'midi';

export interface SavedSongBookmark {
  id: string;
  title: string;
  rawInput: string;
  keyRoot: string;
  vibe: VibeId;
  bpm: number;
  createdAt: number;
}

interface ClarionSidebarProps {
  currentTab: NavTabId;
  onSelectTab: (tab: NavTabId) => void;
  lang: Language;
  onToggleLang: (lang: Language) => void;
  activeProgressionSummary: {
    rawInput: string;
    keyRoot: string;
    chordCount: number;
    avgSmoothness: number;
  };
  onOpenSongAnalyzer?: () => void;
  // Responsive mobile drawer
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
  // Saved Songs Bookmarks
  savedSongs?: SavedSongBookmark[];
  onLoadSavedSong?: (song: SavedSongBookmark) => void;
  onDeleteSavedSong?: (id: string) => void;
}

export const ClarionSidebar: React.FC<ClarionSidebarProps> = ({
  currentTab,
  onSelectTab,
  lang,
  onToggleLang,
  activeProgressionSummary,
  onOpenSongAnalyzer,
  isOpenMobile = false,
  onCloseMobile,
  savedSongs = [],
  onLoadSavedSong,
  onDeleteSavedSong,
}) => {
  const navItems = [
    {
      id: 'studio' as NavTabId,
      labelVi: 'Studio Hòa Thanh & Voicing',
      labelEn: 'Harmony Studio & Voicing',
      icon: LayoutDashboard,
    },
    {
      id: 'practice' as NavTabId,
      labelVi: 'Phòng Tập & Cảm Âm (Gym)',
      labelEn: 'Practice Gym & Ear Training',
      icon: Target,
    },
    {
      id: 'curriculum' as NavTabId,
      labelVi: 'Giáo Trình 12 Tuyệt Chiêu',
      labelEn: 'Harmony Playbook (12 Rules)',
      icon: BookOpen,
    },
    {
      id: 'focus' as NavTabId,
      labelVi: 'Deep Focus & Neuroacoustics',
      labelEn: 'Deep Focus & Neuroacoustics',
      icon: Headphones,
    },
    {
      id: 'presets' as NavTabId,
      labelVi: 'Kho Vòng Hợp Âm Mẫu',
      labelEn: 'Iconic Presets Library',
      icon: Sparkles,
    },
    {
      id: 'midi' as NavTabId,
      labelVi: 'Cài Đặt Âm Sắc & Web MIDI',
      labelEn: 'Sound Tone & Web MIDI',
      icon: Sliders,
    },
  ];

  const handleNavClick = (tab: NavTabId) => {
    onSelectTab(tab);
    onCloseMobile?.();
  };

  const sidebarInner = (
    <aside className="w-64 h-full bg-[#F7F4EE]/95 dark:bg-[#16192E]/95 backdrop-blur-xl border-r border-[#E5DFD7] dark:border-white/10 flex flex-col justify-between p-5 select-none flex-shrink-0 z-30 shadow-sm transition-colors overflow-y-auto">
      {/* Brand Header */}
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#FEF3C7] to-[#FDE68A] dark:from-[#38BDF8]/20 dark:to-[#818CF8]/20 border border-[#FDE68A] dark:border-[#38BDF8]/40 flex items-center justify-center text-[#D97706] dark:text-[#38BDF8] shadow-sm dark:shadow-[0_0_15px_rgba(56,189,248,0.25)]">
              <AudioLines className="w-5 h-5" />
            </div>
            <div>
              <div className="text-base font-extrabold tracking-tight text-[#1C1917] dark:text-[#F8FAFC] flex items-center gap-1.5">
                <span>Pianolodo</span>
                <span className="text-xs font-mono px-1.5 py-0.5 rounded bg-[#D97706]/15 dark:bg-[#F59E0B]/20 text-[#B45309] dark:text-[#FBBF24] border border-[#D97706]/25 dark:border-[#F59E0B]/40 font-bold">
                  4.0
                </span>
              </div>
              <div className="text-xs text-[#78716C] dark:text-[#CBD5E1] font-medium">
                {lang === 'vi' ? 'Studio Hòa Thanh & Cảm Âm' : 'Piano Harmony Studio'}
              </div>
            </div>
          </div>

          {onCloseMobile && (
            <button
              onClick={onCloseMobile}
              className="md:hidden p-1.5 rounded-lg text-[#78716C] dark:text-[#CBD5E1] hover:bg-white/10"
              aria-label="Close navigation"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1.5" aria-label="Main sidebar navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition text-left relative ${
                  isActive
                    ? 'bg-[#FFFFFF] dark:bg-[#232946] text-[#1C1917] dark:text-[#F8FAFC] border border-[#E5DFD7] dark:border-white/15 shadow-sm dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]'
                    : 'text-[#78716C] dark:text-[#CBD5E1] hover:text-[#1C1917] dark:hover:text-[#F8FAFC] hover:bg-[#EDE8E1] dark:hover:bg-[#1C203B]/60'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-[#D97706] dark:text-[#F59E0B]' : 'text-[#A8A29E] dark:text-[#94A3B8]'}`} />
                <span>{lang === 'vi' ? item.labelVi : item.labelEn}</span>
                {isActive && (
                  <span className="w-2 h-2 rounded-full bg-[#D97706] dark:bg-[#F59E0B] ml-auto shadow-xs dark:shadow-[0_0_8px_#F59E0B]" />
                )}
              </button>
            );
          })}

          {onOpenSongAnalyzer && (
            <button
              onClick={() => {
                onOpenSongAnalyzer();
                onCloseMobile?.();
              }}
              className="w-full mt-3 flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs md:text-sm font-extrabold transition text-left bg-gradient-to-r from-sky-500/15 via-indigo-500/15 to-purple-500/15 hover:from-sky-500/25 hover:via-indigo-500/25 hover:to-purple-500/25 border border-sky-400/40 text-sky-600 dark:text-sky-300 shadow-[0_0_12px_rgba(56,189,248,0.2)]"
            >
              <Headphones className="w-4 h-4 text-sky-400 animate-pulse shrink-0" />
              <div className="flex-1 min-w-0 flex items-center justify-between">
                <span className="truncate">{lang === 'vi' ? 'Tách Nhạc & Mic' : 'Song to Chords'}</span>
                <span className="px-1.5 py-0.5 rounded bg-sky-500/20 text-[10px] font-mono text-sky-500 dark:text-sky-300 font-bold border border-sky-400/30">
                  AI
                </span>
              </div>
            </button>
          )}
        </nav>

        {/* Saved Songs Bookmarks List */}
        {savedSongs.length > 0 && onLoadSavedSong && (
          <div className="pt-3 border-t border-[#E5DFD7] dark:border-white/10 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-bold text-[#78716C] dark:text-[#94A3B8] uppercase tracking-wider px-1">
              <span className="flex items-center gap-1.5">
                <Bookmark className="w-3.5 h-3.5 text-[#F59E0B]" />
                {lang === 'vi' ? 'Tủ Bài Đã Lưu' : 'Saved Songs'}
              </span>
              <span className="font-mono text-[#F59E0B]">{savedSongs.length}</span>
            </div>
            <div className="space-y-1 max-h-36 overflow-y-auto pr-0.5">
              {savedSongs.map((song) => (
                <div
                  key={song.id}
                  className="group flex items-center justify-between gap-1 px-2.5 py-1.5 rounded-xl bg-[#FFFFFF]/80 dark:bg-[#1C203B]/70 border border-[#E5DFD7] dark:border-white/10 hover:border-[#F59E0B]/50 transition"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onLoadSavedSong(song);
                      onCloseMobile?.();
                    }}
                    className="flex-1 min-w-0 text-left"
                  >
                    <div className="text-xs font-bold text-[#1C1917] dark:text-[#F8FAFC] truncate">
                      {song.title}
                    </div>
                    <div className="text-[10px] font-mono text-[#78716C] dark:text-[#94A3B8] truncate">
                      {song.keyRoot} • {song.rawInput}
                    </div>
                  </button>
                  {onDeleteSavedSong && (
                    <button
                      type="button"
                      onClick={() => onDeleteSavedSong(song.id)}
                      title={lang === 'vi' ? 'Xóa bài đã lưu' : 'Delete saved song'}
                      className="opacity-60 group-hover:opacity-100 p-1 rounded-lg text-rose-400 hover:bg-rose-500/15 transition"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Center Widget: Active Progression Status */}
      <div className="space-y-4 my-auto pt-5 pb-4">
        <div className="p-3.5 rounded-2xl bg-[#FFFFFF] dark:bg-[#1C203B]/80 border border-[#E5DFD7] dark:border-white/10 space-y-2 shadow-xs transition-colors">
          <div className="flex items-center justify-between text-xs font-bold text-[#78716C] dark:text-[#CBD5E1]">
            <span className="flex items-center gap-1.5 text-[#1C1917] dark:text-[#F8FAFC]">
              <Music className="w-3.5 h-3.5 text-[#D97706] dark:text-[#F59E0B]" />
              {lang === 'vi' ? 'Phiên làm việc' : 'Active Session'}
            </span>
            <span className="font-mono text-[#D97706] dark:text-[#F59E0B] font-bold">
              Tone {activeProgressionSummary.keyRoot}
            </span>
          </div>

          <div className="text-xs font-mono font-bold text-[#1C1917] dark:text-[#F8FAFC] truncate bg-[#F7F4EE] dark:bg-[#15192C] px-2.5 py-1.5 rounded-lg border border-[#E5DFD7] dark:border-white/10">
            {activeProgressionSummary.rawInput}
          </div>

          <div className="flex items-center justify-between text-[10px] text-[#78716C] dark:text-[#CBD5E1] pt-1 border-t border-[#F5F1EB] dark:border-white/10">
            <span>{activeProgressionSummary.chordCount} {lang === 'vi' ? 'hợp âm' : 'chords'}</span>
            <span className="text-[#0284C7] dark:text-[#38BDF8] font-bold font-mono">
              {lang === 'vi' ? 'Mượt' : 'Smooth'}: {activeProgressionSummary.avgSmoothness}%
            </span>
          </div>
        </div>
      </div>

      {/* Footer: Local Engine Status & Language Switcher */}
      <div className="space-y-4 pt-4 border-t border-[#E5DFD7] dark:border-white/10">
        <div className="flex items-center gap-2 text-[11px] text-[#78716C] dark:text-[#CBD5E1]">
          <span className="w-2 h-2 rounded-full bg-[#10B981] pulse-dot shadow-xs shadow-[#10B981]" />
          <div>
            <div className="font-semibold text-[#1C1917] dark:text-[#F8FAFC]">
              {lang === 'vi' ? 'DSP v2.0 & Lõi Nhạc Lý' : 'DSP v2.0 Engine Online'}
            </div>
            <div className="text-[10px] text-[#A8A29E] dark:text-[#94A3B8]">
              {lang === 'vi' ? 'Tự lưu phiên • 100% Cục bộ' : 'Auto-Saved • Zero-Egress'}
            </div>
          </div>
        </div>

        <div className="flex items-center bg-[#EDE8E1] dark:bg-[#15192C] p-1 rounded-xl border border-[#E5DFD7] dark:border-white/10 text-xs">
          <button
            onClick={() => onToggleLang('vi')}
            className={`flex-1 py-1 px-2 rounded-lg font-bold text-center transition flex items-center justify-center gap-1.5 ${
              lang === 'vi'
                ? 'bg-[#FFFFFF] dark:bg-[#232946] text-[#1C1917] dark:text-[#F8FAFC] shadow-xs'
                : 'text-[#78716C] dark:text-[#CBD5E1] hover:text-[#1C1917] dark:hover:text-[#F8FAFC]'
            }`}
          >
            <span>🇻🇳</span>
            <span>Tiếng Việt</span>
          </button>
          <button
            onClick={() => onToggleLang('en')}
            className={`flex-1 py-1 px-2 rounded-lg font-bold text-center transition flex items-center justify-center gap-1.5 ${
              lang === 'en'
                ? 'bg-[#FFFFFF] dark:bg-[#232946] text-[#1C1917] dark:text-[#F8FAFC] shadow-xs'
                : 'text-[#78716C] dark:text-[#CBD5E1] hover:text-[#1C1917] dark:hover:text-[#F8FAFC]'
            }`}
          >
            <Globe className="w-3 h-3" />
            <span>English</span>
          </button>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Docked Sidebar */}
      <div className="hidden md:block h-full">{sidebarInner}</div>

      {/* Mobile / Split-Screen Slide-Over Drawer */}
      {isOpenMobile && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarInner}</div>
        </div>
      )}
    </>
  );
};
