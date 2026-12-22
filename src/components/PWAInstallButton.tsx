import { useEffect, useState } from 'react';
import { Download, Monitor, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, platform, install } =
    usePWAInstall();
  const [showInstructions, setShowInstructions] = useState(false);

  useEffect(() => {
    if (!showInstructions) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowInstructions(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showInstructions]);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const result = await install();
      if (result === 'unavailable') {
        setShowInstructions(true);
      }
      return;
    }
    setShowInstructions(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        title={
          isInstallable
            ? 'Install CodeStudio as a standalone app'
            : 'How to install CodeStudio'
        }
        className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-500 ${
          isInstallable
            ? 'border-cyan-500/40 bg-cyan-500/12 text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/20'
            : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#161f30] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
        }`}
      >
        <Download className="w-3.5 h-3.5" aria-hidden="true" />
        <span className="hidden lg:inline">Install CodeStudio</span>
        <span className="hidden sm:inline lg:hidden">Install</span>
      </button>

      {showInstructions && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-guide-title"
        >
          <div className="w-full max-w-md rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-2xl p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <img
                  src="/icon-192.png"
                  alt="CodeStudio"
                  className="w-10 h-10 rounded-lg shrink-0"
                />
                <div>
                  <h2
                    id="pwa-install-guide-title"
                    className="text-base font-semibold text-slate-900 dark:text-slate-100"
                  >
                    Install CodeStudio
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Run offline in a standalone window
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowInstructions(false)}
                aria-label="Close installation guide"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm text-slate-600 dark:text-slate-300">
              {isIOS ? (
                <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#0b0f17] border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="flex items-center gap-2 font-medium text-slate-900 dark:text-slate-100 text-xs">
                    <Share className="w-4 h-4 text-blue-500" aria-hidden="true" />
                    <span>Safari on iPhone & iPad</span>
                  </div>
                  <ol className="list-decimal list-inside space-y-1 text-xs leading-relaxed">
                    <li>Tap the Share icon in the Safari toolbar.</li>
                    <li>Scroll down and tap Add to Home Screen.</li>
                    <li>Tap Add to launch CodeStudio as an app.</li>
                  </ol>
                </div>
              ) : platform === 'android' ? (
                <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#0b0f17] border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="flex items-center gap-2 font-medium text-slate-900 dark:text-slate-100 text-xs">
                    <Smartphone className="w-4 h-4 text-cyan-500" aria-hidden="true" />
                    <span>Chrome on Android</span>
                  </div>
                  <ol className="list-decimal list-inside space-y-1 text-xs leading-relaxed">
                    <li>Open the Chrome menu (three dots) in the top-right corner.</li>
                    <li>Tap Install app or Add to Home screen.</li>
                    <li>Confirm Install to add CodeStudio to your home screen.</li>
                  </ol>
                </div>
              ) : (
                <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#0b0f17] border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="flex items-center gap-2 font-medium text-slate-900 dark:text-slate-100 text-xs">
                    <Monitor className="w-4 h-4 text-blue-500" aria-hidden="true" />
                    <span>Desktop Chrome & Edge</span>
                  </div>
                  <ol className="list-decimal list-inside space-y-1 text-xs leading-relaxed">
                    <li>Look for the Install icon in the right side of the browser address bar.</li>
                    <li>Or open the browser menu and select Cast, save, and share → Install CodeStudio.</li>
                    <li>Note: Native installation requires a top-level HTTPS tab (not an embedded preview iframe).</li>
                  </ol>
                </div>
              )}
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setShowInstructions(false)}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-500 text-white transition-colors"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
