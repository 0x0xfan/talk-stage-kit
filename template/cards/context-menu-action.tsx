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

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '不用手动算半天，右键点一下直接自动跑完',
  tableRows: [
    { name: '旗舰数字年卡 · 自动发码版', cost: '¥38.00', tag: '高频刚需' },
    { name: '专业协作工具 · 月度直充', cost: '¥14.20', tag: '推荐测算', target: true },
    { name: '企业团队 5 席位 · 年付包', cost: '¥188.00', tag: '高客单' },
  ],
  menuItems: [
    '复制商品链接',
    '查看历史波动曲线',
    '⚡ 一键测算毛利并自动上架',
    '导出 CSV 明细表',
  ],
  resultTitle: '自动测算与上架已执行',
  resultMetric: '净利率 58.4%',
  resultRows: [
    ['建议前端售价', '¥34.10（卡在黄金心理区间）'],
    ['自动利润锁死', '每单保底净赚 ¥19.90'],
    ['同步上架状态', '✓ 已推送至 3 个自动渠道'],
  ],
  background: '#0B1120',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function ContextMenuAction(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const basePop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 16, stiffness: 160 },
  });

  // Context menu pops at f18
  const menuPop = spring({
    frame: Math.max(0, frame - 18),
    fps,
    config: { damping: 14, stiffness: 200 },
  });

  // Hover moves from item 0 to item 2 (f26..48)
  const hoverStep = interpolate(frame, [26, 48], [0, 2], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const hoverIdx = Math.round(hoverStep);

  // Click ripple at f52
  const clickP = interpolate(frame, [50, 66], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Result drawer pops at f58
  const resPop = spring({
    frame: Math.max(0, frame - 58),
    fps,
    config: { damping: 14, stiffness: 175 },
  });

  const menuFadeOut = interpolate(frame, [62, 74], [1, 0.25], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const menuX = 480;
  const menuY = 470;
  const itemH = 68;
  const cursorX = menuX + 260;
  const cursorY = menuY + 24 + hoverStep * itemH + 34;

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
            'radial-gradient(ellipse 85% 75% at 45% 45%, #162238 0%, #0B1120 78%)',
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

        {/* Left data table card */}
        <div
          style={{
            position: 'absolute',
            left: 110,
            top: 210,
            width: 960,
            height: 730,
            borderRadius: 24,
            background: '#0F172A',
            border: '1.5px solid rgba(148,163,184,0.22)',
            boxShadow: '0 22px 54px rgba(0,0,0,0.45)',
            padding: '32px 34px',
            boxSizing: 'border-box',
            opacity: basePop,
            transform: `translateY(${(1 - basePop) * 18}px)`,
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 24,
            }}
          >
            <span style={{ fontSize: 27, fontWeight: 900, color: '#E2E8F0' }}>
              货源选品池列表
            </span>
            <span
              style={{
                fontSize: 20,
                fontWeight: 700,
                color: '#94A3B8',
              }}
            >
              右键选中项即可触发动作
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {cfg.tableRows.map((row, ri) => {
              const isTgt = Boolean(row.target);
              return (
                <div
                  key={`tr-${ri}`}
                  style={{
                    height: 152,
                    borderRadius: 18,
                    background: isTgt
                      ? 'rgba(37, 99, 235, 0.16)'
                      : 'rgba(30, 41, 59, 0.68)',
                    border: isTgt
                      ? '2px solid #3B82F6'
                      : '1px solid rgba(148,163,184,0.14)',
                    padding: '0 28px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <div>
                    <span
                      style={{
                        padding: '4px 12px',
                        borderRadius: 999,
                        background: isTgt ? '#2563EB' : 'rgba(148,163,184,0.18)',
                        color: '#FFFFFF',
                        fontSize: 18,
                        fontWeight: 800,
                      }}
                    >
                      {row.tag}
                    </span>
                    <div
                      style={{
                        fontSize: 28,
                        fontWeight: 900,
                        color: '#F8FAFC',
                        marginTop: 10,
                      }}
                    >
                      {row.name}
                    </div>
                  </div>
                  <div
                    style={{
                      fontFamily: cfg.monoFontFamily,
                      fontSize: 38,
                      fontWeight: 900,
                      color: isTgt ? '#60A5FA' : '#CBD5E1',
                    }}
                  >
                    {row.cost}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Frosted glass right-click context menu */}
        <div
          style={{
            position: 'absolute',
            left: menuX,
            top: menuY,
            width: 470,
            borderRadius: 20,
            background: 'rgba(30, 41, 59, 0.96)',
            border: '1.5px solid rgba(148, 163, 184, 0.35)',
            boxShadow: '0 28px 64px rgba(0, 0, 0, 0.65)',
            padding: '18px 14px',
            boxSizing: 'border-box',
            zIndex: 15,
            opacity: menuPop * menuFadeOut,
            transform: `scale(${0.86 + 0.14 * menuPop})`,
            transformOrigin: 'top left',
          }}
        >
          {cfg.menuItems.map((item, mi) => {
            const isHover = mi === hoverIdx;
            const isAction = mi === 2;
            return (
              <div
                key={`cm-${mi}`}
                style={{
                  height: itemH,
                  borderRadius: 12,
                  padding: '0 20px',
                  display: 'flex',
                  alignItems: 'center',
                  background: isHover
                    ? isAction
                      ? '#2563EB'
                      : 'rgba(148, 163, 184, 0.16)'
                    : 'transparent',
                  color: isHover ? '#FFFFFF' : isAction ? '#93C5FD' : '#CBD5E1',
                  fontSize: 24,
                  fontWeight: isAction ? 900 : 700,
                }}
              >
                {item}
              </div>
            );
          })}
        </div>

        {/* Click ripple & pointer cursor */}
        {frame >= 18 && frame <= 68 && (
          <>
            {clickP > 0 && clickP < 1 && (
              <div
                style={{
                  position: 'absolute',
                  left: cursorX - 36,
                  top: cursorY - 36,
                  width: 72,
                  height: 72,
                  borderRadius: '50%',
                  border: '4px solid #60A5FA',
                  transform: `scale(${0.4 + clickP * 1.3})`,
                  opacity: 1 - clickP,
                  zIndex: 25,
                }}
              />
            )}
            <svg
              width={44}
              height={44}
              viewBox="0 0 24 24"
              style={{
                position: 'absolute',
                left: cursorX,
                top: cursorY,
                zIndex: 30,
                filter: 'drop-shadow(0 6px 12px rgba(0,0,0,0.6))',
              }}
            >
              <path
                d="M4 2 L20 11 L13 13 L10 20 Z"
                fill="#FFFFFF"
                stroke="#0F172A"
                strokeWidth={1.8}
              />
            </svg>
          </>
        )}

        {/* Right execution result panel */}
        <div
          style={{
            position: 'absolute',
            left: 1110,
            top: 210,
            width: 700,
            height: 730,
            borderRadius: 24,
            background:
              'linear-gradient(155deg, rgba(16,185,129,0.2) 0%, rgba(15,23,42,0.96) 72%)',
            border: '2.5px solid #10B981',
            boxShadow: '0 26px 64px rgba(16,185,129,0.2)',
            padding: '42px 42px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            opacity: resPop,
            transform: `translateX(${(1 - resPop) * 36}px) scale(${0.94 + 0.06 * resPop})`,
          }}
        >
          <div>
            <div
              style={{
                display: 'inline-block',
                padding: '6px 18px',
                borderRadius: 999,
                background: 'rgba(16,185,129,0.2)',
                border: '1px solid #34D399',
                color: '#34D399',
                fontSize: 21,
                fontWeight: 900,
              }}
            >
              ✓ 动作触发成功
            </div>
            <div
              style={{
                fontSize: 38,
                fontWeight: 900,
                color: '#F8FAFC',
                marginTop: 18,
              }}
            >
              {cfg.resultTitle}
            </div>
            <div
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 72,
                fontWeight: 900,
                color: '#34D399',
                marginTop: 18,
                lineHeight: 1.05,
              }}
            >
              {cfg.resultMetric}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {cfg.resultRows.map(([k, v], ri) => (
              <div
                key={`rr-${ri}`}
                style={{
                  borderRadius: 16,
                  background: 'rgba(15, 23, 42, 0.85)',
                  border: '1px solid rgba(148,163,184,0.2)',
                  padding: '22px 26px',
                }}
              >
                <div style={{ fontSize: 20, fontWeight: 700, color: '#94A3B8' }}>
                  {k}
                </div>
                <div
                  style={{
                    fontSize: 26,
                    fontWeight: 900,
                    color: '#F1F5F9',
                    marginTop: 6,
                  }}
                >
                  {v}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
