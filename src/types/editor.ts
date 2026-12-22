export type EditorLanguage = 'html' | 'css' | 'js';

export type WorkspaceMode = 'web' | 'ide';

export type ProgrammingLanguageId =
  | 'c'
  | 'cpp'
  | 'java'
  | 'python'
  | 'csharp'
  | 'javascript'
  | 'typescript'
  | 'go'
  | 'rust'
  | 'kotlin'
  | 'swift'
  | 'ruby'
  | 'php'
  | 'dart'
  | 'scala'
  | 'perl'
  | 'r'
  | 'julia'
  | 'objc'
  | 'lua';

export type LanguageCategory =
  | 'General Purpose'
  | 'Web Development'
  | 'Other Languages';

export type ExecutionMode = 'browser' | 'browser-wasm' | 'api';

export type ThemeMode = 'dark' | 'light';

export type ExecutionStatus = 'ready' | 'running' | 'error';

export type IdeRunStatus =
  | 'idle'
  | 'loading-runtime'
  | 'running'
  | 'success'
  | 'compile-error'
  | 'runtime-error'
  | 'timeout'
  | 'unavailable'
  | 'offline';

export type SaveStatus = 'saved' | 'saving';

export type MobileTab = 'html' | 'css' | 'js' | 'preview';

export type IdeMobileTab = 'editor' | 'output';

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

export interface LanguageConfig {
  id: ProgrammingLanguageId;
  name: string;
  shortLabel: string;
  badgeColor: string;
  category: LanguageCategory;
  extension: string;
  filename: string;
  executionMode: ExecutionMode;
  runtimeLabel: string;
  supportsFormatting: boolean;
  supportsStdin: boolean;
  judge0Id: number;
  wandboxCompiler?: string;
  pistonName?: string;
  description: string;
}

export interface ExecutionRequest {
  language: ProgrammingLanguageId;
  code: string;
  stdin: string;
  timeoutMs?: number;
  onStatus?: (message: string) => void;
}

export interface ExecutionResult {
  status: IdeRunStatus;
  stdout: string;
  stderr: string;
  compileOutput: string;
  systemMessage?: string;
  exitCode: number | null;
  durationMs: number;
  engine: string;
  offlineCapable: boolean;
}

export interface ExecutionHistoryEntry {
  id: string;
  language: ProgrammingLanguageId;
  timestamp: string;
  status: IdeRunStatus;
  durationMs: number;
  engine: string;
  outputPreview: string;
  result: ExecutionResult;
}
