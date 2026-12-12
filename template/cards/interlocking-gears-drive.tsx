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
  title: '单点努力只是内耗，三枚齿轮咬合才是商业倍增引擎',
  gears: [
    { label: '01 · 钩子引流', sub: '小输入轮', color: '#F59E0B' },
    { label: '02 · 自动交付', sub: '传动中枢', color: '#38BDF8' },
    { label: '03 · 复购放大', sub: '产出巨轮', color: '#10B981' },
  ],
  outputTag: '系统咬合后净收益放大',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.6,
  sfxOverrides: {} as Record<string, string>,
};

function buildGearPath(teeth: number, outerR: number, rootR: number): string {
  const step = (Math.PI * 2) / teeth;
  const pts: string[] = [];
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.34;
    const a3 = a0 + step * 0.66;
    const a4 = a0 + step * 0.78;
    const coords = [
      [Math.cos(a0) * rootR, Math.sin(a0) * rootR],
      [Math.cos(a1) * rootR, Math.sin(a1) * rootR],
      [Math.cos(a2) * outerR, Math.sin(a2) * outerR],
      [Math.cos(a3) * outerR, Math.sin(a3) * outerR],
      [Math.cos(a4) * rootR, Math.sin(a4) * rootR],
    ];
    for (const [x, y] of coords) {
      pts.push(`${pts.length === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`);
    }
  }
  return pts.join(' ') + ' Z';
}

const GEAR_1_PATH = buildGearPath(10, 132, 102);
const GEAR_2_PATH = buildGearPath(14, 178, 148);
const GEAR_3_PATH = buildGearPath(18, 224, 194);


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  gear_ratchet: 'data:audio/mpeg;base64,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',
  reveal_chime: 'data:audio/mpeg;base64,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',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  gear_ratchet: 0.28,
  reveal_chime: 0.52,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'gear_ratchet', frame: 20, vol: 0.44, rate: 0.94 }, // 三联金属齿轮咬合转动节拍 #1
  { name: 'gear_ratchet', frame: 36, vol: 0.44, rate: 0.99 }, // 三联金属齿轮咬合转动节拍 #2
  { name: 'gear_ratchet', frame: 52, vol: 0.44, rate: 1.03 }, // 三联金属齿轮咬合转动节拍 #3
  { name: 'gear_ratchet', frame: 68, vol: 0.44, rate: 1.07 }, // 三联金属齿轮咬合转动节拍 #4
  { name: 'reveal_chime', frame: 82, vol: 0.58 }, // 小输入轮撬动巨型输出轮倍增收口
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

export default function InterlockingGearsDrive(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const driveAngle = interpolate(frame, [16, 135], [0, 320], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const rot1 = driveAngle;
  const rot2 = -driveAngle * (10 / 14) + 12.8;
  const rot3 = driveAngle * (10 / 18) + 2;

  const multP = interpolate(frame, [28, 100], [1.0, 5.4], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const footP = spring({
    frame: Math.max(0, frame - 82),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  return (
    <AbsoluteFill style={{ background: '#0B111A', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 45%, #19263C 0%, #090D15 100%)',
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

        {/* Interlocking Gears Mechanical Stage */}
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          {/* Guide rails */}
          <line x1="200" y1="535" x2="1720" y2="535" stroke="rgba(148,163,184,0.16)" strokeWidth="3" strokeDasharray="12 10" />

          {/* Gear 1 (10 teeth) center (470, 540) */}
          <g transform={`translate(470, 540)`}>
            <g transform={`rotate(${rot1})`}>
              <path d={GEAR_1_PATH} fill="#1E293B" stroke="#F59E0B" strokeWidth="6" />
              <circle r="76" fill="#0F172A" stroke="#FBBF24" strokeWidth="4" />
            </g>
            <text y="-8" textAnchor="middle" fill="#FDE047" fontSize="24" fontWeight="900">{cfg.gears[0].label}</text>
            <text y="26" textAnchor="middle" fill="#CBD5E1" fontSize="19" fontWeight="700">{cfg.gears[0].sub}</text>
          </g>

          {/* Gear 2 (14 teeth) center (748, 540) — pitch ~117 + 161 = 278 */}
          <g transform={`translate(748, 540)`}>
            <g transform={`rotate(${rot2})`}>
              <path d={GEAR_2_PATH} fill="#1E293B" stroke="#38BDF8" strokeWidth="6" />
              <circle r="114" fill="#0F172A" stroke="#7DD3FC" strokeWidth="4" />
            </g>
            <text y="-10" textAnchor="middle" fill="#7DD3FC" fontSize="28" fontWeight="900">{cfg.gears[1].label}</text>
            <text y="28" textAnchor="middle" fill="#CBD5E1" fontSize="20" fontWeight="700">{cfg.gears[1].sub}</text>
          </g>

          {/* Gear 3 (18 teeth) center (1118, 540) — pitch ~161 + 209 = 370 */}
          <g transform={`translate(1118, 540)`}>
            <g transform={`rotate(${rot3})`}>
              <path d={GEAR_3_PATH} fill="#064E3B" stroke="#34D399" strokeWidth="7" />
              <circle r="154" fill="#022C22" stroke="#6EE7B7" strokeWidth="4" />
            </g>
            <text y="-12" textAnchor="middle" fill="#ECFDF5" fontSize="32" fontWeight="900">{cfg.gears[2].label}</text>
            <text y="32" textAnchor="middle" fill="#A7F3D0" fontSize="22" fontWeight="800">{cfg.gears[2].sub}</text>
          </g>
        </svg>

        {/* Right Multiplier Gauge Box */}
        <div
          style={{
            position: 'absolute',
            right: 110,
            top: 340,
            width: 390,
            padding: '44px 36px',
            borderRadius: 26,
            background: 'rgba(15, 23, 42, 0.9)',
            border: '2.5px solid #34D399',
            boxShadow: '0 24px 60px rgba(16, 185, 129, 0.25)',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: 25, fontWeight: 800, color: '#A7F3D0', marginBottom: 14 }}>
            {cfg.outputTag}
          </div>
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 116,
              fontWeight: 900,
              color: '#34D399',
              lineHeight: 1,
            }}
          >
            {multP.toFixed(1)}×
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#94A3B8', marginTop: 18 }}>
            任一环卡死，收益瞬间停转
          </div>
        </div>

        {/* Bottom Verdict */}
        <div
          style={{
            position: 'absolute',
            left: 260,
            right: 260,
            bottom: 64,
            padding: '20px 44px',
            borderRadius: 18,
            background: 'rgba(56, 189, 248, 0.14)',
            border: '2px solid #38BDF8',
            textAlign: 'center',
            fontSize: 30,
            fontWeight: 900,
            color: '#E0F2FE',
            opacity: footP,
            transform: `translateY(${(1 - footP) * 18}px)`,
          }}
        >
          前端轻拨 1 下，通过自动交付齿轮传导，末端复购轮放大 5 倍输出
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
