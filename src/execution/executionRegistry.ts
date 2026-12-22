import { getLanguageConfig } from '../languages/languageConfig';
import { ExecutionMode, ProgrammingLanguageId } from '../types/editor';

export interface RuntimeDescriptor {
  languageId: ProgrammingLanguageId;
  mode: ExecutionMode;
  tierLabel:
    | 'Browser Runtime'
    | 'WebAssembly Runtime'
    | 'Experimental Runtime'
    | 'Editing Only';
  runtimeName: string;
  canExecuteInBrowser: boolean;
  bundledOffline: boolean;
  unsupportedMessage?: string;
}

export function getRuntimeDescriptor(
  languageId: ProgrammingLanguageId
): RuntimeDescriptor {
  const config = getLanguageConfig(languageId);
  const canExecuteInBrowser = config.executionMode !== 'editing-only';

  return {
    languageId,
    mode: config.executionMode,
    tierLabel: config.runtimeTierLabel,
    runtimeName: config.runtimeLabel,
    canExecuteInBrowser,
    bundledOffline: config.offlineReady,
    unsupportedMessage: canExecuteInBrowser
      ? undefined
      : 'Browser execution is not currently supported for this language.',
  };
}
