import { RefreshCw, X } from 'lucide-react';

interface UpdateToastProps {
  visible: boolean;
  onUpdate: () => void;
  onDismiss: () => void;
}

export function UpdateToast({ visible, onUpdate, onDismiss }: UpdateToastProps) {
  if (!visible) return null;

  return (
    <div
      role="status"
      className="fixed bottom-12 right-4 z-50 flex items-center gap-3 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-[#161f30] text-slate-100 border border-slate-700 shadow-2xl text-xs"
    >
      <span>A new version of CodeStudio is ready.</span>
      <button
        type="button"
        onClick={onUpdate}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-500 text-white font-semibold transition-colors whitespace-nowrap"
      >
        <RefreshCw className="w-3 h-3" aria-hidden="true" />
        <span>Update</span>
      </button>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss update notification"
        className="p-1 text-slate-400 hover:text-white rounded transition-colors"
      >
        <X className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
