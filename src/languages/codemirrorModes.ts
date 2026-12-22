import { Extension } from '@codemirror/state';
import { StreamLanguage } from '@codemirror/language';
import { cpp } from '@codemirror/lang-cpp';
import { java } from '@codemirror/lang-java';
import { python } from '@codemirror/lang-python';
import { javascript } from '@codemirror/lang-javascript';
import { go } from '@codemirror/lang-go';
import { rust } from '@codemirror/lang-rust';
import { php } from '@codemirror/lang-php';
import {
  csharp,
  dart,
  kotlin,
  objectiveC,
  scala,
} from '@codemirror/legacy-modes/mode/clike';
import { swift } from '@codemirror/legacy-modes/mode/swift';
import { ruby } from '@codemirror/legacy-modes/mode/ruby';
import { perl } from '@codemirror/legacy-modes/mode/perl';
import { r } from '@codemirror/legacy-modes/mode/r';
import { julia } from '@codemirror/legacy-modes/mode/julia';
import { lua } from '@codemirror/legacy-modes/mode/lua';
import { ProgrammingLanguageId } from '../types/editor';

export function getCodeMirrorExtension(language: ProgrammingLanguageId): Extension {
  switch (language) {
    case 'c':
    case 'cpp':
      return cpp();
    case 'java':
      return java();
    case 'python':
      return python();
    case 'csharp':
      return StreamLanguage.define(csharp);
    case 'javascript':
      return javascript();
    case 'typescript':
      return javascript({ typescript: true });
    case 'go':
      return go();
    case 'rust':
      return rust();
    case 'kotlin':
      return StreamLanguage.define(kotlin);
    case 'swift':
      return StreamLanguage.define(swift);
    case 'ruby':
      return StreamLanguage.define(ruby);
    case 'php':
      return php();
    case 'dart':
      return StreamLanguage.define(dart);
    case 'scala':
      return StreamLanguage.define(scala);
    case 'perl':
      return StreamLanguage.define(perl);
    case 'r':
      return StreamLanguage.define(r);
    case 'julia':
      return StreamLanguage.define(julia);
    case 'objc':
      return StreamLanguage.define(objectiveC);
    case 'lua':
      return StreamLanguage.define(lua);
    default:
      return javascript();
  }
}
