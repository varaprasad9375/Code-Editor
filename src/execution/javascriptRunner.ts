import { ExecutionResult } from '../types/editor';

const DEFAULT_TIMEOUT_MS = 5000;

function createWorkerSource(): string {
  return `
    "use strict";
    function formatArg(val) {
      if (val === undefined) return "undefined";
      if (val === null) return "null";
      if (typeof val === "string") return val;
      if (typeof val === "number" || typeof val === "boolean" || typeof val === "bigint") {
        return String(val);
      }
      if (val instanceof Error) {
        return val.name + ": " + val.message;
      }
      try {
        return JSON.stringify(val, null, 2);
      } catch (e) {
        return String(val);
      }
    }

    self.onmessage = function (event) {
      var payload = event.data || {};
      var code = String(payload.code || "");
      var stdinText = String(payload.stdin || "");
      var stdinLines = stdinText.length ? stdinText.replace(/\\r\\n/g, "\\n").split("\\n") : [];
      var stdinIndex = 0;

      var stdoutLines = [];
      var stderrLines = [];

      function pushOut(args) {
        stdoutLines.push(args.map(formatArg).join(" "));
      }
      function pushErr(args) {
        stderrLines.push(args.map(formatArg).join(" "));
      }

      self.console = {
        log: function () { pushOut(Array.prototype.slice.call(arguments)); },
        info: function () { pushOut(Array.prototype.slice.call(arguments)); },
        debug: function () { pushOut(Array.prototype.slice.call(arguments)); },
        warn: function () { pushErr(["[warn]"].concat(Array.prototype.slice.call(arguments))); },
        error: function () { pushErr(Array.prototype.slice.call(arguments)); },
        clear: function () { stdoutLines.length = 0; },
      };

      // Stdin helpers for console-style programs
      self.prompt = function () {
        if (stdinIndex >= stdinLines.length) return "";
        return stdinLines[stdinIndex++];
      };
      self.readline = self.prompt;
      self.input = self.prompt;

      // Prevent arbitrary background network calls inside user snippet worker
      self.fetch = function () {
        throw new Error("Network access (fetch) is disabled inside the local sandbox.");
      };
      self.XMLHttpRequest = function () {
        throw new Error("Network access (XMLHttpRequest) is disabled inside the local sandbox.");
      };
      self.importScripts = function () {
        throw new Error("importScripts is disabled inside the local sandbox.");
      };

      var exitCode = 0;
      var status = "success";

      try {
        var AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
        var fn = new AsyncFunction(code);
        Promise.resolve(fn()).then(
          function () {
            self.postMessage({
              status: stderrLines.length > 0 && stdoutLines.length === 0 ? "runtime-error" : "success",
              stdout: stdoutLines.join("\\n"),
              stderr: stderrLines.join("\\n"),
              exitCode: exitCode,
            });
          },
          function (err) {
            var msg = err instanceof Error ? (err.stack || err.message) : String(err);
            stderrLines.push(msg);
            self.postMessage({
              status: "runtime-error",
              stdout: stdoutLines.join("\\n"),
              stderr: stderrLines.join("\\n"),
              exitCode: 1,
            });
          }
        );
      } catch (err) {
        status = "runtime-error";
        exitCode = 1;
        var message = err instanceof Error ? (err.name + ": " + err.message) : String(err);
        stderrLines.push(message);
        self.postMessage({
          status: status,
          stdout: stdoutLines.join("\\n"),
          stderr: stderrLines.join("\\n"),
          exitCode: exitCode,
        });
      }
    };
  `;
}

export async function runJavaScriptInBrowser(
  code: string,
  stdin: string,
  timeoutMs: number = DEFAULT_TIMEOUT_MS,
  engineLabel = 'Browser Web Worker (JS)'
): Promise<ExecutionResult> {
  const start = performance.now();

  if (typeof Worker === 'undefined') {
    return {
      status: 'unavailable',
      stdout: '',
      stderr: 'Web Workers are not supported in this browser.',
      compileOutput: '',
      exitCode: null,
      durationMs: Math.round(performance.now() - start),
      engine: engineLabel,
      offlineCapable: true,
    };
  }

  const blob = new Blob([createWorkerSource()], { type: 'application/javascript' });
  const workerUrl = URL.createObjectURL(blob);
  const worker = new Worker(workerUrl);

  return new Promise<ExecutionResult>((resolve) => {
    let settled = false;

    const finish = (result: ExecutionResult) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(workerUrl);
      resolve(result);
    };

    const timer = window.setTimeout(() => {
      finish({
        status: 'timeout',
        stdout: '',
        stderr: `Execution timed out after ${timeoutMs}ms (possible infinite loop).`,
        compileOutput: '',
        exitCode: null,
        durationMs: Math.round(performance.now() - start),
        engine: engineLabel,
        offlineCapable: true,
      });
    }, timeoutMs);

    worker.onmessage = (event) => {
      const data = event.data as {
        status: 'success' | 'runtime-error';
        stdout: string;
        stderr: string;
        exitCode: number;
      };
      finish({
        status: data.status,
        stdout: data.stdout ?? '',
        stderr: data.stderr ?? '',
        compileOutput: '',
        exitCode: data.exitCode ?? 0,
        durationMs: Math.round(performance.now() - start),
        engine: engineLabel,
        offlineCapable: true,
      });
    };

    worker.onerror = (event) => {
      finish({
        status: 'runtime-error',
        stdout: '',
        stderr: event.message || 'JavaScript execution error inside worker.',
        compileOutput: '',
        exitCode: 1,
        durationMs: Math.round(performance.now() - start),
        engine: engineLabel,
        offlineCapable: true,
      });
    };

    worker.postMessage({ code, stdin });
  });
}
