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
  durationInFrames: 135,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '高手做生意，都是先把臃肿低效的环节狠狠压扁',
  rawTags: ['冗长沟通', '重复手填', '低价值杂活', '无效等待'],
  pureTitle: '高纯度核心交付：一步直达结果',
  pureSub: '冗余耗时压掉 88% · 单客净利反向拉满',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.72,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  meter_rise: 'data:audio/mpeg;base64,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',
  heavy_press: 'data:audio/mpeg;base64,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',
  coin_cash: 'data:audio/mpeg;base64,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',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  meter_rise: 0.48,
  heavy_press: 0.36,
  coin_cash: 0.48,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'meter_rise', frame: 22, vol: 0.48 }, // 重型液压头下压压力表飙红
  { name: 'heavy_press', frame: 62, vol: 0.8 }, // 轰然压扁泡沫提纯为高密度黄金块
  { name: 'coin_cash', frame: 78, vol: 0.62 }, // 高密度黄金核心块出炉定格
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.72, overrides }) => {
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

export default function HydraulicPressCompress(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  // Downstroke [22..64], slight lift [70..92]
  const pressDown = interpolate(frame, [22, 64], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const liftUp = interpolate(frame, [70, 92], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const blockH = interpolate(pressDown, [0, 1], [370, 130]);
  const headBottomY = interpolate(pressDown, [0, 1], [390, 680]) - liftUp * 110;
  const gaugeDeg = interpolate(pressDown, [0, 1], [-115, 70]) - liftUp * 80;
  const tons = Math.round(interpolate(pressDown, [0, 1], [0, 1200]) * (1 - liftUp * 0.65));

  const isPure = frame >= 64;

  const badgeP = spring({
    frame: Math.max(0, frame - 78),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  return (
    <AbsoluteFill style={{ background: '#0E131B', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 45%, #1F2937 0%, #090D14 100%)',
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

        {/* Left Hydraulic Gauge */}
        <div
          style={{
            position: 'absolute',
            left: 120,
            top: 340,
            width: 280,
            padding: '32px 26px',
            borderRadius: 24,
            background: '#0F172A',
            border: '2.5px solid #334155',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <div style={{ fontSize: 22, fontWeight: 800, color: '#94A3B8' }}>液压提纯压强</div>
          <svg width="180" height="110" viewBox="0 0 180 110">
            <path d="M 20 95 A 70 70 0 0 1 160 95" fill="none" stroke="#334155" strokeWidth="14" strokeLinecap="round" />
            <path d="M 115 30 A 70 70 0 0 1 160 95" fill="none" stroke="#EF4444" strokeWidth="14" strokeLinecap="round" />
            <g transform={`translate(90, 95) rotate(${gaugeDeg})`}>
              <line x1="0" y1="0" x2="0" y2="-56" stroke="#FACC15" strokeWidth="6" strokeLinecap="round" />
            </g>
            <circle cx="90" cy="95" r="10" fill="#F8FAFC" />
          </svg>
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 42,
              fontWeight: 900,
              color: pressDown > 0.7 ? '#F87171' : '#FACC15',
            }}
          >
            {tons} T
          </div>
        </div>

        {/* Center Steel Press Frame */}
        <div
          style={{
            position: 'absolute',
            left: 500,
            top: 170,
            width: 920,
            height: 750,
          }}
        >
          {/* Steel pillars */}
          <div style={{ position: 'absolute', left: 30, top: 0, width: 42, height: 690, background: '#475569', borderRadius: 8 }} />
          <div style={{ position: 'absolute', right: 30, top: 0, width: 42, height: 690, background: '#475569', borderRadius: 8 }} />
          {/* Top Beam */}
          <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 52, background: '#334155', borderRadius: 12, border: '2px solid #64748B' }} />
          {/* Bottom Heavy Anvil Bed */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: 110,
              background: '#1E293B',
              borderRadius: 14,
              borderTop: '8px solid #64748B',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 24,
              fontWeight: 900,
              color: '#94A3B8',
              letterSpacing: '0.16em',
            }}
          >
            HYDRAULIC ANVIL · 降维锻造台
          </div>

          {/* Moving Hydraulic Piston + Hazard Plate */}
          <div
            style={{
              position: 'absolute',
              left: 400,
              top: 50,
              width: 120,
              height: Math.max(40, headBottomY - 170 - 50 - 54),
              background: 'linear-gradient(90deg, #94A3B8, #E2E8F0, #64748B)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: 110,
              right: 110,
              top: headBottomY - 170 - 56,
              height: 56,
              borderRadius: 10,
              background:
                'repeating-linear-gradient(-45deg, #FACC15 0px, #FACC15 24px, #1E293B 24px, #1E293B 48px)',
              border: '3px solid #FDE047',
              boxShadow: '0 14px 32px rgba(0,0,0,0.45)',
              zIndex: 5,
            }}
          />

          {/* Workpiece sitting on Anvil (top of anvil = 750 - 110 = 640) */}
          <div
            style={{
              position: 'absolute',
              left: 128,
              right: 128,
              bottom: 110,
              height: blockH,
              borderRadius: isPure ? 20 : 14,
              background: isPure
                ? 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)'
                : 'linear-gradient(180deg, #475569 0%, #334155 100%)',
              border: isPure ? '4px solid #FEF08A' : '3px solid #64748B',
              boxShadow: isPure ? '0 0 56px rgba(245, 158, 11, 0.55)' : 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0 36px',
              boxSizing: 'border-box',
              overflow: 'hidden',
            }}
          >
            {!isPure ? (
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 18,
                  justifyContent: 'center',
                  opacity: 1 - pressDown * 0.7,
                }}
              >
                {cfg.rawTags.map((tg, ti) => (
                  <span
                    key={ti}
                    style={{
                      padding: '12px 24px',
                      borderRadius: 10,
                      background: 'rgba(15, 23, 42, 0.65)',
                      color: '#CBD5E1',
                      fontSize: 28,
                      fontWeight: 800,
                    }}
                  >
                    {tg}
                  </span>
                ))}
              </div>
            ) : (
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 38, fontWeight: 900, color: '#111827' }}>
                  ★ {cfg.pureTitle}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Summary Badge after compression */}
        <div
          style={{
            position: 'absolute',
            right: 90,
            top: 390,
            width: 360,
            padding: '34px 30px',
            borderRadius: 24,
            background: 'rgba(245, 158, 11, 0.14)',
            border: '2.5px solid #FBBF24',
            opacity: badgeP,
            transform: `translateX(${(1 - badgeP) * 24}px)`,
          }}
        >
          <div style={{ fontSize: 24, fontWeight: 900, color: '#FDE047', marginBottom: 14 }}>
            压榨提纯结果
          </div>
          <div style={{ fontSize: 32, fontWeight: 900, color: '#FEFCE8', lineHeight: 1.45 }}>
            {cfg.pureSub}
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
