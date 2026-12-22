import { ExecutionResult } from '../types/editor';

const RUBY_WASM_SCRIPT_URL =
  'https://cdn.jsdelivr.net/npm/@ruby/3.3-wasm-wasi@2.7.0/dist/browser.umd.js';
const RUBY_WASM_BINARY_URL =
  'https://cdn.jsdelivr.net/npm/@ruby/3.3-wasm-wasi@2.7.0/dist/ruby+stdlib.wasm';
const PHP_WASM_MODULE_URL =
  'https://cdn.jsdelivr.net/npm/php-wasm/PhpWeb.mjs';

interface RubyVM {
  eval: (code: string) => unknown;
}

interface PhpWebInstance {
  addEventListener: (
    event: 'output' | 'error',
    callback: (event: CustomEvent<string>) => void
  ) => void;
  removeEventListener: (
    event: 'output' | 'error',
    callback: (event: CustomEvent<string>) => void
  ) => void;
  run: (code: string) => Promise<number>;
  refresh?: () => void;
}

declare global {
  interface Window {
    'ruby-wasm-wasi'?: {
      DefaultRubyVM: (module: WebAssembly.Module) => Promise<{ vm: RubyVM }>;
    };
  }
}

let rubyModulePromise: Promise<WebAssembly.Module> | null = null;
let phpPromise: Promise<PhpWebInstance> | null = null;

function loadExternalScript(src: string, key: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[data-codestudio-wasm="${key}"]`
    );
    if (existing) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.dataset.codestudioWasm = key;
    script.onload = () => resolve();
    script.onerror = () =>
      reject(new Error(`Failed to load runtime script (${key}).`));
    document.head.appendChild(script);
  });
}

async function getRubyModule(
  onStatus?: (msg: string) => void
): Promise<WebAssembly.Module> {
  if (rubyModulePromise) return rubyModulePromise;

  onStatus?.('Downloading Ruby 3.3 WebAssembly runtime (experimental)...');
  rubyModulePromise = (async () => {
    await loadExternalScript(RUBY_WASM_SCRIPT_URL, 'ruby-wasm');
    const response = await fetch(RUBY_WASM_BINARY_URL);
    if (!response.ok) {
      throw new Error('Failed to fetch ruby+stdlib.wasm binary.');
    }
    return WebAssembly.compileStreaming(response).catch(async () => {
      const buffer = await response.arrayBuffer();
      return WebAssembly.compile(buffer);
    });
  })().catch((err) => {
    rubyModulePromise = null;
    throw err;
  });

  return rubyModulePromise;
}

export async function runRubyWasm(
  code: string,
  onStatus?: (msg: string) => void
): Promise<ExecutionResult> {
  const start = performance.now();

  if (!navigator.onLine && !rubyModulePromise) {
    return {
      status: 'offline',
      stdout: '',
      stderr: '',
      compileOutput: '',
      systemMessage:
        'Ruby WebAssembly (experimental) is not cached yet. Connect to the internet once to load ruby.wasm.',
      exitCode: null,
      durationMs: Math.round(performance.now() - start),
      engine: 'ruby.wasm 3.3 (Experimental Runtime)',
      offlineCapable: true,
    };
  }

  try {
    const wasmModule = await getRubyModule(onStatus);
    const rubyPkg = window['ruby-wasm-wasi'];
    if (!rubyPkg?.DefaultRubyVM) {
      throw new Error('ruby-wasm-wasi runtime did not expose DefaultRubyVM.');
    }

    onStatus?.('Executing Ruby inside WebAssembly VM...');
    const { vm } = await rubyPkg.DefaultRubyVM(wasmModule);

    // Capture stdout & stderr reliably using StringIO inside Ruby
    const encoded = JSON.stringify(code);
    const wrapper = `
require "stringio"
__cs_out = StringIO.new
__cs_err = StringIO.new
__prev_out = $stdout
__prev_err = $stderr
__cs_exc = nil
$stdout = __cs_out
$stderr = __cs_err
begin
  eval(${encoded})
rescue Exception => e
  __cs_exc = "#{e.class}: #{e.message}"
ensure
  $stdout = __prev_out
  $stderr = __prev_err
end
[__cs_out.string, __cs_err.string, __cs_exc].join("\\x1E")
`;

    const raw = String(vm.eval(wrapper) ?? '');
    const [stdout = '', stderr = '', exc = ''] = raw.split('\x1E');

    return {
      status: exc ? 'runtime-error' : 'success',
      stdout: stdout.trimEnd(),
      stderr: [stderr.trimEnd(), exc].filter(Boolean).join('\n'),
      compileOutput: '',
      exitCode: exc ? 1 : 0,
      durationMs: Math.round(performance.now() - start),
      engine: 'ruby.wasm 3.3 (Experimental Runtime)',
      offlineCapable: true,
    };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    const isNetwork = /Failed to load|Failed to fetch|NetworkError/i.test(msg);
    return {
      status: isNetwork ? 'unavailable' : 'runtime-error',
      stdout: '',
      stderr: isNetwork ? '' : msg,
      compileOutput: '',
      systemMessage: isNetwork
        ? 'Could not load the experimental Ruby WebAssembly runtime. Check your internet connection or download main.rb to run locally.'
        : undefined,
      exitCode: isNetwork ? null : 1,
      durationMs: Math.round(performance.now() - start),
      engine: 'ruby.wasm 3.3 (Experimental Runtime)',
      offlineCapable: true,
    };
  }
}

async function getPhpInstance(
  onStatus?: (msg: string) => void
): Promise<PhpWebInstance> {
  if (phpPromise) return phpPromise;

  onStatus?.('Downloading PHP WebAssembly runtime (experimental)...');
  phpPromise = (async () => {
    const mod = (await import(/* @vite-ignore */ PHP_WASM_MODULE_URL)) as {
      PhpWeb: new () => PhpWebInstance;
    };
    const instance = new mod.PhpWeb();
    return instance;
  })().catch((err) => {
    phpPromise = null;
    throw err;
  });

  return phpPromise;
}

export async function runPhpWasm(
  code: string,
  onStatus?: (msg: string) => void
): Promise<ExecutionResult> {
  const start = performance.now();

  if (!navigator.onLine && !phpPromise) {
    return {
      status: 'offline',
      stdout: '',
      stderr: '',
      compileOutput: '',
      systemMessage:
        'PHP WebAssembly (experimental) is not cached yet. Connect to the internet once to load php-wasm.',
      exitCode: null,
      durationMs: Math.round(performance.now() - start),
      engine: 'php-wasm (Experimental Runtime)',
      offlineCapable: true,
    };
  }

  try {
    const php = await getPhpInstance(onStatus);
    onStatus?.('Executing PHP inside WebAssembly runtime...');

    const stdoutParts: string[] = [];
    const stderrParts: string[] = [];

    const onOut = (e: CustomEvent<string>) => {
      if (e.detail) stdoutParts.push(e.detail);
    };
    const onErr = (e: CustomEvent<string>) => {
      if (e.detail) stderrParts.push(e.detail);
    };

    php.addEventListener('output', onOut);
    php.addEventListener('error', onErr);

    try {
      const normalizedCode = /^\s*<\?php/i.test(code) ? code : `<?php\n${code}`;
      const exitCode = await php.run(normalizedCode);
      php.refresh?.();

      return {
        status: exitCode === 0 ? 'success' : 'runtime-error',
        stdout: stdoutParts.join(''),
        stderr: stderrParts.join(''),
        compileOutput: '',
        exitCode: typeof exitCode === 'number' ? exitCode : 0,
        durationMs: Math.round(performance.now() - start),
        engine: 'php-wasm (Experimental Runtime)',
        offlineCapable: true,
      };
    } finally {
      php.removeEventListener('output', onOut);
      php.removeEventListener('error', onErr);
    }
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    const isNetwork = /Failed to fetch|NetworkError|dynamically imported module/i.test(
      msg
    );
    return {
      status: isNetwork ? 'unavailable' : 'runtime-error',
      stdout: '',
      stderr: isNetwork ? '' : msg,
      compileOutput: '',
      systemMessage: isNetwork
        ? 'Could not load the experimental PHP WebAssembly runtime. Check your internet connection or download main.php to run locally.'
        : undefined,
      exitCode: isNetwork ? null : 1,
      durationMs: Math.round(performance.now() - start),
      engine: 'php-wasm (Experimental Runtime)',
      offlineCapable: true,
    };
  }
}
