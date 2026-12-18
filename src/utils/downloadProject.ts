import JSZip from 'jszip';
import { CodeBundle } from '../types/editor';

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
