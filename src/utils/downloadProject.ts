import JSZip from 'jszip';
import { CodeBundle, ProgrammingLanguageId } from '../types/editor';
import { getLanguageConfig } from '../languages/languageConfig';

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildStandaloneHtmlFile(code: CodeBundle): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>CodeStudio Project</title>
  <link rel="stylesheet" href="./styles.css" />
</head>
<body>
${code.html
  .split('\n')
  .map((line) => `  ${line}`)
  .join('\n')}
  <script src="./script.js"></script>
</body>
</html>
`;
}

export function downloadIndividualFile(
  filename: 'index.html' | 'styles.css' | 'script.js',
  code: CodeBundle
): void {
  let content = '';
  let mimeType = 'text/plain;charset=utf-8';

  if (filename === 'index.html') {
    content = buildStandaloneHtmlFile(code);
    mimeType = 'text/html;charset=utf-8';
  } else if (filename === 'styles.css') {
    content = code.css;
    mimeType = 'text/css;charset=utf-8';
  } else {
    content = code.js;
    mimeType = 'text/javascript;charset=utf-8';
  }

  triggerDownload(new Blob([content], { type: mimeType }), filename);
}

export async function downloadProjectBundle(code: CodeBundle): Promise<void> {
  const zip = new JSZip();
  zip.file('index.html', buildStandaloneHtmlFile(code));
  zip.file('styles.css', code.css);
  zip.file('script.js', code.js);

  const blob = await zip.generateAsync({ type: 'blob' });
  triggerDownload(blob, 'codestudio-project.zip');
}

export function downloadLanguageFile(
  language: ProgrammingLanguageId,
  sourceCode: string
): void {
  const config = getLanguageConfig(language);
  const blob = new Blob([sourceCode], { type: 'text/plain;charset=utf-8' });
  triggerDownload(blob, config.filename);
}

export async function downloadAllLanguageSessions(
  sessions: Record<ProgrammingLanguageId, string>,
  webCode: CodeBundle
): Promise<void> {
  const zip = new JSZip();
  const webFolder = zip.folder('web-studio');
  if (webFolder) {
    webFolder.file('index.html', buildStandaloneHtmlFile(webCode));
    webFolder.file('styles.css', webCode.css);
    webFolder.file('script.js', webCode.js);
  }
  const ideFolder = zip.folder('ide-sessions');
  if (ideFolder) {
    for (const key of Object.keys(sessions) as ProgrammingLanguageId[]) {
      const cfg = getLanguageConfig(key);
      if (sessions[key]?.trim()) {
        ideFolder.file(cfg.filename, sessions[key]);
      }
    }
  }
  const blob = await zip.generateAsync({ type: 'blob' });
  triggerDownload(blob, 'codestudio-workspace.zip');
}
