import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 114,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '一单接着一单滚出的稳定基本盘',
  targetCount: 1240,
  unit: '单',
  subNote: '30 天累计自动交付 · 复购贡献 42%',
  accentColor: '#D9481E',
  background: '#FAF9F4',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function TallyMarksVolume(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const tallyP = interpolate(frame, [10, 66], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const stampPop = spring({
    frame: Math.max(0, frame - 66),
    fps,
    config: { damping: 12, stiffness: 200 },
  });

  const cols = 5;
  const rows = 4;
  const totalGroups = cols * rows; // 20 groups = 100 strokes
  const totalStrokes = totalGroups * 5;
  const drawnStrokes = tallyP * totalStrokes;
  const currentNum = Math.round(cfg.targetCount * tallyP);

  return (
    <AbsoluteFill style={{ background: cfg.background, overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: 1920,
          height: 1080,
          marginLeft: -960,
          marginTop: -540,
          transform: `scale(${scale})`,
          transformOrigin: 'center center',
          background: 'radial-gradient(ellipse 86% 76% at 50% 40%, #FAF9F4 0%, #EAE5D9 88%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 84,
            left: 130,
            right: 130,
            fontSize: 58,
            fontWeight: 900,
            color: '#18181B',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Left Tally Matrix */}
        <svg
          width={960}
          height={680}
          style={{ position: 'absolute', left: 130, top: 230, overflow: 'visible' }}
        >
          {Array.from({ length: totalGroups }).map((_, gIdx) => {
            const c = gIdx % cols;
            const r = Math.floor(gIdx / cols);
            const gx = c * 185;
            const gy = r * 162;
            const groupComplete = drawnStrokes >= gIdx * 5 + 5;

            return (
              <g key={`tg-${gIdx}`} transform={`translate(${gx}, ${gy})`}>
                {[0, 1, 2, 3].map((sIdx) => {
                  const strokeIdx = gIdx * 5 + sIdx;
                  const p = Math.max(0, Math.min(1, drawnStrokes - strokeIdx));
                  if (p <= 0) return null;
                  const sx = sIdx * 28 + 10;
                  return (
                    <line
                      key={`st-${sIdx}`}
                      x1={sx}
                      y1={14}
                      x2={sx}
                      y2={14 + 92 * p}
                      stroke="#18181B"
                      strokeWidth={9}
                      strokeLinecap="round"
                    />
                  );
                })}
                {(() => {
                  const slashIdx = gIdx * 5 + 4;
                  const p = Math.max(0, Math.min(1, drawnStrokes - slashIdx));
                  if (p <= 0) return null;
                  return (
                    <line
                      x1={-4}
                      y1={96}
                      x2={-4 + 114 * p}
                      y2={96 - 72 * p}
                      stroke={groupComplete ? cfg.accentColor : '#EA580C'}
                      strokeWidth={10}
                      strokeLinecap="round"
                    />
                  );
                })()}
              </g>
            );
          })}
        </svg>

        {/* Right Hero Counter */}
        <div
          style={{
            position: 'absolute',
            left: 1140,
            right: 130,
            top: 310,
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
          }}
        >
          <div style={{ fontSize: 30, fontWeight: 800, color: '#64748B', opacity: titlePop }}>
            累计真实交付量
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 16 }}>
            <span
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 168,
                fontWeight: 900,
                lineHeight: 0.95,
                color: frame >= 66 ? cfg.accentColor : '#18181B',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {currentNum.toLocaleString('zh-CN')}
            </span>
            <span style={{ fontSize: 46, fontWeight: 900, color: '#18181B' }}>{cfg.unit}</span>
          </div>

          <div
            style={{
              marginTop: 14,
              padding: '22px 28px',
              borderRadius: 18,
              background: '#18181B',
              color: '#FACC15',
              fontSize: 30,
              fontWeight: 800,
              opacity: stampPop,
              transform: `scale(${0.86 + 0.14 * stampPop})`,
              transformOrigin: 'left center',
            }}
          >
            {cfg.subNote}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
