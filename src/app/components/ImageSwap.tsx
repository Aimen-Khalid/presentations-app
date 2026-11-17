'use client';

import { useEffect, useState } from 'react';
import { renderText } from '../utils/renderText';

interface Props {
  first: { src: string; alt: string; caption?: string };
  second: { src: string; alt: string; caption?: string };
  /** True once the slide has been clicked past its first step. */
  swapped: boolean;
  firstLabel?: string;
  secondLabel?: string;
}

/**
 * One picture that turns into another in place, rather than two pictures stacked
 * down the page. Used where the second image is the first one filled in — the
 * point is that the frame does not move, so the eye can hold the layout while
 * the contents change.
 *
 * Both images are always in the DOM and cross-fade, so the second is already
 * decoded when the click lands and there is no flash of empty space. The box
 * keeps the first image's aspect ratio via a spacer, so nothing below it jumps.
 */
export default function ImageSwap({ first, second, swapped, firstLabel, secondLabel }: Props) {
  const prefix = process.env.NEXT_PUBLIC_ASSET_PREFIX ?? '';

  // The deck's own step drives this, but a presenter usually wants to flip back
  // and forth while talking. An override wins until the step moves again, at
  // which point it clears so clicking through the deck behaves normally.
  const [override, setOverride] = useState<boolean | null>(null);
  useEffect(() => { setOverride(null); }, [swapped]);
  const showSecond = override ?? swapped;

  const shown = showSecond ? second : first;
  const a = firstLabel ?? 'the plan';
  const b = secondLabel ?? 'the result';

  return (
    <figure className="swap">
      <div className="swap-box">
        {/* Holds the height; invisible, and never the thing being read. */}
        <img src={`${prefix}${first.src}`} alt="" className="swap-spacer" aria-hidden="true" />
        <img
          src={`${prefix}${first.src}`}
          alt={showSecond ? '' : first.alt}
          className={`swap-img${showSecond ? '' : ' swap-img--on'}`}
          aria-hidden={showSecond ? true : undefined}
        />
        <img
          src={`${prefix}${second.src}`}
          alt={showSecond ? second.alt : ''}
          className={`swap-img${showSecond ? ' swap-img--on' : ''}`}
          aria-hidden={showSecond ? undefined : true}
        />

        <button
          type="button"
          className="swap-toggle"
          // The deck treats any click as "next", so this has to be stopped.
          onClick={e => { e.stopPropagation(); setOverride(v => !(v ?? swapped)); }}
          aria-pressed={showSecond}
          aria-label={showSecond ? `Show ${a}` : `Show ${b}`}
        >
          {showSecond ? `↩ ${a}` : `↪ ${b}`}
        </button>
      </div>
      {shown.caption && (
        <figcaption className="slide-image-caption">{renderText(shown.caption)}</figcaption>
      )}
    </figure>
  );
}
