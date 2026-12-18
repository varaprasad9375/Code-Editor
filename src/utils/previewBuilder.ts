import { CodeBundle } from '../types/editor';

/**
 * Escapes closing script tags inside user JS so it cannot prematurely terminate
 * the enclosing <script> block in the generated srcdoc document.
 */
function escapeScriptContent(js: string): string {
  return js.replace(/<\/script>/gi, '<\\/script>');
}

export function buildPreviewSrcDoc(code: CodeBundle, runId: string): string {
  const safeJs = escapeScriptContent(code.js);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>
${code.css}
  </style>
  <script>
    (function () {
      var RUN_ID = ${JSON.stringify(runId)};
      var hasError = false;

      function serializeArg(arg) {
        if (arg === undefined) return 'undefined';
        if (arg === null) return 'null';
        if (typeof arg === 'string') return arg;
        if (typeof arg === 'number' || typeof arg === 'boolean') return String(arg);
        if (arg instanceof Error) return arg.name + ': ' + arg.message;
        try {
          return JSON.stringify(arg, null, 2);
        } catch (e) {
          return String(arg);
        }
      }

      function post(payload) {
        try {
          window.parent.postMessage(
            Object.assign({ source: 'codestudio-preview', runId: RUN_ID }, payload),
            '*'
          );
        } catch (e) {}
      }

      ['log', 'info', 'warn', 'error'].forEach(function (level) {
        var original = console[level];
        console[level] = function () {
          var args = Array.prototype.slice.call(arguments);
          var message = args.map(serializeArg).join(' ');
          if (level === 'error') {
            hasError = true;
          }
          post({ type: 'console', level: level, message: message });
          if (typeof original === 'function') {
            original.apply(console, arguments);
          }
        };
      });

      window.addEventListener('error', function (event) {
        hasError = true;
        var msg = event.message || 'Runtime error';
        if (event.error && event.error.message && msg.indexOf(event.error.message) === -1) {
          msg = event.error.message;
        }
        post({
          type: 'runtime-error',
          level: 'error',
          message: msg,
          line: event.lineno || undefined,
          column: event.colno || undefined
        });
      });

      window.addEventListener('unhandledrejection', function (event) {
        hasError = true;
        var reason = event.reason;
        var msg = reason instanceof Error ? reason.message : serializeArg(reason);
        post({
          type: 'runtime-error',
          level: 'error',
          message: 'Unhandled Promise Rejection: ' + msg
        });
      });

      window.__codestudioFinish = function () {
        post({ type: 'execution-complete', hasError: hasError });
      };
    })();
  </script>
</head>
<body>
${code.html}
  <script>
${safeJs}
  </script>
  <script>
    if (typeof window.__codestudioFinish === 'function') {
      window.__codestudioFinish();
    }
  </script>
</body>
</html>`;
}
