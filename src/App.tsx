import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GripVertical, Undo2, WifiOff } from 'lucide-react';
import { CodeEditorPane } from './components/CodeEditorPane';
import { ConfirmModal } from './components/ConfirmModal';
import { MultiLangEditorPane } from './components/MultiLangEditorPane';
import { OutputConsole } from './components/OutputConsole';
import { PreviewPane } from './components/PreviewPane';
import { SplashScreen } from './components/SplashScreen';
import { StatusBar } from './components/StatusBar';
import { TopNav } from './components/TopNav';
import { UpdateToast } from './components/UpdateToast';
import { WorkspaceToolbar } from './components/WorkspaceToolbar';
import { STARTER_CODE } from './constants/starterCode';
import { executeCode } from './execution/executionManager';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { getLanguageConfig } from './languages/languageConfig';
import { STARTER_TEMPLATES } from './languages/starterTemplates';
import { initServiceWorker } from './pwa/registerServiceWorker';
import {
  CodeBundle,
  ConsoleEntry,
  EditorLanguage,
  EditorVisibility,
  ExecutionHistoryEntry,
  ExecutionResult,
  ExecutionStatus,
  IdeMobileTab,
  IdeRunStatus,
  MobileTab,
  ProgrammingLanguageId,
  SaveStatus,
  ThemeMode,
  WorkspaceMode,
} from './types/editor';
import {
  buildStandaloneHtmlFile,
  downloadAllLanguageSessions,
  downloadIndividualFile,
  downloadLanguageFile,
  downloadProjectBundle,
} from './utils/downloadProject';
import { formatCodeBundle, formatIdeCode, formatSingleCode } from './utils/formatCode';
import { buildPreviewSrcDoc } from './utils/previewBuilder';
import {
  loadActiveLanguage,
  loadAutoRun,
  loadExecutionHistory,
  loadIdeSessions,
  loadIdeStdinMap,
  loadSavedCode,
  loadSavedTheme,
  loadSplitRatio,
  loadWorkspaceMode,
  saveActiveLanguage,
  saveAutoRun,
  saveCodeToStorage,
  saveExecutionHistory,
  saveIdeSessions,
  saveIdeStdinMap,
  saveSplitRatio,
  saveThemeToStorage,
  saveWorkspaceMode,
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
  // Global UI & Workspace Mode
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>(() =>
    loadWorkspaceMode()
  );
  const [activeLanguage, setActiveLanguage] = useState<ProgrammingLanguageId>(() =>
    loadActiveLanguage()
  );
  const [theme, setTheme] = useState<ThemeMode>(() => loadSavedTheme());
  const [splitRatio, setSplitRatio] = useState<number>(() => loadSplitRatio());
  const [showSplash, setShowSplash] = useState<boolean>(true);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
  const isOnline = useOnlineStatus();

  // PWA update notification state
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const applyUpdateRef = useRef<(() => Promise<void>) | null>(null);

  // Web Studio State (preserved intact)
  const [code, setCode] = useState<CodeBundle>(() => loadSavedCode());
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
  const initialRunId = useMemo(() => createRunId(), []);
  const activeRunIdRef = useRef<string>(initialRunId);
  const [previewSrcDoc, setPreviewSrcDoc] = useState<string>(() =>
    buildPreviewSrcDoc(loadSavedCode(), initialRunId)
  );
  const [iframeKey, setIframeKey] = useState<number>(1);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [undoClearBuffer, setUndoClearBuffer] = useState<CodeBundle | null>(null);

  // Multi-Language IDE State
  const [ideSessions, setIdeSessions] = useState<
    Record<ProgrammingLanguageId, string>
  >(() => loadIdeSessions());
  const [ideStdinMap, setIdeStdinMap] = useState<
    Partial<Record<ProgrammingLanguageId, string>>
  >(() => loadIdeStdinMap());
  const [ideHistory, setIdeHistory] = useState<ExecutionHistoryEntry[]>(() =>
    loadExecutionHistory()
  );
  const [ideRunStatus, setIdeRunStatus] = useState<IdeRunStatus>('idle');
  const [ideStatusMsg, setIdeStatusMsg] = useState<string | null>(null);
  const [ideResult, setIdeResult] = useState<ExecutionResult | null>(null);
  const [ideMobileTab, setIdeMobileTab] = useState<IdeMobileTab>('editor');
  const [isFullscreenEditor, setIsFullscreenEditor] = useState(false);
  const [isFullscreenOutput, setIsFullscreenOutput] = useState(false);

  // Split divider drag state
  const workspaceRef = useRef<HTMLDivElement | null>(null);
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);
  const codeRef = useRef(code);
  const ideSessionsRef = useRef(ideSessions);
  const ideStdinRef = useRef(ideStdinMap);
  const activeLangRef = useRef(activeLanguage);
  const workspaceModeRef = useRef(workspaceMode);

  codeRef.current = code;
  ideSessionsRef.current = ideSessions;
  ideStdinRef.current = ideStdinMap;
  activeLangRef.current = activeLanguage;
  workspaceModeRef.current = workspaceMode;

  // Register Service Worker & wire update notification
  useEffect(() => {
    initServiceWorker({
      onUpdateAvailable(applyUpdate) {
        applyUpdateRef.current = applyUpdate;
        setUpdateAvailable(true);
      },
    });
  }, []);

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

  // Persist workspace mode & active language
  useEffect(() => {
    saveWorkspaceMode(workspaceMode);
  }, [workspaceMode]);

  useEffect(() => {
    saveActiveLanguage(activeLanguage);
  }, [activeLanguage]);

  // Execute Web Studio preview iframe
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

  // Execute Multi-Language IDE code
  const runIdeProgram = useCallback(async () => {
    const lang = activeLangRef.current;
    const sourceCode = ideSessionsRef.current[lang] ?? '';
    const stdin = ideStdinRef.current[lang] ?? '';
    const cfg = getLanguageConfig(lang);

    setIdeRunStatus(lang === 'python' ? 'loading-runtime' : 'running');
    setIdeStatusMsg(
      lang === 'python'
        ? 'Preparing Python 3 (Pyodide) runtime...'
        : `Executing ${cfg.name}...`
    );

    if (window.innerWidth < 768) {
      setIdeMobileTab('output');
    }

    const result = await executeCode({
      language: lang,
      code: sourceCode,
      stdin,
      onStatus: (msg) => setIdeStatusMsg(msg),
    });

    setIdeResult(result);
    setIdeRunStatus(result.status);
    setIdeStatusMsg(null);

    if (result.status === 'unsupported') {
      return;
    }

    const previewLine = (
      result.stdout ||
      result.compileOutput ||
      result.stderr ||
      result.systemMessage ||
      ''
    )
      .split('\n')
      .find((line) => line.trim().length > 0) || '';

    const entry: ExecutionHistoryEntry = {
      id: createRunId(),
      language: lang,
      timestamp: formatTime(),
      status: result.status,
      durationMs: result.durationMs,
      engine: result.engine,
      outputPreview: previewLine.slice(0, 120),
      result,
    };

    setIdeHistory((prev) => {
      const next = [entry, ...prev].slice(0, 25);
      saveExecutionHistory(next);
      return next;
    });
  }, []);

  // Listen for sandboxed iframe messages (Web Studio console & runtime errors)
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

  // Safety fallback for Web Studio running state
  useEffect(() => {
    if (executionStatus !== 'running') return;
    const timer = window.setTimeout(() => {
      setExecutionStatus((prev) => (prev === 'running' ? 'ready' : prev));
    }, 900);
    return () => window.clearTimeout(timer);
  }, [executionStatus]);

  // Persist Web Studio code & debounce Auto-Run
  const isFirstWebRenderRef = useRef(true);
  useEffect(() => {
    if (isFirstWebRenderRef.current) {
      isFirstWebRenderRef.current = false;
      return;
    }

    setSaveStatus('saving');
    const saveTimer = window.setTimeout(() => {
      saveCodeToStorage(code);
      setSaveStatus('saved');
    }, 220);

    let runTimer: number | undefined;
    if (autoRun && workspaceMode === 'web') {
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
  }, [code, autoRun, workspaceMode, executePreview]);

  // Persist IDE sessions & stdin maps
  const isFirstIdeRenderRef = useRef(true);
  useEffect(() => {
    if (isFirstIdeRenderRef.current) {
      isFirstIdeRenderRef.current = false;
      return;
    }

    setSaveStatus('saving');
    const saveTimer = window.setTimeout(() => {
      saveIdeSessions(ideSessions);
      saveIdeStdinMap(ideStdinMap);
      setSaveStatus('saved');
    }, 220);

    return () => window.clearTimeout(saveTimer);
  }, [ideSessions, ideStdinMap]);

  // Auto-dismiss undo clear toast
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
        if (workspaceModeRef.current === 'web') {
          executePreview(codeRef.current, true);
        } else {
          void runIdeProgram();
        }
      } else if (
        (event.metaKey || event.ctrlKey) &&
        event.shiftKey &&
        event.key.toLowerCase() === 'f'
      ) {
        event.preventDefault();
        if (workspaceModeRef.current === 'web') {
          setCode((prev) => formatCodeBundle(prev));
        } else {
          const lang = activeLangRef.current;
          setIdeSessions((prev) => ({
            ...prev,
            [lang]: formatIdeCode(lang, prev[lang] ?? ''),
          }));
        }
      } else if (event.key === 'Escape') {
        setIsFullscreenPreview(false);
        setIsFullscreenEditor(false);
        setIsFullscreenOutput(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [executePreview, runIdeProgram]);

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

  // Handlers
  const handleSelectWebStudio = useCallback(() => {
    setWorkspaceMode('web');
    setIsFullscreenEditor(false);
    setIsFullscreenOutput(false);
  }, []);

  const handleSelectLanguage = useCallback((lang: ProgrammingLanguageId) => {
    setActiveLanguage(lang);
    setWorkspaceMode('ide');
    setIsFullscreenPreview(false);
    setIdeRunStatus('idle');
    setIdeStatusMsg(null);
    setIdeMobileTab('editor');
  }, []);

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

  const handleIdeCodeChange = useCallback(
    (value: string) => {
      const lang = activeLangRef.current;
      setIdeSessions((prev) => {
        if (prev[lang] === value) return prev;
        return { ...prev, [lang]: value };
      });
    },
    []
  );

  const handleIdeStdinChange = useCallback((value: string) => {
    const lang = activeLangRef.current;
    setIdeStdinMap((prev) => ({ ...prev, [lang]: value }));
  }, []);

  const handleToggleEditor = useCallback((lang: EditorLanguage) => {
    setVisibility((prev) => {
      const next = { ...prev, [lang]: !prev[lang] };
      if (!next.html && !next.css && !next.js) return prev;
      return next;
    });
  }, []);

  const handleRun = useCallback(() => {
    if (workspaceMode === 'web') {
      executePreview(code, true);
      if (window.innerWidth < 768 && mobileTab !== 'stack') {
        setMobileTab('preview');
      }
    } else {
      void runIdeProgram();
    }
  }, [workspaceMode, code, executePreview, mobileTab, runIdeProgram]);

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

  const handleFormatIde = useCallback(() => {
    setIdeSessions((prev) => ({
      ...prev,
      [activeLanguage]: formatIdeCode(activeLanguage, prev[activeLanguage] ?? ''),
    }));
  }, [activeLanguage]);

  const handleFormatAll = useCallback(() => {
    setCode((prev) => formatCodeBundle(prev));
  }, []);

  const handleCopyCombined = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(buildStandaloneHtmlFile(code));
    } catch {
      // Ignore
    }
  }, [code]);

  const handleConfirmReset = useCallback(() => {
    const starter = { ...STARTER_CODE };
    setCode(starter);
    setUndoClearBuffer(null);
    setResetModalOpen(false);
    executePreview(starter, true);
  }, [executePreview]);

  const handleResetIdeTemplate = useCallback(() => {
    setIdeSessions((prev) => ({
      ...prev,
      [activeLanguage]: STARTER_TEMPLATES[activeLanguage],
    }));
    setIdeResult(null);
    setIdeRunStatus('idle');
  }, [activeLanguage]);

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

  const handleDownloadLanguageFile = useCallback(() => {
    downloadLanguageFile(activeLanguage, ideSessions[activeLanguage] ?? '');
  }, [activeLanguage, ideSessions]);

  const handleDownloadAllWorkspace = useCallback(() => {
    void downloadAllLanguageSessions(ideSessions, code);
  }, [ideSessions, code]);

  const handleClearHistory = useCallback(() => {
    setIdeHistory([]);
    saveExecutionHistory([]);
  }, []);

  const handleSelectHistory = useCallback((entry: ExecutionHistoryEntry) => {
    setIdeResult(entry.result);
    setIdeRunStatus(entry.status);
  }, []);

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

  const isAnyFullscreen =
    isFullscreenPreview || isFullscreenEditor || isFullscreenOutput;

  const handleSplashComplete = useCallback(() => {
    setShowSplash(false);
  }, []);

  return (
    <div className="h-[100dvh] w-screen flex flex-col overflow-hidden bg-slate-100 dark:bg-[#0b0f17] text-slate-900 dark:text-slate-100">
      {showSplash && <SplashScreen onComplete={handleSplashComplete} />}

      <TopNav
        theme={theme}
        workspaceMode={workspaceMode}
        activeLanguage={activeLanguage}
        visibility={visibility}
        isFullscreen={isAnyFullscreen}
        isRunningIde={
          ideRunStatus === 'running' || ideRunStatus === 'loading-runtime'
        }
        onSelectWebStudio={handleSelectWebStudio}
        onSelectLanguage={handleSelectLanguage}
        onToggleEditor={handleToggleEditor}
        onRun={handleRun}
        onToggleTheme={handleToggleTheme}
        onDownloadZip={handleDownloadZip}
        onDownloadFile={handleDownloadFile}
        onDownloadLanguageFile={handleDownloadLanguageFile}
        onDownloadAllWorkspace={handleDownloadAllWorkspace}
      />

      {/* Web Studio Toolbar */}
      {workspaceMode === 'web' && (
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
      )}

      {/* Mobile Tab Switcher */}
      {!isAnyFullscreen && workspaceMode === 'web' && (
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

      {!isAnyFullscreen && workspaceMode === 'ide' && (
        <div
          className="md:hidden px-3 py-2 bg-white dark:bg-[#0f1522] border-b border-slate-200 dark:border-slate-800 flex items-center gap-1 shrink-0"
          role="tablist"
          aria-label="Mobile IDE panels"
        >
          {(
            [
              { id: 'editor', label: `${getLanguageConfig(activeLanguage).name} Editor` },
              { id: 'output', label: 'Output Console' },
            ] as const
          ).map((tab) => {
            const active = ideMobileTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setIdeMobileTab(tab.id)}
                className={`flex-1 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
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
        {workspaceMode === 'web' ? (
          isFullscreenPreview ? (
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
              {/* Desktop & Tablet Split Web Studio */}
              <div
                ref={workspaceRef}
                className="hidden md:flex h-full w-full min-h-0"
              >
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

                {isDraggingSplit && (
                  <div className="fixed inset-0 z-40 cursor-col-resize" />
                )}
              </div>

              {/* Mobile Web Studio */}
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
          )
        ) : (
          /* Multi-Language IDE Mode (20 Languages) */
          isFullscreenEditor ? (
            <div className="h-full w-full">
              <MultiLangEditorPane
                language={activeLanguage}
                value={ideSessions[activeLanguage] ?? ''}
                theme={theme}
                isFullscreen={true}
                onChange={handleIdeCodeChange}
                onFormat={handleFormatIde}
                onResetTemplate={handleResetIdeTemplate}
                onDownload={handleDownloadLanguageFile}
                onToggleFullscreen={() => setIsFullscreenEditor(false)}
              />
            </div>
          ) : isFullscreenOutput ? (
            <div className="h-full w-full">
              <OutputConsole
                language={activeLanguage}
                status={ideRunStatus}
                statusMessage={ideStatusMsg}
                result={ideResult}
                stdin={ideStdinMap[activeLanguage] ?? ''}
                history={ideHistory}
                isFullscreen={true}
                onStdinChange={handleIdeStdinChange}
                onRun={() => void runIdeProgram()}
                onDownloadFile={handleDownloadLanguageFile}
                onClearOutput={() => {
                  setIdeResult(null);
                  setIdeRunStatus('idle');
                }}
                onClearHistory={handleClearHistory}
                onSelectHistory={handleSelectHistory}
                onToggleFullscreen={() => setIsFullscreenOutput(false)}
              />
            </div>
          ) : (
            <>
              {/* Desktop & Tablet Split IDE */}
              <div
                ref={workspaceRef}
                className="hidden md:flex h-full w-full min-h-0"
              >
                <div
                  style={{ width: `${splitRatio}%` }}
                  className="h-full min-w-0 pr-1"
                >
                  <MultiLangEditorPane
                    language={activeLanguage}
                    value={ideSessions[activeLanguage] ?? ''}
                    theme={theme}
                    isFullscreen={false}
                    onChange={handleIdeCodeChange}
                    onFormat={handleFormatIde}
                    onResetTemplate={handleResetIdeTemplate}
                    onDownload={handleDownloadLanguageFile}
                    onToggleFullscreen={() => setIsFullscreenEditor(true)}
                  />
                </div>

                <div
                  role="separator"
                  aria-orientation="vertical"
                  aria-label="Resize code editor and output console"
                  tabIndex={0}
                  onPointerDown={() => setIsDraggingSplit(true)}
                  onDoubleClick={() => {
                    setSplitRatio(55);
                    saveSplitRatio(55);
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

                <div
                  style={{ width: `${100 - splitRatio}%` }}
                  className="h-full min-w-0 pl-1"
                >
                  <OutputConsole
                    language={activeLanguage}
                    status={ideRunStatus}
                    statusMessage={ideStatusMsg}
                    result={ideResult}
                    stdin={ideStdinMap[activeLanguage] ?? ''}
                    history={ideHistory}
                    isFullscreen={false}
                    onStdinChange={handleIdeStdinChange}
                    onRun={() => void runIdeProgram()}
                    onDownloadFile={handleDownloadLanguageFile}
                    onClearOutput={() => {
                      setIdeResult(null);
                      setIdeRunStatus('idle');
                    }}
                    onClearHistory={handleClearHistory}
                    onSelectHistory={handleSelectHistory}
                    onToggleFullscreen={() => setIsFullscreenOutput(true)}
                  />
                </div>

                {isDraggingSplit && (
                  <div className="fixed inset-0 z-40 cursor-col-resize" />
                )}
              </div>

              {/* Mobile IDE Tabs */}
              <div className="md:hidden h-full min-h-0 flex flex-col">
                {ideMobileTab === 'editor' ? (
                  <MultiLangEditorPane
                    language={activeLanguage}
                    value={ideSessions[activeLanguage] ?? ''}
                    theme={theme}
                    isFullscreen={false}
                    onChange={handleIdeCodeChange}
                    onFormat={handleFormatIde}
                    onResetTemplate={handleResetIdeTemplate}
                    onDownload={handleDownloadLanguageFile}
                    onToggleFullscreen={() => setIsFullscreenEditor(true)}
                  />
                ) : (
                  <OutputConsole
                    language={activeLanguage}
                    status={ideRunStatus}
                    statusMessage={ideStatusMsg}
                    result={ideResult}
                    stdin={ideStdinMap[activeLanguage] ?? ''}
                    history={ideHistory}
                    isFullscreen={false}
                    onStdinChange={handleIdeStdinChange}
                    onRun={() => void runIdeProgram()}
                    onDownloadFile={handleDownloadLanguageFile}
                    onClearOutput={() => {
                      setIdeResult(null);
                      setIdeRunStatus('idle');
                    }}
                    onClearHistory={handleClearHistory}
                    onSelectHistory={handleSelectHistory}
                    onToggleFullscreen={() => setIsFullscreenOutput(true)}
                  />
                )}
              </div>
            </>
          )
        )}

        {/* Undo Clear Banner (Web Studio) */}
        {undoClearBuffer && workspaceMode === 'web' && (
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
            <span>
              Offline — Web Studio, JS, TS &amp; Lua work offline. Uncached WASM runtimes need internet once.
            </span>
          </div>
        )}
      </main>

      <StatusBar
        workspaceMode={workspaceMode}
        activeLanguage={activeLanguage}
        executionStatus={executionStatus}
        ideRunStatus={ideRunStatus}
        theme={theme}
        saveStatus={saveStatus}
        isOnline={isOnline}
        errorCount={errorEntries.length}
        lastErrorMessage={lastErrorMessage}
        onOpenConsole={() => setIsConsoleOpen(true)}
      />

      <UpdateToast
        visible={updateAvailable}
        onUpdate={() => {
          setUpdateAvailable(false);
          if (applyUpdateRef.current) {
            void applyUpdateRef.current();
          }
        }}
        onDismiss={() => setUpdateAvailable(false)}
      />

      <ConfirmModal
        open={resetModalOpen}
        title="Reset to starter code?"
        description="This will replace your current HTML, CSS, and JavaScript code with the original starter template. Your multi-language IDE sessions will not be affected."
        confirmLabel="Reset Code"
        onConfirm={handleConfirmReset}
        onCancel={() => setResetModalOpen(false)}
      />
    </div>
  );
}
