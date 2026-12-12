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
  title: '精力与预算分散在三条管道里，永远跑不出规模收益',
  inputLabel: '100% 每日精力',
  branches: [
    { name: '低价杂牌内卷管道', y: 310, active: false, status: '已拧死止损' },
    { name: '高复购自动主管道', y: 550, active: true, status: '全开 3× 增压' },
    { name: '纯人工接单耗损管', y: 790, active: false, status: '已拧死止损' },
  ],
  outputLabel: '净利产出',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.6,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  gear_ratchet: 'data:audio/mpeg;base64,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',
  data_flow: 'data:audio/mpeg;base64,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',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  gear_ratchet: 0.28,
  data_flow: 0.42,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'gear_ratchet', frame: 26, vol: 0.54, rate: 0.95 }, // 第 1 枚红色止回阀旋紧关死漏水支路
  { name: 'gear_ratchet', frame: 44, vol: 0.56, rate: 1.04 }, // 第 2 枚红色止回阀旋紧关死低效管道
  { name: 'data_flow', frame: 58, vol: 0.54 }, // 全量青绿水流瞬间汇聚高产主通道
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

export default function PipeValveRouting(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const valveP = interpolate(frame, [26, 62], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const surgeP = interpolate(frame, [56, 102], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const outVal = Math.round(interpolate(surgeP, [0, 1], [32, 100]));
  const flowOffset = (frame * 8) % 48;

  return (
    <AbsoluteFill style={{ background: '#0A1017', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 45%, #162334 0%, #090D14 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 56,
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

        {/* SVG Pipe Network */}
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          {/* Main left trunk */}
          <path d="M 320 550 L 520 550" fill="none" stroke="#334155" strokeWidth="44" strokeLinecap="round" />
          <path d="M 320 550 L 520 550" fill="none" stroke="#38BDF8" strokeWidth="14" strokeDasharray="24 24" strokeDashoffset={-flowOffset} />

          {/* Top & Bottom diverging branches */}
          <path d="M 520 550 C 610 550, 610 310, 720 310 L 1380 310" fill="none" stroke="#1E293B" strokeWidth="36" strokeLinecap="round" />
          <path d="M 520 550 C 610 550, 610 790, 720 790 L 1380 790" fill="none" stroke="#1E293B" strokeWidth="36" strokeLinecap="round" />

          {/* Blocked red flow indicators up to valve x=850 */}
          <path
            d="M 520 550 C 610 550, 610 310, 720 310 L 850 310"
            fill="none"
            stroke="#EF4444"
            strokeWidth="10"
            strokeOpacity={1 - valveP * 0.72}
          />
          <path
            d="M 520 550 C 610 550, 610 790, 720 790 L 850 790"
            fill="none"
            stroke="#EF4444"
            strokeWidth="10"
            strokeOpacity={1 - valveP * 0.72}
          />

          {/* Center High-Flow Pipe */}
          <path d="M 520 550 L 1480 550" fill="none" stroke="#064E3B" strokeWidth={38 + surgeP * 14} strokeLinecap="round" />
          <path
            d="M 520 550 L 1480 550"
            fill="none"
            stroke="#34D399"
            strokeWidth={12 + surgeP * 10}
            strokeDasharray="26 22"
            strokeDashoffset={-flowOffset * 1.4}
          />

          {/* 3 Valve Wheels at x = 850 */}
          {cfg.branches.map((br, idx) => {
            const rot = br.active ? valveP * 180 : -valveP * 90;
            const ringCol = br.active ? '#10B981' : '#EF4444';
            return (
              <g key={idx} transform={`translate(850, ${br.y})`}>
                <circle r="44" fill="#0F172A" stroke={ringCol} strokeWidth="7" />
                <g transform={`rotate(${rot})`}>
                  <line x1="-30" y1="0" x2="30" y2="0" stroke={ringCol} strokeWidth="8" strokeLinecap="round" />
                  <line x1="0" y1="-30" x2="0" y2="30" stroke={ringCol} strokeWidth="8" strokeLinecap="round" />
                </g>
                <circle r="11" fill="#F8FAFC" />
              </g>
            );
          })}
        </svg>

        {/* Left Tank */}
        <div
          style={{
            position: 'absolute',
            left: 100,
            top: 425,
            width: 240,
            height: 250,
            borderRadius: 24,
            background: '#0F172A',
            border: '3px solid #38BDF8',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            padding: 20,
            boxSizing: 'border-box',
          }}
        >
          <div style={{ fontSize: 22, fontWeight: 800, color: '#7DD3FC', marginBottom: 10 }}>总投入池</div>
          <div style={{ fontSize: 34, fontWeight: 900, color: '#FFFFFF', lineHeight: 1.3 }}>
            {cfg.inputLabel}
          </div>
        </div>

        {/* Branch Status Labels (x = 930..1360) */}
        {cfg.branches.map((br, idx) => {
          const dim = br.active ? 1 : 1 - valveP * 0.45;
          return (
            <div
              key={idx}
              style={{
                position: 'absolute',
                left: 935,
                top: br.y - 46,
                width: 470,
                height: 92,
                borderRadius: 16,
                background: br.active ? 'rgba(6, 78, 59, 0.9)' : 'rgba(30, 41, 59, 0.85)',
                border: `2px solid ${br.active ? '#34D399' : '#EF4444'}`,
                padding: '0 26px',
                boxSizing: 'border-box',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                opacity: dim,
              }}
            >
              <span style={{ fontSize: 27, fontWeight: 900, color: br.active ? '#ECFDF5' : '#CBD5E1' }}>
                {br.name}
              </span>
              <span
                style={{
                  padding: '6px 14px',
                  borderRadius: 8,
                  background: br.active ? '#10B981' : '#DC2626',
                  color: br.active ? '#022C22' : '#FFFFFF',
                  fontSize: 19,
                  fontWeight: 900,
                }}
              >
                {br.status}
              </span>
            </div>
          );
        })}

        {/* Right Output High-Yield Tank */}
        <div
          style={{
            position: 'absolute',
            right: 100,
            top: 390,
            width: 330,
            height: 320,
            borderRadius: 26,
            background: 'linear-gradient(160deg, #064E3B 0%, #022C22 100%)',
            border: '3px solid #34D399',
            boxShadow: '0 24px 60px rgba(16, 185, 129, 0.35)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 28,
            boxSizing: 'border-box',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: 24, fontWeight: 800, color: '#A7F3D0', marginBottom: 12 }}>
            {cfg.outputLabel}聚流效率
          </div>
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 96,
              fontWeight: 900,
              color: '#34D399',
              lineHeight: 1,
            }}
          >
            {outVal}%
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: '#ECFDF5', marginTop: 14 }}>
            单管集中跑穿满载收益
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
