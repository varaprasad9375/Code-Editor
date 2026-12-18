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
} from '@codemirror/language';
import {
  autocompletion,
  completionKeymap,
  closeBrackets,
  closeBracketsKeymap,
} from '@codemirror/autocomplete';
import { searchKeymap, highlightSelectionMatches } from '@codemirror/search';
import { html } from '@codemirror/lang-html';
import { css } from '@codemirror/lang-css';
import { javascript } from '@codemirror/lang-javascript';
import { tags as t } from '@lezer/highlight';
import { Check, Copy, Sparkles } from 'lucide-react';
import { EditorLanguage, ThemeMode } from '../types/editor';

interface CodeEditorPaneProps {
  language: EditorLanguage;
  value: string;
  theme: ThemeMode;
  onChange: (value: string) => void;
  onFormat: () => void;
  onFocus?: () => void;
}

const LANGUAGE_META: Record<
  EditorLanguage,
  { label: string; accentClass: string; fileLabel: string }
> = {
  html: {
    label: 'HTML',
    accentClass: 'text-blue-600 dark:text-blue-400',
    fileLabel: 'index.html',
  },
  css: {
    label: 'CSS',
    accentClass: 'text-cyan-600 dark:text-cyan-400',
    fileLabel: 'styles.css',
  },
  js: {
    label: 'JavaScript',
    accentClass: 'text-violet-600 dark:text-violet-400',
    fileLabel: 'script.js',
  },
};

function createDarkHighlight(language: EditorLanguage) {
  if (language === 'html') {
    return HighlightStyle.define([
      { tag: t.tagName, color: '#60a5fa', fontWeight: '500' },
      { tag: t.angleBracket, color: '#64748b' },
      { tag: t.attributeName, color: '#38bdf8' },
      { tag: t.attributeValue, color: '#34d399' },
      { tag: t.string, color: '#34d399' },
      { tag: t.comment, color: '#64748b', fontStyle: 'italic' },
      { tag: t.content, color: '#e2e8f0' },
      { tag: t.invalid, color: '#f87171' },
    ]);
  }
  if (language === 'css') {
    return HighlightStyle.define([
      { tag: t.className, color: '#22d3ee' },
      { tag: t.tagName, color: '#60a5fa' },
      { tag: t.propertyName, color: '#a78bfa' },
      { tag: t.variableName, color: '#38bdf8' },
      { tag: t.number, color: '#fbbf24' },
      { tag: t.unit, color: '#f472b6' },
      { tag: t.color, color: '#34d399' },
      { tag: t.string, color: '#34d399' },
      { tag: t.atom, color: '#38bdf8' },
      { tag: t.keyword, color: '#c084fc' },
      { tag: t.comment, color: '#64748b', fontStyle: 'italic' },
      { tag: t.punctuation, color: '#94a3b8' },
    ]);
  }
  return HighlightStyle.define([
    { tag: t.keyword, color: '#c084fc', fontWeight: '500' },
    { tag: [t.function(t.variableName), t.function(t.propertyName)], color: '#60a5fa' },
    { tag: t.definition(t.variableName), color: '#38bdf8' },
    { tag: t.variableName, color: '#e2e8f0' },
    { tag: t.propertyName, color: '#7dd3fc' },
    { tag: t.string, color: '#34d399' },
    { tag: t.number, color: '#fbbf24' },
    { tag: t.bool, color: '#fb923c' },
    { tag: t.null, color: '#fb923c' },
    { tag: t.operator, color: '#22d3ee' },
    { tag: t.comment, color: '#64748b', fontStyle: 'italic' },
    { tag: t.bracket, color: '#94a3b8' },
    { tag: t.invalid, color: '#f87171' },
  ]);
}

function createLightHighlight(language: EditorLanguage) {
  if (language === 'html') {
    return HighlightStyle.define([
      { tag: t.tagName, color: '#1d4ed8', fontWeight: '600' },
      { tag: t.angleBracket, color: '#64748b' },
      { tag: t.attributeName, color: '#0284c7' },
      { tag: t.attributeValue, color: '#047857' },
      { tag: t.string, color: '#047857' },
      { tag: t.comment, color: '#64748b', fontStyle: 'italic' },
      { tag: t.content, color: '#0f172a' },
      { tag: t.invalid, color: '#dc2626' },
    ]);
  }
  if (language === 'css') {
    return HighlightStyle.define([
      { tag: t.className, color: '#0e7490' },
      { tag: t.tagName, color: '#1d4ed8' },
      { tag: t.propertyName, color: '#6d28d9' },
      { tag: t.variableName, color: '#0284c7' },
      { tag: t.number, color: '#b45309' },
      { tag: t.unit, color: '#be185d' },
      { tag: t.color, color: '#047857' },
      { tag: t.string, color: '#047857' },
      { tag: t.atom, color: '#0284c7' },
      { tag: t.keyword, color: '#7c3aed' },
      { tag: t.comment, color: '#64748b', fontStyle: 'italic' },
      { tag: t.punctuation, color: '#475569' },
    ]);
  }
  return HighlightStyle.define([
    { tag: t.keyword, color: '#7c3aed', fontWeight: '600' },
    { tag: [t.function(t.variableName), t.function(t.propertyName)], color: '#1d4ed8' },
    { tag: t.definition(t.variableName), color: '#0284c7' },
    { tag: t.variableName, color: '#0f172a' },
    { tag: t.propertyName, color: '#0369a1' },
    { tag: t.string, color: '#047857' },
    { tag: t.number, color: '#b45309' },
    { tag: t.bool, color: '#c2410c' },
    { tag: t.null, color: '#c2410c' },
    { tag: t.operator, color: '#0e7490' },
    { tag: t.comment, color: '#64748b', fontStyle: 'italic' },
    { tag: t.bracket, color: '#475569' },
    { tag: t.invalid, color: '#dc2626' },
  ]);
}

function createEditorThemeExtension(theme: ThemeMode, language: EditorLanguage) {
  const isDark = theme === 'dark';

  const baseTheme = EditorView.theme(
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

  const highlightStyle = isDark
    ? createDarkHighlight(language)
    : createLightHighlight(language);

  return [baseTheme, syntaxHighlighting(highlightStyle)];
}

export function CodeEditorPane({
  language,
  value,
  theme,
  onChange,
  onFormat,
  onFocus,
}: CodeEditorPaneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const themeCompartmentRef = useRef<Compartment>(new Compartment());
  const onChangeRef = useRef(onChange);
  const onFocusRef = useRef(onFocus);
  const [copied, setCopied] = useState(false);

  onChangeRef.current = onChange;
  onFocusRef.current = onFocus;

  const lineCount = useMemo(() => {
    if (!value) return 1;
    return value.split('\n').length;
  }, [value]);

  useEffect(() => {
    if (!containerRef.current) return;

    const languageExtension =
      language === 'html'
        ? html({ autoCloseTags: true, matchClosingTags: true })
        : language === 'css'
          ? css()
          : javascript();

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
        languageExtension,
        themeCompartmentRef.current.of(
          createEditorThemeExtension(theme, language)
        ),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChangeRef.current(update.state.doc.toString());
          }
          if (update.focusChanged && update.view.hasFocus) {
            onFocusRef.current?.();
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  // Update theme cleanly without losing document state or cursor position
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: themeCompartmentRef.current.reconfigure(
        createEditorThemeExtension(theme, language)
      ),
    });
  }, [theme, language]);

  // Sync external document updates (Reset, Clear, Format)
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (value !== current) {
      view.dispatch({
        changes: {
          from: 0,
          to: current.length,
          insert: value,
        },
      });
    }
  }, [value]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard API fallback ignored if denied
    }
  };

  const meta = LANGUAGE_META[language];

  return (
    <section
      aria-label={`${meta.label} Editor`}
      className="flex flex-col min-h-0 h-full bg-white dark:bg-[#0e131d] border border-slate-200 dark:border-slate-800/90 rounded-lg overflow-hidden"
    >
      <header className="flex items-center justify-between gap-2 px-3 py-1.5 bg-slate-100/80 dark:bg-[#111827] border-b border-slate-200 dark:border-slate-800/90 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`text-xs font-semibold tracking-wide whitespace-nowrap ${meta.accentClass}`}
          >
            {meta.label}
          </span>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
            ·
          </span>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate">
            {meta.fileLabel}
          </span>
          <span className="hidden sm:inline text-slate-300 dark:text-slate-700" aria-hidden="true">
            ·
          </span>
          <span className="hidden sm:inline text-xs font-mono tabular-nums text-slate-500 dark:text-slate-500 whitespace-nowrap">
            {lineCount} {lineCount === 1 ? 'line' : 'lines'}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onFormat}
            title={`Format ${meta.label} code`}
            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-500"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Format</span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            title={`Copy ${meta.label} code`}
            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-500"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </header>

      <div
        ref={containerRef}
        className="flex-1 min-h-0 overflow-hidden"
      />
    </section>
  );
}
