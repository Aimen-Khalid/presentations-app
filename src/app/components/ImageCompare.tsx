'use client';

import { useRef, useState } from 'react';
import { renderText } from '../utils/renderText';

export interface CompareImage { src: string; alt: string; label: string }

interface Props {
  /** Every version available to put on either side of the divider. */
  images: CompareImage[];
  /** Which one starts on the left, and which on the right. */
  left?: number;
  right?: number;
  caption?: string;
  /** Let the viewer magnify both sides together and inspect any point. */
  zoomable?: boolean;
}

const ZOOM_STEPS = [1, 2, 3, 4, 6];

/**
 * Two versions of the same picture stacked exactly on top of each other, with a
 * draggable divider revealing one or the other. Side by side, a few percent of
 * drift is invisible; on a split that lands on the same pixels, it is obvious.
 *
 * With more than two versions loaded, each side gets its own picker, so any
 * version can be held against any other. Comparing each result against the
 * original is a different question from comparing the results with each other,
 * and both are worth being able to ask.
 *
 * The whole deck is one click target for "next", so every pointer event here
 * has to be stopped before it counts as advancing.
 */
export default function ImageCompare({ images, left = 0, right = 1, caption, zoomable }: Props) {
  // Parked at the far left, so the slide opens showing one image whole and the
  // divider is somewhere obvious to grab rather than sitting across the middle.
  const [pct, setPct] = useState(0);
  const [leftIdx, setLeftIdx] = useState(left);
  const [rightIdx, setRightIdx] = useState(right);

  // A ref, not state: a fast drag can fire pointermove in the same tick as the
  // pointerdown, before React has re-rendered, and those moves would be lost.
  // The state copy exists only to drive the cursor.
  // Zoom is applied to the pictures, never to the clip rectangle or the
  // handle — so magnifying does not move the divider out from under the
  // pointer, and both sides stay registered to each other to the pixel.
  const [zoomIdx, setZoomIdx] = useState(0);
  const [origin, setOrigin] = useState({ x: 50, y: 50 });
  // Free zoom from a dragged region, which the fixed steps cannot express.
  // null means "use the step ladder".
  const [free, setFree] = useState<{ zoom: number; x: number; y: number } | null>(null);
  const [marking, setMarking] = useState(false);
  const [mark, setMark] = useState<null | { x0: number; y0: number; x1: number; y1: number }>(null);
  const markingRef = useRef(false);
  const markRef = useRef<null | { x0: number; y0: number; x1: number; y1: number }>(null);
  const zoom = free ? free.zoom : ZOOM_STEPS[zoomIdx];
  const ox = free ? free.x : origin.x;
  const oy = free ? free.y : origin.y;
  const zoomStyle = { transform: `scale(${zoom})`, transformOrigin: `${ox}% ${oy}%` };

  const draggingRef = useRef(false);
  const [dragging, setDragging] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLDivElement>(null);
  const prefix = process.env.NEXT_PUBLIC_ASSET_PREFIX ?? '';

  const a = images[leftIdx] ?? images[0];
  const b = images[rightIdx] ?? images[images.length - 1];

  const moveTo = (clientX: number) => {
    const box = boxRef.current;
    if (!box) return;
    const { left: x0, width } = box.getBoundingClientRect();
    setPct(Math.min(100, Math.max(0, ((clientX - x0) / width) * 100)));
  };

  /** Box fractions (0-100) for a pointer, in the box's own screen space. */
  const atPointer = (e: React.PointerEvent) => {
    const box = boxRef.current;
    if (!box) return null;
    const r = box.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    return {
      x: Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100)),
      y: Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100)),
    };
  };

  /** Screen fraction -> the same point in the unzoomed picture. */
  const toSource = (v: number, o: number) => o + (v - o) / zoom;

  const finishMark = () => {
    const m = markRef.current;
    markingRef.current = false;
    markRef.current = null;
    setMarking(false);
    setMark(null);
    if (!m) return;
    const w = Math.abs(m.x1 - m.x0);
    const h = Math.abs(m.y1 - m.y0);
    // A stray click rather than a drag: leave the view alone.
    if (w < 3 || h < 3) return;

    const sx0 = toSource(Math.min(m.x0, m.x1), ox);
    const sy0 = toSource(Math.min(m.y0, m.y1), oy);
    const sx1 = toSource(Math.max(m.x0, m.x1), ox);
    const sy1 = toSource(Math.max(m.y0, m.y1), oy);

    // Fit the whole selection, so nothing the viewer drew is cropped away.
    const z = Math.min(100 / (sx1 - sx0), 100 / (sy1 - sy0), 24);
    if (!Number.isFinite(z) || z <= 1) { setFree(null); setZoomIdx(0); return; }
    // Origin that lands the selection's leading edge on the box's own edge.
    // Clamped to the box so the picture still covers it.
    const solve = (s0: number) => Math.min(100, Math.max(0, (s0 * z) / (z - 1)));
    setFree({ zoom: z, x: solve(sx0), y: solve(sy0) });
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (markingRef.current) {
      e.preventDefault();
      e.stopPropagation();
      const p = atPointer(e);
      if (!p) return;
      (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
      markRef.current = { x0: p.x, y0: p.y, x1: p.x, y1: p.y };
      setMark(markRef.current);
      return;
    }
    // preventDefault stops the browser's own drag-image behaviour, but it also
    // suppresses the focus that a click would otherwise give the handle — which
    // left the arrow keys dead until you had tabbed to it. So focus it by hand.
    e.preventDefault();
    e.stopPropagation();
    handleRef.current?.focus({ preventScroll: true });
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    draggingRef.current = true;
    setDragging(true);
    moveTo(e.clientX);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (markingRef.current) {
      if (!markRef.current) return;
      e.stopPropagation();
      const p = atPointer(e);
      if (!p) return;
      markRef.current = { ...markRef.current, x1: p.x, y1: p.y };
      setMark(markRef.current);
      return;
    }
    if (!draggingRef.current) return;
    e.stopPropagation();
    moveTo(e.clientX);
  };

  const stopDragging = (e: React.PointerEvent) => {
    e.stopPropagation();
    if (markingRef.current) { finishMark(); return; }
    draggingRef.current = false;
    setDragging(false);
  };

  // Arrow keys nudge, Home/End snap to one side or the other. 2% a press is
  // small enough to hunt for an edge and large enough to cross the image.
  const onKeyDown = (e: React.KeyboardEvent) => {
    const nudge = e.shiftKey ? 10 : 2;
    if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); setPct(p => Math.max(0, p - nudge)); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); setPct(p => Math.min(100, p + nudge)); }
    else if (e.key === 'Home') { e.preventDefault(); e.stopPropagation(); setPct(0); }
    else if (e.key === 'End') { e.preventDefault(); e.stopPropagation(); setPct(100); }
  };

  // Double-click puts the point you clicked under the magnifier and steps in.
  // Single click is already spoken for by the divider, so it cannot be used.
  const onDoubleClick = (e: React.MouseEvent) => {
    if (!zoomable) return;
    e.preventDefault();
    e.stopPropagation();
    const box = boxRef.current;
    if (!box) return;
    const r = box.getBoundingClientRect();
    // A collapsed or off-screen box measures zero, and dividing by that would
    // put NaN into the transform. Nothing to magnify anyway.
    if (!r.width || !r.height) return;
    // Where the click lands in the *unzoomed* picture, so repeated
    // double-clicks keep walking towards what you are actually looking at.
    const vx = ((e.clientX - r.left) / r.width) * 100;
    const vy = ((e.clientY - r.top) / r.height) * 100;
    const sx = toSource(vx, ox);
    const sy = toSource(vy, oy);
    setOrigin({ x: Math.min(100, Math.max(0, sx)), y: Math.min(100, Math.max(0, sy)) });
    // A dragged region sits between two steps, so step up from the nearest one.
    const from = free ? ZOOM_STEPS.filter(z => z <= free.zoom).length - 1 : zoomIdx;
    setFree(null);
    setZoomIdx((Math.max(0, from) + 1) % ZOOM_STEPS.length);
  };

  const zoomControls = (
    <div className="compare-zoom" role="group" aria-label="Magnification">
      <button
        type="button"
        className="compare-zoom-btn"
        aria-label="Zoom out"
        disabled={zoom <= 1}
        onClick={e => {
          e.stopPropagation();
          if (free) { setOrigin({ x: free.x, y: free.y }); setFree(null); setZoomIdx(Math.max(0, ZOOM_STEPS.filter(z => z < free.zoom).length - 1)); return; }
          setZoomIdx(i => Math.max(0, i - 1));
        }}
      >
        &minus;
      </button>
      <span className="compare-zoom-level" aria-live="polite">{zoom < 10 ? zoom.toFixed(zoom % 1 ? 1 : 0) : Math.round(zoom)}&times;</span>
      <button
        type="button"
        className="compare-zoom-btn"
        aria-label="Zoom in"
        disabled={!free && zoomIdx === ZOOM_STEPS.length - 1}
        onClick={e => {
          e.stopPropagation();
          if (free) { setOrigin({ x: free.x, y: free.y }); setFree(null); setZoomIdx(Math.min(ZOOM_STEPS.length - 1, ZOOM_STEPS.filter(z => z <= free.zoom).length)); return; }
          setZoomIdx(i => Math.min(ZOOM_STEPS.length - 1, i + 1));
        }}
      >
        +
      </button>
      <button
        type="button"
        className={`compare-zoom-region${marking ? ' compare-zoom-region--on' : ''}`}
        aria-pressed={marking}
        onClick={e => {
          e.stopPropagation();
          markingRef.current = !markingRef.current;
          markRef.current = null;
          setMark(null);
          setMarking(markingRef.current);
        }}
      >
        {marking ? 'Drag a region\u2026' : 'Zoom to region'}
      </button>
      <button
        type="button"
        className="compare-zoom-reset"
        onClick={e => { e.stopPropagation(); setZoomIdx(0); setFree(null); setOrigin({ x: 50, y: 50 }); }}
        disabled={zoom <= 1}
      >
        Fit
      </button>
    </div>
  );

  const picker = (side: 'left' | 'right', current: number, set: (i: number) => void) => (
    <div className={`compare-pick compare-pick--${side}`} role="group" aria-label={`Image on the ${side}`}>
      <span className="compare-pick-side">{side}</span>
      {images.map((im, i) => (
        <button
          key={im.src}
          type="button"
          className={`compare-chip${i === current ? ' compare-chip--on' : ''}`}
          aria-pressed={i === current}
          onClick={e => { e.stopPropagation(); set(i); }}
        >
          {im.label}
        </button>
      ))}
    </div>
  );

  return (
    <figure className="compare" onClick={e => e.stopPropagation()}>
      <div
        ref={boxRef}
        className={`compare-box${dragging ? ' compare-box--dragging' : ''}${marking ? ' compare-box--marking' : ''}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={stopDragging}
        onPointerCancel={stopDragging}
        onDoubleClick={onDoubleClick}
      >
        {/* One copy in normal flow, invisible, purely to give the box its
            height — every real layer is absolutely positioned on top of it. */}
        <img src={`${prefix}${images[0].src}`} alt="" className="compare-spacer" aria-hidden="true" />

        {/* Every version stays mounted so switching sides is instant. */}
        {images.map((im, i) => (
          <img
            key={`base-${im.src}`}
            src={`${prefix}${im.src}`}
            alt={i === leftIdx ? im.alt : ''}
            aria-hidden={i === leftIdx ? undefined : true}
            className={`compare-img${i === leftIdx ? '' : ' compare-img--off'}`}
            style={zoomStyle}
            draggable={false}
          />
        ))}
        <div className="compare-clip" style={{ clipPath: `inset(0 0 0 ${pct}%)` }}>
          {images.map((im, i) => (
            <img
              key={`over-${im.src}`}
              src={`${prefix}${im.src}`}
              alt={i === rightIdx ? im.alt : ''}
              aria-hidden={i === rightIdx ? undefined : true}
              className={`compare-img${i === rightIdx ? '' : ' compare-img--off'}`}
              style={zoomStyle}
              draggable={false}
            />
          ))}
        </div>

        {/* With the divider parked at an edge, one image fills the frame and the
            other is not on screen at all. A label still pinned to its own side
            then reads as naming half of a split that is not there, so the
            surviving label moves to the middle and names the whole picture. */}
        <span
          className={`compare-label compare-label--before${pct > 88 ? ' compare-label--sole' : ''}`}
          style={{ opacity: pct > 12 ? 1 : 0 }}
        >
          {a.label}
        </span>
        <span
          className={`compare-label compare-label--after${pct < 12 ? ' compare-label--sole' : ''}`}
          style={{ opacity: pct < 88 ? 1 : 0 }}
        >
          {b.label}
        </span>

        {mark && (
          <div
            className="compare-marquee"
            style={{
              left: `${Math.min(mark.x0, mark.x1)}%`,
              top: `${Math.min(mark.y0, mark.y1)}%`,
              width: `${Math.abs(mark.x1 - mark.x0)}%`,
              height: `${Math.abs(mark.y1 - mark.y0)}%`,
            }}
            aria-hidden="true"
          />
        )}

        <div
          ref={handleRef}
          className={`compare-handle${marking ? ' compare-handle--muted' : ''}`}
          style={{ left: `${pct}%` }}
          role="slider"
          tabIndex={0}
          aria-label={`Reveal ${a.label} on the left, ${b.label} on the right`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(pct)}
          aria-valuetext={`${Math.round(pct)}% ${a.label}`}
          onKeyDown={onKeyDown}
        >
          <span className="compare-grip" aria-hidden="true">⟷</span>
        </div>
      </div>

      {zoomable && zoomControls}

      {images.length > 2 && (
        <div className="compare-picks">
          {picker('left', leftIdx, setLeftIdx)}
          {picker('right', rightIdx, setRightIdx)}
        </div>
      )}

      {caption && <figcaption className="slide-image-caption">{renderText(caption)}</figcaption>}
      <p className="compare-hint">
        Drag the divider — or focus it and use the arrow keys.
        {zoomable && ' Double-click to magnify a spot, or press Zoom to region and drag a box around exactly what you want. Both sides zoom together.'}
      </p>
    </figure>
  );
}
