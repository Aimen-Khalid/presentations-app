import React from 'react';
import Reveal from './Reveal';

interface Props {
  inputs: { icon: string; label: string }[];
  slideStart: number;
  step: number;
}

export default function FlowDiagram({ inputs, slideStart, step }: Props) {
  const sub = step - slideStart;

  return (
    <div className="flow-wrap">
      <div className="flow-diagram">
        <Reveal stepNum={slideStart} direction="left" style={{ flex: 1.4, display: 'flex' }}>
          <div className="flow-node flow-node-inputs" style={{ flex: 1 }}>
            <div className="flow-node-header">4 types of input</div>
            <div className="flow-node-body">
              {inputs.map((inp, i) => (
                <div key={i} className="flow-input-card">
                  <span>{inp.icon}</span>
                  <span>{inp.label}</span>
                </div>
              ))}
            </div>
          </div>
        </Reveal>

        {sub >= 1 && (
          <>
            <div className="flow-arrow">→</div>
            <Reveal stepNum={slideStart + 1} direction="up" style={{ flex: 1, display: 'flex' }}>
              <div className="flow-node flow-node-process" style={{ flex: 1 }}>
                <div className="flow-node-header">Process</div>
                <div className="flow-node-body">
                  <div className="flow-process-body">
                    <div className="flow-node-icon">⚙️</div>
                    Skill runs
                  </div>
                </div>
              </div>
            </Reveal>
          </>
        )}

        {sub >= 2 && (
          <>
            <div className="flow-arrow">→</div>
            <Reveal stepNum={slideStart + 2} direction="right" style={{ flex: 1, display: 'flex' }}>
              <div className="flow-node flow-node-output" style={{ flex: 1 }}>
                <div className="flow-node-header">Output</div>
                <div className="flow-node-body">
                  <div className="flow-output-body">
                    <div className="flow-node-icon">✅</div>
                    Result
                  </div>
                </div>
              </div>
            </Reveal>
          </>
        )}
      </div>
    </div>
  );
}
