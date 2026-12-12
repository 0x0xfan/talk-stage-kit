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
  durationInFrames: 132,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const MONTHS = ['01 月', '03 月', '05 月', '07 月', '09 月', '12 月'];
const DAYS = ['04', '11', '19', '08', '23', '18'];
const SUBS = ['起步试水', '打磨模型', '验证复购', '放大投放', '结构优化', '利润跨线爆发'];

export const CONFIG = {
  yearText: '实操跟踪日历 · 全年周期',
  badge: '拐点日期锁定',
  verdictTitle: '熬过前 9 个月平缓期\n第 12 个月复利才开始爆发',
  verdictPoints: [
    '前 3 个月：持续积累真实老客档案与标签',
    '第 6 个月：老带新占比首次突破 35%',
    '第 12 个月：净现金流达成单月翻倍收官',
  ],
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.62,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  paper_rustle: 'data:audio/mpeg;base64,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',
  pen_scribble: 'data:audio/mpeg;base64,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',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  paper_rustle: 0.251,
  pen_scribble: 0.26,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'paper_rustle', frame: 18, vol: 0.46, rate: 1.12 }, // 金属活页台历翻页 #1
  { name: 'paper_rustle', frame: 34, vol: 0.46, rate: 1.06 }, // 金属活页台历翻页 #2
  { name: 'paper_rustle', frame: 52, vol: 0.46, rate: 0.98 }, // 金属活页台历翻页 #3
  { name: 'paper_rustle', frame: 70, vol: 0.46, rate: 0.92 }, // 金属活页台历翻页 #4
  { name: 'pen_scribble', frame: 82, vol: 0.52 }, // 红笔圈定关键复利拐点日期
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.62, overrides }) => {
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

export default function DeskCalendarFlip(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const calEnter = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 155 },
  });

  // Flip progress across 5 page turns from frame 16 to 76
  const flipTotal = interpolate(frame, [16, 78], [0, 5], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const stepIdx = Math.min(5, Math.floor(flipTotal));
  const localFrac = flipTotal - Math.floor(flipTotal);
  const activeMonth = MONTHS[stepIdx];
  const activeDay = DAYS[stepIdx];
  const activeSub = SUBS[stepIdx];
  const isFinal = flipTotal >= 4.98;

  const circleP = interpolate(frame, [80, 100], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const rightP = spring({
    frame: Math.max(0, frame - 76),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const flippingAngle = flipTotal < 4.98 ? -localFrac * 86 : 0;
  const flippingOpacity = flipTotal < 4.98 ? 1 - localFrac * 0.85 : 0;

  return (
    <AbsoluteFill style={{ background: '#261C15', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 35% 45%, #3E2D22 0%, #1E1510 100%)',
          fontFamily: cfg.fontFamily,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 84,
          padding: '0 130px',
          boxSizing: 'border-box',
        }}
      >
        {/* Left: Desk Calendar */}
        <div
          style={{
            position: 'relative',
            width: 680,
            height: 700,
            transform: `translateY(${(1 - calEnter) * 70}px) scale(${0.92 + calEnter * 0.08})`,
            opacity: calEnter,
          }}
        >
          {/* Calendar stand shadow */}
          <div
            style={{
              position: 'absolute',
              left: 30,
              right: 30,
              bottom: -24,
              height: 44,
              background: 'rgba(0,0,0,0.48)',
              borderRadius: '50%',
              filter: 'blur(10px)',
            }}
          />

          {/* Main calendar body */}
          <div
            style={{
              position: 'relative',
              width: '100%',
              height: '100%',
              background: '#FDFCF8',
              borderRadius: 24,
              border: '3px solid #E5DEC9',
              boxShadow: '0 28px 60px rgba(0,0,0,0.52)',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {/* Top spiral binding strip */}
            <div
              style={{
                height: 176,
                background: isFinal ? '#B91C1C' : '#1E293B',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-end',
                alignItems: 'center',
                paddingBottom: 18,
                position: 'relative',
              }}
            >
              {/* Wire rings */}
              <div
                style={{
                  position: 'absolute',
                  top: -12,
                  left: 72,
                  right: 72,
                  display: 'flex',
                  justifyContent: 'space-between',
                }}
              >
                {[0, 1, 2, 3, 4, 5, 6].map((r) => (
                  <div
                    key={r}
                    style={{
                      width: 24,
                      height: 54,
                      borderRadius: 12,
                      border: '6px solid #CBD5E1',
                      background: '#334155',
                    }}
                  />
                ))}
              </div>
              <div style={{ fontSize: 22, fontWeight: 700, color: 'rgba(255,255,255,0.8)', marginBottom: 4 }}>
                {cfg.yearText}
              </div>
              <div style={{ fontSize: 44, fontWeight: 900, color: '#FFFFFF', letterSpacing: '0.06em' }}>
                {activeMonth}
              </div>
            </div>

            {/* Day number area */}
            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
                backgroundImage:
                  'linear-gradient(#F1EFE9 1px, transparent 1px), linear-gradient(90deg, #F1EFE9 1px, transparent 1px)',
                backgroundSize: '68px 68px',
              }}
            >
              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 220,
                  fontWeight: 900,
                  color: isFinal ? '#111827' : '#334155',
                  lineHeight: 1,
                  letterSpacing: '-0.04em',
                }}
              >
                {activeDay}
              </div>
              <div
                style={{
                  marginTop: 22,
                  padding: '10px 28px',
                  borderRadius: 999,
                  background: isFinal ? '#FEE2E2' : '#F1F5F9',
                  color: isFinal ? '#B91C1C' : '#475569',
                  fontSize: 28,
                  fontWeight: 800,
                }}
              >
                {activeSub}
              </div>

              {/* Hand-drawn red ring when final settles */}
              {isFinal && (
                <svg
                  width="360"
                  height="320"
                  viewBox="0 0 360 320"
                  style={{ position: 'absolute', top: 68, pointerEvents: 'none' }}
                >
                  <path
                    d="M 180 28 C 296 28, 336 100, 332 162 C 328 242, 272 292, 174 290 C 66 288, 26 226, 30 156 C 34 84, 96 34, 198 32"
                    fill="none"
                    stroke="#DC2626"
                    strokeWidth={9}
                    strokeLinecap="round"
                    strokeDasharray={1100}
                    strokeDashoffset={(1 - circleP) * 1100}
                  />
                </svg>
              )}

              {/* Animated lifting page overlay during fast flip */}
              {flipTotal < 4.98 && (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'rgba(255,255,255,0.88)',
                    borderTop: '2px solid #CBD5E1',
                    transformOrigin: 'top center',
                    transform: `perspective(1200px) rotateX(${flippingAngle}deg)`,
                    opacity: flippingOpacity,
                  }}
                />
              )}
            </div>
          </div>
        </div>

        {/* Right: Verdict panel */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            gap: 28,
            opacity: rightP,
            transform: `translateX(${(1 - rightP) * 36}px)`,
          }}
        >
          <div
            style={{
              alignSelf: 'flex-start',
              padding: '8px 22px',
              borderRadius: 999,
              background: 'rgba(239, 68, 68, 0.22)',
              border: '2px solid #EF4444',
              color: '#FCA5A5',
              fontSize: 24,
              fontWeight: 900,
            }}
          >
            {cfg.badge}
          </div>

          <div
            style={{
              fontSize: 54,
              fontWeight: 900,
              color: '#FAF6F0',
              lineHeight: 1.28,
              whiteSpace: 'pre-line',
            }}
          >
            {cfg.verdictTitle}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 18, marginTop: 10 }}>
            {cfg.verdictPoints.map((pt, i) => {
              const p = spring({
                frame: Math.max(0, frame - (86 + i * 9)),
                fps,
                config: { damping: 18, stiffness: 165 },
              });
              return (
                <div
                  key={i}
                  style={{
                    padding: '22px 26px',
                    borderRadius: 14,
                    background: i === 2 ? 'rgba(220, 38, 38, 0.18)' : 'rgba(255,255,255,0.06)',
                    border: i === 2 ? '2px solid #EF4444' : '1px solid rgba(255,255,255,0.14)',
                    fontSize: 28,
                    fontWeight: 700,
                    color: i === 2 ? '#FEF2F2' : '#E7E5E4',
                    opacity: p,
                    transform: `translateY(${(1 - p) * 16}px)`,
                  }}
                >
                  {pt}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
