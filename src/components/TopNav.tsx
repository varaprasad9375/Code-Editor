import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Download,
  FileCode2,
  Moon,
  Play,
  Sun,
} from 'lucide-react';
import { EditorLanguage, EditorVisibility, ThemeMode } from '../types/editor';

interface TopNavProps {
  theme: ThemeMode;
  visibility: EditorVisibility;
  isFullscreenPreview: boolean;
  onToggleEditor: (lang: EditorLanguage) => void;
  onRun: () => void;
  onToggleTheme: () => void;
  onDownloadZip: () => void;
  onDownloadFile: (filename: 'index.html' | 'styles.css' | 'script.js') => void;
}

const EDITOR_BUTTONS: { id: EditorLanguage; label: string; activeText: string }[] = [
  { id: 'html', label: 'HTML', activeText: 'text-blue-600 dark:text-blue-400' },
  { id: 'css', label: 'CSS', activeText: 'text-cyan-600 dark:text-cyan-400' },
  { id: 'js', label: 'JS', activeText: 'text-violet-600 dark:text-violet-400' },
];

export function TopNav({
  theme,
  visibility,
  isFullscreenPreview,
  onToggleEditor,
  onRun,
  onToggleTheme,
  onDownloadZip,
  onDownloadFile,
}: TopNavProps) {
  const [downloadMenuOpen, setDownloadMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!downloadMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setDownloadMenuOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDownloadMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [downloadMenuOpen]);

  return (
    <header className="h-14 px-4 flex items-center justify-between gap-4 bg-white dark:bg-[#0f1522] border-b border-slate-200 dark:border-slate-800 shrink-0">
      {/* Brand Logo & Name */}
      <div className="flex items-center gap-2.5 shrink-0">
        <div
          className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 via-cyan-500 to-violet-600 flex items-center justify-center text-white shadow-sm"
          aria-hidden="true"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="16 18 22 12 16 6" />
            <polyline points="8 6 2 12 8 18" />
          </svg>
        </div>
        <span className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
          CodeStudio
        </span>
      </div>

      {/* Desktop Editor Panel Visibility Controls */}
      {!isFullscreenPreview && (
        <div
          className="hidden md:flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#161f30] border border-slate-200/80 dark:border-slate-800"
          role="group"
          aria-label="Toggle editor panels"
        >
          {EDITOR_BUTTONS.map((btn) => {
            const active = visibility[btn.id];
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => onToggleEditor(btn.id)}
                aria-pressed={active}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-500 ${
                  active
                    ? `bg-white dark:bg-[#0b0f17] ${btn.activeText} shadow-xs`
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {btn.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Primary Actions: Run, Theme Toggle, Download */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onRun}
          title="Run code (Ctrl/Cmd + Enter)"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-500"
        >
          <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
          <span>Run</span>
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#161f30] text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-blue-500"
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4" aria-hidden="true" />
          ) : (
            <Moon className="w-4 h-4" aria-hidden="true" />
          )}
        </button>

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setDownloadMenuOpen((prev) => !prev)}
            aria-expanded={downloadMenuOpen}
            aria-haspopup="menu"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#161f30] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-500"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Download</span>
            <ChevronDown className="w-3.5 h-3.5 opacity-70" aria-hidden="true" />
          </button>

          {downloadMenuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-1.5 w-52 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xl py-1.5 z-40"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onDownloadZip();
                  setDownloadMenuOpen(false);
                }}
                className="w-full px-3.5 py-2 text-left text-xs font-semibold text-blue-600 dark:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 flex items-center gap-2 transition-colors"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download All (.zip)</span>
              </button>
              <div className="my-1 border-t border-slate-200 dark:border-slate-800" />
              {(['index.html', 'styles.css', 'script.js'] as const).map(
                (file) => (
                  <button
                    key={file}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onDownloadFile(file);
                      setDownloadMenuOpen(false);
                    }}
                    className="w-full px-3.5 py-1.5 text-left text-xs font-mono text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 flex items-center gap-2 transition-colors"
                  >
                    <FileCode2 className="w-3.5 h-3.5 opacity-70" aria-hidden="true" />
                    <span>{file}</span>
                  </button>
                )
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
