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
  durationInFrames: 120,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_CHIPS = [
  '官网包月直充',
  '渠道共享七天卡',
  '大牌联名年卡',
  '普通单天体验',
  '代下自动发货',
];

export const CONFIG = {
  title: '选对这一档拿货，直接省下九成成本',
  chips: DEFAULT_CHIPS,
  selectedIndex: 1,
  originalPrice: '¥89.00',
  bottomPrice: '¥9.90',
  savingsBadge: '立省 89% · 单笔毛利 ¥19',
  selectFrame: 24,
  accentColor: '#D9481E',
  background: '#EEF2F7',
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function ChipSelectPrice(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const safeChips = (
    cfg.chips.length > 0 ? cfg.chips : DEFAULT_CHIPS
  ).slice(0, 6);
  const targetIdx = Math.max(0, Math.min(safeChips.length - 1, cfg.selectedIndex));

  const enterProgress = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const isFlashFrame = frame >= cfg.selectFrame && frame < cfg.selectFrame + 2;
  const blackoutProgress = interpolate(
    frame,
    [cfg.selectFrame + 1, cfg.selectFrame + 7],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );

  const settleLift = spring({
    frame: Math.max(0, frame - (cfg.selectFrame + 10)),
    fps,
    config: { damping: 16, stiffness: 135 },
  });

  const slashProgress = interpolate(
    frame,
    [cfg.selectFrame + 18, cfg.selectFrame + 30],
    [0, 1],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    },
  );

  const bottomPop = spring({
    frame: Math.max(0, frame - (cfg.selectFrame + 26)),
    fps,
    config: { damping: 11, stiffness: 220 },
  });

  const badgePop = spring({
    frame: Math.max(0, frame - (cfg.selectFrame + 34)),
    fps,
    config: { damping: 15, stiffness: 180 },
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
          background: cfg.background,
          overflow: 'hidden',
          fontFamily: cfg.fontFamily,
        }}
      >
        {cfg.title ? (
          <div
            style={{
              position: 'absolute',
              top: 84,
              left: 110,
              right: 110,
              textAlign: 'center',
              fontFamily: cfg.fontFamily,
              fontSize: 56,
              fontWeight: 900,
              color: '#18181B',
              letterSpacing: '0.02em',
              opacity: enterProgress,
              transform: `translateY(${(1 - enterProgress) * 18}px)`,
            }}
          >
            {cfg.title}
          </div>
        ) : null}

        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 290,
            width: 1520,
            transform: `translate(-50%, ${-settleLift * 68}px)`,
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: 24,
          }}
        >
          {safeChips.map((chip, idx) => {
            const isSelected = idx === targetIdx;
            const chipEnter = spring({
              frame: Math.max(0, frame - idx * 3),
              fps,
              config: { damping: 16, stiffness: 160 },
            });

            let chipBg = '#FFFFFF';
            let chipColor = '#18181B';
            let chipBorder = '2.5px solid rgba(15, 23, 42, 0.14)';
            let chipScale = 1;
            let chipOpacity = chipEnter;

            if (isSelected) {
              if (isFlashFrame) {
                chipBg = '#CBD5E1';
                chipScale = 0.95;
              } else if (blackoutProgress > 0) {
                chipBg = '#18181B';
                chipColor = '#FACC15';
                chipBorder = `3.5px solid ${cfg.accentColor}`;
                chipScale = 1 + blackoutProgress * 0.06;
              }
            } else {
              chipOpacity =
                chipEnter * interpolate(blackoutProgress, [0, 1], [1, 0.18]);
            }

            return (
              <div
                key={`chip-${idx}`}
                style={{
                  padding: '22px 44px',
                  borderRadius: 20,
                  background: chipBg,
                  color: chipColor,
                  border: chipBorder,
                  fontFamily: cfg.fontFamily,
                  fontSize: 38,
                  fontWeight: 900,
                  boxShadow:
                    isSelected && blackoutProgress > 0.3
                      ? '0 22px 48px rgba(15, 23, 42, 0.28)'
                      : '0 10px 26px rgba(15, 23, 42, 0.08)',
                  opacity: chipOpacity,
                  transform: `translateY(${(1 - chipEnter) * 20}px) scale(${chipScale})`,
                  whiteSpace: 'nowrap',
                }}
              >
                {chip}
              </div>
            );
          })}
        </div>

        <div
          style={{
            position: 'absolute',
            left: '50%',
            bottom: 158,
            width: 1360,
            transform: `translate(-50%, ${(1 - settleLift) * 48}px)`,
            opacity: settleLift,
            background: '#FFFFFF',
            borderRadius: 34,
            padding: '44px 64px',
            boxSizing: 'border-box',
            border: `3px solid ${cfg.accentColor}44`,
            boxShadow: '0 28px 72px rgba(15, 23, 42, 0.14)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 36,
          }}
        >
          <div
            style={{
              position: 'relative',
              display: 'inline-flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: 8,
            }}
          >
            <div
              style={{
                fontFamily: cfg.fontFamily,
                fontSize: 32,
                fontWeight: 700,
                color: '#64748B',
              }}
            >
              公开标价
            </div>
            <div
              style={{
                position: 'relative',
                fontFamily: cfg.monoFontFamily,
                fontSize: 78,
                fontWeight: 800,
                fontVariantNumeric: 'tabular-nums',
                color: slashProgress > 0.4 ? '#94A3B8' : '#18181B',
                lineHeight: 1.05,
              }}
            >
              {cfg.originalPrice}
              <svg
                width="100%"
                height="100%"
                viewBox="0 0 260 90"
                preserveAspectRatio="none"
                style={{
                  position: 'absolute',
                  inset: 0,
                  overflow: 'visible',
                  pointerEvents: 'none',
                }}
                aria-hidden="true"
              >
                <line
                  x1={-8}
                  y1={72}
                  x2={-8 + 276 * slashProgress}
                  y2={72 - 54 * slashProgress}
                  stroke="#DC2626"
                  strokeWidth={11}
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>

          <svg width={76} height={54} viewBox="0 0 76 54" fill="none" aria-hidden="true">
            <path
              d="M6 27H66M66 27L44 8M66 27L44 46"
              stroke={cfg.accentColor}
              strokeWidth={7}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-end',
              gap: 14,
            }}
          >
            <div
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 112,
                fontWeight: 900,
                lineHeight: 1,
                fontVariantNumeric: 'tabular-nums',
                color: cfg.accentColor,
                transform: `scale(${0.8 + bottomPop * 0.2})`,
                opacity: bottomPop,
              }}
            >
              {cfg.bottomPrice}
            </div>
            {cfg.savingsBadge ? (
              <div
                style={{
                  padding: '12px 30px',
                  borderRadius: 999,
                  background: '#18181B',
                  color: '#FACC15',
                  fontFamily: cfg.fontFamily,
                  fontSize: 32,
                  fontWeight: 800,
                  opacity: badgePop,
                  transform: `translateY(${(1 - badgePop) * 14}px)`,
                }}
              >
                {cfg.savingsBadge}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
