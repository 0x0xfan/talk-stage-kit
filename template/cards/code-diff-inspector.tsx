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
  durationInFrames: 126,
};

export type DiffRow = {
  num: number;
  oldText: string;
  newText: string;
  changed?: boolean;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_LINES: DiffRow[] = [
  { num: 1, oldText: '{', newText: '{' },
  { num: 2, oldText: '  "mode": "manual_poll",', newText: '  "mode": "webhook_push",', changed: true },
  { num: 3, oldText: '  "retryLimit": 0,', newText: '  "retryLimit": 3,', changed: true },
  { num: 4, oldText: '  "timeoutMs": 1200,', newText: '  "timeoutMs": 3500,' },
  { num: 5, oldText: '  "riskGuard": false,', newText: '  "riskGuard": "strict_ai",', changed: true },
  { num: 6, oldText: '}' , newText: '}' },
];

export const CONFIG = {
  title: '只改了这 3 行核心配置，整条链路稳了十倍',
  leftFile: 'legacy-config.json · 易漏单',
  rightFile: 'v2-autopilot.json · 稳态版',
  badge: '丢单率 14% → 0.0%',
  lines: DEFAULT_LINES,
  background: '#0B0F19',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function CodeDiffInspector(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const editorPop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 16, stiffness: 160 },
  });

  const diffSweep = interpolate(frame, [20, 62], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const badgePop = spring({
    frame: Math.max(0, frame - 66),
    fps,
    config: { damping: 13, stiffness: 190 },
  });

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
          background:
            'radial-gradient(ellipse 85% 75% at 50% 45%, #161F33 0%, #0B0F19 78%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 72,
            left: 110,
            right: 520,
            fontSize: 54,
            fontWeight: 900,
            color: '#F8FAFC',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        <div
          style={{
            position: 'absolute',
            top: 80,
            right: 110,
            padding: '12px 26px',
            borderRadius: 999,
            background: '#059669',
            color: '#FFFFFF',
            fontFamily: cfg.monoFontFamily,
            fontSize: 24,
            fontWeight: 900,
            boxShadow: '0 8px 24px rgba(5,150,105,0.38)',
            opacity: badgePop,
            transform: `scale(${badgePop})`,
          }}
        >
          {cfg.badge}
        </div>

        {/* Dual pane editor */}
        <div
          style={{
            position: 'absolute',
            left: 110,
            top: 204,
            width: 1700,
            height: 756,
            borderRadius: 24,
            background: '#0F172A',
            border: '1.5px solid rgba(148,163,184,0.24)',
            boxShadow: '0 28px 70px rgba(0,0,0,0.55)',
            display: 'flex',
            overflow: 'hidden',
            opacity: editorPop,
            transform: `translateY(${(1 - editorPop) * 20}px)`,
          }}
        >
          {[false, true].map((isRight, pi) => (
            <div
              key={`pane-${pi}`}
              style={{
                flex: 1,
                borderRight: !isRight ? '1.5px solid rgba(148,163,184,0.2)' : 'none',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <div
                style={{
                  height: 74,
                  background: '#1E293B',
                  borderBottom: '1px solid rgba(148,163,184,0.16)',
                  padding: '0 32px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 22,
                    fontWeight: 800,
                    color: isRight ? '#6EE7B7' : '#FDA4AF',
                  }}
                >
                  {isRight ? cfg.rightFile : cfg.leftFile}
                </span>
                <span
                  style={{
                    padding: '4px 14px',
                    borderRadius: 999,
                    background: isRight
                      ? 'rgba(16,185,129,0.16)'
                      : 'rgba(239,68,68,0.16)',
                    color: isRight ? '#34D399' : '#F87171',
                    fontSize: 18,
                    fontWeight: 900,
                  }}
                >
                  {isRight ? 'AFTER (+3)' : 'BEFORE (-3)'}
                </span>
              </div>

              <div
                style={{
                  padding: '32px 0',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                {cfg.lines.map((ln, li) => {
                  const rowGate = interpolate(
                    diffSweep,
                    [li / cfg.lines.length, (li + 0.8) / cfg.lines.length],
                    [0, 1],
                    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
                  );
                  const isCh = Boolean(ln.changed);
                  const bg = isCh
                    ? isRight
                      ? `rgba(16, 185, 129, ${0.22 * rowGate})`
                      : `rgba(239, 68, 68, ${0.18 * rowGate})`
                    : 'transparent';
                  const barCol = isCh
                    ? isRight
                      ? '#10B981'
                      : '#EF4444'
                    : 'transparent';

                  return (
                    <div
                      key={`ln-${pi}-${li}`}
                      style={{
                        height: 92,
                        padding: '0 32px',
                        background: bg,
                        borderLeft: `6px solid ${rowGate > 0.2 ? barCol : 'transparent'}`,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 22,
                        fontFamily: cfg.monoFontFamily,
                        fontSize: 27,
                        fontWeight: isCh ? 800 : 600,
                        color: isCh
                          ? isRight
                            ? '#A7F3D0'
                            : '#FECACA'
                          : '#94A3B8',
                      }}
                    >
                      <span style={{ width: 32, color: '#475569', fontSize: 22 }}>
                        {ln.num}
                      </span>
                      <span
                        style={{
                          width: 24,
                          fontWeight: 900,
                          color: isCh ? (isRight ? '#34D399' : '#F87171') : '#475569',
                        }}
                      >
                        {isCh ? (isRight ? '+' : '-') : ' '}
                      </span>
                      <span>{isRight ? ln.newText : ln.oldText}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
}
