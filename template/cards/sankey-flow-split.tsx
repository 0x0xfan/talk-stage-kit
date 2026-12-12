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
  durationInFrames: 135,
};

export type SankeyBranch = {
  label: string;
  pct: number;
  detail: string;
  color: string;
  highlight?: boolean;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_BRANCHES: SankeyBranch[] = [
  { label: '高客单复购池', pct: 22, detail: '贡献 74% 净利', color: '#F59E0B', highlight: true },
  { label: '平价走量成交', pct: 36, detail: '微利跑量稳盘', color: '#38BDF8' },
  { label: '无效比价流失', pct: 42, detail: '纯耗客服需过滤', color: '#64748B' },
];

export const CONFIG = {
  title: '100% 流量进来，真正赚到钱的是哪一块？',
  sourceLabel: '总咨询盘子',
  sourceValue: '100%',
  branches: DEFAULT_BRANCHES,
  background: '#0B1120',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function SankeyFlowSplit(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const branches = (cfg.branches.length >= 2 ? cfg.branches : DEFAULT_BRANCHES).slice(0, 4);
  const sumPct = branches.reduce((acc, b) => acc + Math.max(1, b.pct), 0);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const srcPop = spring({
    frame: Math.max(0, frame - (cfg.startFrame + 5)),
    fps,
    config: { damping: 16, stiffness: 165 },
  });

  const flowP = interpolate(frame, [18, 70], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const srcX = 240;
  const srcW = 64;
  const srcTop = 270;
  const srcH = 560;
  const dstX = 1230;
  const dstW = 48;
  const gap = 46;
  const totalBranchH = srcH;
  const startY = 230;

  let curSrcY = srcTop;
  let curDstY = startY;

  const ribbons = branches.map((b, idx) => {
    const ratio = Math.max(1, b.pct) / sumPct;
    const h = srcH * ratio;
    const sy0 = curSrcY;
    const sy1 = curSrcY + h;
    curSrcY = sy1;

    const dy0 = curDstY + idx * gap;
    const dy1 = dy0 + Math.max(46, totalBranchH * ratio);
    curDstY += totalBranchH * ratio;

    const x0 = srcX + srcW;
    const x1 = dstX;
    const cx1 = x0 + (x1 - x0) * 0.48;
    const cx2 = x0 + (x1 - x0) * 0.52;

    const d = [
      `M ${x0} ${sy0}`,
      `C ${cx1} ${sy0}, ${cx2} ${dy0}, ${x1} ${dy0}`,
      `L ${x1} ${dy1}`,
      `C ${cx2} ${dy1}, ${cx1} ${sy1}, ${x0} ${sy1}`,
      'Z',
    ].join(' ');

    return { branch: b, d, dy0, dy1, h: dy1 - dy0 };
  });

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
          background: 'radial-gradient(ellipse 85% 75% at 50% 45%, #162238 0%, #0B1120 78%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 84,
            left: 110,
            right: 110,
            fontSize: 58,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Source Block */}
        <div
          style={{
            position: 'absolute',
            left: srcX,
            top: srcTop,
            width: srcW,
            height: srcH,
            borderRadius: 14,
            background: 'linear-gradient(180deg, #3B82F6 0%, #1D4ED8 100%)',
            border: '2px solid rgba(147, 197, 253, 0.5)',
            boxShadow: '0 16px 40px rgba(37, 99, 235, 0.3)',
            transformOrigin: 'center center',
            transform: `scaleY(${srcPop})`,
            opacity: srcPop,
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: 70,
            top: srcTop + srcH / 2 - 58,
            width: 150,
            textAlign: 'right',
            opacity: srcPop,
          }}
        >
          <div style={{ fontSize: 28, fontWeight: 800, color: '#94A3B8' }}>{cfg.sourceLabel}</div>
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 54,
              fontWeight: 900,
              color: '#F8FAFC',
              marginTop: 6,
            }}
          >
            {cfg.sourceValue}
          </div>
        </div>

        {/* Ribbons SVG with progressive horizontal clip */}
        <svg
          width={1920}
          height={1080}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          <defs>
            <clipPath id="sankey-wipe">
              <rect
                x={srcX + srcW}
                y={0}
                width={(dstX - (srcX + srcW)) * flowP}
                height={1080}
              />
            </clipPath>
          </defs>
          <g clipPath="url(#sankey-wipe)">
            {ribbons.map((r, idx) => (
              <path
                key={`sk-r-${idx}`}
                d={r.d}
                fill={r.branch.color}
                fillOpacity={r.branch.highlight ? 0.56 : 0.28}
                stroke={r.branch.color}
                strokeOpacity={r.branch.highlight ? 0.95 : 0.45}
                strokeWidth={2}
              />
            ))}
          </g>
        </svg>

        {/* Destination Bars & Labels */}
        {ribbons.map((r, idx) => {
          const dstPop = spring({
            frame: Math.max(0, frame - (54 + idx * 8)),
            fps,
            config: { damping: 14, stiffness: 175 },
          });
          const isH = Boolean(r.branch.highlight);

          return (
            <React.Fragment key={`sk-d-${idx}`}>
              <div
                style={{
                  position: 'absolute',
                  left: dstX,
                  top: r.dy0,
                  width: dstW,
                  height: r.h,
                  borderRadius: 12,
                  background: r.branch.color,
                  boxShadow: isH ? `0 0 32px ${r.branch.color}66` : 'none',
                  opacity: dstPop,
                  transform: `scaleX(${dstPop})`,
                  transformOrigin: 'left center',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  left: dstX + dstW + 32,
                  top: r.dy0 + r.h / 2 - 46,
                  width: 520,
                  opacity: dstPop,
                  transform: `translateX(${(1 - dstPop) * 20}px)`,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 18 }}>
                  <span
                    style={{
                      fontFamily: cfg.monoFontFamily,
                      fontSize: isH ? 58 : 46,
                      fontWeight: 900,
                      color: isH ? '#FACC15' : '#F8FAFC',
                    }}
                  >
                    {Math.round(r.branch.pct * dstPop)}%
                  </span>
                  <span
                    style={{
                      fontSize: isH ? 38 : 32,
                      fontWeight: 900,
                      color: isH ? '#FEF3C7' : '#E2E8F0',
                    }}
                  >
                    {r.branch.label}
                  </span>
                </div>
                <div
                  style={{
                    fontSize: 26,
                    fontWeight: 600,
                    color: isH ? '#FDE68A' : '#94A3B8',
                    marginTop: 4,
                  }}
                >
                  {r.branch.detail}
                </div>
              </div>
            </React.Fragment>
          );
        })}
      </div>
    </AbsoluteFill>
  );
}
