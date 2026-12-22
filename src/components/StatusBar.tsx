import {
  AlertCircle,
  CheckCircle2,
  Cpu,
  FileCode2,
  FlaskConical,
  Layers,
  Loader2,
  Save,
  WifiOff,
} from 'lucide-react';
import { getLanguageConfig } from '../languages/languageConfig';
import {
  ExecutionStatus,
  IdeRunStatus,
  ProgrammingLanguageId,
  SaveStatus,
  ThemeMode,
  WorkspaceMode,
} from '../types/editor';

interface StatusBarProps {
  workspaceMode: WorkspaceMode;
  activeLanguage: ProgrammingLanguageId;
  executionStatus: ExecutionStatus;
  ideRunStatus: IdeRunStatus;
  theme: ThemeMode;
  saveStatus: SaveStatus;
  isOnline: boolean;
  errorCount: number;
  lastErrorMessage: string | null;
  onOpenConsole: () => void;
}

export function StatusBar({
  workspaceMode,
  activeLanguage,
  executionStatus,
  ideRunStatus,
  theme,
  saveStatus,
  isOnline,
  errorCount,
  lastErrorMessage,
  onOpenConsole,
}: StatusBarProps) {
  const activeConfig = getLanguageConfig(activeLanguage);

  const isBusy =
    workspaceMode === 'web'
      ? executionStatus === 'running'
      : ideRunStatus === 'running' || ideRunStatus === 'loading-runtime';

  const isError =
    workspaceMode === 'web'
      ? executionStatus === 'error'
      : ideRunStatus === 'compile-error' || ideRunStatus === 'runtime-error';

  const statusText =
    workspaceMode === 'web'
      ? isBusy
        ? 'Running'
        : isError
          ? 'Error'
          : 'Ready'
      : ideRunStatus === 'loading-runtime'
        ? 'Loading Runtime'
        : ideRunStatus === 'running'
          ? 'Running'
          : ideRunStatus === 'compile-error'
            ? 'Compile Error'
            : ideRunStatus === 'runtime-error'
              ? 'Runtime Error'
              : ideRunStatus === 'timeout'
                ? 'Timed Out'
                : ideRunStatus === 'unsupported'
                  ? 'Editing Only'
                  : ideRunStatus === 'offline'
                    ? 'Offline'
                    : ideRunStatus === 'unavailable'
                      ? 'Runtime Unavailable'
                      : 'Ready';

  const renderTierIcon = () => {
    switch (activeConfig.executionMode) {
      case 'browser':
        return <Cpu className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />;
      case 'wasm':
        return <Layers className="w-3.5 h-3.5 text-cyan-500" aria-hidden="true" />;
      case 'experimental':
        return <FlaskConical className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />;
      default:
        return <FileCode2 className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />;
    }
  };

  return (
    <footer className="h-8 px-3 sm:px-4 bg-white dark:bg-[#0f1522] border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 text-xs text-slate-600 dark:text-slate-400 shrink-0 overflow-x-auto">
      <div className="flex items-center gap-3 sm:gap-4 shrink-0">
        <div className="flex items-center gap-1.5 whitespace-nowrap">
          {isBusy ? (
            <>
              <Loader2 className="w-3.5 h-3.5 text-blue-500 animate-spin" aria-hidden="true" />
              <span className="font-medium text-blue-600 dark:text-blue-400">
                {statusText}
              </span>
            </>
          ) : isError ? (
            <>
              <AlertCircle className="w-3.5 h-3.5 text-red-500" aria-hidden="true" />
              <span className="font-medium text-red-600 dark:text-red-400">
                {statusText}
              </span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
              <span className="font-medium text-emerald-600 dark:text-emerald-400">
                {statusText}
              </span>
            </>
          )}
        </div>

        <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
          ·
        </span>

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
              <span>Offline</span>
            </div>
          </>
        )}
      </div>

      <div className="flex items-center gap-3 sm:gap-4 shrink-0">
        {workspaceMode === 'web' ? (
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
                {lastErrorMessage ? ` — ${lastErrorMessage.slice(0, 40)}` : ''}
              </span>
            ) : (
              <span>JS: OK</span>
            )}
          </button>
        ) : (
          <div className="flex items-center gap-1.5 whitespace-nowrap">
            {renderTierIcon()}
            <span>
              {activeConfig.name} · {activeConfig.runtimeTierLabel}
            </span>
          </div>
        )}

        <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
          ·
        </span>

        <span className="whitespace-nowrap">
          Theme: {theme === 'dark' ? 'Dark' : 'Light'}
        </span>
      </div>
    </footer>
  );
}
