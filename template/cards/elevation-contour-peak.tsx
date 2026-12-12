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
  durationInFrames: 138,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '脱离低价内卷泥潭：沿着差异化山脊线爬上高利润制高点',
  valleyText: '底层盆地：同质化拼低价（毛利 < 10%）',
  peakTag: '海拔 800m · 利润制高点',
  peakTitle: '独家自动服务体系 · 享 70% 定价权',
  waypoints: [
    { x: 500, y: 740, title: '海拔 200m · 跳出单纯卖货', trig: 28 },
    { x: 860, y: 565, title: '海拔 500m · 叠加省心工具链', trig: 50 },
    { x: 1210, y: 405, title: '海拔 800m · 占领复购制高点', trig: 72 },
  ],
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function ElevationContourPeak(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const climbP = interpolate(frame, [20, 88], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const flagP = spring({
    frame: Math.max(0, frame - 84),
    fps,
    config: { damping: 15, stiffness: 175 },
  });

  return (
    <AbsoluteFill style={{ background: '#0E1410', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 68% 36%, #1C2E21 0%, #0A100C 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 52,
            left: 110,
            right: 110,
            textAlign: 'center',
            fontSize: 45,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Topographic Contour Lines + Climbing Route SVG */}
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          {/* Organic nested elevation contours centering toward top-right peak (1320, 390) */}
          <ellipse cx="1160" cy="480" rx="720" ry="380" transform="rotate(-14 1160 480)" fill="rgba(52, 211, 153, 0.04)" stroke="rgba(110, 231, 183, 0.16)" strokeWidth="2.5" />
          <ellipse cx="1210" cy="450" rx="560" ry="300" transform="rotate(-14 1210 450)" fill="rgba(52, 211, 153, 0.05)" stroke="rgba(110, 231, 183, 0.22)" strokeWidth="2.5" />
          <ellipse cx="1250" cy="425" rx="410" ry="225" transform="rotate(-14 1250 425)" fill="rgba(52, 211, 153, 0.06)" stroke="rgba(110, 231, 183, 0.28)" strokeWidth="2.5" />
          <ellipse cx="1280" cy="405" rx="270" ry="150" transform="rotate(-14 1280 405)" fill="rgba(245, 158, 11, 0.08)" stroke="rgba(251, 191, 36, 0.42)" strokeWidth="3" />
          <ellipse cx="1305" cy="390" rx="145" ry="82" transform="rotate(-14 1305 390)" fill="rgba(245, 158, 11, 0.16)" stroke="#FBBF24" strokeWidth="3.5" />

          {/* Valley dark zone in bottom-left */}
          <ellipse cx="360" cy="790" rx="240" ry="110" fill="rgba(239, 68, 68, 0.1)" stroke="rgba(248, 113, 113, 0.4)" strokeWidth="2.5" strokeDasharray="10 8" />

          {/* Ridge Climbing Path */}
          <path
            d="M 320 790 Q 410 780 500 740 Q 680 660 860 565 Q 1040 475 1210 405"
            fill="none"
            stroke="#F97316"
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={1300}
            strokeDashoffset={(1 - climbP) * 1300}
          />

          {/* Waypoint circles */}
          <circle cx="320" cy="790" r="14" fill="#EF4444" stroke="#FFFFFF" strokeWidth="3" />
          {cfg.waypoints.map((w, wi) => {
            const p = spring({
              frame: Math.max(0, frame - w.trig),
              fps,
              config: { damping: 14, stiffness: 180 },
            });
            return (
              <circle
                key={wi}
                cx={w.x}
                cy={w.y}
                r={wi === 2 ? 18 : 13}
                fill={wi === 2 ? '#FBBF24' : '#FB923C'}
                stroke="#FFFFFF"
                strokeWidth="4"
                opacity={p}
              />
            );
          })}

          {/* Summit Flag Pole */}
          {flagP > 0.1 && (
            <g transform={`translate(1210, 405) scale(${flagP})`}>
              <line x1="0" y1="0" x2="0" y2="-115" stroke="#FEF08A" strokeWidth="6" strokeLinecap="round" />
              <polygon points="0,-115 96,-88 0,-60" fill="#F59E0B" />
            </g>
          )}
        </svg>

        {/* Bottom-left Red Ocean Valley Tag */}
        <div
          style={{
            position: 'absolute',
            left: 110,
            bottom: 84,
            padding: '16px 28px',
            borderRadius: 14,
            background: 'rgba(127, 29, 29, 0.85)',
            border: '2px solid #EF4444',
            fontSize: 25,
            fontWeight: 900,
            color: '#FECACA',
          }}
        >
          ▼ {cfg.valleyText}
        </div>

        {/* Waypoint Cards */}
        {cfg.waypoints.slice(0, 2).map((w, wi) => {
          const p = spring({
            frame: Math.max(0, frame - w.trig),
            fps,
            config: { damping: 16, stiffness: 170 },
          });
          return (
            <div
              key={wi}
              style={{
                position: 'absolute',
                left: w.x - 160,
                top: w.y + 28,
                padding: '12px 22px',
                borderRadius: 12,
                background: 'rgba(15, 23, 42, 0.92)',
                border: '1.5px solid #FB923C',
                fontSize: 23,
                fontWeight: 900,
                color: '#FFEDD5',
                opacity: p,
                transform: `translateY(${(1 - p) * 10}px)`,
                whiteSpace: 'nowrap',
              }}
            >
              {w.title}
            </div>
          );
        })}

        {/* Summit Peak Callout Card (Right) */}
        <div
          style={{
            position: 'absolute',
            right: 76,
            top: 230,
            width: 465,
            padding: '32px 34px',
            borderRadius: 22,
            background: 'linear-gradient(155deg, rgba(245, 158, 11, 0.24) 0%, rgba(15, 23, 42, 0.95) 100%)',
            border: '2.5px solid #FBBF24',
            boxShadow: '0 24px 56px rgba(245, 158, 11, 0.3)',
            boxSizing: 'border-box',
            opacity: flagP,
            transform: `translateY(${(1 - flagP) * 18}px)`,
          }}
        >
          <div
            style={{
              display: 'inline-block',
              padding: '6px 16px',
              borderRadius: 999,
              background: '#F59E0B',
              color: '#111827',
              fontFamily: cfg.monoFontFamily,
              fontSize: 20,
              fontWeight: 900,
              marginBottom: 14,
            }}
          >
            {cfg.peakTag}
          </div>
          <div style={{ fontSize: 34, fontWeight: 900, color: '#FEFCE8', lineHeight: 1.35 }}>
            {cfg.peakTitle}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
