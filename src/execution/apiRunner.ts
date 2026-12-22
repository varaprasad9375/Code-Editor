import { ExecutionResult, ProgrammingLanguageId } from '../types/editor';

interface ApiExecutionResponse {
  status: ExecutionResult['status'];
  stdout?: string;
  stderr?: string;
  compileOutput?: string;
  systemMessage?: string;
  exitCode?: number | null;
  durationMs?: number;
  engine?: string;
}

export async function runViaServerApi(
  language: ProgrammingLanguageId,
  code: string,
  stdin: string,
  timeoutMs = 15000
): Promise<ExecutionResult> {
  const start = performance.now();

  if (!navigator.onLine) {
    return {
      status: 'offline',
      stdout: '',
      stderr: '',
      compileOutput: '',
      systemMessage:
        'An internet connection is required to compile and run this language via the sandbox execution service. JavaScript, TypeScript, and Lua remain available offline in your browser.',
      exitCode: null,
      durationMs: Math.round(performance.now() - start),
      engine: 'Remote Sandbox API',
      offlineCapable: false,
    };
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch('/api/execute', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        language,
        code,
        stdin,
      }),
      signal: controller.signal,
    });

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        status: 'unavailable',
        stdout: '',
        stderr: '',
        compileOutput: '',
        systemMessage:
          'The server execution endpoint (/api/execute) is not active on this static deployment. Run CodeStudio with the included Node server (npm run start) or configure JUDGE0_API_URL / PISTON_API_URL on your backend.',
        exitCode: null,
        durationMs: Math.round(performance.now() - start),
        engine: 'Remote Sandbox API',
        offlineCapable: false,
      };
    }

    const data = (await response.json()) as ApiExecutionResponse;

    return {
      status: data.status || (response.ok ? 'success' : 'unavailable'),
      stdout: data.stdout ?? '',
      stderr: data.stderr ?? '',
      compileOutput: data.compileOutput ?? '',
      systemMessage: data.systemMessage,
      exitCode: data.exitCode ?? null,
      durationMs: data.durationMs ?? Math.round(performance.now() - start),
      engine: data.engine || 'Remote Sandbox API',
      offlineCapable: false,
    };
  } catch (error) {
    const isAbort =
      error instanceof DOMException && error.name === 'AbortError';
    return {
      status: isAbort ? 'timeout' : 'unavailable',
      stdout: '',
      stderr: '',
      compileOutput: '',
      systemMessage: isAbort
        ? `Execution request timed out after ${Math.round(timeoutMs / 1000)}s.`
        : 'Could not reach the execution proxy service. Your code is safely preserved locally.',
      exitCode: null,
      durationMs: Math.round(performance.now() - start),
      engine: 'Remote Sandbox API',
      offlineCapable: false,
    };
  } finally {
    window.clearTimeout(timer);
  }
}
