import { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Cpu,
  Download,
  FileCode2,
  FlaskConical,
  History,
  Info,
  Layers,
  Loader2,
  Maximize2,
  Minimize2,
  Play,
  Terminal,
  Trash2,
  WifiOff,
} from 'lucide-react';
import { getLanguageConfig } from '../languages/languageConfig';
import {
  ExecutionHistoryEntry,
  ExecutionMode,
  ExecutionResult,
  IdeRunStatus,
  ProgrammingLanguageId,
} from '../types/editor';

interface OutputConsoleProps {
  language: ProgrammingLanguageId;
  status: IdeRunStatus;
  statusMessage: string | null;
  result: ExecutionResult | null;
  stdin: string;
  history: ExecutionHistoryEntry[];
  isFullscreen: boolean;
  onStdinChange: (value: string) => void;
  onRun: () => void;
  onDownloadFile: () => void;
  onClearOutput: () => void;
  onClearHistory: () => void;
  onSelectHistory: (entry: ExecutionHistoryEntry) => void;
  onToggleFullscreen: () => void;
}

type ConsoleTab = 'output' | 'stdin' | 'history';

function getRuntimeIcon(mode: ExecutionMode) {
  switch (mode) {
    case 'browser':
      return <Cpu className="w-3 h-3 text-emerald-500" aria-hidden="true" />;
    case 'wasm':
      return <Layers className="w-3 h-3 text-cyan-500" aria-hidden="true" />;
    case 'experimental':
      return <FlaskConical className="w-3 h-3 text-amber-500" aria-hidden="true" />;
    default:
      return <FileCode2 className="w-3 h-3 text-slate-400" aria-hidden="true" />;
  }
}

function getStatusBadge(status: IdeRunStatus) {
  switch (status) {
    case 'loading-runtime':
    case 'running':
      return {
        label: status === 'loading-runtime' ? 'Loading Runtime' : 'Running',
        className: 'text-blue-600 dark:text-blue-400',
        icon: <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />,
      };
    case 'success':
      return {
        label: 'Success',
        className: 'text-emerald-600 dark:text-emerald-400',
        icon: <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />,
      };
    case 'compile-error':
      return {
        label: 'Syntax / Compile Error',
        className: 'text-red-600 dark:text-red-400',
        icon: <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />,
      };
    case 'runtime-error':
      return {
        label: 'Runtime Error',
        className: 'text-red-600 dark:text-red-400',
        icon: <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />,
      };
    case 'timeout':
      return {
        label: 'Timed Out',
        className: 'text-amber-600 dark:text-amber-400',
        icon: <Clock className="w-3.5 h-3.5" aria-hidden="true" />,
      };
    case 'unsupported':
      return {
        label: 'Editing Only',
        className: 'text-slate-600 dark:text-slate-300',
        icon: <Info className="w-3.5 h-3.5" aria-hidden="true" />,
      };
    case 'offline':
      return {
        label: 'Offline (Runtime Not Cached)',
        className: 'text-amber-600 dark:text-amber-400',
        icon: <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />,
      };
    case 'unavailable':
      return {
        label: 'Runtime Unavailable',
        className: 'text-amber-600 dark:text-amber-400',
        icon: <Info className="w-3.5 h-3.5" aria-hidden="true" />,
      };
    default:
      return {
        label: 'Ready',
        className: 'text-slate-500 dark:text-slate-400',
        icon: <Terminal className="w-3.5 h-3.5" aria-hidden="true" />,
      };
  }
}

export function OutputConsole({
  language,
  status,
  statusMessage,
  result,
  stdin,
  history,
  isFullscreen,
  onStdinChange,
  onRun,
  onDownloadFile,
  onClearOutput,
  onClearHistory,
  onSelectHistory,
  onToggleFullscreen,
}: OutputConsoleProps) {
  const [activeTab, setActiveTab] = useState<ConsoleTab>('output');
  const [copied, setCopied] = useState(false);

  const config = getLanguageConfig(language);
  const badge = getStatusBadge(status);
  const isBusy = status === 'running' || status === 'loading-runtime';

  const handleCopyOutput = async () => {
    if (!result) return;
    const combined = [
      result.compileOutput,
      result.stdout,
      result.stderr,
      result.systemMessage,
    ]
      .filter(Boolean)
      .join('\n');
    try {
      await navigator.clipboard.writeText(combined);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore
    }
  };

  return (
    <section
      aria-label="Output Console"
      className="flex flex-col min-h-0 h-full bg-white dark:bg-[#0e131d] border border-slate-200 dark:border-slate-800/90 rounded-lg overflow-hidden"
    >
      {/* Header */}
      <header className="flex items-center justify-between gap-2 px-3 py-1.5 bg-slate-100/80 dark:bg-[#111827] border-b border-slate-200 dark:border-slate-800/90 shrink-0 overflow-x-auto">
        <div className="flex items-center gap-1 shrink-0" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'output'}
            onClick={() => setActiveTab('output')}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'output'
                ? 'bg-white dark:bg-[#0b0f17] text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            Output
          </button>

          {config.supportsStdin && (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'stdin'}
              onClick={() => setActiveTab('stdin')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                activeTab === 'stdin'
                  ? 'bg-white dark:bg-[#0b0f17] text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {stdin.trim() ? 'Input *' : 'Input (stdin)'}
            </button>
          )}

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'history'}
            onClick={() => setActiveTab('history')}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'history'
                ? 'bg-white dark:bg-[#0b0f17] text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            History ({history.length})
          </button>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              setActiveTab('output');
              onRun();
            }}
            disabled={isBusy}
            title="Run program (Ctrl/Cmd + Enter)"
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white transition-colors whitespace-nowrap"
          >
            {isBusy ? (
              <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
            ) : (
              <Play className="w-3 h-3 fill-current" aria-hidden="true" />
            )}
            <span>Run</span>
          </button>

          {activeTab === 'output' && (
            <>
              <button
                type="button"
                onClick={handleCopyOutput}
                disabled={!result}
                title="Copy output"
                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                onClick={onClearOutput}
                title="Clear output"
                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </>
          )}

          {activeTab === 'history' && history.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              title="Clear history"
              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded text-slate-600 dark:text-slate-300 hover:text-red-500 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={onToggleFullscreen}
            title={isFullscreen ? 'Exit fullscreen output' : 'Fullscreen output'}
            aria-label={isFullscreen ? 'Exit fullscreen output' : 'Fullscreen output'}
            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      {/* Meta Status Strip */}
      <div className="px-3 py-1.5 bg-slate-50 dark:bg-[#0b0f17] border-b border-slate-200 dark:border-slate-800/80 flex items-center justify-between gap-2 text-[11px] shrink-0 overflow-x-auto">
        <div className={`flex items-center gap-1.5 font-medium whitespace-nowrap ${badge.className}`}>
          {badge.icon}
          <span>{badge.label}</span>
          {result?.exitCode !== null && result?.exitCode !== undefined && !isBusy && (
            <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
              (exit {result.exitCode})
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5 text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
          {result && !isBusy && result.status !== 'unsupported' && (
            <span className="font-mono tabular-nums">{result.durationMs} ms</span>
          )}
          <span className="inline-flex items-center gap-1">
            {getRuntimeIcon(config.executionMode)}
            <span>{config.runtimeTierLabel}</span>
          </span>
        </div>
      </div>

      {/* Tab Body */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3 font-mono text-xs bg-slate-50/50 dark:bg-[#090d14]">
        {activeTab === 'output' && (
          <div className="space-y-3">
            {isBusy && (
              <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
                <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                <span>{statusMessage || `Executing ${config.name}...`}</span>
              </div>
            )}

            {!isBusy && !result && config.executionMode === 'editing-only' && (
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0e131d] space-y-3 font-sans">
                <div className="flex items-start gap-2.5">
                  <Info className="w-4 h-4 text-blue-500 mt-0.5 shrink-0" aria-hidden="true" />
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      Browser execution is not currently supported for this language.
                    </p>
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {config.localInstallHint ||
                        `${config.name} requires a local compiler or interpreter to execute.`}
                    </p>
                  </div>
                </div>

                {config.localRunCommand && (
                  <div className="space-y-1">
                    <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Run locally on your machine:
                    </div>
                    <pre className="p-2.5 rounded-lg bg-slate-100 dark:bg-[#0b0f17] border border-slate-200 dark:border-slate-800 font-mono text-xs text-slate-800 dark:text-slate-200 overflow-x-auto">
                      {config.localRunCommand}
                    </pre>
                  </div>
                )}

                <button
                  type="button"
                  onClick={onDownloadFile}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Download {config.filename}</span>
                </button>
              </div>
            )}

            {!isBusy && !result && config.executionMode !== 'editing-only' && (
              <div className="space-y-2 text-slate-500 dark:text-slate-400 font-sans">
                <p>
                  Click <strong className="text-slate-800 dark:text-slate-200">Run</strong> or press{' '}
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 font-mono text-[11px]">
                    Ctrl/Cmd + Enter
                  </kbd>{' '}
                  to execute <strong className="text-slate-800 dark:text-slate-200">{config.filename}</strong>.
                </p>
                <p className="text-xs leading-relaxed">
                  <strong>{config.runtimeTierLabel}:</strong> {config.description}
                </p>
                <p className="text-[11px] text-slate-400 dark:text-slate-500">
                  No API keys or external execution services are used.
                </p>
              </div>
            )}

            {!isBusy && result && (
              <>
                {result.systemMessage && (
                  <div className="p-3.5 rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-200 font-sans text-xs leading-relaxed space-y-2.5">
                    <p>{result.systemMessage}</p>
                    {result.localCommandHint && (
                      <pre className="p-2 rounded bg-slate-900/90 text-slate-100 font-mono text-[11px] overflow-x-auto">
                        {result.localCommandHint}
                      </pre>
                    )}
                    {result.status === 'unsupported' && (
                      <button
                        type="button"
                        onClick={onDownloadFile}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Download {config.filename}</span>
                      </button>
                    )}
                  </div>
                )}

                {result.compileOutput && (
                  <div className="space-y-1">
                    <div className="text-[11px] font-sans font-semibold text-amber-600 dark:text-amber-400">
                      Syntax / Compiler Messages
                    </div>
                    <pre className="whitespace-pre-wrap break-words p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-200">
                      {result.compileOutput}
                    </pre>
                  </div>
                )}

                {result.stdout && (
                  <div className="space-y-1">
                    <div className="text-[11px] font-sans font-semibold text-slate-500 dark:text-slate-400">
                      Standard Output
                    </div>
                    <pre className="whitespace-pre-wrap break-words text-slate-900 dark:text-slate-100 leading-relaxed">
                      {result.stdout}
                    </pre>
                  </div>
                )}

                {result.stderr && (
                  <div className="space-y-1">
                    <div className="text-[11px] font-sans font-semibold text-red-600 dark:text-red-400">
                      Error Output
                    </div>
                    <pre className="whitespace-pre-wrap break-words p-2.5 rounded-lg bg-red-500/10 border border-red-500/25 text-red-700 dark:text-red-300 leading-relaxed">
                      {result.stderr}
                    </pre>
                  </div>
                )}

                {!result.stdout &&
                  !result.stderr &&
                  !result.compileOutput &&
                  !result.systemMessage && (
                    <p className="text-slate-500 dark:text-slate-400 font-sans">
                      Program finished with no output.
                    </p>
                  )}
              </>
            )}
          </div>
        )}

        {activeTab === 'stdin' && config.supportsStdin && (
          <div className="h-full flex flex-col gap-2 font-sans">
            <label
              htmlFor="ide-stdin-input"
              className="text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Standard Input (stdin) — passed line by line to your program
            </label>
            <textarea
              id="ide-stdin-input"
              value={stdin}
              onChange={(e) => onStdinChange(e.target.value)}
              placeholder={'Enter input values, one per line...\nExample:\nAlice\n42'}
              className="flex-1 min-h-[160px] w-full p-3 rounded-lg font-mono text-xs bg-white dark:bg-[#0e131d] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 resize-none"
            />
          </div>
        )}

        {activeTab === 'history' && (
          <div className="space-y-2 font-sans">
            {history.length === 0 ? (
              <div className="py-8 text-center text-slate-500 dark:text-slate-400 space-y-2">
                <History className="w-5 h-5 mx-auto opacity-60" aria-hidden="true" />
                <p className="text-xs">No execution history yet. Run a program to record results.</p>
              </div>
            ) : (
              history.map((entry) => {
                const cfg = getLanguageConfig(entry.language);
                const st = getStatusBadge(entry.status);
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => {
                      onSelectHistory(entry);
                      setActiveTab('output');
                    }}
                    className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0e131d] hover:border-blue-500/50 text-left transition-colors space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span
                          className="inline-flex items-center justify-center px-1.5 py-0.5 rounded text-[10px] font-bold font-mono text-slate-950"
                          style={{ backgroundColor: cfg.badgeColor }}
                        >
                          {cfg.shortLabel}
                        </span>
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {cfg.name}
                        </span>
                      </div>
                      <span className="font-mono tabular-nums text-[11px] text-slate-500">
                        {entry.durationMs} ms · {entry.timestamp}
                      </span>
                    </div>
                    <div className={`flex items-center gap-1.5 text-[11px] font-medium ${st.className}`}>
                      {st.icon}
                      <span>{st.label}</span>
                    </div>
                    {entry.outputPreview && (
                      <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {entry.outputPreview}
                      </p>
                    )}
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>
    </section>
  );
}
