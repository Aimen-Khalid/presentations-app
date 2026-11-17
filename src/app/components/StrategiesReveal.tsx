import React from 'react';
import Reveal from './Reveal';
import { renderText } from '../utils/renderText';

interface Strategy {
  icon: string;
  name: string;
  description: string;
  points: string[];
}

interface Props {
  strategies: Strategy[];
  slideStart: number;
  step: number;
}

export default function StrategiesReveal({ strategies, slideStart, step }: Props) {
  const sub = step - slideStart;

  const cums: number[] = [];
  let c = 0;
  for (const s of strategies) { cums.push(c); c += s.points.length; }

  const currentIdx = strategies.findIndex((s, i) => sub < cums[i] + s.points.length);

  return (
    <Reveal stepNum={slideStart} direction="up">
      <div className="strategies-list">
        {strategies.map((strategy, s) => {
          const cum = cums[s];
          const isDone = currentIdx !== -1 ? s < currentIdx : true;
          const isActive = s === currentIdx;
          const pointsRevealed = Math.max(0, Math.min(sub - cum, strategy.points.length));
          const stateClass = isDone
            ? 'strategy-row--done'
            : isActive
            ? 'strategy-row--active'
            : 'strategy-row--upcoming';

          return (
            <div key={s} className={`strategy-row ${stateClass}`}>
              <div className="strategy-header">
                <div className="strategy-icon">{strategy.icon}</div>
                <div className="strategy-info">
                  <div className="strategy-name">{strategy.name}</div>
                  <div className="strategy-desc">{strategy.description}</div>
                </div>
                {isActive && <div className="strategy-badge strategy-badge--active">→</div>}
                {isDone && <div className="strategy-badge strategy-badge--done">✓</div>}
              </div>
              {(isActive || isDone) && pointsRevealed > 0 && (
                <div className="strategy-points">
                  {strategy.points.slice(0, pointsRevealed).map((point, p) => (
                    <Reveal key={p} stepNum={slideStart + cum + p + 1} direction="left">
                      <div className="strategy-point">{renderText(point)}</div>
                    </Reveal>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Reveal>
  );
}
