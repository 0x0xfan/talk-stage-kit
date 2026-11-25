import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';

export type WhipDirection = 'left' | 'right' | 'up' | 'zoom';

export type WhipTransitionStageProps = {
  direction?: WhipDirection;
  actDuration?: number;
  disableEnter?: boolean;
  children: React.ReactNode;
};

export const EASE = {
  outCubic: (x: number): number => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3),
  inOutCubic: (x: number): number => {
    const t = Math.max(0, Math.min(1, x));
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  },
};

/**
 * 甩镜连贯过渡包裹器（无停顿镜头推拉甩切）
 */
export const WhipTransitionStage: React.FC<WhipTransitionStageProps> = ({
  direction = 'left',
  actDuration = 180,
  disableEnter = false,
  children,
}) => {
  const frame = useCurrentFrame();

  const enterP = disableEnter
    ? 1
    : interpolate(frame, [0, 8], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.out(Easing.cubic),
      });

  const exitStart = Math.max(12, actDuration - 6);
  const exitP =
    actDuration > 24
      ? interpolate(frame, [exitStart, actDuration], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.in(Easing.cubic),
        })
      : 0;

  let tx = 0;
  let ty = 0;
  let scale = 1;
  if (enterP < 1) {
    const inv = 1 - enterP;
    if (direction === 'left') tx = inv * 135;
    else if (direction === 'right') tx = -inv * 135;
    else if (direction === 'up') ty = inv * 95;
    else scale = 1 - inv * 0.08;
  }
  if (exitP > 0) {
    if (direction === 'right') tx += exitP * 24;
    else tx -= exitP * 24;
    scale *= 1 + exitP * 0.018;
  }

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        opacity: disableEnter ? 1 : 0.35 + 0.65 * enterP,
        transform: `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`,
      }}
    >
      {children}
    </div>
  );
};
