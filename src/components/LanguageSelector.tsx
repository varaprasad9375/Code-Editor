import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Cpu,
  FileCode2,
  FlaskConical,
  Globe,
  Layers,
  Search,
} from 'lucide-react';
import {
  LANGUAGE_CATEGORIES,
  LANGUAGES,
  getLanguageConfig,
} from '../languages/languageConfig';
import {
  ExecutionMode,
  ProgrammingLanguageId,
  WorkspaceMode,
} from '../types/editor';

interface LanguageSelectorProps {
  workspaceMode: WorkspaceMode;
  activeLanguage: ProgrammingLanguageId;
  onSelectWebStudio: () => void;
  onSelectLanguage: (language: ProgrammingLanguageId) => void;
}

function getTierMeta(mode: ExecutionMode) {
  switch (mode) {
    case 'browser':
      return {
        label: 'Browser',
        title: 'Browser Runtime (offline-ready)',
        className: 'text-emerald-600 dark:text-emerald-400',
        icon: <Cpu className="w-3 h-3" aria-hidden="true" />,
      };
    case 'wasm':
      return {
        label: 'WASM',
        title: 'WebAssembly Runtime (loaded on demand)',
        className: 'text-cyan-600 dark:text-cyan-400',
        icon: <Layers className="w-3 h-3" aria-hidden="true" />,
      };
    case 'experimental':
      return {
        label: 'Exp',
        title: 'Experimental Browser Runtime',
        className: 'text-amber-600 dark:text-amber-400',
        icon: <FlaskConical className="w-3 h-3" aria-hidden="true" />,
      };
    default:
      return {
        label: 'Edit',
        title: 'Editing Only (local compiler required)',
        className: 'text-slate-500 dark:text-slate-400',
        icon: <FileCode2 className="w-3 h-3" aria-hidden="true" />,
      };
  }
}

export function LanguageSelector({
  workspaceMode,
  activeLanguage,
  onSelectWebStudio,
  onSelectLanguage,
}: LanguageSelectorProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    const timer = window.setTimeout(() => inputRef.current?.focus(), 20);

    const handleOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const normalized = query.trim().toLowerCase();

  const showWebStudioEntry = useMemo(() => {
    if (!normalized) return true;
    return (
      'html'.includes(normalized) ||
      'css'.includes(normalized) ||
      'live preview'.includes(normalized) ||
      'web studio'.includes(normalized) ||
      'web development'.includes(normalized)
    );
  }, [normalized]);

  const groupedLanguages = useMemo(() => {
    return LANGUAGE_CATEGORIES.map((category) => {
      const items = LANGUAGES.filter((lang) => {
        if (lang.category !== category) return false;
        if (!normalized) return true;
        return (
          lang.name.toLowerCase().includes(normalized) ||
          lang.id.toLowerCase().includes(normalized) ||
          lang.extension.toLowerCase().includes(normalized) ||
          lang.category.toLowerCase().includes(normalized) ||
          lang.runtimeTierLabel.toLowerCase().includes(normalized) ||
          lang.runtimeLabel.toLowerCase().includes(normalized)
        );
      });
      return { category, items };
    }).filter(
      (group) =>
        group.items.length > 0 ||
        (group.category === 'Web Development' && showWebStudioEntry)
    );
  }, [normalized, showWebStudioEntry]);

  const currentConfig = getLanguageConfig(activeLanguage);

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-[#161f30] text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-xs font-medium whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-500"
      >
        {workspaceMode === 'web' ? (
          <>
            <Globe className="w-3.5 h-3.5 text-cyan-500 shrink-0" aria-hidden="true" />
            <span className="max-w-[140px] truncate">HTML / CSS / JS</span>
          </>
        ) : (
          <>
            <span
              className="inline-flex items-center justify-center min-w-[22px] h-5 px-1 rounded text-[10px] font-bold font-mono text-slate-950 shrink-0"
              style={{ backgroundColor: currentConfig.badgeColor }}
              aria-hidden="true"
            >
              {currentConfig.shortLabel}
            </span>
            <span className="max-w-[120px] truncate">{currentConfig.name}</span>
          </>
        )}
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Select programming language"
          className="absolute left-0 sm:left-1/2 sm:-translate-x-1/2 mt-2 w-[320px] sm:w-[390px] max-h-[70vh] flex flex-col rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-2xl z-50 overflow-hidden"
        >
          {/* Search Input */}
          <div className="p-2.5 border-b border-slate-200 dark:border-slate-800 shrink-0">
            <div className="relative">
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search 20 languages or Web Studio..."
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-slate-100 dark:bg-[#0b0f17] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Language List */}
          <div className="overflow-y-auto flex-1 py-1.5">
            {groupedLanguages.length === 0 ? (
              <p className="px-4 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                No matching language found for &ldquo;{query}&rdquo;.
              </p>
            ) : (
              groupedLanguages.map((group) => (
                <div key={group.category} className="mb-1.5 last:mb-0">
                  <div className="px-3 py-1.5 text-[11px] font-semibold tracking-wide text-slate-500 dark:text-slate-400">
                    {group.category}
                  </div>

                  {/* Special Web Studio entry under Web Development */}
                  {group.category === 'Web Development' && showWebStudioEntry && (
                    <button
                      type="button"
                      role="option"
                      aria-selected={workspaceMode === 'web'}
                      onClick={() => {
                        onSelectWebStudio();
                        setOpen(false);
                      }}
                      className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-left text-xs transition-colors ${
                        workspaceMode === 'web'
                          ? 'bg-blue-500/12 text-blue-600 dark:text-blue-300'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="inline-flex items-center justify-center w-7 h-6 rounded bg-gradient-to-br from-blue-500 via-cyan-400 to-violet-500 text-white shrink-0">
                          <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <div className="font-semibold truncate">
                            HTML / CSS / JS Studio
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            Browser Runtime · Live preview
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                          Browser
                        </span>
                        {workspaceMode === 'web' && (
                          <Check className="w-3.5 h-3.5 text-blue-500" aria-hidden="true" />
                        )}
                      </div>
                    </button>
                  )}

                  {group.items.map((lang) => {
                    const isSelected =
                      workspaceMode === 'ide' && activeLanguage === lang.id;
                    const tier = getTierMeta(lang.executionMode);

                    return (
                      <button
                        key={lang.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          onSelectLanguage(lang.id);
                          setOpen(false);
                        }}
                        className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-left text-xs transition-colors ${
                          isSelected
                            ? 'bg-blue-500/12 text-blue-600 dark:text-blue-300'
                            : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="inline-flex items-center justify-center w-7 h-6 rounded text-[10px] font-bold font-mono text-slate-950 shrink-0"
                            style={{ backgroundColor: lang.badgeColor }}
                            aria-hidden="true"
                          >
                            {lang.shortLabel}
                          </span>
                          <div className="min-w-0">
                            <div className="font-semibold truncate flex items-center gap-1.5">
                              <span>{lang.name}</span>
                              <span className="text-[10px] font-mono font-normal text-slate-400">
                                .{lang.extension}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {lang.runtimeTierLabel}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span
                            title={tier.title}
                            className={`inline-flex items-center gap-1 text-[10px] font-medium ${tier.className}`}
                          >
                            {tier.icon}
                            <span>{tier.label}</span>
                          </span>
                          {isSelected && (
                            <Check className="w-3.5 h-3.5 text-blue-500" aria-hidden="true" />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              ))
            )}
          </div>

          <div className="px-3 py-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b0f17] text-[10px] text-slate-500 dark:text-slate-400 flex items-center justify-between gap-2 shrink-0">
            <span className="text-emerald-600 dark:text-emerald-400">Browser</span>
            <span>·</span>
            <span className="text-cyan-600 dark:text-cyan-400">WASM</span>
            <span>·</span>
            <span className="text-amber-600 dark:text-amber-400">Experimental</span>
            <span>·</span>
            <span>Editing Only</span>
          </div>
        </div>
      )}
    </div>
  );
}
