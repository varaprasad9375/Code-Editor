import { AlertCircle, CheckCircle2, Loader2, Save, WifiOff } from 'lucide-react';
import { ExecutionStatus, SaveStatus, ThemeMode } from '../types/editor';

interface StatusBarProps {
  executionStatus: ExecutionStatus;
  theme: ThemeMode;
  saveStatus: SaveStatus;
  isOnline: boolean;
  errorCount: number;
  lastErrorMessage: string | null;
  onOpenConsole: () => void;
}

export function StatusBar({
  executionStatus,
  theme,
  saveStatus,
  isOnline,
  errorCount,
  lastErrorMessage,
  onOpenConsole,
}: StatusBarProps) {
  return (
    <footer className="h-8 px-4 bg-white dark:bg-[#0f1522] border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 text-xs text-slate-600 dark:text-slate-400 shrink-0 overflow-x-auto">
      <div className="flex items-center gap-4 shrink-0">
        {/* Editor Status */}
        <div className="flex items-center gap-1.5 whitespace-nowrap">
          {executionStatus === 'running' ? (
            <>
              <Loader2 className="w-3.5 h-3.5 text-blue-500 animate-spin" aria-hidden="true" />
              <span className="font-medium text-blue-600 dark:text-blue-400">
                Running
              </span>
            </>
          ) : executionStatus === 'error' ? (
            <>
              <AlertCircle className="w-3.5 h-3.5 text-red-500" aria-hidden="true" />
              <span className="font-medium text-red-600 dark:text-red-400">
                Error
              </span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
              <span className="font-medium text-emerald-600 dark:text-emerald-400">
                Ready
              </span>
            </>
          )}
        </div>

        <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
          ·
        </span>

        {/* Auto-save Indicator */}
        <div className="flex items-center gap-1.5 whitespace-nowrap">
          <Save className="w-3.5 h-3.5 opacity-75" aria-hidden="true" />
          <span>{saveStatus === 'saving' ? 'Saving...' : 'Auto-saved'}</span>
        </div>

        {!isOnline && (
          <>
            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
              ·
            </span>
            <div className="flex items-center gap-1.5 whitespace-nowrap text-amber-600 dark:text-amber-400 font-medium">
              <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Offline Mode</span>
            </div>
          </>
        )}
      </div>

      <div className="flex items-center gap-4 shrink-0">
        {/* JS Execution Status */}
        <button
          type="button"
          onClick={onOpenConsole}
          className={`flex items-center gap-1.5 whitespace-nowrap hover:underline focus-visible:outline-2 focus-visible:outline-blue-500 rounded ${
            errorCount > 0
              ? 'text-red-600 dark:text-red-400 font-medium'
              : 'text-slate-600 dark:text-slate-400'
          }`}
          title={lastErrorMessage ?? 'Open preview console'}
        >
          {errorCount > 0 ? (
            <span>
              JS: {errorCount} {errorCount === 1 ? 'error' : 'errors'}
              {lastErrorMessage ? ` — ${lastErrorMessage.slice(0, 48)}` : ''}
            </span>
          ) : (
            <span>JS: OK</span>
          )}
        </button>

        <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
          ·
        </span>

        {/* Current Theme */}
        <span className="whitespace-nowrap">
          Theme: {theme === 'dark' ? 'Dark' : 'Light'}
        </span>
      </div>
    </footer>
  );
}
