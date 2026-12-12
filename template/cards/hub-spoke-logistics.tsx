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

const SPOKES = [
  { name: '华北枢纽', stat: '日发 1,400 单', deg: -90 },
  { name: '东北分站', stat: '次日达 96%', deg: -45 },
  { name: '华东核心', stat: '日发 3,200 单', deg: 0 },
  { name: '东南海峡', stat: '周转 1.2 天', deg: 45 },
  { name: '华南大区', stat: '日发 2,800 单', deg: 90 },
  { name: '西南枢纽', stat: '破损 < 0.2%', deg: 135 },
  { name: '西北节点', stat: '运费降 40%', deg: 180 },
  { name: '华中中转', stat: '秒级回传', deg: 225 },
];

export const CONFIG = {
  title: '一盘中心化智能调度中枢，稳定辐射全网八大区域节点',
  hubTitle: '中央智能中枢',
  hubStat: '统一控盘 · 0 重复囤货',
  footerBar: '库存周转提速 3.4 倍 · 分发调拨全自动 · 区域损耗压低 62%',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function HubSpokeLogistics(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const hubP = spring({
    frame: Math.max(0, frame - 10),
    fps,
    config: { damping: 16, stiffness: 165 },
  });

  const footP = spring({
    frame: Math.max(0, frame - 88),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  const cx = 960;
  const cy = 535;
  const rx = 620;
  const ry = 278;
  const pulse = (frame % 36) / 36;

  return (
    <AbsoluteFill style={{ background: '#070E18', overflow: 'hidden' }}>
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
          background: 'radial-gradient(circle at 50% 50%, #10253D 0%, #060B14 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 48,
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

        {/* Radial Spoke Network SVG */}
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke="rgba(56, 189, 248, 0.14)" strokeWidth="2" strokeDasharray="10 10" />
          <ellipse cx={cx} cy={cy} rx={rx * 0.56} ry={ry * 0.56} fill="none" stroke="rgba(56, 189, 248, 0.12)" strokeWidth="2" />

          {SPOKES.map((sp, i) => {
            const rad = (sp.deg * Math.PI) / 180;
            const tx = cx + Math.cos(rad) * rx;
            const ty = cy + Math.sin(rad) * ry;
            const lp = interpolate(frame, [20 + i * 5, 42 + i * 5], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.out(Easing.cubic),
            });
            const px = interpolate(pulse, [0, 1], [cx, tx]);
            const py = interpolate(pulse, [0, 1], [cy, ty]);
            const len = Math.hypot(tx - cx, ty - cy);

            return (
              <g key={i}>
                <line
                  x1={cx}
                  y1={cy}
                  x2={tx}
                  y2={ty}
                  stroke="#38BDF8"
                  strokeWidth="4"
                  strokeOpacity="0.65"
                  strokeDasharray={len}
                  strokeDashoffset={(1 - lp) * len}
                />
                {lp > 0.85 && <circle cx={px} cy={py} r="7.5" fill="#34D399" />}
              </g>
            );
          })}
        </svg>

        {/* Central Hub Card */}
        <div
          style={{
            position: 'absolute',
            left: cx,
            top: cy,
            width: 340,
            height: 210,
            borderRadius: 28,
            background: 'linear-gradient(145deg, #0369A1 0%, #0F172A 100%)',
            border: '3.5px solid #38BDF8',
            boxShadow: '0 0 64px rgba(56, 189, 248, 0.4)',
            transform: `translate(-50%, -50%) scale(${0.84 + hubP * 0.16})`,
            opacity: hubP,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            zIndex: 5,
          }}
        >
          <div style={{ fontSize: 34, fontWeight: 900, color: '#FFFFFF', marginBottom: 10 }}>
            {cfg.hubTitle}
          </div>
          <div
            style={{
              padding: '6px 16px',
              borderRadius: 999,
              background: 'rgba(16, 185, 129, 0.2)',
              border: '1.5px solid #34D399',
              fontSize: 20,
              fontWeight: 900,
              color: '#6EE7B7',
            }}
          >
            {cfg.hubStat}
          </div>
        </div>

        {/* 8 Satellite Node Cards */}
        {SPOKES.map((sp, i) => {
          const rad = (sp.deg * Math.PI) / 180;
          const tx = cx + Math.cos(rad) * rx;
          const ty = cy + Math.sin(rad) * ry;
          const p = spring({
            frame: Math.max(0, frame - (30 + i * 5)),
            fps,
            config: { damping: 16, stiffness: 170 },
          });

          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: tx,
                top: ty,
                width: 248,
                padding: '16px 20px',
                borderRadius: 16,
                background: 'rgba(15, 23, 42, 0.94)',
                border: '2px solid #38BDF8',
                boxShadow: '0 14px 32px rgba(0, 0, 0, 0.45)',
                transform: `translate(-50%, -50%) scale(${0.86 + p * 0.14})`,
                opacity: p,
                textAlign: 'center',
                boxSizing: 'border-box',
                zIndex: 4,
              }}
            >
              <div style={{ fontSize: 25, fontWeight: 900, color: '#F8FAFC', marginBottom: 4 }}>
                {sp.name}
              </div>
              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 20,
                  fontWeight: 900,
                  color: '#34D399',
                }}
              >
                {sp.stat}
              </div>
            </div>
          );
        })}

        {/* Bottom Conclusion */}
        <div
          style={{
            position: 'absolute',
            left: 240,
            right: 240,
            bottom: 46,
            padding: '18px 42px',
            borderRadius: 16,
            background: 'rgba(16, 185, 129, 0.16)',
            border: '2px solid #34D399',
            textAlign: 'center',
            fontSize: 29,
            fontWeight: 900,
            color: '#ECFDF5',
            opacity: footP,
            transform: `translateY(${(1 - footP) * 16}px)`,
          }}
        >
          {cfg.footerBar}
        </div>
      </div>
    </AbsoluteFill>
  );
}
