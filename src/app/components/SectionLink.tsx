'use client';

import { useState } from 'react';
import { copyText } from '../utils/copyText';

interface Props {
  /** The deck step this heading sits at — what the copied link points to. */
  step: number;
  /** Heading text, so the button says what it links to for a screen reader. */
  label: string;
}

/**
 * The anchor-link affordance on a heading: invisible until the heading is
 * hovered or the button itself is focused, and copies a #s<step> deep link.
 *
 * Clicks are stopped before they reach the deck, which treats any click as
 * "advance to the next step".
 */
export default function SectionLink({ step, label }: Props) {
  const [copied, setCopied] = useState(false);

  const copy = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.origin}${window.location.pathname}#s${step}`;
    if (!(await copyText(url))) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };

  return (
    <button
      type="button"
      className={`section-link${copied ? ' section-link--copied' : ''}`}
      onClick={copy}
      aria-label={`Copy a link to “${label}”`}
      title={copied ? 'Link copied' : 'Copy a link to this section'}
    >
      {copied ? '✓' : '🔗'}
    </button>
  );
}
