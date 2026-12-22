import { useEffect, useMemo, useRef, useState } from 'react';
import { EditorState, Compartment } from '@codemirror/state';
import {
  EditorView,
  keymap,
  lineNumbers,
  highlightActiveLineGutter,
  highlightSpecialChars,
  drawSelection,
  dropCursor,
  rectangularSelection,
  crosshairCursor,
  highlightActiveLine,
} from '@codemirror/view';
import {
  defaultKeymap,
  history,
  historyKeymap,
  indentWithTab,
} from '@codemirror/commands';
import {
  indentOnInput,
  syntaxHighlighting,
  bracketMatching,
  foldGutter,
  foldKeymap,
  HighlightStyle,
  indentUnit,
} from '@codemirror/language';
import {
  autocompletion,
  completionKeymap,
  closeBrackets,
  closeBracketsKeymap,
} from '@codemirror/autocomplete';
import { searchKeymap, highlightSelectionMatches } from '@codemirror/search';
import { tags as t } from '@lezer/highlight';
import {
  Check,
  Copy,
  Download,
  Maximize2,
  Minimize2,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { getCodeMirrorExtension } from '../languages/codemirrorModes';
import { getLanguageConfig } from '../languages/languageConfig';
import { ProgrammingLanguageId, ThemeMode } from '../types/editor';

interface MultiLangEditorPaneProps {
  language: ProgrammingLanguageId;
  value: string;
  theme: ThemeMode;
  isFullscreen: boolean;
  onChange: (value: string) => void;
  onFormat: () => void;
  onResetTemplate: () => void;
  onDownload: () => void;
  onToggleFullscreen: () => void;
}

const DARK_HIGHLIGHT = HighlightStyle.define([
  { tag: [t.keyword, t.modifier, t.controlKeyword], color: '#c084fc', fontWeight: '500' },
  { tag: [t.function(t.variableName), t.function(t.propertyName)], color: '#60a5fa' },
  { tag: [t.className, t.typeName, t.namespace], color: '#22d3ee' },
  { tag: t.definition(t.variableName), color: '#38bdf8' },
  { tag: t.variableName, color: '#e2e8f0' },
  { tag: t.propertyName, color: '#7dd3fc' },
  { tag: [t.string, t.special(t.string)], color: '#34d399' },
  { tag: [t.number, t.integer, t.float], color: '#fbbf24' },
  { tag: [t.bool, t.null, t.atom], color: '#fb923c' },
  { tag: [t.operator, t.punctuation], color: '#94a3b8' },
  { tag: [t.meta, t.macroName], color: '#f472b6' },
  { tag: t.comment, color: '#64748b', fontStyle: 'italic' },
  { tag: t.invalid, color: '#f87171' },
]);

const LIGHT_HIGHLIGHT = HighlightStyle.define([
  { tag: [t.keyword, t.modifier, t.controlKeyword], color: '#7c3aed', fontWeight: '600' },
  { tag: [t.function(t.variableName), t.function(t.propertyName)], color: '#1d4ed8' },
  { tag: [t.className, t.typeName, t.namespace], color: '#0e7490' },
  { tag: t.definition(t.variableName), color: '#0284c7' },
  { tag: t.variableName, color: '#0f172a' },
  { tag: t.propertyName, color: '#0369a1' },
  { tag: [t.string, t.special(t.string)], color: '#047857' },
  { tag: [t.number, t.integer, t.float], color: '#b45309' },
  { tag: [t.bool, t.null, t.atom], color: '#c2410c' },
  { tag: [t.operator, t.punctuation], color: '#475569' },
  { tag: [t.meta, t.macroName], color: '#be185d' },
  { tag: t.comment, color: '#64748b', fontStyle: 'italic' },
  { tag: t.invalid, color: '#dc2626' },
]);

function createThemeExt(theme: ThemeMode) {
  const isDark = theme === 'dark';

  const base = EditorView.theme(
    {
      '&': {
        backgroundColor: isDark ? '#0e131d' : '#ffffff',
        color: isDark ? '#e2e8f0' : '#0f172a',
        height: '100%',
      },
      '.cm-content': {
        caretColor: isDark ? '#38bdf8' : '#2563eb',
        padding: '10px 0',
      },
      '.cm-cursor, .cm-dropCursor': {
        borderLeftColor: isDark ? '#38bdf8' : '#2563eb',
        borderLeftWidth: '2px',
      },
      '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection':
        {
          backgroundColor: isDark
            ? 'rgba(59, 130, 246, 0.25)'
            : 'rgba(59, 130, 246, 0.16)',
        },
      '.cm-gutters': {
        backgroundColor: isDark ? '#0b0f17' : '#f8fafc',
        color: isDark ? '#475569' : '#94a3b8',
        borderRight: isDark ? '1px solid #1e293b' : '1px solid #e2e8f0',
        paddingRight: '4px',
      },
      '.cm-activeLineGutter': {
        backgroundColor: isDark
          ? 'rgba(30, 41, 59, 0.65)'
          : 'rgba(226, 232, 240, 0.65)',
        color: isDark ? '#cbd5e1' : '#334155',
      },
      '.cm-activeLine': {
        backgroundColor: isDark
          ? 'rgba(30, 41, 59, 0.35)'
          : 'rgba(241, 245, 249, 0.8)',
      },
      '.cm-matchingBracket': {
        backgroundColor: isDark
          ? 'rgba(56, 189, 248, 0.18)'
          : 'rgba(37, 99, 235, 0.14)',
        outline: isDark
          ? '1px solid rgba(56, 189, 248, 0.45)'
          : '1px solid rgba(37, 99, 235, 0.4)',
      },
      '.cm-panels': {
        backgroundColor: isDark ? '#111827' : '#f1f5f9',
        color: isDark ? '#e2e8f0' : '#0f172a',
        borderBottom: isDark ? '1px solid #1e293b' : '1px solid #cbd5e1',
      },
      '.cm-textfield': {
        backgroundColor: isDark ? '#0b0f17' : '#ffffff',
        color: isDark ? '#e2e8f0' : '#0f172a',
        border: isDark ? '1px solid #334155' : '1px solid #cbd5e1',
        borderRadius: '4px',
      },
      '.cm-tooltip': {
        backgroundColor: isDark ? '#111827' : '#ffffff',
        border: isDark ? '1px solid #1e293b' : '1px solid #cbd5e1',
        borderRadius: '8px',
        boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.25)',
      },
      '.cm-tooltip-autocomplete > ul > li[aria-selected]': {
        backgroundColor: isDark ? '#1d4ed8' : '#2563eb',
        color: '#ffffff',
      },
    },
    { dark: isDark }
  );

  return [base, syntaxHighlighting(isDark ? DARK_HIGHLIGHT : LIGHT_HIGHLIGHT)];
}

export function MultiLangEditorPane({
  language,
  value,
  theme,
  isFullscreen,
  onChange,
  onFormat,
  onResetTemplate,
  onDownload,
  onToggleFullscreen,
}: MultiLangEditorPaneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const themeCompartmentRef = useRef<Compartment>(new Compartment());
  const onChangeRef = useRef(onChange);
  const [copied, setCopied] = useState(false);

  onChangeRef.current = onChange;

  const config = getLanguageConfig(language);

  const lineCount = useMemo(() => {
    if (!value) return 1;
    return value.split('\n').length;
  }, [value]);

  const tabSpaces =
    language === 'python' || language === 'java' || language === 'c' || language === 'cpp' || language === 'csharp'
      ? '    '
      : '  ';

  useEffect(() => {
    if (!containerRef.current) return;

    const state = EditorState.create({
      doc: value,
      extensions: [
        lineNumbers(),
        highlightActiveLineGutter(),
        highlightSpecialChars(),
        history(),
        foldGutter(),
        drawSelection(),
        dropCursor(),
        EditorState.allowMultipleSelections.of(true),
        indentOnInput(),
        indentUnit.of(tabSpaces),
        bracketMatching(),
        closeBrackets(),
        autocompletion(),
        rectangularSelection(),
        crosshairCursor(),
        highlightActiveLine(),
        highlightSelectionMatches(),
        keymap.of([
          indentWithTab,
          ...closeBracketsKeymap,
          ...defaultKeymap,
          ...searchKeymap,
          ...historyKeymap,
          ...foldKeymap,
          ...completionKeymap,
        ]),
        getCodeMirrorExtension(language),
        themeCompartmentRef.current.of(createThemeExt(theme)),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChangeRef.current(update.state.doc.toString());
          }
        }),
      ],
    });

    const view = new EditorView({
      state,
      parent: containerRef.current,
    });

    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // Recreate editor state cleanly when language changes to preserve undo history per language session
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: themeCompartmentRef.current.reconfigure(createThemeExt(theme)),
    });
  }, [theme]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (value !== current) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: value },
      });
    }
  }, [value]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <section
      aria-label={`${config.name} Code Editor`}
      className="flex flex-col min-h-0 h-full bg-white dark:bg-[#0e131d] border border-slate-200 dark:border-slate-800/90 rounded-lg overflow-hidden"
    >
      <header className="flex items-center justify-between gap-2 px-3 py-1.5 bg-slate-100/80 dark:bg-[#111827] border-b border-slate-200 dark:border-slate-800/90 shrink-0 overflow-x-auto">
        <div className="flex items-center gap-2 min-w-0 shrink-0">
          <span
            className="inline-flex items-center justify-center min-w-[24px] h-5 px-1 rounded text-[10px] font-bold font-mono text-slate-950 shrink-0"
            style={{ backgroundColor: config.badgeColor }}
            aria-hidden="true"
          >
            {config.shortLabel}
          </span>
          <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 whitespace-nowrap">
            {config.filename}
          </span>
          <span className="hidden sm:inline text-slate-300 dark:text-slate-700" aria-hidden="true">
            ·
          </span>
          <span className="hidden sm:inline text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
            {lineCount} {lineCount === 1 ? 'line' : 'lines'}
          </span>
          <span className="hidden lg:inline text-slate-300 dark:text-slate-700" aria-hidden="true">
            ·
          </span>
          <span className="hidden lg:inline text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
            {config.runtimeLabel}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {config.supportsFormatting && (
            <button
              type="button"
              onClick={onFormat}
              title={`Format ${config.name}`}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Format</span>
            </button>
          )}

          <button
            type="button"
            onClick={onResetTemplate}
            title={`Restore ${config.name} starter template`}
            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Template</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            title={`Copy ${config.name} code`}
            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                <span className="hidden sm:inline text-emerald-600 dark:text-emerald-400">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Copy</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onDownload}
            title={`Download ${config.filename}`}
            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onToggleFullscreen}
            title={isFullscreen ? 'Exit fullscreen editor' : 'Fullscreen editor'}
            aria-label={isFullscreen ? 'Exit fullscreen editor' : 'Fullscreen editor'}
            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      <div ref={containerRef} className="flex-1 min-h-0 overflow-hidden" />
    </section>
  );
}
