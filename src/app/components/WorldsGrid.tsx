import React from 'react';
import Reveal from './Reveal';

interface Props {
  yoursHeader: string;
  yoursSubLabel: string;
  mineHeader: string;
  mineSubLabel: string;
  yourPoints: string[];
  myPoints: string[];
  slideStart: number;
  step: number;
}

export default function WorldsGrid({
  yoursHeader, yoursSubLabel, mineHeader, mineSubLabel, yourPoints, myPoints, slideStart, step,
}: Props) {
  const sub = step - slideStart;
  const yourCount = yourPoints.length;

  return (
    <Reveal stepNum={slideStart} direction="up">
      <div className="worlds-grid">
        <div className="world-col world-yours">
          <div className="world-col-header">
            {yoursHeader}
            <div className="world-col-subheader">{yoursSubLabel}</div>
          </div>
          <div className="world-col-body">
            {yourPoints.map((point, i) =>
              sub > i ? (
                <Reveal key={i} stepNum={slideStart + 1 + i} direction="left">
                  <div className="world-point">{point}</div>
                </Reveal>
              ) : null
            )}
          </div>
        </div>
        <div className="world-col world-mine">
          <div className="world-col-header">
            {mineHeader}
            <div className="world-col-subheader">{mineSubLabel}</div>
          </div>
          <div className="world-col-body">
            {myPoints.map((point, i) =>
              sub > yourCount + i ? (
                <Reveal key={i} stepNum={slideStart + 1 + yourCount + i} direction="right">
                  <div className="world-point">{point}</div>
                </Reveal>
              ) : null
            )}
          </div>
        </div>
      </div>
    </Reveal>
  );
}
