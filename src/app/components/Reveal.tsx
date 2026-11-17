import React from 'react';

interface RevealProps {
  stepNum: number;
  children: React.ReactNode;
  direction?: 'up' | 'left' | 'right' | 'scale' | 'bounce';
  className?: string;
  style?: React.CSSProperties;
}

export default function Reveal({ stepNum, children, direction = 'up', className = '', style }: RevealProps) {
  return (
    <div data-step={stepNum} className={`reveal-${direction} ${className}`.trim()} style={style}>
      {children}
    </div>
  );
}
