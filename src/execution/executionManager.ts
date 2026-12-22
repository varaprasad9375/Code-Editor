import { getLanguageConfig } from '../languages/languageConfig';
import { ExecutionRequest, ExecutionResult } from '../types/editor';
import { getRuntimeDescriptor } from './executionRegistry';
import { runJavaScriptInBrowser } from './javascriptRunner';
import { runLuaInBrowser } from './luaRunner';
import { runPythonInBrowser } from './pythonRunner';
import { runRInBrowser } from './rRunner';
import { runTypeScriptInBrowser } from './typescriptRunner';
import { runPhpWasm, runRubyWasm } from './wasmRunner';

export async function executeCode(
  request: ExecutionRequest
): Promise<ExecutionResult> {
  const { language, code, stdin, timeoutMs, onStatus } = request;
  const config = getLanguageConfig(language);
  const descriptor = getRuntimeDescriptor(language);

  if (!descriptor.canExecuteInBrowser) {
    return {
      status: 'unsupported',
      stdout: '',
      stderr: '',
      compileOutput: '',
      systemMessage:
        'Browser execution is not currently supported for this language. ' +
        (config.localInstallHint
          ? `${config.localInstallHint} `
          : '') +
        `Download ${config.filename} to compile and run it locally on your machine.`,
      localCommandHint: config.localRunCommand,
      exitCode: null,
      durationMs: 0,
      engine: 'Editing Only',
      offlineCapable: false,
    };
  }

  if (!code.trim()) {
    return {
      status: 'success',
      stdout: '',
      stderr: '',
      compileOutput: '',
      systemMessage: `No ${config.name} code to execute.`,
      exitCode: 0,
      durationMs: 0,
      engine: config.runtimeLabel,
      offlineCapable: config.offlineReady,
    };
  }

  switch (language) {
    case 'javascript':
      onStatus?.('Running JavaScript in isolated Web Worker...');
      return runJavaScriptInBrowser(code, stdin, timeoutMs ?? 5000);

    case 'typescript':
      onStatus?.('Transpiling TypeScript and running in Web Worker...');
      return runTypeScriptInBrowser(code, stdin, timeoutMs ?? 5000);

    case 'lua':
      onStatus?.('Running Lua inside Fengari VM...');
      return runLuaInBrowser(code, stdin);

    case 'python':
      return runPythonInBrowser(code, stdin, onStatus);

    case 'r':
      return runRInBrowser(code, onStatus);

    case 'ruby':
      return runRubyWasm(code, onStatus);

    case 'php':
      return runPhpWasm(code, onStatus);

    default:
      return {
        status: 'unsupported',
        stdout: '',
        stderr: '',
        compileOutput: '',
        systemMessage:
          'Browser execution is not currently supported for this language.',
        localCommandHint: config.localRunCommand,
        exitCode: null,
        durationMs: 0,
        engine: 'Editing Only',
        offlineCapable: false,
      };
  }
}
