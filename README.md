# CodeStudio — Online HTML, CSS & JavaScript Editor

CodeStudio is a browser-based online code editor built with React, TypeScript, Tailwind CSS, and CodeMirror 6. It lets you write and edit HTML, CSS, and JavaScript independently with instant live preview inside a sandboxed `<iframe>`.

## Features

- **Three Dedicated Editors**: Separate HTML, CSS, and JavaScript panels powered by CodeMirror 6 with syntax highlighting, line numbers, auto-indentation, bracket & tag auto-closing, and code completion.
- **Instant Live Preview**: Debounced automatic preview updates plus manual **Run** (`Ctrl/Cmd + Enter`) and **Refresh Preview** controls.
- **Sandboxed Execution & Console**: Runs preview code inside `<iframe sandbox="allow-scripts allow-modals">` without same-origin parent access, capturing runtime errors and `console` output in a collapsible console drawer.
- **Formatting & Export**: Format individual files or all three panels with `js-beautify`, copy individual or combined code, and download the project as a `.zip` (`index.html`, `styles.css`, `script.js`) or individual source files.
- **Persistence & Themes**: Automatically saves code, theme preference (Dark / Light), split divider ratio, and Auto-Run state in `localStorage`.
- **Responsive Layout**: Resizable side-by-side workspace on desktop/tablet and tab-based or vertically stacked layout on mobile.

## Project Structure

```text
├── index.html
├── package.json
├── vite.config.ts
└── src/
    ├── App.tsx
    ├── index.css
    ├── main.tsx
    ├── types/
    │   └── editor.ts
    ├── constants/
    │   └── starterCode.ts
    ├── utils/
    │   ├── downloadProject.ts
    │   ├── formatCode.ts
    │   ├── previewBuilder.ts
    │   └── storage.ts
    └── components/
        ├── CodeEditorPane.tsx
        ├── ConfirmModal.tsx
        ├── PreviewPane.tsx
        ├── StatusBar.tsx
        ├── TopNav.tsx
        └── WorkspaceToolbar.tsx
```

## Running Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
3. Build for production:
   ```bash
   npm run build
   ```
