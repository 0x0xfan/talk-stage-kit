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

export type SearchSuggestionItem = {
  text: string;
  badge?: string;
  metric?: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

const DEFAULT_SUGGESTIONS: SearchSuggestionItem[] = [
  { text: '会员直充 官方官方直连店', badge: '高竞争', metric: '同质店铺 > 1200' },
  { text: '会员直充 低价秒发月卡', badge: '价格战', metric: '利润不足 5%' },
  { text: '会员直充 企业福利渠道直供', badge: '蓝海词', metric: '搜多供少' },
  { text: '会员直充 自动化接口核销', badge: '高复购', metric: '留存率 34%' },
];

export const CONFIG = {
  title: '同样做数字商品，真正有溢价的是这一个搜索长尾词',
  query: '会员直充',
  suggestions: DEFAULT_SUGGESTIONS,
  targetIndex: 2,
  placeholder: '输入核心词根',
  typeStartFrame: 10,
  typeDurationFrames: 24,
  selectStartFrame: 48,
  accentColor: '#D9481E',
  background: '#EEF2F7',
  fontFamily: SYSTEM_SANS,
};

export default function SearchDropdownDemo(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const safeSuggestions = (
    cfg.suggestions.length ? cfg.suggestions : DEFAULT_SUGGESTIONS
  ).slice(0, 5);
  const clampedTarget = Math.max(
    0,
    Math.min(Math.max(0, safeSuggestions.length - 1), cfg.targetIndex),
  );

  const enterProgress = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 140 },
  });

  const queryChars = Array.from(cfg.query);
  const typedCount = Math.floor(
    interpolate(
      frame,
      [cfg.typeStartFrame, cfg.typeStartFrame + Math.max(1, cfg.typeDurationFrames)],
      [0, queryChars.length],
      { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
    ),
  );
  const typedText = queryChars.slice(0, typedCount).join('');
  const isTyping = frame >= cfg.typeStartFrame && typedCount < queryChars.length;
  const caretVisible =
    (isTyping || frame < cfg.selectStartFrame) && Math.floor(frame / 12) % 2 === 0;

  const dropdownOpenFrame =
    cfg.typeStartFrame + Math.round(cfg.typeDurationFrames * 0.55);
  const dropdownProgress = spring({
    frame: Math.max(0, frame - dropdownOpenFrame),
    fps,
    config: { damping: 16, stiffness: 150 },
  });

  const cursorMoveDuration = 18;
  const clickFrame = cfg.selectStartFrame + cursorMoveDuration + 2;
  const cursorMove = interpolate(
    frame,
    [cfg.selectStartFrame, cfg.selectStartFrame + cursorMoveDuration],
    [0, 1],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.bezier(0.25, 0.9, 0.25, 1),
    },
  );
  const cursorOpacity = interpolate(
    frame,
    [cfg.selectStartFrame - 6, cfg.selectStartFrame],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );

  const isSelected = frame >= clickFrame;
  const clickRipple = interpolate(
    frame,
    [clickFrame, clickFrame + 14],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );
  const cursorClickScale =
    frame >= clickFrame && frame <= clickFrame + 6
      ? interpolate(frame, [clickFrame, clickFrame + 3, clickFrame + 6], [1, 0.84, 1])
      : 1;

  const boxWidth = 1140;
  const searchBarHeight = 94;
  const dropdownGap = 18;
  const rowHeight = 88;
  const rowGap = 10;
  const dropdownPadTop = 16;

  const cursorStartX = boxWidth * 0.72;
  const cursorStartY = searchBarHeight * 0.55;
  const cursorEndX = boxWidth * 0.62;
  const cursorEndY =
    searchBarHeight +
    dropdownGap +
    dropdownPadTop +
    clampedTarget * (rowHeight + rowGap) +
    rowHeight * 0.52;

  const cursorX = interpolate(cursorMove, [0, 1], [cursorStartX, cursorEndX]);
  const cursorY = interpolate(cursorMove, [0, 1], [cursorStartY, cursorEndY]);

  const highlightMatch = (fullText: string) => {
    if (!typedText) {
      return fullText;
    }
    const idx = fullText.indexOf(typedText);
    if (idx < 0) {
      return fullText;
    }
    return (
      <>
        {fullText.slice(0, idx)}
        <span style={{ color: cfg.accentColor, fontWeight: 900 }}>{typedText}</span>
        {fullText.slice(idx + typedText.length)}
      </>
    );
  };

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
              top: 76,
              left: 120,
              right: 120,
              textAlign: 'center',
              fontFamily: cfg.fontFamily,
              fontSize: 52,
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
            top: cfg.title ? 190 : 140,
            width: boxWidth,
            transform: `translate(-50%, ${(1 - enterProgress) * 28}px)`,
            opacity: enterProgress,
          }}
        >
          <div
            style={{
              height: searchBarHeight,
              borderRadius: 22,
              background: '#FFFFFF',
              border: `3px solid ${
                typedCount > 0 ? cfg.accentColor : 'rgba(15, 23, 42, 0.16)'
              }`,
              boxShadow: '0 18px 46px rgba(15, 23, 42, 0.10)',
              padding: '0 34px',
              boxSizing: 'border-box',
              display: 'flex',
              alignItems: 'center',
              gap: 20,
            }}
          >
            <svg width={34} height={34} viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx={11} cy={11} r={7.5} stroke={cfg.accentColor} strokeWidth={2.6} />
              <path
                d="M16.8 16.8L21.5 21.5"
                stroke={cfg.accentColor}
                strokeWidth={2.6}
                strokeLinecap="round"
              />
            </svg>

            <div
              style={{
                flex: 1,
                fontFamily: cfg.fontFamily,
                fontSize: 38,
                fontWeight: 700,
                color: typedText ? '#18181B' : '#64748B',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <span>{typedText || cfg.placeholder}</span>
              {caretVisible ? (
                <span
                  style={{
                    display: 'inline-block',
                    width: 3.5,
                    height: 40,
                    marginLeft: 4,
                    background: cfg.accentColor,
                    borderRadius: 2,
                  }}
                />
              ) : null}
            </div>
          </div>

          {safeSuggestions.length > 0 ? (
            <div
              style={{
                marginTop: dropdownGap,
                borderRadius: 24,
                background: '#FFFFFF',
                border: '1.5px solid rgba(15, 23, 42, 0.10)',
                boxShadow: '0 28px 64px rgba(15, 23, 42, 0.14)',
                padding: `${dropdownPadTop}px 20px`,
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                gap: rowGap,
                opacity: dropdownProgress,
                transform: `translateY(${(1 - dropdownProgress) * -18}px) scaleY(${
                  0.94 + dropdownProgress * 0.06
                })`,
                transformOrigin: 'top center',
              }}
            >
              {safeSuggestions.map((item, idx) => {
                const isTarget = idx === clampedTarget;
                const isHovered = isTarget && cursorMove > 0.85;
                const isLocked = isTarget && isSelected;
                const rowEnter = spring({
                  frame: Math.max(0, frame - (dropdownOpenFrame + idx * 3)),
                  fps,
                  config: { damping: 18, stiffness: 170 },
                });

                return (
                  <div
                    key={`sug-${idx}`}
                    style={{
                      height: rowHeight,
                      borderRadius: 16,
                      padding: '0 26px',
                      boxSizing: 'border-box',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      background: isLocked
                        ? `${cfg.accentColor}16`
                        : isHovered
                          ? '#F1F5F9'
                          : 'transparent',
                      border: isLocked
                        ? `2.5px solid ${cfg.accentColor}`
                        : '2.5px solid transparent',
                      opacity: rowEnter * (isSelected && !isTarget ? 0.42 : 1),
                      transform: `translateX(${(1 - rowEnter) * 18}px) scale(${
                        isLocked ? 1.015 : 1
                      })`,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                      <svg
                        width={24}
                        height={24}
                        viewBox="0 0 24 24"
                        fill="none"
                        aria-hidden="true"
                      >
                        <circle
                          cx={11}
                          cy={11}
                          r={7}
                          stroke={isLocked ? cfg.accentColor : '#64748B'}
                          strokeWidth={2.2}
                        />
                        <path
                          d="M16.5 16.5L21 21"
                          stroke={isLocked ? cfg.accentColor : '#64748B'}
                          strokeWidth={2.2}
                          strokeLinecap="round"
                        />
                      </svg>
                      <span
                        style={{
                          fontFamily: cfg.fontFamily,
                          fontSize: 34,
                          fontWeight: isLocked ? 800 : 600,
                          color: '#18181B',
                        }}
                      >
                        {highlightMatch(item.text)}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                      {item.metric ? (
                        <span
                          style={{
                            fontFamily: cfg.fontFamily,
                            fontSize: 24,
                            fontWeight: 600,
                            color: isLocked ? '#18181B' : '#64748B',
                          }}
                        >
                          {item.metric}
                        </span>
                      ) : null}
                      {item.badge ? (
                        <span
                          style={{
                            fontFamily: cfg.fontFamily,
                            fontSize: 22,
                            fontWeight: 800,
                            padding: '6px 16px',
                            borderRadius: 999,
                            background: isLocked ? cfg.accentColor : '#E2E8F0',
                            color: isLocked ? '#F8FAFC' : '#18181B',
                          }}
                        >
                          {item.badge}
                        </span>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : null}

          {cursorOpacity > 0.01 ? (
            <div
              style={{
                position: 'absolute',
                left: cursorX,
                top: cursorY,
                pointerEvents: 'none',
                zIndex: 40,
                opacity: cursorOpacity,
              }}
            >
              {isSelected && clickRipple < 1 ? (
                <div
                  style={{
                    position: 'absolute',
                    left: -26,
                    top: -26,
                    width: 52,
                    height: 52,
                    borderRadius: '50%',
                    border: `3.5px solid ${cfg.accentColor}`,
                    transform: `scale(${0.4 + clickRipple * 1.4})`,
                    opacity: 1 - clickRipple,
                  }}
                />
              ) : null}
              <svg
                width={44}
                height={44}
                viewBox="0 0 28 28"
                style={{
                  transform: `scale(${cursorClickScale})`,
                  transformOrigin: 'top left',
                  filter: 'drop-shadow(0 6px 12px rgba(15, 23, 42, 0.35))',
                }}
                aria-hidden="true"
              >
                <path
                  d="M4 3L4 23L10.2 17.6L14.8 25L18 23.2L13.5 15.8L21.5 15.2L4 3Z"
                  fill="#18181B"
                  stroke="#FFFFFF"
                  strokeWidth={2}
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          ) : null}
        </div>
      </div>
    </AbsoluteFill>
  );
}
