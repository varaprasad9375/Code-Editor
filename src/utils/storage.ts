import { STARTER_CODE } from '../constants/starterCode';
import { CodeBundle, ThemeMode } from '../types/editor';

const CODE_STORAGE_KEY = 'codestudio_code_v1';
const THEME_STORAGE_KEY = 'codestudio_theme';
const SPLIT_STORAGE_KEY = 'codestudio_split_ratio';
const AUTORUN_STORAGE_KEY = 'codestudio_autorun';

export function loadSavedCode(): CodeBundle {
  try {
    const raw = localStorage.getItem(CODE_STORAGE_KEY);
    if (!raw) {
      return { ...STARTER_CODE };
    }
    const parsed = JSON.parse(raw) as Partial<CodeBundle>;
    if (
      typeof parsed.html === 'string' &&
      typeof parsed.css === 'string' &&
      typeof parsed.js === 'string'
    ) {
      return {
        html: parsed.html,
        css: parsed.css,
        js: parsed.js,
      };
    }
  } catch {
    // Fall back to starter code if localStorage is unavailable or corrupted
  }
  return { ...STARTER_CODE };
}

export function saveCodeToStorage(code: CodeBundle): boolean {
  try {
    localStorage.setItem(CODE_STORAGE_KEY, JSON.stringify(code));
    return true;
  } catch {
    return false;
  }
}

export function loadSavedTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
  } catch {
    // Ignore storage read errors
  }
  return 'dark';
}

export function saveThemeToStorage(theme: ThemeMode): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage write errors
  }
}

export function loadSplitRatio(): number {
  try {
    const raw = localStorage.getItem(SPLIT_STORAGE_KEY);
    if (raw) {
      const num = Number(raw);
      if (!Number.isNaN(num) && num >= 25 && num <= 75) {
        return num;
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return 50;
}

export function saveSplitRatio(ratio: number): void {
  try {
    localStorage.setItem(SPLIT_STORAGE_KEY, String(Math.round(ratio * 10) / 10));
  } catch {
    // Ignore storage write errors
  }
}

export function loadAutoRun(): boolean {
  try {
    const raw = localStorage.getItem(AUTORUN_STORAGE_KEY);
    if (raw === 'false') {
      return false;
    }
  } catch {
    // Ignore storage read errors
  }
  return true;
}

export function saveAutoRun(autoRun: boolean): void {
  try {
    localStorage.setItem(AUTORUN_STORAGE_KEY, String(autoRun));
  } catch {
    // Ignore storage write errors
  }
}
