import React from 'react';

const INLINE_TOKEN_REGEX = /(\*\*[^*]+\*\*|`[^`]+`)/g;

const renderInlineTokens = (line: string, keyPrefix: string): React.ReactNode[] => {
  const parts = line.split(INLINE_TOKEN_REGEX);

  return parts.filter(Boolean).map((part, idx) => {
    const key = `${keyPrefix}-${idx}`;

    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong
          key={key}
          className="font-semibold text-zinc-950 dark:text-zinc-50"
        >
          {part.slice(2, -2)}
        </strong>
      );
    }

    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={key}
          className="rounded-md border border-zinc-200 bg-zinc-100 px-1.5 py-0.5 font-mono text-[12.5px] text-indigo-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-indigo-300"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    return <React.Fragment key={key}>{part}</React.Fragment>;
  });
};

interface LessonNotesRendererProps {
  content: string;
}

export const LessonNotesRenderer: React.FC<LessonNotesRendererProps> = ({
  content,
}) => {
  const lines = content.split('\n');
  const blocks: React.ReactNode[] = [];
  let bulletItems: string[] = [];

  const flushBullets = (blockIndex: number) => {
    if (bulletItems.length === 0) return;

    blocks.push(
      <ul
        key={`ul-${blockIndex}`}
        className="my-2.5 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300"
      >
        {bulletItems.map((item, idx) => (
          <li key={`li-${blockIndex}-${idx}`}>
            {renderInlineTokens(item, `b-${blockIndex}-${idx}`)}
          </li>
        ))}
      </ul>
    );

    bulletItems = [];
  };

  lines.forEach((rawLine, index) => {
    const trimmed = rawLine.trim();

    if (trimmed.startsWith('- ')) {
      bulletItems.push(trimmed.slice(2).trim());
      return;
    }

    flushBullets(index);

    if (!trimmed) {
      return;
    }

    if (trimmed.startsWith('### ')) {
      blocks.push(
        <h4
          key={`h3-${index}`}
          className="mt-4 first:mt-0 text-sm font-semibold tracking-tight text-zinc-950 dark:text-zinc-50"
        >
          {renderInlineTokens(trimmed.slice(4).trim(), `h-${index}`)}
        </h4>
      );
      return;
    }

    blocks.push(
      <p
        key={`p-${index}`}
        className="my-2 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300"
      >
        {renderInlineTokens(trimmed, `p-${index}`)}
      </p>
    );
  });

  flushBullets(lines.length);

  return <div className="space-y-1">{blocks}</div>;
};