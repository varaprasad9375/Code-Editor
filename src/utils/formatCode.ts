import beautify from 'js-beautify';
import { CodeBundle, EditorLanguage, ProgrammingLanguageId } from '../types/editor';

const COMMON_OPTIONS = {
  indent_size: 2,
  indent_char: ' ',
  end_with_newline: false,
  preserve_newlines: true,
  max_preserve_newlines: 2,
};

export function formatSingleCode(language: EditorLanguage, value: string): string {
  if (!value.trim()) {
    return value;
  }

  try {
    switch (language) {
      case 'html':
        return beautify.html(value, {
          ...COMMON_OPTIONS,
          wrap_line_length: 100,
          indent_inner_html: true,
          unformatted: ['code', 'pre'],
        });
      case 'css':
        return beautify.css(value, {
          ...COMMON_OPTIONS,
          newline_between_rules: true,
        });
      case 'js':
        return beautify.js(value, {
          ...COMMON_OPTIONS,
          space_in_empty_paren: false,
          brace_style: 'collapse',
        });
      default:
        return value;
    }
  } catch {
    return value;
  }
}

export function formatIdeCode(language: ProgrammingLanguageId, value: string): string {
  if (!value.trim()) return value;

  if (language === 'javascript' || language === 'typescript') {
    try {
      return beautify.js(value, {
        ...COMMON_OPTIONS,
        space_in_empty_paren: false,
        brace_style: 'collapse',
      });
    } catch {
      return value;
    }
  }

  // Return unchanged for languages without a safe client-side formatter
  return value;
}

export function formatCodeBundle(bundle: CodeBundle): CodeBundle {
  return {
    html: formatSingleCode('html', bundle.html),
    css: formatSingleCode('css', bundle.css),
    js: formatSingleCode('js', bundle.js),
  };
}
