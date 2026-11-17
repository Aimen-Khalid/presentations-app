import React from 'react';
import Reveal from './Reveal';

interface Props {
  levels: Array<{ icon: string; label: string; description: string }>;
  slideStart: number;
  step: number;
}

export default function GithubHierarchy({ levels, slideStart, step }: Props) {
  const sub = step - slideStart;

  return (
    <div className="gh-hierarchy">
      {levels.map((level, i) =>
        sub > i ? (
          <React.Fragment key={i}>
            {i > 0 && (
              <Reveal stepNum={slideStart + i} direction="up">
                <div className="gh-hierarchy-arrow">↓</div>
              </Reveal>
            )}
            <Reveal stepNum={slideStart + i} direction={i === 0 ? 'scale' : 'up'}>
              <div className={`gh-hierarchy-card gh-hierarchy-card--${i}`}>
                <span className="gh-hierarchy-icon">{level.icon}</span>
                <div>
                  <div className="gh-hierarchy-label">{level.label}</div>
                  <div className="gh-hierarchy-desc">{level.description}</div>
                </div>
              </div>
            </Reveal>
          </React.Fragment>
        ) : null
      )}
    </div>
  );
}
