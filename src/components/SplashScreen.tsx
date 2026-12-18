import { useEffect, useState } from 'react';

interface SplashScreenProps {
  onComplete: () => void;
}

export function SplashScreen({ onComplete }: SplashScreenProps) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => {
      setExiting(true);
    }, 520);

    const removeTimer = window.setTimeout(() => {
      onComplete();
    }, 800);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(removeTimer);
    };
  }, [onComplete]);

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-50 dark:bg-[#0b0f17] transition-opacity duration-300 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center gap-4 px-6">
        <div className="relative">
          <img
            src="/icon-192.png"
            alt="CodeStudio"
            width={76}
            height={76}
            className="w-[76px] h-[76px] rounded-2xl shadow-lg"
          />
        </div>

        <div className="text-center space-y-1">
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            CodeStudio
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            HTML · CSS · JavaScript Editor
          </p>
        </div>

        <div className="w-40 h-1 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden mt-1">
          <div className="h-full w-full origin-left bg-gradient-to-r from-blue-500 via-cyan-400 to-violet-500 animate-[splashProgress_520ms_ease-out_forwards]" />
        </div>
      </div>
    </div>
  );
}
