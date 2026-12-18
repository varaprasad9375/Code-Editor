import { useState } from 'react';
import {
  Check,
  Copy,
  Eraser,
  Maximize2,
  Minimize2,
  RotateCcw,
  RotateCw,
  Sparkles,
  Zap,
} from 'lucide-react';

interface WorkspaceToolbarProps {
  autoRun: boolean;
  isFullscreenPreview: boolean;
  onToggleAutoRun: () => void;
  onFormatAll: () => void;
  onCopyCombined: () => Promise<void>;
  onRequestReset: () => void;
  onClearAll: () => void;
  onRefreshPreview: () => void;
  onToggleFullscreen: () => void;
}

export function WorkspaceToolbar({
  autoRun,
  isFullscreenPreview,
  onToggleAutoRun,
  onFormatAll,
  onCopyCombined,
  onRequestReset,
  onClearAll,
  onRefreshPreview,
  onToggleFullscreen,
}: WorkspaceToolbarProps) {
  const [copiedAll, setCopiedAll] = useState(false);

  const handleCopy = async () => {
    await onCopyCombined();
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 1600);
  };

  return (
    <div className="px-4 py-2 bg-slate-50 dark:bg-[#0b0f17] border-b border-slate-200 dark:border-slate-800/80 flex items-center justify-between gap-3 overflow-x-auto shrink-0">
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onToggleAutoRun}
          aria-pressed={autoRun}
          title="Automatically update preview while typing"
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-500 ${
            autoRun
              ? 'border-cyan-500/35 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300'
              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <Zap className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Auto-Run: {autoRun ? 'On' : 'Off'}</span>
        </button>

        <button
          type="button"
          onClick={onFormatAll}
          title="Format HTML, CSS, and JavaScript"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-500"
        >
          <Sparkles className="w-3.5 h-3.5 text-violet-500 dark:text-violet-400" aria-hidden="true" />
          <span>Format All</span>
        </button>

        <button
          type="button"
          onClick={handleCopy}
          title="Copy complete standalone HTML document"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-500"
        >
          {copiedAll ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
              <span className="text-emerald-600 dark:text-emerald-400">Copied Code</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Copy Code</span>
            </>
          )}
        </button>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onRequestReset}
          title="Restore starter code"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-500"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Reset</span>
        </button>

        <button
          type="button"
          onClick={onClearAll}
          title="Clear all three editors"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-500"
        >
          <Eraser className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Clear</span>
        </button>

        <button
          type="button"
          onClick={onRefreshPreview}
          title="Refresh preview frame"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-500"
        >
          <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Refresh Preview</span>
        </button>

        <button
          type="button"
          onClick={onToggleFullscreen}
          title={isFullscreenPreview ? 'Exit fullscreen preview' : 'Fullscreen preview'}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-500"
        >
          {isFullscreenPreview ? (
            <>
              <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Exit Fullscreen</span>
            </>
          ) : (
            <>
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Fullscreen</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
