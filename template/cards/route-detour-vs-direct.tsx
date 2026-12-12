import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
  Audio,
  Sequence,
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
  title: '别人绕过四道弯路熬了半个月，直连方案两点一线直接穿透',
  startPoint: { x: 260, y: 760, label: '起点 · 需求发起' },
  endPoint: { x: 1640, y: 280, label: '终点 · 稳定复购收益' },
  detours: [
    { x: 460, y: 840, name: '人工逐条问价' },
    { x: 890, y: 830, name: '表格来回对账' },
    { x: 1220, y: 775, name: '手动发货等回复' },
    { x: 1510, y: 615, name: '反复核对售后' },
  ],
  directTag: '直连通道 · 省时 92% · 零人工绕路',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.6,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  curtain_whoosh: 'data:audio/mpeg;base64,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',
  coin_cash: 'data:audio/mpeg;base64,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',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  curtain_whoosh: 0.24,
  coin_cash: 0.48,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'curtain_whoosh', frame: 66, vol: 0.56 }, // 青绿直连线一箭穿透绕路障碍
  { name: 'coin_cash', frame: 84, vol: 0.6 }, // 省时 78% 成本减半对比徽章弹出
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.6, overrides }) => {
  const { fps, durationInFrames } = useVideoConfig();
  if (volume <= 0 || CARD_SFX_CUES.length === 0) return null;
  return (
    <>
      {CARD_SFX_CUES.map((c, idx) => {
        const src = overrides?.[c.name] ?? CARD_SFX_URIS[c.name];
        if (!src) return null;
        const durFrames = Math.min(
          Math.max(4, Math.ceil(((CARD_SFX_DURATIONS[c.name] ?? 0.25) + 0.08) * fps)),
          Math.max(1, durationInFrames - c.frame),
        );
        return (
          <Sequence key={`${c.name}-${c.frame}-${idx}`} from={c.frame} durationInFrames={durFrames} layout="none">
            <Audio src={src} volume={Math.max(0, Math.min(1, c.vol * volume))} playbackRate={c.rate ?? 1} />
          </Sequence>
        );
      })}
    </>
  );
};
// === END SFX ENGINE ===

export default function RouteDetourVsDirect(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const detourP = interpolate(frame, [16, 62], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const directP = interpolate(frame, [66, 98], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const badgeP = spring({
    frame: Math.max(0, frame - 84),
    fps,
    config: { damping: 16, stiffness: 175 },
  });

  const detourOpacity = interpolate(frame, [70, 92], [1, 0.45], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ background: '#0B121E', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 48%, #132238 0%, #070C15 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        {/* Urban Street Map Grid */}
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          {/* Orthogonal city grid */}
          {[220, 340, 460, 580, 700, 820].map((y, i) => (
            <line key={`hy-${i}`} x1="120" y1={y} x2="1800" y2={y} stroke="rgba(148, 163, 184, 0.1)" strokeWidth="2" />
          ))}
          {[260, 460, 660, 860, 1060, 1260, 1460, 1660].map((x, i) => (
            <line key={`vx-${i}`} x1={x} y1="160" x2={x} y2="920" stroke="rgba(148, 163, 184, 0.1)" strokeWidth="2" />
          ))}

          {/* Red Winding Detour Path */}
          <path
            d="M 260 760 L 460 840 L 890 830 L 1220 775 L 1510 615 L 1640 280"
            fill="none"
            stroke="#EF4444"
            strokeWidth="7"
            strokeDasharray="16 12"
            strokeOpacity={detourOpacity}
            strokeDashoffset={(1 - detourP) * 1800}
          />
          {cfg.detours.map((d, di) => {
            const p = interpolate(detourP, [0.15 + di * 0.18, 0.25 + di * 0.18], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            return (
              <circle
                key={di}
                cx={d.x}
                cy={d.y}
                r="14"
                fill="#1E293B"
                stroke="#EF4444"
                strokeWidth="5"
                opacity={p * detourOpacity}
              />
            );
          })}

          {/* Direct Laser Beam Route (A -> B) */}
          <line
            x1={cfg.startPoint.x}
            y1={cfg.startPoint.y}
            x2={interpolate(directP, [0, 1], [cfg.startPoint.x, cfg.endPoint.x])}
            y2={interpolate(directP, [0, 1], [cfg.startPoint.y, cfg.endPoint.y])}
            stroke="#10B981"
            strokeWidth="26"
            strokeOpacity="0.24"
            strokeLinecap="round"
          />
          <line
            x1={cfg.startPoint.x}
            y1={cfg.startPoint.y}
            x2={interpolate(directP, [0, 1], [cfg.startPoint.x, cfg.endPoint.x])}
            y2={interpolate(directP, [0, 1], [cfg.startPoint.y, cfg.endPoint.y])}
            stroke="#34D399"
            strokeWidth="10"
            strokeLinecap="round"
          />

          {/* Origin & Destination Pins */}
          <circle cx={cfg.startPoint.x} cy={cfg.startPoint.y} r="22" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="5" />
          <circle cx={cfg.endPoint.x} cy={cfg.endPoint.y} r="26" fill="#10B981" stroke="#FFFFFF" strokeWidth="5" />
        </svg>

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

        {/* Start & End Labels */}
        <div
          style={{
            position: 'absolute',
            left: 120,
            top: 635,
            padding: '14px 26px',
            borderRadius: 14,
            background: '#0F172A',
            border: '2px solid #38BDF8',
            fontSize: 27,
            fontWeight: 900,
            color: '#E0F2FE',
          }}
        >
          ● {cfg.startPoint.label}
        </div>

        <div
          style={{
            position: 'absolute',
            right: 110,
            top: 170,
            padding: '14px 28px',
            borderRadius: 14,
            background: '#064E3B',
            border: '2.5px solid #34D399',
            fontSize: 28,
            fontWeight: 900,
            color: '#ECFDF5',
          }}
        >
          ★ {cfg.endPoint.label}
        </div>

        {/* Detour Stop Tags */}
        {cfg.detours.map((d, di) => {
          const p = interpolate(detourP, [0.15 + di * 0.18, 0.25 + di * 0.18], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          return (
            <div
              key={di}
              style={{
                position: 'absolute',
                left: d.x - 110,
                top: d.y + 26,
                width: 220,
                padding: '10px 14px',
                borderRadius: 10,
                background: 'rgba(127, 29, 29, 0.85)',
                border: '1.5px solid #EF4444',
                textAlign: 'center',
                fontSize: 22,
                fontWeight: 800,
                color: '#FECACA',
                opacity: p * detourOpacity,
              }}
            >
              {d.name}
            </div>
          );
        })}

        {/* Direct Center Badge on the Straight Line */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 472,
            transform: `translate(-50%, -50%) rotate(-19deg) scale(${0.85 + badgeP * 0.15})`,
            padding: '18px 42px',
            borderRadius: 18,
            background: '#10B981',
            color: '#022C22',
            fontSize: 34,
            fontWeight: 900,
            boxShadow: '0 20px 50px rgba(16, 185, 129, 0.45)',
            opacity: badgeP,
            whiteSpace: 'nowrap',
          }}
        >
          ⚡ {cfg.directTag}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
