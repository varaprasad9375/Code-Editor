import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Maximize2,
  Minimize2,
  RotateCw,
  Terminal,
  Trash2,
} from 'lucide-react';
import { ConsoleEntry, ExecutionStatus } from '../types/editor';

interface PreviewPaneProps {
  srcDoc: string;
  iframeKey: number;
  status: ExecutionStatus;
  consoleEntries: ConsoleEntry[];
  isConsoleOpen: boolean;
  isFullscreen: boolean;
  onToggleConsole: () => void;
  onClearConsole: () => void;
  onRefresh: () => void;
  onToggleFullscreen: () => void;
}

export function PreviewPane({
  srcDoc,
  iframeKey,
  status,
  consoleEntries,
  isConsoleOpen,
  isFullscreen,
  onToggleConsole,
  onClearConsole,
  onRefresh,
  onToggleFullscreen,
}: PreviewPaneProps) {
  const errorCount = consoleEntries.filter((e) => e.level === 'error').length;

  return (
    <section
      aria-label="Live Preview"
      className="flex flex-col min-h-0 h-full bg-white dark:bg-[#0e131d] border border-slate-200 dark:border-slate-800/90 rounded-lg overflow-hidden"
    >
      <header className="flex items-center justify-between gap-2 px-3 py-1.5 bg-slate-100/80 dark:bg-[#111827] border-b border-slate-200 dark:border-slate-800/90 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-semibold tracking-wide text-slate-800 dark:text-slate-100 whitespace-nowrap">
            Live Preview
          </span>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
            ·
          </span>
          <span
            className={`text-xs font-medium whitespace-nowrap ${
              status === 'error'
                ? 'text-red-600 dark:text-red-400'
                : status === 'running'
                  ? 'text-blue-600 dark:text-blue-400'
                  : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {status === 'error'
              ? 'Script Error'
              : status === 'running'
                ? 'Updating'
                : 'Ready'}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onToggleConsole}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-500 ${
              errorCount > 0
                ? 'text-red-600 dark:text-red-400 bg-red-500/10 hover:bg-red-500/15'
                : isConsoleOpen
                  ? 'text-blue-600 dark:text-blue-400 bg-blue-500/10'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800'
            }`}
            title="Toggle JavaScript console"
          >
            <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Console</span>
            {consoleEntries.length > 0 && (
              <span className="font-mono tabular-nums text-[11px] opacity-85">
                ({consoleEntries.length})
              </span>
            )}
            {isConsoleOpen ? (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onRefresh}
            title="Refresh preview"
            aria-label="Refresh preview"
            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-500"
          >
            <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            type="button"
            onClick={onToggleFullscreen}
            title={isFullscreen ? 'Exit fullscreen preview' : 'Fullscreen preview'}
            aria-label={isFullscreen ? 'Exit fullscreen preview' : 'Fullscreen preview'}
            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-500"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Exit Fullscreen</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Fullscreen</span>
              </>
            )}
          </button>
        </div>
      </header>

      <div className="relative flex-1 min-h-0 bg-white">
        <iframe
          key={iframeKey}
          title="CodeStudio Live Preview"
          sandbox="allow-scripts allow-modals"
          srcDoc={srcDoc}
          className="w-full h-full border-0 block bg-white"
        />
      </div>

      {isConsoleOpen && (
        <div className="h-44 shrink-0 flex flex-col border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b0f17]">
          <div className="flex items-center justify-between px-3 py-1.5 border-b border-slate-200 dark:border-slate-800/80 shrink-0">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Console Output
            </span>
            <button
              type="button"
              onClick={onClearConsole}
              className="inline-flex items-center gap-1 px-2 py-0.5 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
            >
              <Trash2 className="w-3 h-3" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1.5 font-mono text-xs">
            {consoleEntries.length === 0 ? (
              <p className="text-slate-400 dark:text-slate-500">
                No console messages or runtime errors.
              </p>
            ) : (
              consoleEntries.map((entry) => (
                <div
                  key={entry.id}
                  className={`flex items-start gap-2 py-1 px-2 rounded ${
                    entry.level === 'error'
                      ? 'bg-red-500/10 text-red-700 dark:text-red-300'
                      : entry.level === 'warn'
                        ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
                        : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {entry.level === 'error' && (
                    <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0 text-red-500" aria-hidden="true" />
                  )}
                  <span className="text-[11px] tabular-nums text-slate-400 dark:text-slate-500 shrink-0">
                    {entry.timestamp}
                  </span>
                  <span className="break-all whitespace-pre-wrap flex-1">
                    {entry.message}
                  </span>
                  {entry.line !== undefined && (
                    <span className="text-[11px] tabular-nums text-slate-400 dark:text-slate-500 shrink-0">
                      Ln {entry.line}
                    </span>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </section>
  );
}
