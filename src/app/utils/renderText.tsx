'use client';

import React, { useState } from 'react';

// An inline image sized to sit in a line of text — for animated emojis exported
// from Slack. Hides itself if the file is missing, so a deck can name an emoji
// before someone has actually dropped the GIF in.
function InlineEmoji({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <img
      className="inline-emoji"
      src={`${process.env.NEXT_PUBLIC_ASSET_PREFIX ?? ''}${src}`}
      alt={alt}
      onError={() => setFailed(true)}
    />
  );
}

// Supported markup: **bold**, *italic*, `code`, {{gold}}, and ![alt](/path.gif)
// for an inline image. Bold and italic recurse, so the others work inside them.
export function renderText(text: string): React.ReactNode {
  const parts: React.ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < text.length) {
    if (text.slice(i, i + 2) === '**') {
      const end = text.indexOf('**', i + 2);
      if (end !== -1) {
        // Recurse, so `{{gold}}` and `code` still work inside bold text
        // instead of leaking their markers onto the slide.
        parts.push(<strong key={key++}>{renderText(text.slice(i + 2, end))}</strong>);
        i = end + 2;
        continue;
      }
    }
    // A single asterisk is italic, but only when it wraps actual words — so
    // arithmetic and stray asterisks are left alone.
    if (text[i] === '*') {
      const end = text.indexOf('*', i + 1);
      const body = end === -1 ? '' : text.slice(i + 1, end);
      if (end !== -1 && body.length > 0 && body.trim() === body) {
        parts.push(<em key={key++}>{renderText(body)}</em>);
        i = end + 1;
        continue;
      }
    }
    if (text.slice(i, i + 2) === '![') {
      const close = text.indexOf('](', i);
      const end = close === -1 ? -1 : text.indexOf(')', close + 2);
      if (close !== -1 && end !== -1) {
        parts.push(
          <InlineEmoji key={key++} alt={text.slice(i + 2, close)} src={text.slice(close + 2, end)} />
        );
        i = end + 1;
        continue;
      }
    }
    if (text[i] === '`') {
      const end = text.indexOf('`', i + 1);
      if (end !== -1) {
        parts.push(<code key={key++} className="inline-code">{text.slice(i + 1, end)}</code>);
        i = end + 1;
        continue;
      }
    }
    if (text.slice(i, i + 2) === '{{') {
      const end = text.indexOf('}}', i + 2);
      if (end !== -1) {
        parts.push(<span key={key++} className="gold-word">{text.slice(i + 2, end)}</span>);
        i = end + 2;
        continue;
      }
    }
    let j = i + 1;
    while (j < text.length && text[j] !== '*' && text[j] !== '`' && text[j] !== '{' && text[j] !== '!') j++;
    parts.push(text.slice(i, j));
    i = j;
  }

  return parts.length === 1 && typeof parts[0] === 'string' ? parts[0] : <>{parts}</>;
}
