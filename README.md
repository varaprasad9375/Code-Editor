# CodeStudio – Multi-Language Online IDE + PWA

**CodeStudio** is a responsive, installable Multi-Language Online IDE and live HTML/CSS/JavaScript studio built with React, TypeScript, Tailwind CSS, CodeMirror 6, Express, and `vite-plugin-pwa`.

## Highlights

- **Web Studio (Preserved)**: Write HTML, CSS, and JavaScript in three dedicated CodeMirror 6 editors with instant debounced live preview inside a sandboxed `<iframe>`, collapsible console drawer, Auto-Run toggle, formatting, and `.zip` / individual file export.
- **20 Programming Languages**: Searchable, categorized language selector with dedicated CodeMirror 6 syntax highlighting, starter templates, independent `localStorage` sessions, stdin input, execution history, fullscreen editor/output, and file downloads with proper extensions.
- **Honest Hybrid Execution Engine**:
  - **Local Browser Runtimes (offline-capable)**:
    - **JavaScript**: Isolated Blob Web Worker with timeout protection and `stdin` helpers (`prompt()` / `readline()` / `input()`).
    - **TypeScript**: In-browser transpilation via `sucrase` executed in the isolated Web Worker.
    - **Lua**: Real Lua 5.3 VM executed locally via `fengari-web`.
    - **Python**: Real Python 3 WebAssembly via **Pyodide** (downloaded on demand from jsDelivr CDN and cached by the Service Worker for offline use afterward).
  - **Remote Sandbox API (`POST /api/execute`)**:
    - C, C++, Java, C#, Go, Rust, Kotlin, Swift, Ruby, PHP, Dart, Scala, Perl, R, Julia, and Objective-C run through the server-side proxy (`server.ts`).
    - Supports dedicated **Judge0** (`JUDGE0_API_URL`, optional `JUDGE0_API_KEY` / `JUDGE0_RAPIDAPI_HOST`) or **Piston** (`PISTON_API_URL`) credentials configured strictly on the server via environment variables.
    - Falls back to public **Judge0 CE** / **Wandbox** sandboxes when no custom provider is configured, and shows clear, honest messages if a remote sandbox is offline or unavailable.
- **Progressive Web App (PWA)**:
  - Generates `manifest.webmanifest` and `service-worker.js` with cache versioning, outdated cache cleanup, offline fallback (`public/offline.html`), and `NetworkOnly` handling for `/api/*`.
  - Custom **Install CodeStudio** button using `beforeinstallprompt`, `appinstalled`, standalone detection, and guided instructions for Chrome, Edge, Android, and iOS.
  - Custom launch splash screen, offline status indicator, and seamless **Update Available** toast that preserves locally saved user code.

## Supported Languages & Runtimes

| Category | Language | Extension | Execution Mode | Runtime |
|---|---|---|---|---|
| General Purpose | C | `.c` | Remote API | GCC Sandbox API |
| General Purpose | C++ | `.cpp` | Remote API | G++ Sandbox API |
| General Purpose | Java | `.java` | Remote API | OpenJDK Sandbox API |
| General Purpose | Python | `.py` | Browser WASM | Pyodide (cached after first load) |
| General Purpose | C# | `.cs` | Remote API | Mono / .NET Sandbox API |
| General Purpose | Go | `.go` | Remote API | Go Sandbox API |
| General Purpose | Rust | `.rs` | Remote API | Rustc Sandbox API |
| General Purpose | Ruby | `.rb` | Remote API | Ruby Sandbox API |
| General Purpose | Kotlin | `.kt` | Remote API | Kotlin Sandbox API |
| Web Development | HTML / CSS / JS Studio | `.html/.css/.js` | Browser Local | Sandboxed `iframe` |
| Web Development | JavaScript | `.js` | Browser Local | Isolated Web Worker |
| Web Development | TypeScript | `.ts` | Browser Local | Sucrase + Web Worker |
| Web Development | PHP | `.php` | Remote API | PHP Sandbox API |
| Other Languages | Swift | `.swift` | Remote API | Swift Sandbox API |
| Other Languages | Dart | `.dart` | Remote API | Dart Sandbox API |
| Other Languages | Scala | `.scala` | Remote API | Scala Sandbox API |
| Other Languages | Perl | `.pl` | Remote API | Perl Sandbox API |
| Other Languages | R | `.R` | Remote API | R Sandbox API |
| Other Languages | Julia | `.jl` | Remote API | Julia Sandbox API |
| Other Languages | Objective-C | `.m` | Remote API | Clang Sandbox API |
| Other Languages | Lua | `.lua` | Browser Local | Fengari Lua VM |

## Project Structure

```text
├── .env.example
├── index.html
├── package.json
├── server.ts
├── vite.config.ts
├── public/
│   ├── apple-touch-icon.png
│   ├── favicon.ico
│   ├── icon.svg
│   ├── icon-192.png
│   ├── icon-512.png
│   ├── icon-512-maskable.png
│   ├── offline.html
│   └── icons/
│       ├── icon-192.png
│       ├── icon-512.png
│       └── maskable-icon-512.png
└── src/
    ├── App.tsx
    ├── index.css
    ├── main.tsx
    ├── components/
    │   ├── CodeEditorPane.tsx
    │   ├── ConfirmModal.tsx
    │   ├── LanguageSelector.tsx
    │   ├── MultiLangEditorPane.tsx
    │   ├── OutputConsole.tsx
    │   ├── PWAInstallButton.tsx
    │   ├── PreviewPane.tsx
    │   ├── SplashScreen.tsx
    │   ├── StatusBar.tsx
    │   ├── TopNav.tsx
    │   ├── UpdateToast.tsx
    │   └── WorkspaceToolbar.tsx
    ├── constants/
    │   └── starterCode.ts
    ├── execution/
    │   ├── apiRunner.ts
    │   ├── executionManager.ts
    │   ├── javascriptRunner.ts
    │   ├── luaRunner.ts
    │   ├── pythonRunner.ts
    │   └── typescriptRunner.ts
    ├── hooks/
    │   ├── useOnlineStatus.ts
    │   └── usePWAInstall.ts
    ├── languages/
    │   ├── codemirrorModes.ts
    │   ├── languageConfig.ts
    │   └── starterTemplates.ts
    ├── pwa/
    │   └── registerServiceWorker.ts
    ├── types/
    │   ├── editor.ts
    │   └── fengari-web.d.ts
    └── utils/
        ├── downloadProject.ts
        ├── formatCode.ts
        ├── previewBuilder.ts
        └── storage.ts
```

## Running Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server (Express `/api/execute` + Vite):
   ```bash
   npm run dev
   ```
3. Build for production (generates `dist/manifest.webmanifest` and `dist/service-worker.js`):
   ```bash
   npm run build
   ```
4. Run production server:
   ```bash
   NODE_ENV=production npm run start
   ```

## Optional Server-Side Execution Configuration

Add any of the following to your server environment (never exposed to browser code):

```env
JUDGE0_API_URL=
JUDGE0_API_KEY=
JUDGE0_RAPIDAPI_HOST=
PISTON_API_URL=
```

## Installing CodeStudio as a PWA

- **Android (Chrome)**: Open the deployed HTTPS URL in Chrome and tap **Install CodeStudio** in the top navigation bar (or Chrome menu → **Install app**).
- **Windows / Desktop (Chrome & Edge)**: Open the deployed HTTPS URL in a top-level browser tab and click **Install CodeStudio** in the top bar or the install icon in the address bar.
- **iPhone / iPad (Safari)**: Tap **Share** → **Add to Home Screen**.

Note: Remote compilers (C, C++, Java, Go, Rust, etc.) require an active internet connection. Web Studio, JavaScript, TypeScript, Lua, and cached Pyodide (Python) work offline.
