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
    </AbsoluteFill>
  );
}
