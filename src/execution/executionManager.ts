import { ExecutionRequest, ExecutionResult } from '../types/editor';
import { getLanguageConfig } from '../languages/languageConfig';
import { runJavaScriptInBrowser } from './javascriptRunner';
import { runTypeScriptInBrowser } from './typescriptRunner';
import { runLuaInBrowser } from './luaRunner';
import { runPythonInBrowser } from './pythonRunner';
import { runViaServerApi } from './apiRunner';

export async function executeCode(
  request: ExecutionRequest
): Promise<ExecutionResult> {
  const { language, code, stdin, timeoutMs, onStatus } = request;
  const config = getLanguageConfig(language);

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
      offlineCapable: config.executionMode !== 'api',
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

    case 'python': {
      const pyResult = await runPythonInBrowser(code, stdin, onStatus);
      // If Pyodide CDN failed to download while online, fall back to server API
      if (pyResult.status === 'unavailable' && navigator.onLine) {
        onStatus?.('Pyodide unavailable; trying server sandbox API...');
        return runViaServerApi('python', code, stdin, timeoutMs ?? 15000);
      }
      return pyResult;
    }

    default:
      onStatus?.(`Compiling & running ${config.name} via ${config.runtimeLabel}...`);
      return runViaServerApi(language, code, stdin, timeoutMs ?? 18000);
  }
}
