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

export type FilterRowItem = {
  name: string;
  margin: string;
  comp: string;
  volume: string;
  pass1: boolean;
  pass2: boolean;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_ROWS: FilterRowItem[] = [
  { name: '通用办公年卡套餐', margin: '18%', comp: '420 家', volume: '980', pass1: false, pass2: false },
  { name: '细分行业效率脚本包', margin: '76%', comp: '14 家', volume: '620', pass1: true, pass2: true },
  { name: '大众影音月度会员', margin: '12%', comp: '880 家', volume: '2,100', pass1: false, pass2: false },
  { name: '高频专业排版模板库', margin: '64%', comp: '160 家', volume: '540', pass1: true, pass2: false },
  { name: '垂直场景自动查价工具', margin: '82%', comp: '9 家', volume: '490', pass1: true, pass2: true },
  { name: '常规百货代下链接', margin: '24%', comp: '310 家', volume: '760', pass1: false, pass2: false },
];

export const CONFIG = {
  title: '两条过滤条件，直接筛出高毛利蓝海品',
  filter1: '毛利率 >= 50%',
  filter2: '竞品店铺 < 30 家',
  rows: DEFAULT_ROWS,
  background: '#EEF2F7',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function TableFilterNarrow(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const rows = (cfg.rows.length >= 4 ? cfg.rows : DEFAULT_ROWS).slice(0, 6);

  const enterPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const f1On = frame >= 24;
  const f2On = frame >= 56;

  const collapse1 = interpolate(frame, [28, 44], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const collapse2 = interpolate(frame, [60, 76], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const matchCount = f2On
    ? rows.filter((r) => r.pass1 && r.pass2).length
    : f1On
      ? rows.filter((r) => r.pass1).length
      : rows.length;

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
            top: 84,
            left: 150,
            right: 150,
            fontSize: 56,
            fontWeight: 900,
            color: '#18181B',
            opacity: enterPop,
            transform: `translateY(${(1 - enterPop) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Filter Bar */}
        <div
          style={{
            position: 'absolute',
            left: 150,
            right: 150,
            top: 190,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            opacity: enterPop,
          }}
        >
          <div style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
            <span style={{ fontSize: 28, fontWeight: 800, color: '#64748B' }}>筛选条件：</span>
            <div
              style={{
                padding: '12px 26px',
                borderRadius: 999,
                background: f1On ? '#2563EB' : '#FFFFFF',
                border: f1On ? '2px solid #2563EB' : '1.5px solid #CBD5E1',
                color: f1On ? '#FFFFFF' : '#475569',
                fontSize: 28,
                fontWeight: 800,
                boxShadow: f1On ? '0 10px 24px rgba(37, 99, 235, 0.25)' : 'none',
              }}
            >
              {f1On ? '✓ ' : '○ '}
              {cfg.filter1}
            </div>
            <div
              style={{
                padding: '12px 26px',
                borderRadius: 999,
                background: f2On ? '#15803D' : '#FFFFFF',
                border: f2On ? '2px solid #15803D' : '1.5px solid #CBD5E1',
                color: f2On ? '#FFFFFF' : '#475569',
                fontSize: 28,
                fontWeight: 800,
                boxShadow: f2On ? '0 10px 24px rgba(21, 128, 61, 0.25)' : 'none',
              }}
            >
              {f2On ? '✓ ' : '○ '}
              {cfg.filter2}
            </div>
          </div>

          <div
            style={{
              padding: '10px 24px',
              borderRadius: 14,
              background: '#18181B',
              color: f2On ? '#FACC15' : '#F8FAFC',
              fontFamily: cfg.monoFontFamily,
              fontSize: 28,
              fontWeight: 900,
            }}
          >
            命中 {matchCount} / {rows.length} 条
          </div>
        </div>

        {/* Table Shell */}
        <div
          style={{
            position: 'absolute',
            left: 150,
            right: 150,
            top: 282,
            borderRadius: 24,
            background: '#FFFFFF',
            border: '1.5px solid rgba(24, 24, 27, 0.1)',
            boxShadow: '0 22px 54px rgba(15, 23, 42, 0.08)',
            padding: '18px 32px',
            boxSizing: 'border-box',
            opacity: enterPop,
          }}
        >
          {/* Header */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '2.2fr 1fr 1fr 1fr',
              padding: '14px 20px',
              borderBottom: '2px solid #E2E8F0',
              fontSize: 24,
              fontWeight: 800,
              color: '#64748B',
            }}
          >
            <span>品类名称</span>
            <span>实测毛利率</span>
            <span>同类竞争店</span>
            <span>月参考成交</span>
          </div>

          {/* Rows */}
          {rows.map((r, idx) => {
            const elim1 = !r.pass1 ? collapse1 : 0;
            const elim2 = r.pass1 && !r.pass2 ? collapse2 : 0;
            const elim = Math.max(elim1, elim2);
            const keep = 1 - elim;
            const isHero = f2On && r.pass1 && r.pass2;
            const rowH = 92 * keep;

            if (rowH < 1) return null;

            return (
              <div
                key={`tfr-${idx}`}
                style={{
                  height: rowH,
                  opacity: keep,
                  overflow: 'hidden',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <div
                  style={{
                    width: '100%',
                    height: 76,
                    borderRadius: 14,
                    padding: '0 20px',
                    boxSizing: 'border-box',
                    display: 'grid',
                    gridTemplateColumns: '2.2fr 1fr 1fr 1fr',
                    alignItems: 'center',
                    background: isHero ? 'rgba(21, 128, 61, 0.1)' : 'transparent',
                    border: isHero ? '2px solid #15803D' : '1px solid transparent',
                  }}
                >
                  <span
                    style={{
                      fontSize: isHero ? 32 : 28,
                      fontWeight: isHero ? 900 : 700,
                      color: '#18181B',
                    }}
                  >
                    {r.name}
                  </span>
                  <span
                    style={{
                      fontFamily: cfg.monoFontFamily,
                      fontSize: 30,
                      fontWeight: 900,
                      color: r.pass1 ? '#15803D' : '#DC2626',
                    }}
                  >
                    {r.margin}
                  </span>
                  <span
                    style={{
                      fontFamily: cfg.monoFontFamily,
                      fontSize: 28,
                      fontWeight: 800,
                      color: r.pass2 ? '#2563EB' : '#64748B',
                    }}
                  >
                    {r.comp}
                  </span>
                  <span
                    style={{
                      fontFamily: cfg.monoFontFamily,
                      fontSize: 28,
                      fontWeight: 800,
                      color: '#334155',
                    }}
                  >
                    {r.volume}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
}
