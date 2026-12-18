import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GripVertical, Undo2, WifiOff } from 'lucide-react';
import { CodeEditorPane } from './components/CodeEditorPane';
import { ConfirmModal } from './components/ConfirmModal';
import { PreviewPane } from './components/PreviewPane';
import { SplashScreen } from './components/SplashScreen';
import { StatusBar } from './components/StatusBar';
import { TopNav } from './components/TopNav';
import { WorkspaceToolbar } from './components/WorkspaceToolbar';
import { STARTER_CODE } from './constants/starterCode';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import {
  CodeBundle,
  ConsoleEntry,
  EditorLanguage,
  EditorVisibility,
  ExecutionStatus,
  MobileTab,
  SaveStatus,
  ThemeMode,
} from './types/editor';
import {
  buildStandaloneHtmlFile,
  downloadIndividualFile,
  downloadProjectBundle,
} from './utils/downloadProject';
import { formatCodeBundle, formatSingleCode } from './utils/formatCode';
import { buildPreviewSrcDoc } from './utils/previewBuilder';
import {
  loadAutoRun,
  loadSavedCode,
  loadSavedTheme,
  loadSplitRatio,
  saveAutoRun,
  saveCodeToStorage,
  saveSplitRatio,
  saveThemeToStorage,
} from './utils/storage';

const AUTO_RUN_DEBOUNCE_MS = 450;

function formatTime(): string {
  const now = new Date();
  return now.toLocaleTimeString([], {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function createRunId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function App() {
  const [code, setCode] = useState<CodeBundle>(() => loadSavedCode());
  const [theme, setTheme] = useState<ThemeMode>(() => loadSavedTheme());
  const [splitRatio, setSplitRatio] = useState<number>(() => loadSplitRatio());
  const [autoRun, setAutoRun] = useState<boolean>(() => loadAutoRun());
  const [visibility, setVisibility] = useState<EditorVisibility>({
    html: true,
    css: true,
    js: true,
  });
  const [mobileTab, setMobileTab] = useState<MobileTab | 'stack'>('html');
  const [isFullscreenPreview, setIsFullscreenPreview] = useState(false);
  const [isConsoleOpen, setIsConsoleOpen] = useState(false);
  const [consoleEntries, setConsoleEntries] = useState<ConsoleEntry[]>([]);
  const [executionStatus, setExecutionStatus] =
    useState<ExecutionStatus>('running');
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
  const [showSplash, setShowSplash] = useState<boolean>(true);
  const isOnline = useOnlineStatus();

  // Preview state
  const initialRunId = useMemo(() => createRunId(), []);
  const activeRunIdRef = useRef<string>(initialRunId);
  const [previewSrcDoc, setPreviewSrcDoc] = useState<string>(() =>
    buildPreviewSrcDoc(loadSavedCode(), initialRunId)
  );
  const [iframeKey, setIframeKey] = useState<number>(1);

  // Modals & undo state
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [undoClearBuffer, setUndoClearBuffer] = useState<CodeBundle | null>(
    null
  );

  // Split divider drag state
  const workspaceRef = useRef<HTMLDivElement | null>(null);
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);
  const codeRef = useRef(code);
  codeRef.current = code;

  // Apply theme class to <html> and sync PWA theme-color meta tag
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute(
        'content',
        theme === 'dark' ? '#0b0f17' : '#f8fafc'
      );
    }
    saveThemeToStorage(theme);
  }, [theme]);

  // Execute code inside preview iframe
  const executePreview = useCallback(
    (bundle: CodeBundle, forceRemount = false) => {
      const nextRunId = createRunId();
      activeRunIdRef.current = nextRunId;
      setConsoleEntries([]);
      setExecutionStatus('running');
      setPreviewSrcDoc(buildPreviewSrcDoc(bundle, nextRunId));
      if (forceRemount) {
        setIframeKey((prev) => prev + 1);
      }
    },
    []
  );

  // Listen for sandboxed iframe messages (console & runtime errors)
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const data = event.data;
      if (!data || data.source !== 'codestudio-preview') return;
      if (data.runId !== activeRunIdRef.current) return;

      if (data.type === 'console' || data.type === 'runtime-error') {
        const entry: ConsoleEntry = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          level: data.level || 'log',
          message: String(data.message ?? ''),
          line: typeof data.line === 'number' ? data.line : undefined,
          column: typeof data.column === 'number' ? data.column : undefined,
          timestamp: formatTime(),
        };
        setConsoleEntries((prev) => [...prev.slice(-99), entry]);

        if (entry.level === 'error') {
          setExecutionStatus('error');
        }
      } else if (data.type === 'execution-complete') {
        setExecutionStatus(data.hasError ? 'error' : 'ready');
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  // Safety fallback in case preview never posts execution-complete
  useEffect(() => {
    if (executionStatus !== 'running') return;
    const timer = window.setTimeout(() => {
      setExecutionStatus((prev) => (prev === 'running' ? 'ready' : prev));
    }, 900);
    return () => window.clearTimeout(timer);
  }, [executionStatus]);

  // Persist code to LocalStorage & debounce Auto-Run
  const isFirstRenderRef = useRef(true);
  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }

    setSaveStatus('saving');
    const saveTimer = window.setTimeout(() => {
      saveCodeToStorage(code);
      setSaveStatus('saved');
    }, 220);

    let runTimer: number | undefined;
    if (autoRun) {
      runTimer = window.setTimeout(() => {
        executePreview(code, false);
      }, AUTO_RUN_DEBOUNCE_MS);
    }

    return () => {
      window.clearTimeout(saveTimer);
      if (runTimer !== undefined) {
        window.clearTimeout(runTimer);
      }
    };
  }, [code, autoRun, executePreview]);

  // Auto-dismiss undo clear toast after 6 seconds
  useEffect(() => {
    if (!undoClearBuffer) return;
    const timer = window.setTimeout(() => setUndoClearBuffer(null), 6000);
    return () => window.clearTimeout(timer);
  }, [undoClearBuffer]);

  // Global keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
        event.preventDefault();
        executePreview(codeRef.current, true);
      } else if (
        (event.metaKey || event.ctrlKey) &&
        event.shiftKey &&
        event.key.toLowerCase() === 'f'
      ) {
        event.preventDefault();
        setCode((prev) => formatCodeBundle(prev));
      } else if (event.key === 'Escape' && isFullscreenPreview) {
        setIsFullscreenPreview(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [executePreview, isFullscreenPreview]);

  // Resizable vertical divider handlers
  useEffect(() => {
    if (!isDraggingSplit) return;

    const handlePointerMove = (event: PointerEvent) => {
      if (!workspaceRef.current) return;
      const rect = workspaceRef.current.getBoundingClientRect();
      if (rect.width <= 0) return;
      const nextRatio = ((event.clientX - rect.left) / rect.width) * 100;
      const clamped = Math.min(75, Math.max(25, nextRatio));
      setSplitRatio(clamped);
    };

    const handlePointerUp = () => {
      setIsDraggingSplit(false);
      saveSplitRatio(splitRatio);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [isDraggingSplit, splitRatio]);

  const handleEditorChange = useCallback(
    (language: EditorLanguage, value: string) => {
      setUndoClearBuffer(null);
      setCode((prev) => {
        if (prev[language] === value) return prev;
        return { ...prev, [language]: value };
      });
    },
    []
  );

  const handleToggleEditor = useCallback((lang: EditorLanguage) => {
    setVisibility((prev) => {
      const next = { ...prev, [lang]: !prev[lang] };
      // Ensure at least one editor panel stays visible
      if (!next.html && !next.css && !next.js) {
        return prev;
      }
      return next;
    });
  }, []);

  const handleRun = useCallback(() => {
    executePreview(code, true);
    if (window.innerWidth < 768 && mobileTab !== 'stack') {
      setMobileTab('preview');
    }
  }, [code, executePreview, mobileTab]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const handleToggleAutoRun = useCallback(() => {
    setAutoRun((prev) => {
      const next = !prev;
      saveAutoRun(next);
      return next;
    });
  }, []);

  const handleFormatSingle = useCallback((lang: EditorLanguage) => {
    setCode((prev) => ({
      ...prev,
      [lang]: formatSingleCode(lang, prev[lang]),
    }));
  }, []);

  const handleFormatAll = useCallback(() => {
    setCode((prev) => formatCodeBundle(prev));
  }, []);

  const handleCopyCombined = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(buildStandaloneHtmlFile(code));
    } catch {
      // Ignore clipboard failures
    }
  }, [code]);

  const handleConfirmReset = useCallback(() => {
    const starter = { ...STARTER_CODE };
    setCode(starter);
    setUndoClearBuffer(null);
    setResetModalOpen(false);
    executePreview(starter, true);
  }, [executePreview]);

  const handleClearAll = useCallback(() => {
    if (code.html || code.css || code.js) {
      setUndoClearBuffer(code);
    }
    const empty = { html: '', css: '', js: '' };
    setCode(empty);
    executePreview(empty, true);
  }, [code, executePreview]);

  const handleUndoClear = useCallback(() => {
    if (!undoClearBuffer) return;
    setCode(undoClearBuffer);
    executePreview(undoClearBuffer, true);
    setUndoClearBuffer(null);
  }, [undoClearBuffer, executePreview]);

  const handleDownloadZip = useCallback(() => {
    void downloadProjectBundle(code);
  }, [code]);

  const handleDownloadFile = useCallback(
    (filename: 'index.html' | 'styles.css' | 'script.js') => {
      downloadIndividualFile(filename, code);
    },
    [code]
  );

  const visibleEditors = useMemo(() => {
    const list: EditorLanguage[] = [];
    if (visibility.html) list.push('html');
    if (visibility.css) list.push('css');
    if (visibility.js) list.push('js');
    return list;
  }, [visibility]);

  const errorEntries = useMemo(
    () => consoleEntries.filter((entry) => entry.level === 'error'),
    [consoleEntries]
  );

  const lastErrorMessage =
    errorEntries.length > 0
      ? errorEntries[errorEntries.length - 1].message
      : null;

  const handleSplashComplete = useCallback(() => {
    setShowSplash(false);
  }, []);

  return (
    <div className="h-[100dvh] w-screen flex flex-col overflow-hidden bg-slate-100 dark:bg-[#0b0f17] text-slate-900 dark:text-slate-100">
      {showSplash && <SplashScreen onComplete={handleSplashComplete} />}
      <TopNav
        theme={theme}
        visibility={visibility}
        isFullscreenPreview={isFullscreenPreview}
        onToggleEditor={handleToggleEditor}
        onRun={handleRun}
        onToggleTheme={handleToggleTheme}
        onDownloadZip={handleDownloadZip}
        onDownloadFile={handleDownloadFile}
      />

      <WorkspaceToolbar
        autoRun={autoRun}
        isFullscreenPreview={isFullscreenPreview}
        onToggleAutoRun={handleToggleAutoRun}
        onFormatAll={handleFormatAll}
        onCopyCombined={handleCopyCombined}
        onRequestReset={() => setResetModalOpen(true)}
        onClearAll={handleClearAll}
        onRefreshPreview={() => executePreview(code, true)}
        onToggleFullscreen={() => setIsFullscreenPreview((prev) => !prev)}
      />

      {/* Mobile Tab Switcher (< md) */}
      {!isFullscreenPreview && (
        <div
          className="md:hidden px-3 py-2 bg-white dark:bg-[#0f1522] border-b border-slate-200 dark:border-slate-800 flex items-center gap-1 overflow-x-auto shrink-0"
          role="tablist"
          aria-label="Mobile workspace panels"
        >
          {(
            [
              { id: 'html', label: 'HTML' },
              { id: 'css', label: 'CSS' },
              { id: 'js', label: 'JavaScript' },
              { id: 'preview', label: 'Preview' },
              { id: 'stack', label: 'All Stacked' },
            ] as const
          ).map((tab) => {
            const active = mobileTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMobileTab(tab.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Main Workspace */}
      <main className="relative flex-1 min-h-0 p-2.5 overflow-hidden">
        {isFullscreenPreview ? (
          <div className="h-full w-full">
            <PreviewPane
              srcDoc={previewSrcDoc}
              iframeKey={iframeKey}
              status={executionStatus}
              consoleEntries={consoleEntries}
              isConsoleOpen={isConsoleOpen}
              isFullscreen={isFullscreenPreview}
              onToggleConsole={() => setIsConsoleOpen((prev) => !prev)}
              onClearConsole={() => setConsoleEntries([])}
              onRefresh={() => executePreview(code, true)}
              onToggleFullscreen={() => setIsFullscreenPreview(false)}
            />
          </div>
        ) : (
          <>
            {/* Desktop & Tablet Split Workspace (>= md) */}
            <div
              ref={workspaceRef}
              className="hidden md:flex h-full w-full min-h-0"
            >
              {/* Left Section: HTML, CSS, JavaScript Editors */}
              <div
                style={{ width: `${splitRatio}%` }}
                className="h-full min-w-0 flex flex-col gap-2.5 pr-1"
              >
                {visibleEditors.map((lang) => (
                  <div key={lang} className="flex-1 min-h-0">
                    <CodeEditorPane
                      language={lang}
                      value={code[lang]}
                      theme={theme}
                      onChange={(val) => handleEditorChange(lang, val)}
                      onFormat={() => handleFormatSingle(lang)}
                    />
                  </div>
                ))}
              </div>

              {/* Draggable Divider */}
              <div
                role="separator"
                aria-orientation="vertical"
                aria-label="Resize editors and preview"
                tabIndex={0}
                onPointerDown={() => setIsDraggingSplit(true)}
                onDoubleClick={() => {
                  setSplitRatio(50);
                  saveSplitRatio(50);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowLeft') {
                    const next = Math.max(25, splitRatio - 3);
                    setSplitRatio(next);
                    saveSplitRatio(next);
                  } else if (e.key === 'ArrowRight') {
                    const next = Math.min(75, splitRatio + 3);
                    setSplitRatio(next);
                    saveSplitRatio(next);
                  }
                }}
                title="Drag to resize panels (double-click to reset)"
                className={`w-3 shrink-0 flex items-center justify-center cursor-col-resize select-none group focus-visible:outline-2 focus-visible:outline-blue-500 rounded ${
                  isDraggingSplit
                    ? 'text-blue-500'
                    : 'text-slate-400 dark:text-slate-600 hover:text-slate-700 dark:hover:text-slate-300'
                }`}
              >
                <div
                  className={`w-1 h-12 rounded-full transition-colors flex items-center justify-center ${
                    isDraggingSplit
                      ? 'bg-blue-500'
                      : 'bg-slate-300 dark:bg-slate-700 group-hover:bg-blue-500/70'
                  }`}
                >
                  <GripVertical className="w-3 h-3 opacity-0" aria-hidden="true" />
                </div>
              </div>

              {/* Right Section: Live Preview */}
              <div
                style={{ width: `${100 - splitRatio}%` }}
                className="h-full min-w-0 pl-1"
              >
                <PreviewPane
                  srcDoc={previewSrcDoc}
                  iframeKey={iframeKey}
                  status={executionStatus}
                  consoleEntries={consoleEntries}
                  isConsoleOpen={isConsoleOpen}
                  isFullscreen={false}
                  onToggleConsole={() => setIsConsoleOpen((prev) => !prev)}
                  onClearConsole={() => setConsoleEntries([])}
                  onRefresh={() => executePreview(code, true)}
                  onToggleFullscreen={() => setIsFullscreenPreview(true)}
                />
              </div>

              {/* Pointer capture shield while dragging over iframe */}
              {isDraggingSplit && (
                <div className="fixed inset-0 z-40 cursor-col-resize" />
              )}
            </div>

            {/* Mobile Layout (< md) */}
            <div className="md:hidden h-full min-h-0 flex flex-col">
              {mobileTab === 'stack' ? (
                <div className="h-full overflow-y-auto space-y-2.5 pr-0.5">
                  <div className="h-64">
                    <CodeEditorPane
                      language="html"
                      value={code.html}
                      theme={theme}
                      onChange={(val) => handleEditorChange('html', val)}
                      onFormat={() => handleFormatSingle('html')}
                    />
                  </div>
                  <div className="h-64">
                    <CodeEditorPane
                      language="css"
                      value={code.css}
                      theme={theme}
                      onChange={(val) => handleEditorChange('css', val)}
                      onFormat={() => handleFormatSingle('css')}
                    />
                  </div>
                  <div className="h-64">
                    <CodeEditorPane
                      language="js"
                      value={code.js}
                      theme={theme}
                      onChange={(val) => handleEditorChange('js', val)}
                      onFormat={() => handleFormatSingle('js')}
                    />
                  </div>
                  <div className="h-80">
                    <PreviewPane
                      srcDoc={previewSrcDoc}
                      iframeKey={iframeKey}
                      status={executionStatus}
                      consoleEntries={consoleEntries}
                      isConsoleOpen={isConsoleOpen}
                      isFullscreen={false}
                      onToggleConsole={() => setIsConsoleOpen((prev) => !prev)}
                      onClearConsole={() => setConsoleEntries([])}
                      onRefresh={() => executePreview(code, true)}
                      onToggleFullscreen={() => setIsFullscreenPreview(true)}
                    />
                  </div>
                </div>
              ) : mobileTab === 'preview' ? (
                <div className="h-full min-h-0">
                  <PreviewPane
                    srcDoc={previewSrcDoc}
                    iframeKey={iframeKey}
                    status={executionStatus}
                    consoleEntries={consoleEntries}
                    isConsoleOpen={isConsoleOpen}
                    isFullscreen={false}
                    onToggleConsole={() => setIsConsoleOpen((prev) => !prev)}
                    onClearConsole={() => setConsoleEntries([])}
                    onRefresh={() => executePreview(code, true)}
                    onToggleFullscreen={() => setIsFullscreenPreview(true)}
                  />
                </div>
              ) : (
                <div className="h-full min-h-0">
                  <CodeEditorPane
                    language={mobileTab}
                    value={code[mobileTab]}
                    theme={theme}
                    onChange={(val) => handleEditorChange(mobileTab, val)}
                    onFormat={() => handleFormatSingle(mobileTab)}
                  />
                </div>
              )}
            </div>
          </>
        )}

        {/* Undo Clear Banner */}
        {undoClearBuffer && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-3 px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-xs shadow-lg border border-slate-700">
            <span>All editors cleared.</span>
            <button
              type="button"
              onClick={handleUndoClear}
              className="inline-flex items-center gap-1 font-semibold text-cyan-300 hover:text-cyan-200 transition-colors"
            >
              <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Undo</span>
            </button>
          </div>
        )}
        {/* Offline Notice Banner (non-blocking) */}
        {!isOnline && (
          <div className="absolute bottom-4 left-4 z-30 flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-500/95 text-slate-950 text-xs font-medium shadow-lg">
            <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Offline — Editors and local storage remain active.</span>
          </div>
        )}
      </main>

      <StatusBar
        executionStatus={executionStatus}
        theme={theme}
        saveStatus={saveStatus}
        isOnline={isOnline}
        errorCount={errorEntries.length}
        lastErrorMessage={lastErrorMessage}
        onOpenConsole={() => setIsConsoleOpen(true)}
      />

      <ConfirmModal
        open={resetModalOpen}
        title="Reset to starter code?"
        description="This will replace your current HTML, CSS, and JavaScript code with the original starter template. Any unsaved exports will be overwritten in local storage."
        confirmLabel="Reset Code"
        onConfirm={handleConfirmReset}
        onCancel={() => setResetModalOpen(false)}
      />
    </div>
  );
}
