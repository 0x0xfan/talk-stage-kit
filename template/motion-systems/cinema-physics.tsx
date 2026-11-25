import React, { useId } from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

const DEFAULT_MONO_FONT =
  '"DIN Alternate", "Bahnschrift", "HarmonyOS Sans SC", "PingFang SC", sans-serif';

export const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothStep(frame: number, start: number, end: number): number {
  if (end <= start) return frame >= end ? 1 : 0;
  return interpolate(frame, [start, end], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.33, 0, 0.18, 1),
  });
}

// ============================================================================
// 1. RollingCounter —— 渐近安全等宽滚轮计数器
// ============================================================================
export type RollingCounterProps = {
  from?: number;
  to?: number;
  startFrame: number;
  durationFrames?: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  formatGrouping?: boolean;
  style?: React.CSSProperties;
};

export const RollingCounter: React.FC<RollingCounterProps> = ({
  from = 0,
  to = 0,
  startFrame,
  durationFrames = 26,
  prefix = '',
  suffix = '',
  decimals = 0,
  formatGrouping = true,
  style,
}) => {
  const frame = useCurrentFrame();
  const safeDuration = Math.max(1, durationFrames);
  const endFrame = startFrame + safeDuration;
  const t = (frame - startFrame) / safeDuration;

  const progress =
    t >= 1
      ? 1
      : t <= 0
        ? 0
        : interpolate(frame, [startFrame, endFrame], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          });

  const exactValue = t >= 1 ? to : t <= 0 ? from : from + (to - from) * progress;

  let formatted: string;
  if (decimals > 0) {
    const snapped = t >= 1 ? to : Number(exactValue.toFixed(decimals));
    formatted = snapped.toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
      useGrouping: formatGrouping,
    });
  } else {
    const rounded = t >= 1 ? to : Math.round(exactValue);
    formatted = formatGrouping ? rounded.toLocaleString('en-US') : String(rounded);
  }

  return (
    <span
      style={{
        fontFamily: DEFAULT_MONO_FONT,
        fontVariantNumeric: 'tabular-nums',
        ...style,
      }}
    >
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
};

// ============================================================================
// 2. MaskRevealText —— 编辑部行高遮罩破土升起算子
// ============================================================================
export type MaskRevealTextProps = {
  enterFrame: number;
  exitFrame?: number;
  risePx?: number;
  paddingTop?: number;
  paddingBottom?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
};

export const MaskRevealText: React.FC<MaskRevealTextProps> = ({
  enterFrame,
  exitFrame,
  risePx = 68,
  paddingTop = 5,
  paddingBottom = 9,
  children,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enterP =
    frame < enterFrame
      ? 0
      : spring({
          frame: frame - enterFrame,
          fps,
          config: { damping: 18, stiffness: 152, mass: 0.9 },
        });

  const exitP =
    exitFrame !== undefined && frame >= exitFrame
      ? smoothStep(frame, exitFrame, exitFrame + 14)
      : 0;

  const yOffset = (1 - enterP) * risePx + exitP * (risePx * 0.72);
  const opacity = clamp01(enterP * (1 - exitP));

  return (
    <div
      style={{
        overflow: 'hidden',
        paddingTop,
        paddingBottom,
        ...style,
      }}
    >
      <div
        style={{
          transform: `translate3d(0, ${yOffset.toFixed(2)}px, 0)`,
          opacity,
          willChange: 'transform, opacity',
        }}
      >
        {children}
      </div>
    </div>
  );
};

// ============================================================================
// 3. FilmGrainVignette —— 确定性胶片微颗粒 + 呼吸光学暗角
// ============================================================================
export type FilmGrainVignetteProps = {
  mode?: 'darkroom' | 'daylight';
  grainOpacity?: number;
  vignetteStrength?: number;
  seed?: number;
  zIndex?: number;
};

export const FilmGrainVignette: React.FC<FilmGrainVignetteProps> = ({
  mode = 'darkroom',
  grainOpacity,
  vignetteStrength,
  seed,
  zIndex = 90,
}) => {
  const frame = useCurrentFrame();
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const isDaylight = mode === 'daylight';

  const breath = 0.88 + 0.12 * Math.sin(frame * (isDaylight ? 0.04 : 0.045));
  const resolvedSeed = seed ?? (isDaylight ? 31 : 19);
  const resolvedGrainOpacity = grainOpacity ?? (isDaylight ? 0.035 : 0.04);
  const resolvedVignette = vignetteStrength ?? (isDaylight ? 0.16 : 0.3);
  const filterId = `tsk-grain-${mode}-${resolvedSeed}-${uid}`;

  const vignetteBg = isDaylight
    ? `radial-gradient(ellipse at 50% 48%, rgba(255,252,245,0) 64%, rgba(36,28,18,${resolvedVignette.toFixed(2)}) 100%)`
    : `radial-gradient(ellipse at 50% 46%, rgba(0,0,0,0) 58%, rgba(12,9,8,${resolvedVignette.toFixed(2)}) 100%)`;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', zIndex }}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: breath,
          background: vignetteBg,
        }}
      />
      <svg
        width="100%"
        height="100%"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          opacity: resolvedGrainOpacity,
          mixBlendMode: isDaylight ? 'multiply' : 'overlay',
          pointerEvents: 'none',
        }}
      >
        <defs>
          <filter id={filterId} x="0%" y="0%" width="100%" height="100%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency={isDaylight ? '0.78' : '0.75'}
              numOctaves={3}
              seed={resolvedSeed}
              stitchTiles="stitch"
            />
          </filter>
        </defs>
        <rect width="100%" height="100%" filter={`url(#${filterId})`} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// 4. OpticalLoupe —— 参数化实体光学放大镜（真像素折射 + 金属镜圈）
// ============================================================================
export type LoupeRimStyle = 'brass' | 'obsidian' | 'silver';

const LOUPE_RIM_THEMES: Record<
  LoupeRimStyle,
  {
    rimGradient: string;
    rimInsetShadow: string;
    handleGradient: string;
    reticleStroke: string;
  }
> = {
  brass: {
    rimGradient:
      'conic-gradient(from 130deg, #EED28E 0deg, #9C6C21 65deg, #F7E2AA 145deg, #7D5315 225deg, #D9A443 305deg, #EED28E 360deg)',
    rimInsetShadow:
      'inset 0 2px 4px rgba(255,255,255,0.65), inset 0 -3px 6px rgba(62,40,8,0.6)',
    handleGradient:
      'linear-gradient(180deg, #F3D999 0%, #C7923B 36%, #7A5216 78%, #A87628 100%)',
    reticleStroke: 'rgba(182, 130, 46, 0.42)',
  },
  obsidian: {
    rimGradient:
      'conic-gradient(from 130deg, #4D4540 0deg, #1B1715 70deg, #6E635B 150deg, #141110 230deg, #3A332F 310deg, #4D4540 360deg)',
    rimInsetShadow:
      'inset 0 2px 4px rgba(255,248,238,0.28), inset 0 -3px 6px rgba(0,0,0,0.78)',
    handleGradient:
      'linear-gradient(180deg, #59504A 0%, #28221F 42%, #141110 82%, #2F2925 100%)',
    reticleStroke: 'rgba(230, 168, 50, 0.42)',
  },
  silver: {
    rimGradient:
      'conic-gradient(from 130deg, #F2F0EC 0deg, #8F9499 68deg, #FFFFFF 148deg, #686E73 228deg, #D2D5D8 308deg, #F2F0EC 360deg)',
    rimInsetShadow:
      'inset 0 2px 4px rgba(255,255,255,0.82), inset 0 -3px 6px rgba(52,58,64,0.55)',
    handleGradient:
      'linear-gradient(180deg, #F5F6F7 0%, #A9AFB5 40%, #5B6066 80%, #8E949A 100%)',
    reticleStroke: 'rgba(92, 100, 108, 0.40)',
  },
};

export type OpticalLoupeProps = {
  src?: string;
  renderContent?: () => React.ReactNode;
  sourceW: number;
  sourceH: number;
  targetSrcX: number;
  targetSrcY: number;
  centerX: number;
  centerY: number;
  basePrintScale?: number;
  magnification?: number;
  rimStyle?: LoupeRimStyle;
  diameter?: number;
  handleAngleDeg?: number;
  showHandle?: boolean;
  style?: React.CSSProperties;
};

export const OpticalLoupe: React.FC<OpticalLoupeProps> = ({
  src,
  renderContent,
  sourceW,
  sourceH,
  targetSrcX,
  targetSrcY,
  centerX,
  centerY,
  basePrintScale = 1,
  magnification = 2.4,
  rimStyle = 'brass',
  diameter = 320,
  handleAngleDeg = 40,
  showHandle = true,
  style,
}) => {
  const radius = diameter / 2;
  const loupeScale = basePrintScale * magnification;
  const imgTx = radius - targetSrcX * loupeScale;
  const imgTy = radius - targetSrcY * loupeScale;
  const theme = LOUPE_RIM_THEMES[rimStyle];

  const handleRad = (handleAngleDeg * Math.PI) / 180;
  const handleLeft = radius + Math.cos(handleRad) * (radius - 4);
  const handleTop = radius + Math.sin(handleRad) * (radius - 4) - 13;

  return (
    <div
      style={{
        position: 'absolute',
        left: centerX - radius,
        top: centerY - radius,
        width: diameter,
        height: diameter,
        pointerEvents: 'none',
        zIndex: 30,
        ...style,
      }}
    >
      {showHandle && (
        <div
          style={{
            position: 'absolute',
            left: handleLeft,
            top: handleTop,
            width: Math.round(diameter * 0.45),
            height: 24,
            borderRadius: 12,
            transformOrigin: '0 50%',
            transform: `rotate(${handleAngleDeg}deg)`,
            background: theme.handleGradient,
            boxShadow: '12px 22px 32px rgba(20, 26, 30, 0.38)',
          }}
        />
      )}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: '50%',
          boxShadow:
            '18px 28px 54px rgba(20, 32, 40, 0.36), 4px 10px 20px rgba(20, 32, 40, 0.22)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: -10,
          borderRadius: '50%',
          background: theme.rimGradient,
          padding: 10,
          boxShadow: theme.rimInsetShadow,
        }}
      >
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            borderRadius: '50%',
            overflow: 'hidden',
            backgroundColor: '#FFFFFF',
            boxShadow: 'inset 0 0 26px rgba(20, 40, 52, 0.22)',
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: sourceW,
              height: sourceH,
              transformOrigin: '0 0',
              transform: `translate3d(${imgTx.toFixed(2)}px, ${imgTy.toFixed(2)}px, 0) scale(${loupeScale.toFixed(4)})`,
            }}
          >
            {renderContent ? (
              renderContent()
            ) : src ? (
              <Img
                src={src}
                style={{ width: sourceW, height: sourceH, maxWidth: 'none', display: 'block' }}
              />
            ) : null}
          </div>
          <svg
            width={diameter}
            height={diameter}
            viewBox={`0 0 ${diameter} ${diameter}`}
            style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
          >
            <circle
              cx={radius}
              cy={radius}
              r={Math.max(12, radius - 14)}
              fill="none"
              stroke={theme.reticleStroke}
              strokeWidth="1.5"
              strokeDasharray="6 6"
            />
            <path
              d={`M ${diameter * 0.18} ${diameter * 0.36} A ${radius * 0.78} ${radius * 0.78} 0 0 1 ${diameter * 0.68} ${diameter * 0.14}`}
              fill="none"
              stroke="rgba(255, 255, 255, 0.58)"
              strokeWidth="8"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 5. PerspectivePlaneRig —— 3D 透视悬浮平面摄影机
// ============================================================================
export type SpotlightMaskRect = { x: number; y: number; w: number; h: number };

export type PerspectivePlaneRigProps = {
  src?: string;
  renderContent?: () => React.ReactNode;
  sourceW: number;
  sourceH: number;
  focusSrcX: number;
  focusSrcY: number;
  zoom: number;
  centerX?: number;
  centerY?: number;
  planeW?: number;
  planeH?: number;
  perspectivePx?: number;
  rotateX?: number;
  rotateY?: number;
  rotateZ?: number;
  planeScale?: number;
  borderRadius?: number;
  opacity?: number;
  spotlight?: SpotlightMaskRect;
  spotlightOpacity?: number;
  spotlightAccent?: string;
  dimStrength?: number;
  children?: React.ReactNode;
  style?: React.CSSProperties;
};

export const PerspectivePlaneRig: React.FC<PerspectivePlaneRigProps> = ({
  src,
  renderContent,
  sourceW,
  sourceH,
  focusSrcX,
  focusSrcY,
  zoom,
  centerX,
  centerY,
  planeW = 680,
  planeH = 400,
  perspectivePx = 1500,
  rotateX = 0,
  rotateY = 0,
  rotateZ = 0,
  planeScale = 1,
  borderRadius = 14,
  opacity = 1,
  spotlight,
  spotlightOpacity = 1,
  spotlightAccent = 'rgba(245, 158, 11, 1)',
  dimStrength = 0.36,
  children,
  style,
}) => {
  const frame = useCurrentFrame();
  const { width: videoW, height: videoH } = useVideoConfig();
  const resolvedCx = centerX ?? videoW / 2;
  const resolvedCy = centerY ?? videoH / 2;

  const safeZoom = Math.max(0.05, zoom);
  const halfVisW = planeW / (2 * safeZoom);
  const halfVisH = planeH / (2 * safeZoom);
  const safeFocusX = Math.min(Math.max(focusSrcX, halfVisW), Math.max(halfVisW, sourceW - halfVisW));
  const safeFocusY = Math.min(Math.max(focusSrcY, halfVisH), Math.max(halfVisH, sourceH - halfVisH));

  const imgTx = planeW / 2 - safeFocusX * safeZoom;
  const imgTy = planeH / 2 - safeFocusY * safeZoom;
  const pulse = 0.72 + 0.28 * Math.sin(frame * 0.16);

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        perspective: `${perspectivePx}px`,
        pointerEvents: 'none',
        opacity,
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: resolvedCx - planeW / 2,
          top: resolvedCy - planeH / 2,
          width: planeW,
          height: planeH,
          borderRadius,
          overflow: 'hidden',
          backgroundColor: '#FFFFFF',
          boxShadow:
            '0 32px 90px rgba(0, 0, 0, 0.72), 0 12px 30px rgba(0, 0, 0, 0.5), 0 0 0 1.5px rgba(255, 255, 255, 0.14)',
          transformStyle: 'preserve-3d',
          transform: `scale(${planeScale}) rotateX(${rotateX}deg) rotateY(${rotateY}deg) rotateZ(${rotateZ}deg)`,
          ...style,
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: sourceW,
            height: sourceH,
            transformOrigin: '0 0',
            transform: `translate3d(${imgTx.toFixed(2)}px, ${imgTy.toFixed(2)}px, 0) scale(${safeZoom})`,
          }}
        >
          {renderContent ? (
            renderContent()
          ) : src ? (
            <Img
              src={src}
              style={{ width: sourceW, height: sourceH, maxWidth: 'none', display: 'block' }}
            />
          ) : null}
          {children}
          {spotlight && spotlightOpacity > 0.01 && (
            <>
              <div
                style={{
                  position: 'absolute',
                  left: spotlight.x - 8,
                  top: spotlight.y - 6,
                  width: spotlight.w + 16,
                  height: spotlight.h + 12,
                  borderRadius: 8,
                  boxShadow: `0 0 0 2400px rgba(14, 11, 10, ${(dimStrength * spotlightOpacity).toFixed(3)})`,
                  pointerEvents: 'none',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  left: spotlight.x - 8,
                  top: spotlight.y - 6,
                  width: spotlight.w + 16,
                  height: spotlight.h + 12,
                  borderRadius: 8,
                  border: `2.5px solid ${spotlightAccent}`,
                  opacity: clamp01(0.82 * spotlightOpacity * pulse + 0.18 * spotlightOpacity),
                  boxShadow: `0 0 22px rgba(245, 158, 11, ${(0.45 * spotlightOpacity * pulse).toFixed(3)})`,
                  pointerEvents: 'none',
                }}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 6. SplitBladeWipe —— 斜切 polygon clipPath 光刃揭示算子
// ============================================================================
export type SplitBladeWipeProps = {
  progress: number;
  angleDeg?: number;
  direction?: 'left-to-right' | 'top-to-bottom';
  children: React.ReactNode;
  style?: React.CSSProperties;
};

function computeSplitBladePolygon(
  width: number,
  height: number,
  progress: number,
  angleDeg: number,
  direction: 'left-to-right' | 'top-to-bottom',
): string {
  const p = clamp01(progress);
  if (p <= 0) return 'polygon(0% 0%, 0% 0%, 0% 0%)';
  if (p >= 1) return 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)';

  const w = Math.max(1, width);
  const h = Math.max(1, height);
  const baseRad = direction === 'top-to-bottom' ? Math.PI / 2 : 0;
  const rad = baseRad + (angleDeg * Math.PI) / 180;
  const nx = Math.cos(rad);
  const ny = Math.sin(rad);
  const cx = w / 2;
  const cy = h / 2;
  const corners = [
    { x: 0, y: 0 },
    { x: w, y: 0 },
    { x: w, y: h },
    { x: 0, y: h },
  ];

  let minDot = Number.POSITIVE_INFINITY;
  let maxDot = Number.NEGATIVE_INFINITY;
  for (const c of corners) {
    const d = (c.x - cx) * nx + (c.y - cy) * ny;
    if (d < minDot) minDot = d;
    if (d > maxDot) maxDot = d;
  }
  const threshold = minDot + (maxDot - minDot) * p;
  const inside = (pt: { x: number; y: number }): boolean =>
    (pt.x - cx) * nx + (pt.y - cy) * ny <= threshold;

  const edged: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < corners.length; i += 1) {
    const cur = corners[i];
    const nxt = corners[(i + 1) % corners.length];
    const curIn = inside(cur);
    const nxtIn = inside(nxt);
    if (curIn) edged.push(cur);
    if (curIn !== nxtIn) {
      const a = (cur.x - cx) * nx + (cur.y - cy) * ny;
      const b = (nxt.x - cx) * nx + (nxt.y - cy) * ny;
      const t = Math.abs(b - a) < 1e-6 ? 0 : (threshold - a) / (b - a);
      edged.push({ x: cur.x + (nxt.x - cur.x) * t, y: cur.y + (nxt.y - cur.y) * t });
    }
  }
  if (edged.length < 3) return 'polygon(0% 0%, 0% 0%, 0% 0%)';
  const r3 = (v: number): number => Math.round(v * 1000) / 1000;
  return `polygon(${edged.map((pt) => `${r3((pt.x / w) * 100)}% ${r3((pt.y / h) * 100)}%`).join(', ')})`;
}

export const SplitBladeWipe: React.FC<SplitBladeWipeProps> = ({
  progress,
  angleDeg = 14,
  direction = 'left-to-right',
  children,
  style,
}) => {
  const { width, height } = useVideoConfig();
  const clipPath = computeSplitBladePolygon(width, height, progress, angleDeg, direction);

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        clipPath,
        WebkitClipPath: clipPath,
        willChange: 'clip-path',
        ...style,
      }}
    >
      {children}
    </div>
  );
};

// ============================================================================
// 7. ParallaxLayerStack —— 确定性 3D Z 轴视差叠层算子
// ============================================================================
export type ParallaxLayerItem = {
  depthPx: number;
  driftX?: number;
  driftY?: number;
  content: React.ReactNode;
};

export type ParallaxLayerStackProps = {
  progress: number;
  perspectivePx?: number;
  rotateXDeg?: number;
  rotateYDeg?: number;
  layers: ParallaxLayerItem[];
  style?: React.CSSProperties;
};

export const ParallaxLayerStack: React.FC<ParallaxLayerStackProps> = ({
  progress,
  perspectivePx = 1400,
  rotateXDeg = 0,
  rotateYDeg = 0,
  layers,
  style,
}) => {
  const p = clamp01(progress);
  const centered = p - 0.5;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        perspective: `${perspectivePx}px`,
        perspectiveOrigin: '50% 50%',
        overflow: 'hidden',
        ...style,
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transformStyle: 'preserve-3d',
          transform: `rotateX(${rotateXDeg.toFixed(3)}deg) rotateY(${rotateYDeg.toFixed(3)}deg)`,
        }}
      >
        {layers.map((layer, idx) => {
          const tx = layer.driftX !== undefined ? layer.driftX * p : layer.depthPx * 0.08 * centered;
          const ty = layer.driftY !== undefined ? layer.driftY * p : layer.depthPx * 0.04 * centered;
          return (
            <div
              key={idx}
              style={{
                position: 'absolute',
                inset: 0,
                transformStyle: 'preserve-3d',
                transform: `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, ${layer.depthPx.toFixed(2)}px)`,
              }}
            >
              {layer.content}
            </div>
          );
        })}
      </div>
    </div>
  );
};
