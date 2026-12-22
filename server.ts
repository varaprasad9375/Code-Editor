import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { LANGUAGES, LANGUAGE_MAP } from './src/languages/languageConfig.ts';
import type { ProgrammingLanguageId } from './src/types/editor.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const MAX_CODE_BYTES = 64 * 1024;
const MAX_STDIN_BYTES = 16 * 1024;
const UPSTREAM_TIMEOUT_MS = 14000;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 25;

// In-memory rate limiter keyed by client IP
const rateBuckets = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const timestamps = (rateBuckets.get(ip) || []).filter(
    (t) => now - t < RATE_LIMIT_WINDOW_MS
  );
  if (timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    rateBuckets.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  rateBuckets.set(ip, timestamps);
  return false;
}

function getSafeBaseUrl(rawUrl: string | undefined): string | null {
  if (!rawUrl || !rawUrl.trim()) return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    return parsed.origin + parsed.pathname.replace(/\/+$/, '');
  } catch {
    return null;
  }
}

interface ServerExecutionPayload {
  status:
    | 'success'
    | 'compile-error'
    | 'runtime-error'
    | 'timeout'
    | 'unavailable';
  stdout: string;
  stderr: string;
  compileOutput: string;
  systemMessage?: string;
  exitCode: number | null;
  durationMs: number;
  engine: string;
}

function mapJudge0Status(
  statusId: number | undefined,
  stderr: string,
  compileOutput: string
): ServerExecutionPayload['status'] {
  if (statusId === 3) return 'success';
  if (statusId === 5) return 'timeout';
  if (statusId === 6) return 'compile-error';
  if (compileOutput && !stderr && statusId !== 3) return 'compile-error';
  if (typeof statusId === 'number' && statusId >= 7 && statusId <= 14) {
    return 'runtime-error';
  }
  return stderr ? 'runtime-error' : 'success';
}

async function executeWithJudge0(
  baseUrl: string,
  languageId: number,
  code: string,
  stdin: string,
  label: string,
  apiKey?: string,
  rapidApiHost?: string
): Promise<ServerExecutionPayload | null> {
  const started = Date.now();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (apiKey) {
    if (rapidApiHost) {
      headers['X-RapidAPI-Key'] = apiKey;
      headers['X-RapidAPI-Host'] = rapidApiHost;
    } else {
      headers['X-Auth-Token'] = apiKey;
    }
  }

  try {
    const endpoint = `${baseUrl}/submissions?base64_encoded=true&wait=true`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        language_id: languageId,
        source_code: Buffer.from(code, 'utf8').toString('base64'),
        stdin: Buffer.from(stdin, 'utf8').toString('base64'),
      }),
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });

    if (!response.ok) {
      return null;
    }

    const data = (await response.json()) as {
      stdout?: string | null;
      stderr?: string | null;
      compile_output?: string | null;
      message?: string | null;
      status?: { id?: number; description?: string };
      time?: string | null;
    };

    const decode = (val?: string | null) =>
      val ? Buffer.from(val, 'base64').toString('utf8') : '';

    const stdout = decode(data.stdout);
    const stderr = decode(data.stderr);
    const compileOutput = decode(data.compile_output);
    const extraMsg = decode(data.message);
    const mappedStatus = mapJudge0Status(data.status?.id, stderr, compileOutput);

    return {
      status: mappedStatus,
      stdout,
      stderr: stderr || (mappedStatus === 'runtime-error' ? extraMsg : ''),
      compileOutput,
      systemMessage:
        mappedStatus === 'timeout'
          ? data.status?.description || 'Execution time limit exceeded.'
          : undefined,
      exitCode: mappedStatus === 'success' ? 0 : 1,
      durationMs: data.time
        ? Math.round(parseFloat(data.time) * 1000)
        : Date.now() - started,
      engine: label,
    };
  } catch {
    return null;
  }
}

async function executeWithPiston(
  baseUrl: string,
  pistonName: string,
  code: string,
  stdin: string
): Promise<ServerExecutionPayload | null> {
  const started = Date.now();
  try {
    const response = await fetch(`${baseUrl}/execute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        language: pistonName,
        version: '*',
        files: [{ content: code }],
        stdin,
      }),
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });

    if (!response.ok) return null;

    const data = (await response.json()) as {
      compile?: { stdout?: string; stderr?: string; code?: number };
      run?: { stdout?: string; stderr?: string; code?: number; signal?: string };
    };

    const compileOutput = [data.compile?.stdout, data.compile?.stderr]
      .filter(Boolean)
      .join('\n')
      .trim();

    if (data.compile && data.compile.code !== 0) {
      return {
        status: 'compile-error',
        stdout: '',
        stderr: '',
        compileOutput,
        exitCode: data.compile.code ?? 1,
        durationMs: Date.now() - started,
        engine: 'Piston Sandbox API',
      };
    }

    const stdout = data.run?.stdout ?? '';
    const stderr = data.run?.stderr ?? '';
    const exitCode = data.run?.code ?? 0;

    return {
      status:
        data.run?.signal === 'SIGKILL'
          ? 'timeout'
          : exitCode !== 0
            ? 'runtime-error'
            : 'success',
      stdout,
      stderr,
      compileOutput,
      exitCode,
      durationMs: Date.now() - started,
      engine: 'Piston Sandbox API',
    };
  } catch {
    return null;
  }
}

async function executeWithWandbox(
  compiler: string,
  code: string,
  stdin: string
): Promise<ServerExecutionPayload | null> {
  const started = Date.now();
  try {
    const response = await fetch('https://wandbox.org/api/compile.json', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        compiler,
        code,
        stdin,
        save: false,
      }),
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });

    if (!response.ok) return null;

    const data = (await response.json()) as {
      status?: string;
      program_output?: string;
      program_error?: string;
      compiler_output?: string;
      compiler_error?: string;
      program_message?: string;
      compiler_message?: string;
    };

    const exitCode = data.status !== undefined ? Number(data.status) : 0;
    const compileOutput = [data.compiler_output, data.compiler_error]
      .filter(Boolean)
      .join('\n')
      .trim();
    const stdout = data.program_output ?? '';
    const stderr = data.program_error ?? '';

    let status: ServerExecutionPayload['status'] = 'success';
    if (exitCode !== 0) {
      status = compileOutput && !stdout && !stderr ? 'compile-error' : 'runtime-error';
    }

    return {
      status,
      stdout,
      stderr,
      compileOutput,
      exitCode: Number.isNaN(exitCode) ? null : exitCode,
      durationMs: Date.now() - started,
      engine: `Wandbox (${compiler})`,
    };
  } catch {
    return null;
  }
}

function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '128kb' }));

  // Basic security headers (no X-Frame-Options so preview iframe continues working)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      app: 'CodeStudio',
      configuredProviders: {
        customJudge0: Boolean(getSafeBaseUrl(process.env.JUDGE0_API_URL)),
        customPiston: Boolean(getSafeBaseUrl(process.env.PISTON_API_URL)),
        publicFallback: true,
      },
    });
  });

  app.get('/api/runtimes', (_req: Request, res: Response) => {
    res.json({
      languages: LANGUAGES.map((l) => ({
        id: l.id,
        name: l.name,
        category: l.category,
        extension: l.extension,
        executionMode: l.executionMode,
        runtimeLabel: l.runtimeLabel,
      })),
    });
  });

  app.post('/api/execute', async (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({
        status: 'unavailable',
        stdout: '',
        stderr: '',
        compileOutput: '',
        systemMessage: 'Too many execution requests. Please wait a moment and try again.',
        exitCode: null,
        durationMs: 0,
        engine: 'CodeStudio Proxy',
      });
      return;
    }

    const body = req.body as {
      language?: unknown;
      code?: unknown;
      stdin?: unknown;
    };

    if (
      typeof body?.language !== 'string' ||
      !(body.language in LANGUAGE_MAP)
    ) {
      res.status(400).json({
        status: 'unavailable',
        stdout: '',
        stderr: '',
        compileOutput: '',
        systemMessage: 'Unsupported or missing programming language.',
        exitCode: null,
        durationMs: 0,
        engine: 'CodeStudio Proxy',
      });
      return;
    }

    if (typeof body.code !== 'string') {
      res.status(400).json({
        status: 'unavailable',
        stdout: '',
        stderr: '',
        compileOutput: '',
        systemMessage: 'Source code must be a string.',
        exitCode: null,
        durationMs: 0,
        engine: 'CodeStudio Proxy',
      });
      return;
    }

    const stdin = typeof body.stdin === 'string' ? body.stdin : '';
    if (Buffer.byteLength(body.code, 'utf8') > MAX_CODE_BYTES) {
      res.status(413).json({
        status: 'unavailable',
        stdout: '',
        stderr: '',
        compileOutput: '',
        systemMessage: 'Source code exceeds the 64 KB limit.',
        exitCode: null,
        durationMs: 0,
        engine: 'CodeStudio Proxy',
      });
      return;
    }

    if (Buffer.byteLength(stdin, 'utf8') > MAX_STDIN_BYTES) {
      res.status(413).json({
        status: 'unavailable',
        stdout: '',
        stderr: '',
        compileOutput: '',
        systemMessage: 'Standard input (stdin) exceeds the 16 KB limit.',
        exitCode: null,
        durationMs: 0,
        engine: 'CodeStudio Proxy',
      });
      return;
    }

    const languageId = body.language as ProgrammingLanguageId;
    const config = LANGUAGE_MAP[languageId];

    // 1. User-configured Judge0 instance (env-only credentials)
    const customJudge0Url = getSafeBaseUrl(process.env.JUDGE0_API_URL);
    if (customJudge0Url) {
      const result = await executeWithJudge0(
        customJudge0Url,
        config.judge0Id,
        body.code,
        stdin,
        'Judge0 API',
        process.env.JUDGE0_API_KEY,
        process.env.JUDGE0_RAPIDAPI_HOST
      );
      if (result) {
        res.json(result);
        return;
      }
    }

    // 2. User-configured Piston instance
    const customPistonUrl = getSafeBaseUrl(process.env.PISTON_API_URL);
    if (customPistonUrl && config.pistonName) {
      const result = await executeWithPiston(
        customPistonUrl,
        config.pistonName,
        body.code,
        stdin
      );
      if (result) {
        res.json(result);
        return;
      }
    }

    // 3. Public Judge0 CE fallback (skip Julia where Wandbox is primary)
    if (languageId !== 'julia') {
      const judge0Result = await executeWithJudge0(
        'https://ce.judge0.com',
        config.judge0Id,
        body.code,
        stdin,
        'Judge0 CE Sandbox'
      );
      if (judge0Result) {
        res.json(judge0Result);
        return;
      }
    }

    // 4. Public Wandbox fallback for supported compilers
    if (config.wandboxCompiler) {
      const wandboxResult = await executeWithWandbox(
        config.wandboxCompiler,
        body.code,
        stdin
      );
      if (wandboxResult) {
        res.json(wandboxResult);
        return;
      }
    }

    // Honest unavailable message — never fake execution output
    res.status(503).json({
      status: 'unavailable',
      stdout: '',
      stderr: '',
      compileOutput: '',
      systemMessage:
        `The external ${config.name} sandbox execution service is currently unavailable or rate-limited. ` +
        `Your code is safely saved locally. To enable dedicated execution for ${config.name}, configure ` +
        `JUDGE0_API_URL (and optional JUDGE0_API_KEY) or PISTON_API_URL in your server environment. ` +
        `JavaScript, TypeScript, Lua, and Python (Pyodide) run directly in your browser without a remote compiler.`,
      exitCode: null,
      durationMs: 0,
      engine: config.runtimeLabel,
    });
  });

  return app;
}

async function startServer() {
  const app = createApp();

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'Not found' });
        return;
      }
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CodeStudio server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CodeStudio server:', err);
  process.exit(1);
});
