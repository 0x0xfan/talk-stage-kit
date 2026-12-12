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
  title: '账号与现金流几乎快死掉时，换对这一个动作直接原地重启',
  leftCrisis: '旧打法濒临拉平 · 日单暴跌至谷底',
  reviveAction: '⚡ 注入重启动作：切换刚需复购结构',
  rightHealthy: '强劲脉搏恢复 · 月现金流重回峰值',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.66,
  sfxOverrides: {} as Record<string, string>,
};

const FLAT_PATH =
  'M 150 560 L 230 560 L 250 515 L 270 590 L 290 545 L 310 560 L 460 560 L 475 548 L 490 565 L 505 560 L 900 560';

const PULSE_PATH =
  'M 900 560 L 960 560 L 990 360 L 1030 710 L 1065 440 L 1100 560 L 1220 560 L 1250 320 L 1290 730 L 1325 420 L 1360 560 L 1480 560 L 1510 340 L 1550 710 L 1585 430 L 1620 560 L 1760 560';


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  heartbeat_pulse: 'data:audio/mpeg;base64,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',
  alert_warn: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAMAAAIDwApKSkpKSkpKT09PT09PT09UFBQUFBQUFBkZGRkZGRkZGR3d3d3d3d3d4uLi4uLi4uLnp6enp6enp6esrKysrKysrLFxcXFxcXFxdnZ2dnZ2dnZ2ezs7Ozs7Ozs//////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAOEAAAAAAAACA8HV6pzAAAAAAD/+zDEAAAHBE0MFaSACRWLZ1M5AAAzZ80qs1qkBNzAKDlZj7eD2SgMtN5QOhANcaBRB7I3P/XCgIChhMVgmCZOghCEIQhBuYeHh4YAAAAABIACzkogARgQOCgyBSPLBANbtsweI07Tk5BBQCAeSMDhxlSli0lcqnJh0HLwwAXwGUiiZpECCCQtAo4uUct7WT5iZrU2AAABTJaJg87/+zLEBINIQFU4fcyAIQgJpk3PbIBnZSOmeZmnZtj3GUQwYbBAOQKlIOHBggDSF6TAwJGhFCzAkfu7HoTyZhz6GBv05GXf/4Ytbj88t24igNXAwIMi9k/6ZDK4PNrfA2xgeQMMAZSLnJn5CNCEEMfLdK2DEQopFzE14iJKSXPb7psdvLbeT4If3n8/d+cXqcmKAAABPUkBAwHjMQkQ//syxAaDSIRTNG7p5yEdDGbN7Rz1YCjGYdf4YxQ2YNCEFxRoUwsUBVcyJiOofCmleiuyTeuFv1Z5oYg8GgMuDgoGqdszQw7dsqtm1UmAWFEIAAEHnMT4DQwFgLzBRMANK8IUwSQDAscDbhaUKixaC1AGkz2oEcwIGOKuX/Drdu7ZBb4qS/i/YMcvUBrsBJnE/xx8yiwAB5UzzBq0Tv/7MsQEg0icUS5O+2QBBwnlQd9shJoCwULhjDeBwCh0GCuAaX4CWkQgJgwWDil8BDBmWBjgkDATdiveDwTp0ERbC81NcILfjf8/57tSWjWb0KpA0HTDa8TroczBgcjFbODdFFSMA8DcOHQkZIhcHEJEALrGKs1gFSIFHw2wNiEuVDxVJ7bZYA6bNn7e87z8rX0ElUAT+MMzC4I5Mfb/+zDEBQNH/EkmLHtAmPoH4sK48AAJ0wNAkjDtQuNKEWoVBBMREH1I8aMUPFjDNjbXwUxUsNXuDoMEMxc2xDcHZtrRdcmz//9V47QgAxkcaGMkya8ZIdXTiuyPBpYzomTEA2MHB4eL5igPpCGAQMDgcFAaYOBJfkICVi2qXylVrinoj5XRiyodg0r/5o0CGNgc/+xOH8ypqBZ/0/n/+zLECQAHWJMQGbiAAV+H5Ws68ACKATebwG2KQ/FKDJlD/IgQc+h/5FzeZl//83AYeb+XcBHf8MKDBR3/pAAgEAgQFAgFggYAMCglM0WRMQlgNsJ8MPIGNb7cEmrYeZLgcCgLNvhUMHAVMIw3FhTMNQZEguMMARVU2nxZhbBxRnPWWS91GNaE335362X/6v/uts+v/10AAA4AAAAC//syxAOCR4xFM13WACjxiOSFn2wMUAAcGxpOrYQDBgSDJ5kNRhcHoKAotqMgYJAQ35gSILZREBIGECXxdcUgwWhrGyw93URalejQXmZ1xnhHjGA4C4YSYxp0sAWJXnpOIYBiBoAxS5BwXY4xg62EvsSGg3ZACJcToiDKNfbFf7qYotwV2u6hACQAAHQHxkhk1lAEBh4mKmvoCuNK5//7MsQLAsdYQyzIe2Bg4ohlga9sDCo8NBYqZBxgSCwIYVYTF40DLMSSDxcp7GwIU2VH8dYbp+anV7QCIMNTMZIqQwIAdTEzZDNEQMkxcUOoFFhA4XFkEEiJ240PBZnzCLE7KVnTaOsyk5I9Mo7r/ov7eSphYiCQMAg5ksBxmE1ZiYEwspoVQAJMw4aMKbRYXBNGZ2SO6ZjnDTiQcjj/+zDEFQLHLEMmD28E6NYIJVXdmLUsvNaJHSx8GI8y+Ys/KeThQoMKxnN846MlwzOuNlPoxJNqJg2PLeGPGha8diQcShYGNIXUmGiyelRJsoS5M0Se7POzR2FI8DA0GgMNuYJAjBjIRYGaSIgZZJnPoABBzQx0wIBBGGFQkLgB4ocBSAmEsfATq+BoZFmpvfbdanSYEEph+aGhOJT/+zLEIQPHJEEkD23k4OqII8HPbAiYGgOhrcpaGX0F0cPoiAmLfmSCichsACEVxC3m3kTwqV1F3rdYwHBtIrLRa1ue+a6RrQCFxhCnpj3ORgCm5m8RzmRkHeYOwgwVcAyojR6NJvjIwQwSJHiJdKC2Zc1+Ulm9p11X9fVv/Zya8YTIydaPeGE+Zn/0dKiOeqeAm5jCJoTCBE3mkfod//syxCsDxug/Gg77YgjqhiKB3WCQFlJlMXFhlL6ffd8npnQmWAyW/alejp/d/0//0DGUz8NTIo8M9PU0skjl8GDmuQBAs+VUltB4ZekKiV2pbhEodpYZiuNK4GQVdEQKhrlTst//vLPLVUxBTUUzLjEwMSAoYmV0YSAzKVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7MsQ2A8cEMQgNcwCAAAA0gAAABFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=',
  reveal_chime: 'data:audio/mpeg;base64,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',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  heartbeat_pulse: 0.38,
  alert_warn: 0.28,
  reveal_chime: 0.52,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'heartbeat_pulse', frame: 12, vol: 0.6, rate: 1.04 }, // 心电监护第 1 次真实心跳脉动
  { name: 'heartbeat_pulse', frame: 24, vol: 0.56, rate: 0.96 }, // 心电监护第 2 次心跳微弱衰减
  { name: 'alert_warn', frame: 44, vol: 0.64 }, // 波形下滑拉平触发危险红警
  { name: 'reveal_chime', frame: 62, vol: 0.62 }, // 注射破局动作重新蹦出强劲青绿脉搏
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.66, overrides }) => {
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

export default function HeartbeatTensionFlatline(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const leftP = interpolate(frame, [10, 52], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.linear,
  });

  const reviveP = spring({
    frame: Math.max(0, frame - 54),
    fps,
    config: { damping: 15, stiffness: 175 },
  });

  const rightP = interpolate(frame, [62, 108], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const isHealthy = frame >= 66;
  const bpm = isHealthy
    ? Math.round(interpolate(rightP, [0, 1], [14, 96]))
    : Math.round(interpolate(leftP, [0, 1], [54, 12]));

  return (
    <AbsoluteFill style={{ background: '#050B0A', overflow: 'hidden' }}>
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
          background: isHealthy
            ? 'radial-gradient(ellipse at 65% 50%, #092620 0%, #040908 100%)'
            : 'radial-gradient(ellipse at 35% 50%, #260B0E 0%, #050809 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        {/* Medical Oscilloscope Grid */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            opacity: 0.14,
            backgroundImage:
              'linear-gradient(#34D399 1px, transparent 1px), linear-gradient(90deg, #34D399 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />

        <div
          style={{
            position: 'absolute',
            top: 54,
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

        {/* Top-Right Monitor HUD Readout */}
        <div
          style={{
            position: 'absolute',
            right: 115,
            top: 164,
            padding: '18px 34px',
            borderRadius: 18,
            background: 'rgba(15, 23, 42, 0.92)',
            border: `2.5px solid ${isHealthy ? '#34D399' : '#EF4444'}`,
            display: 'flex',
            alignItems: 'baseline',
            gap: 16,
          }}
        >
          <span style={{ fontSize: 22, fontWeight: 900, color: '#94A3B8' }}>
            现金流活力指数
          </span>
          <span
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 64,
              fontWeight: 900,
              color: isHealthy ? '#34D399' : '#EF4444',
              lineHeight: 1,
            }}
          >
            {bpm}
          </span>
        </div>

        {/* ECG Waveforms SVG */}
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          {/* Center Revival Vertical Shock Marker */}
          <line
            x1="900"
            y1="250"
            x2="900"
            y2="820"
            stroke="#FBBF24"
            strokeWidth="4"
            strokeDasharray="10 10"
            opacity={reviveP}
          />

          {/* Left Flatline Red Wave */}
          <path
            d={FLAT_PATH}
            fill="none"
            stroke="#EF4444"
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={950}
            strokeDashoffset={(1 - leftP) * 950}
          />

          {/* Right Revived Emerald Heartbeat */}
          <path
            d={PULSE_PATH}
            fill="none"
            stroke="#10B981"
            strokeWidth="18"
            strokeOpacity="0.22"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={2200}
            strokeDashoffset={(1 - rightP) * 2200}
          />
          <path
            d={PULSE_PATH}
            fill="none"
            stroke="#34D399"
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={2200}
            strokeDashoffset={(1 - rightP) * 2200}
          />
        </svg>

        {/* Left Danger Alert Box */}
        <div
          style={{
            position: 'absolute',
            left: 120,
            bottom: 135,
            padding: '18px 32px',
            borderRadius: 16,
            background: 'rgba(127, 29, 29, 0.78)',
            border: '2px solid #EF4444',
            fontSize: 27,
            fontWeight: 900,
            color: '#FECACA',
          }}
        >
          ⚠ {cfg.leftCrisis}
        </div>

        {/* Center Revive Shock Pill */}
        <div
          style={{
            position: 'absolute',
            left: 900,
            top: 220,
            transform: `translateX(-50%) scale(${0.86 + reviveP * 0.14})`,
            padding: '14px 32px',
            borderRadius: 999,
            background: '#F59E0B',
            color: '#111827',
            fontSize: 26,
            fontWeight: 900,
            boxShadow: '0 14px 36px rgba(245, 158, 11, 0.45)',
            opacity: reviveP,
            whiteSpace: 'nowrap',
          }}
        >
          {cfg.reviveAction}
        </div>

        {/* Right Healthy Revived Box */}
        <div
          style={{
            position: 'absolute',
            right: 120,
            bottom: 135,
            padding: '18px 32px',
            borderRadius: 16,
            background: 'rgba(6, 78, 59, 0.85)',
            border: '2.5px solid #34D399',
            fontSize: 27,
            fontWeight: 900,
            color: '#ECFDF5',
            opacity: rightP,
            transform: `translateY(${(1 - rightP) * 14}px)`,
          }}
        >
          ✓ {cfg.rightHealthy}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
