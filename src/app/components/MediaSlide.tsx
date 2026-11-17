'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { Direction } from '../types/presentation';
import Reveal from './Reveal';
import { renderText } from '../utils/renderText';

interface Props {
  src: string;
  alt: string;
  caption?: string;
  maxWidth?: number;
  volume?: number;
  trimEnd?: number;
  speed?: number;
  direction: Direction;
  slideStart: number;
}

const VIDEO_EXTENSIONS = ['.mp4', '.webm', '.mov', '.m4v'];

/** Seconds as m:ss, for the readout beside the scrubber. */
function clock(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

interface VideoPlayerProps {
  url: string;
  alt: string;
  volume?: number;
  trimEnd?: number;
  speed?: number;
  style?: React.CSSProperties;
}

// Plays with sound when `volume` is set. Browsers block audible autoplay unless the
// page has been interacted with — here it always has, since the deck only advances
// on a click — but if it is blocked anyway we fall back to muted and offer a button.
// `trimEnd` drops that many seconds off the tail (e.g. a watermark on the last
// frames) by looping early, rather than re-encoding the file.
function VideoPlayer({ url, alt, volume, trimEnd, speed, style }: VideoPlayerProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(true);
  const [pos, setPos] = useState(0);        // seconds
  const [span, setSpan] = useState(0);      // seconds
  const scrubbingRef = useRef(false);
  const wantsSound = volume !== undefined && volume > 0;
  const [muted, setMuted] = useState(!wantsSound);

  useEffect(() => {
    const video = ref.current;
    if (!video || !wantsSound) return;
    video.volume = Math.min(1, Math.max(0, volume!));
    video.muted = false;
    video.play().catch(() => {
      video.muted = true;
      setMuted(true);
      video.play().catch(() => { /* leave it to the poster frame */ });
    });
  }, [volume, wantsSound]);

  // Watched on every frame rather than via `timeupdate`, which only fires about
  // four times a second — too coarse to reliably cut before a watermark.
  useEffect(() => {
    const video = ref.current;
    if (!video || !trimEnd) return;
    let frame = 0;
    const check = () => {
      const stop = video.duration - trimEnd;
      if (Number.isFinite(stop) && stop > 0 && video.currentTime >= stop) video.currentTime = 0;
      frame = requestAnimationFrame(check);
    };
    frame = requestAnimationFrame(check);
    return () => cancelAnimationFrame(frame);
  }, [trimEnd]);

  // rAF keeps the scrubber smooth while the deck is on screen, but it is
  // suspended whenever the document is hidden — so the same values are also
  // taken from the element's own events, which fire either way.
  useEffect(() => {
    const video = ref.current;
    if (!video) return;

    const readTime = () => { if (!scrubbingRef.current) setPos(video.currentTime); };
    const readSpan = () => {
      if (Number.isFinite(video.duration) && video.duration > 0) setSpan(video.duration);
    };
    readSpan();
    readTime();

    video.addEventListener('timeupdate', readTime);
    video.addEventListener('seeked', readTime);
    video.addEventListener('loadedmetadata', readSpan);
    video.addEventListener('durationchange', readSpan);

    let frame = 0;
    const tick = () => { readTime(); frame = requestAnimationFrame(tick); };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      video.removeEventListener('timeupdate', readTime);
      video.removeEventListener('seeked', readTime);
      video.removeEventListener('loadedmetadata', readSpan);
      video.removeEventListener('durationchange', readSpan);
    };
  }, []);

  useEffect(() => {
    const video = ref.current;
    if (!video || !speed) return;
    const apply = () => { video.playbackRate = speed; };
    apply();
    video.addEventListener('loadedmetadata', apply);
    return () => video.removeEventListener('loadedmetadata', apply);
  }, [speed]);

  const togglePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    const video = ref.current;
    if (!video) return;
    if (video.paused) void video.play().catch(() => { /* ignore */ });
    else video.pause();
  };

  const seek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const video = ref.current;
    const t = Number(e.target.value);
    setPos(t);
    if (video) video.currentTime = t;
  };

  const unmute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const video = ref.current;
    if (!video) return;
    const next = !video.muted;
    video.muted = next;
    setMuted(next);
    if (!next) void video.play().catch(() => { /* ignore */ });
  };

  return (
    <div className="slide-video">
      <video
        ref={ref}
        className="slide-media"
        style={style}
        src={url}
        aria-label={alt}
        autoPlay
        loop={!trimEnd}
        muted={muted}
        playsInline
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      {/* Every pointer event in here is stopped: the deck advances on a click
          anywhere, and scrubbing must not also turn the slide. */}
      <div
        className="slide-video-controls"
        onClick={e => e.stopPropagation()}
        onPointerDown={e => e.stopPropagation()}
        onPointerUp={e => e.stopPropagation()}
        onPointerMove={e => e.stopPropagation()}
      >
        <button
          type="button"
          className="slide-video-play"
          onClick={togglePlay}
          aria-label={playing ? 'Pause' : 'Play'}
        >
          {playing ? '\u23F8' : '\u25B6'}
        </button>
        <input
          className="slide-video-scrub"
          type="range"
          min={0}
          max={span || 0}
          step={0.05}
          value={Math.min(pos, span || 0)}
          onChange={seek}
          onPointerDown={() => { scrubbingRef.current = true; }}
          onPointerUp={() => { scrubbingRef.current = false; }}
          onKeyDown={e => e.stopPropagation()}
          aria-label={`Seek through ${alt}`}
        />
        <span className="slide-video-time">{clock(pos)} / {clock(span)}</span>
      </div>
      {wantsSound && (
        <button className="slide-video-sound" onClick={unmute} aria-label={muted ? 'Unmute' : 'Mute'}>
          {muted ? '🔇' : '🔈'}
        </button>
      )}
    </div>
  );
}

// For memes and screen recordings. Anything that isn't a video (.gif, .png) renders
// as an image. An empty `src` leaves a labelled gap, so a deck can be built before
// its screenshots exist.
export default function MediaSlide({ src, alt, caption, maxWidth, volume, trimEnd, speed, direction, slideStart }: Props) {
  if (!src) {
    return (
      <Reveal stepNum={slideStart} direction={direction}>
        <div className="slide-media-pending" style={maxWidth ? { maxWidth: `${maxWidth}px` } : undefined}>
          <span className="slide-media-pending-icon">🖼</span>
          <span className="slide-media-pending-label">{alt}</span>
          {caption && <span className="slide-media-pending-caption">{caption}</span>}
        </div>
      </Reveal>
    );
  }

  const url = `${process.env.NEXT_PUBLIC_ASSET_PREFIX ?? ''}${src}`;
  const isVideo = VIDEO_EXTENSIONS.some(ext => src.toLowerCase().endsWith(ext));
  const style = maxWidth ? { maxWidth: `${maxWidth}px` } : undefined;

  return (
    <Reveal stepNum={slideStart} direction={direction}>
      <div className="slide-media-wrap">
        {isVideo
          ? <VideoPlayer url={url} alt={alt} volume={volume} trimEnd={trimEnd} speed={speed} style={style} />
          : <img className="slide-media" style={style} src={url} alt={alt} />}
        {caption && <div className="slide-media-caption">{caption}</div>}
      </div>
    </Reveal>
  );
}

// Several clips side by side, all playing at the same rate. Each keeps its own
// play/pause button, so one can be held still while the other runs.
export function MediaRow({
  items,
  caption,
  speed,
  volume,
  direction,
  slideStart,
}: {
  items: Array<{ src: string; alt: string; caption?: string }>;
  caption?: string;
  speed?: number;
  volume?: number;
  direction: Direction;
  slideStart: number;
}) {
  const prefix = process.env.NEXT_PUBLIC_ASSET_PREFIX ?? '';
  return (
    <div className="slide-media-row">
      {/* One click per clip — the second arrives under the first, which is
          already on screen, so nothing that is showing moves. */}
      {items.map((item, i) => (
        <Reveal key={item.src} stepNum={slideStart + i} direction={direction} className="slide-media-row-item">
          <figure className="slide-media-row-figure">
            <VideoPlayer url={`${prefix}${item.src}`} alt={item.alt} volume={volume} speed={speed} />
            {item.caption && <figcaption className="slide-image-caption">{renderText(item.caption)}</figcaption>}
          </figure>
        </Reveal>
      ))}
      {caption && (
        <Reveal stepNum={slideStart + items.length - 1} direction={direction}>
          <div className="slide-media-caption">{renderText(caption)}</div>
        </Reveal>
      )}
    </div>
  );
}
