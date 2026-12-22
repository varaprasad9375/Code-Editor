# CodeStudio – Multi-Language Online IDE + PWA

**CodeStudio** is a 100% client-side Multi-Language Online IDE and live HTML/CSS/JavaScript studio built with React, TypeScript, Tailwind CSS, CodeMirror 6, and `vite-plugin-pwa`.

**Zero API keys required.** CodeStudio uses no external code execution APIs, no RapidAPI/Judge0/Piston/JDoodle services, no Gemini/OpenAI keys, and no backend proxy server.

## Highlights

- **Web Studio (Preserved)**: Three dedicated CodeMirror 6 panels for HTML, CSS, and JavaScript with instant debounced live preview inside a sandboxed `<iframe>`, collapsible console drawer, Auto-Run toggle, formatting, and `.zip` / individual file export.
- **20 Languages in the Selector**: Searchable, categorized selector with CodeMirror 6 syntax highlighting, starter templates, independent `localStorage` sessions, execution history, fullscreen editor/output, and file downloads with proper extensions.
- **Pure Browser-Based Execution Architecture (`src/execution/`)**:
  - **Browser Runtime** (bundled, instant, offline-ready): **JavaScript** (isolated Web Worker), **TypeScript** (`sucrase` transpiler + Web Worker), and **Lua** (`fengari-web` Lua 5.3 VM).
  - **WebAssembly Runtime** (loaded dynamically on demand & cached by Service Worker): **Python** (Pyodide v0.27.5) and **R** (WebR v0.5.0).
  - **Experimental Runtime** (loaded dynamically on demand & cached by Service Worker): **Ruby** (`ruby.wasm` 3.3) and **PHP** (`php-wasm`).
  - **Editing Only**: Languages without a practical zero-API browser compiler display *"Browser execution is not currently supported for this language."* along with local compiler commands and a one-click Download button. No fake execution output is ever shown.
- **Progressive Web App (PWA)**: Generates `manifest.webmanifest`, `service-worker.js` with cache versioning and outdated cache cleanup, branded `public/offline.html`, **Install CodeStudio** prompt, offline status indicator, and seamless **Update Available** notification.

## Supported Languages & Honest Runtime Matrix

| Category | Language | Extension | Tier | Runtime / Notes |
|---|---|---|---|---|
| General Purpose | C | `.c` | Editing Only | Local: `gcc main.c -o main && ./main` |
| General Purpose | C++ | `.cpp` | Editing Only | Local: `g++ -std=c++20 main.cpp -o main && ./main` |
| General Purpose | Java | `.java` | Editing Only | Local: `javac Main.java && java Main` |
| General Purpose | Python | `.py` | WebAssembly Runtime | Pyodide v0.27.5 (loaded on demand) |
| General Purpose | C# | `.cs` | Editing Only | Local: `dotnet run` |
| General Purpose | Go | `.go` | Editing Only | Local: `go run main.go` |
| General Purpose | Rust | `.rs` | Editing Only | Local: `rustc main.rs && ./main` |
| General Purpose | Ruby | `.rb` | Experimental Runtime | `ruby.wasm` 3.3 (loaded on demand) |
| General Purpose | Kotlin | `.kt` | Editing Only | Local: `kotlinc Main.kt -include-runtime -d Main.jar && java -jar Main.jar` |
| Web Development | HTML / CSS / JS Studio | `.html/.css/.js` | Browser Runtime | Sandboxed `<iframe>` live preview (offline-ready) |
| Web Development | JavaScript | `.js` | Browser Runtime | Isolated Web Worker (offline-ready) |
| Web Development | TypeScript | `.ts` | Browser Runtime | Sucrase + Web Worker (offline-ready) |
| Web Development | PHP | `.php` | Experimental Runtime | `php-wasm` (loaded on demand) |
| Other Languages | Swift | `.swift` | Editing Only | Local: `swift main.swift` |
| Other Languages | Dart | `.dart` | Editing Only | Local: `dart run main.dart` |
| Other Languages | Scala | `.scala` | Editing Only | Local: `scala-cli run Main.scala` |
| Other Languages | Perl | `.pl` | Editing Only | Local: `perl main.pl` |
| Other Languages | R | `.R` | WebAssembly Runtime | WebR v0.5.0 (loaded on demand) |
| Other Languages | Julia | `.jl` | Editing Only | Local: `julia main.jl` |
| Other Languages | Objective-C | `.m` | Editing Only | Local: `clang -framework Foundation main.m -o main && ./main` |
| Other Languages | Lua | `.lua` | Browser Runtime | Fengari Lua 5.3 VM (offline-ready) |

## Project Structure

```text
├── .env.example          # Confirms zero API keys required
├── index.html
├── package.json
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
    │   ├── executionManager.ts
    │   ├── executionRegistry.ts
    │   ├── javascriptRunner.ts
    │   ├── luaRunner.ts
    │   ├── pythonRunner.ts
    │   ├── rRunner.ts
    │   ├── typescriptRunner.ts
    │   └── wasmRunner.ts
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

```bash
npm install
npm run dev      # Starts Vite dev server on http://localhost:3000
npm run build    # Builds static dist/ with manifest.webmanifest and service-worker.js
npm run preview  # Serves production dist/ locally
```

## Installing CodeStudio as a PWA

- **Android (Chrome)**: Open the deployed HTTPS URL in Chrome and tap **Install CodeStudio** (or Chrome menu → **Install app**).
- **Windows / Desktop (Chrome & Edge)**: Open the deployed HTTPS URL in a top-level browser tab and click **Install CodeStudio** or the install icon in the address bar.
- **iPhone / iPad (Safari)**: Tap **Share** → **Add to Home Screen**.

## Offline Support

- **Immediately offline-ready** once the app shell is cached: all 20 editors (editing & syntax highlighting), `localStorage` persistence, file downloads, **HTML/CSS/JS Web Studio**, **JavaScript**, **TypeScript**, and **Lua**.
- **Offline after first online load**: **Python (Pyodide)**, **R (WebR)**, **Ruby (`ruby.wasm`)**, and **PHP (`php-wasm`)** are fetched dynamically from CDN when first executed and cached by the service worker for subsequent offline runs.
