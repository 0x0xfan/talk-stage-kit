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

export type CliStage = {
  step: string;
  label: string;
  ms: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_STAGES: CliStage[] = [
  { step: '[1/4]', label: '拉取上游实时报价表', ms: '340ms' },
  { step: '[2/4]', label: '过滤低毛利与缺货 SKU', ms: '520ms' },
  { step: '[3/4]', label: '重算净利率并自动改价', ms: '680ms' },
  { step: '[4/4]', label: '推送至多端自动履约池', ms: '790ms' },
];

export const CONFIG = {
  title: '一条终端流水线命令，自动跑完四道苦力活',
  command: '$ auto-kit pipeline --sync --filter-margin=35',
  stages: DEFAULT_STAGES,
  jsonPairs: [
    ['scannedTotal', '1,420'],
    ['qualifiedItems', '68'],
    ['avgMarginPct', '"54.2%"'],
    ['syncStatus', '"ALL_LIVE"'],
  ],
  summaryLine: '✓ Pipeline finished in 2.33s (0 errors)',
  background: '#070B12',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function CliPipelineStream(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const termPop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 16, stiffness: 160 },
  });

  const donePop = spring({
    frame: Math.max(0, frame - 82),
    fps,
    config: { damping: 14, stiffness: 185 },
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
            'radial-gradient(ellipse 85% 75% at 50% 45%, #121B2E 0%, #070B12 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 72,
            left: 110,
            right: 110,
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

        {/* Split-pane terminal window */}
        <div
          style={{
            position: 'absolute',
            left: 110,
            top: 204,
            width: 1700,
            height: 756,
            borderRadius: 24,
            background: '#0D131F',
            border: '1.5px solid rgba(148,163,184,0.26)',
            boxShadow: '0 30px 76px rgba(0,0,0,0.65)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            opacity: termPop,
            transform: `translateY(${(1 - termPop) * 20}px)`,
          }}
        >
          {/* Terminal top bar */}
          <div
            style={{
              height: 76,
              background: '#161F30',
              borderBottom: '1px solid rgba(148,163,184,0.18)',
              padding: '0 32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ width: 15, height: 15, borderRadius: '50%', background: '#EF4444' }} />
              <span style={{ width: 15, height: 15, borderRadius: '50%', background: '#F59E0B' }} />
              <span style={{ width: 15, height: 15, borderRadius: '50%', background: '#10B981' }} />
              <span
                style={{
                  marginLeft: 18,
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 23,
                  fontWeight: 800,
                  color: '#38BDF8',
                }}
              >
                {cfg.command}
              </span>
            </div>
            <span
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 19,
                fontWeight: 800,
                color: '#34D399',
              }}
            >
              zsh · worker-01
            </span>
          </div>

          {/* Two panes */}
          <div style={{ flex: 1, display: 'flex' }}>
            {/* Left pane: 4 pipeline stages */}
            <div
              style={{
                flex: 1.12,
                borderRight: '1.5px solid rgba(148,163,184,0.16)',
                padding: '34px 36px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
                {cfg.stages.map((st, si) => {
                  const sStart = 14 + si * 15;
                  const sEnd = sStart + 16;
                  const prog = interpolate(frame, [sStart, sEnd], [0, 1], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                    easing: Easing.out(Easing.cubic),
                  });
                  const isDone = prog >= 0.99;
                  const isStarted = prog > 0.02;

                  return (
                    <div
                      key={`cli-s-${si}`}
                      style={{
                        opacity: isStarted ? 1 : 0.28,
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginBottom: 12,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <span
                            style={{
                              fontFamily: cfg.monoFontFamily,
                              fontSize: 23,
                              fontWeight: 900,
                              color: isDone ? '#34D399' : '#38BDF8',
                            }}
                          >
                            {st.step}
                          </span>
                          <span
                            style={{
                              fontSize: 27,
                              fontWeight: 800,
                              color: '#F1F5F9',
                            }}
                          >
                            {st.label}
                          </span>
                        </div>
                        <span
                          style={{
                            fontFamily: cfg.monoFontFamily,
                            fontSize: 21,
                            fontWeight: 800,
                            color: isDone ? '#34D399' : '#64748B',
                          }}
                        >
                          {isDone ? `✓ ${st.ms}` : `${Math.round(prog * 100)}%`}
                        </span>
                      </div>

                      <div
                        style={{
                          height: 16,
                          borderRadius: 8,
                          background: 'rgba(148,163,184,0.14)',
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            height: '100%',
                            width: `${(prog * 100).toFixed(1)}%`,
                            borderRadius: 8,
                            background: isDone
                              ? 'linear-gradient(90deg, #10B981, #34D399)'
                              : 'linear-gradient(90deg, #2563EB, #38BDF8)',
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div
                style={{
                  padding: '16px 24px',
                  borderRadius: 14,
                  background: 'rgba(16,185,129,0.14)',
                  border: '1.5px solid rgba(52,211,153,0.45)',
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 23,
                  fontWeight: 900,
                  color: '#34D399',
                  opacity: donePop,
                  transform: `translateY(${(1 - donePop) * 10}px)`,
                }}
              >
                {cfg.summaryLine}
              </div>
            </div>

            {/* Right pane: Live JSON output */}
            <div
              style={{
                flex: 0.88,
                background: '#090D16',
                padding: '34px 38px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 20,
                    fontWeight: 800,
                    color: '#64748B',
                    marginBottom: 22,
                  }}
                >
                  // 实时结构化输出 · output.json
                </div>
                <div
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 28,
                    fontWeight: 700,
                    color: '#94A3B8',
                    lineHeight: 1.9,
                  }}
                >
                  <div>{'{'}</div>
                  {cfg.jsonPairs.map(([jk, jv], ji) => {
                    const jp = spring({
                      frame: Math.max(0, frame - (28 + ji * 15)),
                      fps,
                      config: { damping: 16, stiffness: 175 },
                    });
                    return (
                      <div
                        key={`jp-${ji}`}
                        style={{
                          paddingLeft: 32,
                          opacity: jp,
                          transform: `translateX(${(1 - jp) * 16}px)`,
                        }}
                      >
                        <span style={{ color: '#7DD3FC' }}>{`"${jk}"`}</span>
                        <span style={{ color: '#64748B' }}>: </span>
                        <span
                          style={{
                            color: ji >= 2 ? '#34D399' : '#FBBF24',
                            fontWeight: 900,
                          }}
                        >
                          {jv}
                        </span>
                        {ji < cfg.jsonPairs.length - 1 ? ',' : ''}
                      </div>
                    );
                  })}
                  <div>{'}'}</div>
                </div>
              </div>

              <div
                style={{
                  borderRadius: 18,
                  background: 'rgba(30,41,59,0.72)',
                  border: '1px solid rgba(148,163,184,0.2)',
                  padding: '22px 26px',
                  opacity: donePop,
                }}
              >
                <div style={{ fontSize: 21, fontWeight: 700, color: '#94A3B8' }}>
                  人工等价工时对比
                </div>
                <div
                  style={{
                    fontSize: 32,
                    fontWeight: 900,
                    color: '#FACC15',
                    marginTop: 6,
                  }}
                >
                  2.5 小时手工 → 2.33 秒搞定
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
