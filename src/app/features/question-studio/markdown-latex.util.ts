import hljs from 'highlight.js/lib/core';
import bash from 'highlight.js/lib/languages/bash';
import c from 'highlight.js/lib/languages/c';
import cpp from 'highlight.js/lib/languages/cpp';
import csharp from 'highlight.js/lib/languages/csharp';
import css from 'highlight.js/lib/languages/css';
import java from 'highlight.js/lib/languages/java';
import javascript from 'highlight.js/lib/languages/javascript';
import json from 'highlight.js/lib/languages/json';
import plaintext from 'highlight.js/lib/languages/plaintext';
import python from 'highlight.js/lib/languages/python';
import sql from 'highlight.js/lib/languages/sql';
import typescript from 'highlight.js/lib/languages/typescript';
import xml from 'highlight.js/lib/languages/xml';
import katex from 'katex';
import { Marked, Tokens } from 'marked';

export type CodeLanguageId =
  | 'java'
  | 'python'
  | 'typescript'
  | 'javascript'
  | 'sql'
  | 'c'
  | 'cpp'
  | 'csharp'
  | 'html'
  | 'css'
  | 'bash'
  | 'json'
  | 'plaintext';

export interface CodeLanguageOption {
  readonly id: CodeLanguageId;
  readonly label: string;
}

export const CODE_LANGUAGES: readonly CodeLanguageOption[] = [
  { id: 'java', label: 'Java' },
  { id: 'python', label: 'Python' },
  { id: 'typescript', label: 'TypeScript' },
  { id: 'javascript', label: 'JavaScript' },
  { id: 'sql', label: 'SQL' },
  { id: 'c', label: 'C' },
  { id: 'cpp', label: 'C++' },
  { id: 'csharp', label: 'C#' },
  { id: 'html', label: 'HTML / XML' },
  { id: 'css', label: 'CSS' },
  { id: 'bash', label: 'Bash / Shell' },
  { id: 'json', label: 'JSON' },
  { id: 'plaintext', label: 'Texto Simples' },
];

hljs.registerLanguage('java', java);
hljs.registerLanguage('python', python);
hljs.registerLanguage('typescript', typescript);
hljs.registerLanguage('javascript', javascript);
hljs.registerLanguage('sql', sql);
hljs.registerLanguage('c', c);
hljs.registerLanguage('cpp', cpp);
hljs.registerLanguage('csharp', csharp);
hljs.registerLanguage('html', xml);
hljs.registerLanguage('xml', xml);
hljs.registerLanguage('css', css);
hljs.registerLanguage('bash', bash);
hljs.registerLanguage('sh', bash);
hljs.registerLanguage('json', json);
hljs.registerLanguage('plaintext', plaintext);

const LANGUAGE_ALIASES: Record<string, CodeLanguageId> = {
  java: 'java',
  py: 'python',
  python: 'python',
  ts: 'typescript',
  typescript: 'typescript',
  js: 'javascript',
  javascript: 'javascript',
  sql: 'sql',
  c: 'c',
  cpp: 'cpp',
  'c++': 'cpp',
  cs: 'csharp',
  csharp: 'csharp',
  'c#': 'csharp',
  html: 'html',
  xml: 'html',
  css: 'css',
  sh: 'bash',
  shell: 'bash',
  bash: 'bash',
  json: 'json',
  text: 'plaintext',
  txt: 'plaintext',
  plaintext: 'plaintext',
};

export function normalizeCodeLanguage(raw?: string | null): CodeLanguageId {
  if (!raw) {
    return 'plaintext';
  }
  const key = raw.trim().toLowerCase().split(/\s+/)[0] ?? '';
  return LANGUAGE_ALIASES[key] ?? 'plaintext';
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const markedInstance = new Marked({
  breaks: true,
  gfm: true,
  renderer: {
    code({ text, lang }: Tokens.Code): string {
      const normalized = normalizeCodeLanguage(lang);
      const displayLabel =
        CODE_LANGUAGES.find((item) => item.id === normalized)?.label ?? normalized.toUpperCase();

      let highlighted = escapeHtml(text);
      if (normalized !== 'plaintext' && hljs.getLanguage(normalized)) {
        try {
          highlighted = hljs.highlight(text, { language: normalized, ignoreIllegals: true }).value;
        } catch {
          highlighted = escapeHtml(text);
        }
      }

      return [
        '<div class="code-block-card">',
        `  <div class="code-block-header"><span class="code-block-lang">${escapeHtml(displayLabel)}</span></div>`,
        `  <pre class="code-block-pre"><code class="hljs language-${normalized}">${highlighted}</code></pre>`,
        '</div>',
      ].join('\n');
    },
  },
});

interface MathSegment {
  readonly formula: string;
  readonly displayMode: boolean;
}

function renderLatexSegment(formula: string, displayMode: boolean): string {
  try {
    return katex.renderToString(formula.trim(), {
      displayMode,
      throwOnError: true,
      strict: 'ignore',
    });
  } catch {
    return `<code class="katex-inline-error">${displayMode ? '$$' : '$'}${escapeHtml(formula)}${displayMode ? '$$' : '$'}</code>`;
  }
}

function maskCodeRegions(source: string): {
  readonly masked: string;
  readonly restored: (text: string) => string;
} {
  const codeTokens: string[] = [];
  const mask = (match: string): string => {
    const idx = codeTokens.push(match) - 1;
    return `@@CODE_REGION_${idx}@@`;
  };

  // Mask fenced code blocks first, then inline code spans
  let masked = source.replace(/```[^\n]*\n[\s\S]*?```/g, mask);
  masked = masked.replace(/`[^`\n]+`/g, mask);

  return {
    masked,
    restored: (text: string) =>
      text.replace(/@@CODE_REGION_(\d+)@@/g, (_m, idx: string) => codeTokens[Number(idx)] ?? ''),
  };
}

export interface RenderAttachmentRef {
  readonly id: string;
  readonly name: string;
  readonly caption?: string;
  readonly previewUrl: string;
  readonly remoteUrl?: string;
}

export function renderMarkdownWithKatex(
  source: string,
  attachments: readonly RenderAttachmentRef[] = [],
): string {
  if (!source.trim()) {
    return '<p class="text-muted">Nenhum conteúdo informado para pré-visualização.</p>';
  }

  const { masked, restored } = maskCodeRegions(source);

  const mathPlaceholders: string[] = [];
  const createMathToken = (rendered: string): string => {
    const index = mathPlaceholders.push(rendered) - 1;
    return `@@KATEX_PLACEHOLDER_${index}@@`;
  };

  let processed = masked.replace(/\$\$([\s\S]+?)\$\$/g, (_match, formula: string) =>
    createMathToken(renderLatexSegment(formula, true)),
  );

  processed = processed.replace(
    /(?<!\$)\$(?!\$)([^$\n]+?)(?<!\$)\$(?!\$)/g,
    (_match, formula: string) => createMathToken(renderLatexSegment(formula, false)),
  );

  // Resolve inline attachment figure references: ![Legenda](attachment:<id>)
  const attachmentById = new Map(attachments.map((att) => [att.id, att]));
  processed = processed.replace(
    /!\[([^\]]*)\]\(attachment:([^)\s]+)\)/g,
    (_match, altText: string, attId: string) => {
      const att = attachmentById.get(attId);
      if (!att) {
        return `<span class="stem-figure-missing">[Anexo não encontrado: ${escapeHtml(attId)}]</span>`;
      }
      const src = att.previewUrl || att.remoteUrl || '';
      const caption = (altText || att.caption || '').trim();
      const alt = caption || att.name;
      const figCaptionHtml = caption
        ? `<figcaption class="stem-figcaption">${escapeHtml(caption)}</figcaption>`
        : '';
      return createMathToken(
        `<figure class="stem-figure"><img class="stem-figure-img" src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" loading="lazy" />${figCaptionHtml}</figure>`,
      );
    },
  );

  const withCodeBack = restored(processed);
  const html = markedInstance.parse(withCodeBack, { async: false });

  return html.replace(/@@KATEX_PLACEHOLDER_(\d+)@@/g, (_match, idx: string) => {
    const replacement = mathPlaceholders[Number(idx)];
    return replacement ?? '';
  });
}

export function extractKatexSegments(source: string): {
  readonly segments: readonly MathSegment[];
  readonly delimiterErrors: readonly string[];
} {
  const segments: MathSegment[] = [];
  const delimiterErrors: string[] = [];

  // Strip fenced and inline code so $ inside code blocks doesn't cause false LaTeX errors
  const { masked } = maskCodeRegions(source);

  const displayMatches = masked.match(/\$\$/g);
  if (displayMatches && displayMatches.length % 2 !== 0) {
    delimiterErrors.push('Delimitador de bloco LaTeX ($$) sem fechamento.');
  }

  let stripped = masked.replace(/\$\$([\s\S]+?)\$\$/g, (_match, formula: string) => {
    segments.push({ formula, displayMode: true });
    return ' ';
  });

  stripped = stripped.replace(/\$\$/g, ' ');

  const inlineMatches = stripped.match(/(?<!\\)\$/g);
  if (inlineMatches && inlineMatches.length % 2 !== 0) {
    delimiterErrors.push('Delimitador inline LaTeX ($) sem fechamento.');
  }

  stripped.replace(/(?<!\\)\$([^$\n]+?)(?<!\\)\$/g, (_match, formula: string) => {
    segments.push({ formula, displayMode: false });
    return ' ';
  });

  return { segments, delimiterErrors };
}

export function validateKatexTexts(texts: readonly string[]): readonly string[] {
  const errors: string[] = [];

  for (const text of texts) {
    if (!text.trim()) {
      continue;
    }

    const { segments, delimiterErrors } = extractKatexSegments(text);
    for (const err of delimiterErrors) {
      if (!errors.includes(err)) {
        errors.push(err);
      }
    }

    for (const seg of segments) {
      try {
        katex.renderToString(seg.formula.trim(), {
          displayMode: seg.displayMode,
          throwOnError: true,
          strict: 'ignore',
        });
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message.replace(/^KaTeX parse error:\s*/i, '')
            : 'Erro de sintaxe LaTeX';
        if (!errors.includes(message)) {
          errors.push(message);
        }
      }
    }
  }

  return errors;
}

export function computeDeterministicHash(input: string): string {
  const seeds = [
    0x811c9dc5, 0x9e3779b9, 0x85ebca6b, 0xc2b2ae35, 0x27d4eb2f, 0x165667b1, 0xd3a2646c, 0xfd7046c5,
  ];
  const lanes = [...seeds];

  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);
    for (let l = 0; l < lanes.length; l++) {
      lanes[l] = Math.imul(lanes[l] ^ (code + l * 31), 0x01000193) >>> 0;
    }
  }

  return lanes.map((n) => n.toString(16).padStart(8, '0')).join('');
}
