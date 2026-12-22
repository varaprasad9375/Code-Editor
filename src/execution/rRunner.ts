import { ExecutionResult } from '../types/editor';

const WEBR_VERSION = '0.5.0';
const WEBR_MODULE_URL = `https://webr.r-wasm.org/v${WEBR_VERSION}/webr.mjs`;

interface WebROutputEntry {
  type: 'stdout' | 'stderr' | 'message' | string;
  data: unknown;
}

interface WebRShelter {
  captureR: (
    code: string,
    options?: { withAutoprint?: boolean; captureStreams?: boolean; captureConditions?: boolean }
  ) => Promise<{
    output: WebROutputEntry[];
  }>;
  purge: () => Promise<void>;
}

interface WebRInstance {
  init: () => Promise<void>;
  Shelter: new () => Promise<WebRShelter>;
}

let webRPromise: Promise<WebRInstance> | null = null;

export function isWebRLoaded(): boolean {
  return webRPromise !== null;
}

async function getWebR(onStatus?: (msg: string) => void): Promise<WebRInstance> {
  if (webRPromise) {
    return webRPromise;
  }

  onStatus?.('Downloading R (WebR WebAssembly) runtime...');

  webRPromise = (async () => {
    const mod = (await import(/* @vite-ignore */ WEBR_MODULE_URL)) as {
      WebR: new (options?: { channelType?: number }) => WebRInstance;
      ChannelType: { PostMessage: number };
    };
    // Use PostMessage channel so WebR runs cleanly without COOP/COEP headers
    const instance = new mod.WebR({
      channelType: mod.ChannelType.PostMessage,
    });
    await instance.init();
    return instance;
  })().catch((err) => {
    webRPromise = null;
    throw err;
  });

  return webRPromise;
}

export async function runRInBrowser(
  code: string,
  onStatus?: (msg: string) => void
): Promise<ExecutionResult> {
  const start = performance.now();

  if (!navigator.onLine && !webRPromise) {
    return {
      status: 'offline',
      stdout: '',
      stderr: '',
      compileOutput: '',
      systemMessage:
        'R (WebR WebAssembly) has not been downloaded and cached yet. Connect to the internet once to initialize WebR, or switch to JavaScript, TypeScript, or Lua offline.',
      exitCode: null,
      durationMs: Math.round(performance.now() - start),
      engine: `WebR ${WEBR_VERSION} (WebAssembly Runtime)`,
      offlineCapable: true,
    };
  }

  try {
    const webR = await getWebR(onStatus);
    onStatus?.('Running R code via WebR WebAssembly...');

    const shelter = await new webR.Shelter();
    try {
      const captured = await shelter.captureR(code, {
        withAutoprint: true,
        captureStreams: true,
        captureConditions: true,
      });

      const stdoutParts: string[] = [];
      const stderrParts: string[] = [];

      for (const entry of captured.output) {
        const text =
          typeof entry.data === 'string'
            ? entry.data
            : String(entry.data ?? '');
        if (entry.type === 'stderr' || entry.type === 'error') {
          stderrParts.push(text);
        } else if (entry.type === 'stdout') {
          stdoutParts.push(text);
        }
      }

      return {
        status:
          stderrParts.length > 0 && stdoutParts.length === 0
            ? 'runtime-error'
            : 'success',
        stdout: stdoutParts.join('\n'),
        stderr: stderrParts.join('\n'),
        compileOutput: '',
        exitCode: 0,
        durationMs: Math.round(performance.now() - start),
        engine: `WebR ${WEBR_VERSION} (WebAssembly Runtime)`,
        offlineCapable: true,
      };
    } finally {
      await shelter.purge();
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const isNetworkError = /Failed to fetch|NetworkError|dynamically imported module/i.test(
      message
    );

    return {
      status: isNetworkError ? 'unavailable' : 'runtime-error',
      stdout: '',
      stderr: isNetworkError ? '' : message,
      compileOutput: '',
      systemMessage: isNetworkError
        ? 'Could not load the WebR WebAssembly runtime. Check your internet connection for the initial download.'
        : undefined,
      exitCode: isNetworkError ? null : 1,
      durationMs: Math.round(performance.now() - start),
      engine: `WebR ${WEBR_VERSION} (WebAssembly Runtime)`,
      offlineCapable: true,
    };
  }
}
