import { STARTER_CODE } from '../constants/starterCode';
import { STARTER_TEMPLATES } from '../languages/starterTemplates';
import {
  CodeBundle,
  ExecutionHistoryEntry,
  ProgrammingLanguageId,
  ThemeMode,
  WorkspaceMode,
} from '../types/editor';

const CODE_STORAGE_KEY = 'codestudio_code_v1';
const THEME_STORAGE_KEY = 'codestudio_theme';
const SPLIT_STORAGE_KEY = 'codestudio_split_ratio';
const AUTORUN_STORAGE_KEY = 'codestudio_autorun';
const WORKSPACE_MODE_KEY = 'codestudio_workspace_mode';
const ACTIVE_LANG_KEY = 'codestudio_active_language';
const IDE_SESSIONS_KEY = 'codestudio_ide_sessions_v1';
const IDE_STDIN_KEY = 'codestudio_ide_stdin_v1';
const IDE_HISTORY_KEY = 'codestudio_ide_history_v1';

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

export function loadWorkspaceMode(): WorkspaceMode {
  try {
    const raw = localStorage.getItem(WORKSPACE_MODE_KEY);
    if (raw === 'ide' || raw === 'web') {
      return raw;
    }
  } catch {
    // Ignore
  }
  return 'web';
}

export function saveWorkspaceMode(mode: WorkspaceMode): void {
  try {
    localStorage.setItem(WORKSPACE_MODE_KEY, mode);
  } catch {
    // Ignore
  }
}

export function loadActiveLanguage(): ProgrammingLanguageId {
  try {
    const raw = localStorage.getItem(ACTIVE_LANG_KEY) as ProgrammingLanguageId | null;
    if (raw && raw in STARTER_TEMPLATES) {
      return raw;
    }
  } catch {
    // Ignore
  }
  return 'python';
}

export function saveActiveLanguage(language: ProgrammingLanguageId): void {
  try {
    localStorage.setItem(ACTIVE_LANG_KEY, language);
  } catch {
    // Ignore
  }
}

export function loadIdeSessions(): Record<ProgrammingLanguageId, string> {
  const defaults = { ...STARTER_TEMPLATES };
  try {
    const raw = localStorage.getItem(IDE_SESSIONS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<Record<ProgrammingLanguageId, string>>;
    for (const key of Object.keys(defaults) as ProgrammingLanguageId[]) {
      if (typeof parsed[key] === 'string') {
        defaults[key] = parsed[key] as string;
      }
    }
  } catch {
    // Fall back to starter templates
  }
  return defaults;
}

export function saveIdeSessions(sessions: Record<ProgrammingLanguageId, string>): boolean {
  try {
    localStorage.setItem(IDE_SESSIONS_KEY, JSON.stringify(sessions));
    return true;
  } catch {
    return false;
  }
}

export function loadIdeStdinMap(): Partial<Record<ProgrammingLanguageId, string>> {
  try {
    const raw = localStorage.getItem(IDE_STDIN_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<Record<ProgrammingLanguageId, string>>;
  } catch {
    return {};
  }
}

export function saveIdeStdinMap(
  stdinMap: Partial<Record<ProgrammingLanguageId, string>>
): void {
  try {
    localStorage.setItem(IDE_STDIN_KEY, JSON.stringify(stdinMap));
  } catch {
    // Ignore
  }
}

export function loadExecutionHistory(): ExecutionHistoryEntry[] {
  try {
    const raw = localStorage.getItem(IDE_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ExecutionHistoryEntry[];
    return Array.isArray(parsed) ? parsed.slice(0, 25) : [];
  } catch {
    return [];
  }
}

export function saveExecutionHistory(history: ExecutionHistoryEntry[]): void {
  try {
    localStorage.setItem(IDE_HISTORY_KEY, JSON.stringify(history.slice(0, 25)));
  } catch {
    // Ignore
  }
}
