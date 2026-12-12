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
  durationInFrames: 120,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

export const CONFIG = {
  title: '真正赚钱的缝隙在交叉点',
  leftLabel: '高频刚需痛点',
  leftSub: '客户急着解决、愿付溢价',
  rightLabel: '零边际自动化',
  rightSub: '脚本批量交付、边际成本近零',
  centerLabel: '高毛利缝隙',
  bottomNote: '避开纯体力红海，只做两条曲线重合的交叉带',
  leftColor: '#2563EB',
  rightColor: '#D9481E',
  centerColor: '#F59E0B',
  background: '#EEF2F7',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
};

export default function VennMergeInsight(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titleEnter = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const ringsEnter = spring({
    frame: Math.max(0, frame - (cfg.startFrame + 6)),
    fps,
    config: { damping: 16, stiffness: 135 },
  });

  const mergeP = interpolate(frame, [24, 52], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const centerPop = spring({
    frame: Math.max(0, frame - 46),
    fps,
    config: { damping: 13, stiffness: 185 },
  });

  const notePop = spring({
    frame: Math.max(0, frame - 60),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const spreadX = 330 - mergeP * 145;
  const ringR = 250;
  const cx = 960;
  const cy = 530;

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
          background: 'linear-gradient(155deg, #F7F9FC 0%, #EEF2F7 55%, #E3EAF3 100%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage:
              'radial-gradient(rgba(24,24,27,0.08) 1.5px, transparent 1.5px)',
            backgroundSize: '40px 40px',
          }}
        />

        <div
          style={{
            position: 'absolute',
            top: 84,
            left: 120,
            right: 120,
            textAlign: 'center',
            fontSize: 60,
            fontWeight: 900,
            color: '#18181B',
            opacity: titleEnter,
            transform: `translateY(${(1 - titleEnter) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        <svg
          width={1920}
          height={1080}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          <defs>
            <clipPath id="venn-left-clip">
              <circle cx={cx - spreadX} cy={cy} r={ringR} />
            </clipPath>
          </defs>

          <g opacity={ringsEnter} transform={`translate(0, ${(1 - ringsEnter) * 20})`}>
            <circle
              cx={cx - spreadX}
              cy={cy}
              r={ringR}
              fill="rgba(37, 99, 235, 0.14)"
              stroke={cfg.leftColor}
              strokeWidth={4}
            />
            <circle
              cx={cx + spreadX}
              cy={cy}
              r={ringR}
              fill="rgba(217, 72, 30, 0.14)"
              stroke={cfg.rightColor}
              strokeWidth={4}
            />
            <g clipPath="url(#venn-left-clip)" opacity={mergeP}>
              <circle
                cx={cx + spreadX}
                cy={cy}
                r={ringR}
                fill="rgba(245, 158, 11, 0.34)"
                stroke={cfg.centerColor}
                strokeWidth={5}
              />
            </g>
          </g>
        </svg>

        {/* Left label */}
        <div
          style={{
            position: 'absolute',
            left: cx - spreadX - 245,
            top: cy - 68,
            width: 280,
            textAlign: 'center',
            opacity: ringsEnter,
          }}
        >
          <div style={{ fontSize: 40, fontWeight: 900, color: cfg.leftColor }}>
            {cfg.leftLabel}
          </div>
          <div style={{ fontSize: 26, fontWeight: 600, color: '#475569', marginTop: 10 }}>
            {cfg.leftSub}
          </div>
        </div>

        {/* Right label */}
        <div
          style={{
            position: 'absolute',
            left: cx + spreadX - 35,
            top: cy - 68,
            width: 280,
            textAlign: 'center',
            opacity: ringsEnter,
          }}
        >
          <div style={{ fontSize: 40, fontWeight: 900, color: cfg.rightColor }}>
            {cfg.rightLabel}
          </div>
          <div style={{ fontSize: 26, fontWeight: 600, color: '#475569', marginTop: 10 }}>
            {cfg.rightSub}
          </div>
        </div>

        {/* Center intersection pill */}
        <div
          style={{
            position: 'absolute',
            left: cx - 150,
            top: cy - 42,
            width: 300,
            height: 84,
            borderRadius: 999,
            background: '#18181B',
            color: '#FACC15',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 38,
            fontWeight: 900,
            boxShadow: '0 18px 44px rgba(24, 24, 27, 0.28)',
            border: `3px solid ${cfg.centerColor}`,
            opacity: centerPop,
            transform: `scale(${0.65 + 0.35 * centerPop})`,
          }}
        >
          {cfg.centerLabel}
        </div>

        {/* Bottom summary */}
        <div
          style={{
            position: 'absolute',
            bottom: 130,
            left: 200,
            right: 200,
            textAlign: 'center',
            fontSize: 34,
            fontWeight: 800,
            color: '#1E293B',
            opacity: notePop,
            transform: `translateY(${(1 - notePop) * 16}px)`,
          }}
        >
          {cfg.bottomNote}
        </div>
      </div>
    </AbsoluteFill>
  );
}
