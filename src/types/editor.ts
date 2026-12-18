export type EditorLanguage = 'html' | 'css' | 'js';

export type ThemeMode = 'dark' | 'light';

export type ExecutionStatus = 'ready' | 'running' | 'error';

export type SaveStatus = 'saved' | 'saving';

export type MobileTab = 'html' | 'css' | 'js' | 'preview';

export interface CodeBundle {
  html: string;
  css: string;
  js: string;
}

export type EditorVisibility = Record<EditorLanguage, boolean>;

export interface ConsoleEntry {
  id: string;
  level: 'log' | 'info' | 'warn' | 'error';
  message: string;
  line?: number;
  column?: number;
  timestamp: string;
}
