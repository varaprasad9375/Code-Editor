import { transform } from 'sucrase';
import { ExecutionResult } from '../types/editor';
import { runJavaScriptInBrowser } from './javascriptRunner';

export async function runTypeScriptInBrowser(
  code: string,
  stdin: string,
  timeoutMs = 5000
): Promise<ExecutionResult> {
  const start = performance.now();

  let compiledJs: string;
  try {
    const output = transform(code, {
      transforms: ['typescript'],
      production: true,
    });
    compiledJs = output.code;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'TypeScript transpilation failed.';
    return {
      status: 'compile-error',
      stdout: '',
      stderr: '',
      compileOutput: message,
      exitCode: 1,
      durationMs: Math.round(performance.now() - start),
      engine: 'Sucrase TS Transpiler (Browser)',
      offlineCapable: true,
    };
  }

  const result = await runJavaScriptInBrowser(
    compiledJs,
    stdin,
    timeoutMs,
    'Sucrase TS + Web Worker (Browser)'
  );

  return {
    ...result,
    durationMs: Math.round(performance.now() - start),
  };
}
