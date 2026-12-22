import { ExecutionResult } from '../types/editor';

const PYODIDE_VERSION = '0.27.5';
const PYODIDE_INDEX_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;
const PYODIDE_SCRIPT_URL = `${PYODIDE_INDEX_URL}pyodide.js`;

interface PyodideInstance {
  runPythonAsync: (code: string) => Promise<unknown>;
  setStdout: (options: { batched: (text: string) => void }) => void;
  setStderr: (options: { batched: (text: string) => void }) => void;
  setStdin: (options: { stdin: () => string | null }) => void;
}

declare global {
  interface Window {
    loadPyodide?: (config: { indexURL: string }) => Promise<PyodideInstance>;
  }
}

let pyodidePromise: Promise<PyodideInstance> | null = null;

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[data-pyodide="${src}"]`
    );
    if (existing && window.loadPyodide) {
      resolve();
      return;
    }

    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.dataset.pyodide = src;
    script.onload = () => resolve();
    script.onerror = () =>
      reject(
        new Error(
          'Could not load the Pyodide WebAssembly runtime. Check your internet connection for the initial download.'
        )
      );
    document.head.appendChild(script);
  });
}

async function getPyodide(
  onStatus?: (msg: string) => void
): Promise<PyodideInstance> {
  if (pyodidePromise) {
    return pyodidePromise;
  }

  onStatus?.('Downloading Python 3 (Pyodide WebAssembly) runtime...');

  pyodidePromise = (async () => {
    await loadScript(PYODIDE_SCRIPT_URL);
    if (!window.loadPyodide) {
      throw new Error('Pyodide loader failed to initialize.');
    }
    return window.loadPyodide({ indexURL: PYODIDE_INDEX_URL });
  })().catch((err) => {
    pyodidePromise = null;
    throw err;
  });

  return pyodidePromise;
}

export function isPyodideLoaded(): boolean {
  return pyodidePromise !== null;
}

export async function runPythonInBrowser(
  code: string,
  stdin: string,
  onStatus?: (msg: string) => void
): Promise<ExecutionResult> {
  const start = performance.now();

  if (!navigator.onLine && !pyodidePromise) {
    return {
      status: 'offline',
      stdout: '',
      stderr: '',
      compileOutput: '',
      systemMessage:
        'Python (Pyodide WebAssembly) has not been downloaded and cached yet. Connect to the internet once to download Pyodide, or use JavaScript, TypeScript, or Lua offline immediately.',
      exitCode: null,
      durationMs: Math.round(performance.now() - start),
      engine: `Pyodide ${PYODIDE_VERSION} (WebAssembly Runtime)`,
      offlineCapable: true,
    };
  }

  try {
    const pyodide = await getPyodide(onStatus);
    onStatus?.('Running Python in browser WebAssembly...');

    const stdoutLines: string[] = [];
    const stderrLines: string[] = [];
    const stdinLines = stdin ? stdin.replace(/\r\n/g, '\n').split('\n') : [];
    let stdinIdx = 0;

    pyodide.setStdout({
      batched: (text: string) => {
        stdoutLines.push(text);
      },
    });
    pyodide.setStderr({
      batched: (text: string) => {
        stderrLines.push(text);
      },
    });
    pyodide.setStdin({
      stdin: () => {
        if (stdinIdx >= stdinLines.length) return null;
        return stdinLines[stdinIdx++];
      },
    });

    await pyodide.runPythonAsync(code);

    return {
      status:
        stderrLines.length > 0 && stdoutLines.length === 0
          ? 'runtime-error'
          : 'success',
      stdout: stdoutLines.join('\n'),
      stderr: stderrLines.join('\n'),
      compileOutput: '',
      exitCode: 0,
      durationMs: Math.round(performance.now() - start),
      engine: `Pyodide ${PYODIDE_VERSION} (WebAssembly Runtime)`,
      offlineCapable: true,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const isNetworkError = /load the Pyodide|Failed to fetch|NetworkError/i.test(
      message
    );

    return {
      status: isNetworkError ? 'unavailable' : 'runtime-error',
      stdout: '',
      stderr: isNetworkError ? '' : message,
      compileOutput: '',
      systemMessage: isNetworkError ? message : undefined,
      exitCode: isNetworkError ? null : 1,
      durationMs: Math.round(performance.now() - start),
      engine: `Pyodide ${PYODIDE_VERSION} (WebAssembly Runtime)`,
      offlineCapable: true,
    };
  }
}
