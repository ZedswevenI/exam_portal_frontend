import React from 'react';
import katex from 'katex';

interface MathTextProps {
  text: string;
  className?: string;
}

const MATH_TOKEN_REGEX =
  /(\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)|\\begin\{(?:equation|align|aligned|gather|multline|cases|matrix|pmatrix|bmatrix|vmatrix)\*?\}[\s\S]*?\\end\{(?:equation|align|aligned|gather|multline|cases|matrix|pmatrix|bmatrix|vmatrix)\*?\}|\$(?:\\.|[^$\\])+\$)/g;

function sanitizeHtmlSegment(html: string): string {
  // Convert markdown images ![alt](url) to <img>
  let out = html.replace(
    /!\[([^\]]*)\]\(([^)\s]+)\)/g,
    (_m, alt, url) => `<img src="${url}" alt="${alt}" class="max-w-full h-auto rounded-lg my-2 inline-block" />`
  );

  // Strip dangerous tags/attributes while preserving academic HTML & images
  out = out
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, '')
    .replace(/\son\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '');

  // Ensure <img> tags have clean responsive styling if no class is set
  out = out.replace(/<img(?![^>]*\bclass=)/gi, '<img class="max-w-full h-auto rounded-lg my-2 inline-block"');

  // Preserve plain-text newlines when there are no block HTML tags
  if (!/<(?:p|div|table|ul|ol|li|br)\b/i.test(out)) {
    out = out.replace(/\r?\n/g, '<br />');
  }

  return out;
}

function renderMath(tex: string, displayMode: boolean): string {
  try {
    return katex.renderToString(tex.trim(), {
      displayMode,
      throwOnError: false,
      strict: false,
      trust: true
    });
  } catch {
    return tex;
  }
}

export const MathText: React.FC<MathTextProps> = ({ text, className = '' }) => {
  if (!text) return null;

  const normalized = String(text);
  const parts = normalized.split(MATH_TOKEN_REGEX);

  return (
    <span className={`math-text-root ${className}`}>
      {parts.map((part, i) => {
        if (!part) return null;

        if (part.startsWith('$$') && part.endsWith('$$') && part.length >= 4) {
          return (
            <span
              key={i}
              className="block my-1.5 overflow-x-auto"
              dangerouslySetInnerHTML={{ __html: renderMath(part.slice(2, -2), true) }}
            />
          );
        }

        if (part.startsWith('\\[') && part.endsWith('\\]') && part.length >= 4) {
          return (
            <span
              key={i}
              className="block my-1.5 overflow-x-auto"
              dangerouslySetInnerHTML={{ __html: renderMath(part.slice(2, -2), true) }}
            />
          );
        }

        if (part.startsWith('\\(') && part.endsWith('\\)') && part.length >= 4) {
          return (
            <span
              key={i}
              dangerouslySetInnerHTML={{ __html: renderMath(part.slice(2, -2), false) }}
            />
          );
        }

        if (part.startsWith('\\begin{')) {
          return (
            <span
              key={i}
              className="block my-1.5 overflow-x-auto"
              dangerouslySetInnerHTML={{ __html: renderMath(part, true) }}
            />
          );
        }

        if (part.startsWith('$') && part.endsWith('$') && part.length >= 2) {
          return (
            <span
              key={i}
              dangerouslySetInnerHTML={{ __html: renderMath(part.slice(1, -1), false) }}
            />
          );
        }

        // Rich HTML / Images / Line-breaks
        const safeHtml = sanitizeHtmlSegment(part);
        return <span key={i} dangerouslySetInnerHTML={{ __html: safeHtml }} />;
      })}
    </span>
  );
};
