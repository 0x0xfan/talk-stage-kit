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

type NoteItem = {
  text: string;
  side: 'left' | 'right';
  slot: number;
  sx: number;
  sy: number;
  srot: number;
  bg: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

const NOTES: NoteItem[] = [
  { text: '纠结 Logo 配色美丑', side: 'left', slot: 0, sx: 260, sy: 240, srot: -9, bg: '#E2E8F0' },
  { text: '想一步到位做大平台', side: 'left', slot: 1, sx: 880, sy: 220, srot: 7, bg: '#FDE2E4' },
  { text: '花两周挑完美办公工具', side: 'left', slot: 2, sx: 560, sy: 560, srot: -5, bg: '#E0E7FF' },
  { text: '帮客户 5 分钟出结果', side: 'right', slot: 0, sx: 1180, sy: 260, srot: 8, bg: '#FEF08A' },
  { text: '把复杂操作缩成一步', side: 'right', slot: 1, sx: 1420, sy: 480, srot: -7, bg: '#FDE047' },
  { text: '按结果清晰透明算账', side: 'right', slot: 2, sx: 920, sy: 620, srot: 5, bg: '#FEF9C3' },
];

export const CONFIG = {
  title: '一团乱麻的需求里，真正值钱的只有右边这三张',
  leftHeader: '表面伪痛点（耗尽精力）',
  rightHeader: '真实硬刚需（直接变现）',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
};

export default function StickyNoteCluster(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const zoneP = interpolate(frame, [26, 48], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const sortP = interpolate(frame, [34, 76], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const verdictP = interpolate(frame, [82, 102], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  return (
    <AbsoluteFill style={{ background: '#1E242B', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 40%, #2D3540 0%, #171C22 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 62,
            left: 120,
            right: 120,
            textAlign: 'center',
            fontSize: 48,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Left & Right sorting zones */}
        <div
          style={{
            position: 'absolute',
            left: 140,
            top: 176,
            width: 780,
            height: 810,
            borderRadius: 24,
            background: 'rgba(15, 23, 42, 0.45)',
            border: '2px dashed rgba(148, 163, 184, 0.35)',
            padding: '28px 36px',
            boxSizing: 'border-box',
            opacity: zoneP,
          }}
        >
          <div style={{ fontSize: 30, fontWeight: 900, color: '#94A3B8', textAlign: 'center' }}>
            {cfg.leftHeader}
          </div>
        </div>

        <div
          style={{
            position: 'absolute',
            right: 140,
            top: 176,
            width: 780,
            height: 810,
            borderRadius: 24,
            background: 'rgba(234, 179, 8, 0.08)',
            border: '3px solid rgba(250, 204, 21, 0.55)',
            padding: '28px 36px',
            boxSizing: 'border-box',
            opacity: zoneP,
          }}
        >
          <div style={{ fontSize: 30, fontWeight: 900, color: '#FDE047', textAlign: 'center' }}>
            {cfg.rightHeader}
          </div>
        </div>

        {/* Sticky Notes */}
        {NOTES.map((n, idx) => {
          const pop = spring({
            frame: Math.max(0, frame - (6 + idx * 3)),
            fps,
            config: { damping: 16, stiffness: 170 },
          });
          const tx = n.side === 'left' ? 210 : 1070;
          const ty = 266 + n.slot * 230;
          const x = interpolate(sortP, [0, 1], [n.sx, tx]);
          const y = interpolate(sortP, [0, 1], [n.sy, ty]);
          const rot = interpolate(sortP, [0, 1], [n.srot, n.side === 'left' ? -0.6 : 0.6]);
          const dim = n.side === 'left' ? 1 - verdictP * 0.52 : 1;

          return (
            <div
              key={idx}
              style={{
                position: 'absolute',
                left: x,
                top: y,
                width: 640,
                height: 186,
                background: n.bg,
                borderRadius: 8,
                padding: '32px 38px',
                boxSizing: 'border-box',
                boxShadow: '0 16px 32px rgba(0, 0, 0, 0.38)',
                transform: `rotate(${rot}deg) scale(${0.88 + pop * 0.12})`,
                opacity: pop * dim,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              {/* Folded bottom-right corner illusion */}
              <div
                style={{
                  position: 'absolute',
                  right: 0,
                  bottom: 0,
                  width: 32,
                  height: 32,
                  background: 'linear-gradient(135deg, rgba(0,0,0,0.12) 50%, #1E242B 50%)',
                }}
              />
              <span
                style={{
                  fontSize: 36,
                  fontWeight: 900,
                  color: '#1E293B',
                  textDecoration: n.side === 'left' && verdictP > 0.6 ? 'line-through' : 'none',
                }}
              >
                {n.text}
              </span>
              <span
                style={{
                  fontSize: 34,
                  fontWeight: 900,
                  color: n.side === 'left' ? '#DC2626' : '#15803D',
                  opacity: verdictP,
                }}
              >
                {n.side === 'left' ? '✕' : '✓'}
              </span>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
}
