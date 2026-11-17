'use client';

import React, { useEffect, useRef } from 'react';
import type { PipelineStage } from '../types/presentation';

interface Props {
  stages: PipelineStage[];
  prototypeFrom?: number;
  prototypeLabel?: string;
  backLabel?: string;
  legend?: string;
  slideStart: number;
  step: number;
}

// Sized so ten stages plus their connectors still fit a 1440px screen without
// horizontal scrolling.
const CONNECTOR = '20px';
const MIN_STAGE = '116px';

// A horizontal pipeline, one stage per click. Laid out as a CSS grid with a column
// per stage and a narrow column per connector, which is what lets the prototype bar
// span an exact range of stages on a second row.
export default function PipelineDiagram({
  stages, prototypeFrom, prototypeLabel, backLabel, legend, slideStart, step,
}: Props) {
  const sub = Math.max(0, step - slideStart);
  // First pass lays out the rail one stage per click; once it is complete, each
  // further click fills in the next layer's files.
  const revealed = Math.min(stages.length - 1, sub);
  const fillIndex = sub - stages.length; // -1 while the rail is still being laid out
  const activeStage = fillIndex >= 0 ? fillIndex + 1 : -1;

  const scroller = useRef<HTMLDivElement>(null);
  const newest = useRef<HTMLDivElement>(null);
  const active = useRef<HTMLDivElement>(null);

  // Keep the stage that just appeared in view — the rail is wider than the screen
  // once the asset list opens up.
  useEffect(() => {
    const box = scroller.current;
    const card = active.current ?? newest.current;
    if (!box || !card) return;
    const overshoot = card.offsetLeft + card.offsetWidth - (box.scrollLeft + box.clientWidth);
    if (overshoot > 0) box.scrollTo({ left: box.scrollLeft + overshoot + 24, behavior: 'smooth' });
    else if (card.offsetLeft < box.scrollLeft) box.scrollTo({ left: Math.max(0, card.offsetLeft - 24), behavior: 'smooth' });
  }, [revealed, activeStage]);

  const template = stages.map(() => `minmax(${MIN_STAGE}, 1fr)`).join(` ${CONNECTOR} `);

  return (
    <div className="pipeline-wrap">
      <div className="pipeline-scroll" ref={scroller}>
        <div className="pipeline-grid" style={{ gridTemplateColumns: template }}>
          {/* Return path across the top: the rail reads left to right, but work
              does not have to. Needs a couple of stages before it has any width. */}
          {backLabel && revealed >= 2 && (
            <div
              className="pipeline-back"
              style={{ gridColumn: `3 / ${revealed * 2 + 2}`, gridRow: 1 }}
            >
              <span className="pipeline-back-arrow">←</span>
              <span>{backLabel}</span>
            </div>
          )}

          {stages.map((stage, i) => {
            if (i > revealed) return null;
            const isEntry = !!stage.entry;
            const isActive = i === activeStage;
            const showContent = fillIndex >= 0 && i >= 1 && i <= fillIndex + 1;
            return (
              <React.Fragment key={i}>
                {i > 0 && (
                  <div className="pipeline-connector" style={{ gridColumn: i * 2, gridRow: 2 }}>
                    <span className="pipeline-connector-arrow">→</span>
                    <span className="pipeline-connector-loop" title="review and iterate">⇄</span>
                  </div>
                )}
                <div
                  ref={isActive ? active : i === revealed ? newest : undefined}
                  className={`pipeline-stage${isEntry ? ' pipeline-stage--entry' : ''}${isActive ? ' pipeline-stage--active' : ''}`}
                  style={{ gridColumn: i * 2 + 1, gridRow: 2 }}
                >
                  <div className="pipeline-stage-name">{stage.name}</div>

                  {stage.entry && (
                    <div className="pipeline-entry">
                      {stage.entry.map(option => (
                        <span
                          key={option}
                          className={`pipeline-entry-chip${option === stage.entryTested ? ' pipeline-entry-chip--tested' : ''}`}
                        >
                          {option}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Sub-items fill in on the second pass, like every other
                      layer's content — not up front on the first pass. */}
                  {showContent && stage.items && (
                    <ul className="pipeline-items">
                      {stage.items.map(item => <li key={item}>{item}</li>)}
                    </ul>
                  )}

                  {showContent && stage.content && (
                    <ul className="pipeline-content">
                      {stage.content.map(file => <li key={file}>{file}</li>)}
                    </ul>
                  )}
                  {showContent && stage.contentNote && (
                    <div className="pipeline-content-note">{stage.contentNote}</div>
                  )}

                  {stage.note && <div className="pipeline-stage-note">{stage.note}</div>}
                </div>
              </React.Fragment>
            );
          })}

          {prototypeFrom !== undefined && revealed >= prototypeFrom && (
            <div
              className="pipeline-prototype"
              style={{ gridColumn: `${prototypeFrom * 2 + 1} / ${revealed * 2 + 2}`, gridRow: 3 }}
            >
              {prototypeLabel}
            </div>
          )}
        </div>
      </div>
      {legend && <div className="pipeline-legend"><span>⇄</span>{legend}</div>}
    </div>
  );
}
