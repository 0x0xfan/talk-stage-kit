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

export type ScatterBubble = {
  x: number; // 0..1 (left=low competition, right=high)
  y: number; // 0..1 (bottom=low margin, top=high)
  r: number;
  label: string;
  sub: string;
  kind: 'red' | 'gray' | 'hero';
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_BUBBLES: ScatterBubble[] = [
  { x: 0.78, y: 0.18, r: 82, label: '低价通用日百', sub: '内卷极重', kind: 'red' },
  { x: 0.84, y: 0.42, r: 66, label: '铺货数码配件', sub: '比价严重', kind: 'red' },
  { x: 0.62, y: 0.28, r: 54, label: '低客单模板包', sub: '跑量累人', kind: 'gray' },
  { x: 0.52, y: 0.56, r: 58, label: '常规软件安装', sub: '毛利一般', kind: 'gray' },
  { x: 0.34, y: 0.36, r: 48, label: '小众冷门工具', sub: '体量偏小', kind: 'gray' },
  { x: 0.22, y: 0.78, r: 92, label: '垂直高频权益', sub: '低竞争 · 64% 毛利', kind: 'hero' },
  { x: 0.39, y: 0.70, r: 68, label: '细分自动化', sub: '高复购甜区', kind: 'hero' },
];

export const CONFIG = {
  title: '选品坐标图：别卷右下角红海，盯死左上角甜区',
  xAxisLabel: '同行内卷程度（越右越卷）→',
  yAxisLabel: '↑ 单笔综合毛利率（越高越赚）',
  sweetZoneLabel: '蓝海高毛利甜区',
  bubbles: DEFAULT_BUBBLES,
  background: '#0B1120',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.56,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  radar_ping: 'data:audio/mpeg;base64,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',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  radar_ping: 0.46,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'radar_ping', frame: 74, vol: 0.6 }, // 低卷高利蓝海甜区脉冲锁定
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.56, overrides }) => {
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

export default function ScatterQuadrantBubbles(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const lockPhase = interpolate(frame, [72, 94], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const chartL = 220;
  const chartR = 1760;
  const chartT = 220;
  const chartB = 920;
  const chartW = chartR - chartL;
  const chartH = chartB - chartT;
  const midX = chartL + chartW * 0.5;
  const midY = chartT + chartH * 0.5;

  const pulse = 1 + Math.sin(frame * 0.14) * 0.06;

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
            'radial-gradient(ellipse 85% 75% at 35% 35%, #162238 0%, #0B1120 78%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 72,
            left: 120,
            right: 120,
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

        {/* Sweet zone highlight quad (top-left) */}
        <div
          style={{
            position: 'absolute',
            left: chartL,
            top: chartT,
            width: chartW * 0.5,
            height: chartH * 0.5,
            background: `rgba(16, 185, 129, ${0.06 + lockPhase * 0.08})`,
            borderRight: '2px dashed rgba(148, 163, 184, 0.35)',
            borderBottom: '2px dashed rgba(148, 163, 184, 0.35)',
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: 24,
              top: 20,
              padding: '6px 18px',
              borderRadius: 999,
              background: 'rgba(16, 185, 129, 0.2)',
              border: '1px solid rgba(52, 211, 153, 0.55)',
              color: '#34D399',
              fontSize: 22,
              fontWeight: 900,
              opacity: 0.4 + lockPhase * 0.6,
            }}
          >
            {cfg.sweetZoneLabel}
          </div>
        </div>

        {/* Red sea warning quad (bottom-right) */}
        <div
          style={{
            position: 'absolute',
            left: midX,
            top: midY,
            width: chartW * 0.5,
            height: chartH * 0.5,
            background: 'rgba(239, 68, 68, 0.05)',
          }}
        >
          <div
            style={{
              position: 'absolute',
              right: 24,
              bottom: 20,
              fontSize: 22,
              fontWeight: 800,
              color: 'rgba(248, 113, 113, 0.6)',
            }}
          >
            低毛利内卷红海区
          </div>
        </div>

        {/* Axes */}
        <div
          style={{
            position: 'absolute',
            left: chartL,
            top: chartT,
            width: 3,
            height: chartH,
            background: 'rgba(148, 163, 184, 0.55)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: chartL,
            top: chartB,
            width: chartW,
            height: 3,
            background: 'rgba(148, 163, 184, 0.55)',
          }}
        />

        <div
          style={{
            position: 'absolute',
            left: chartL,
            top: chartT - 44,
            fontSize: 23,
            fontWeight: 800,
            color: '#94A3B8',
          }}
        >
          {cfg.yAxisLabel}
        </div>
        <div
          style={{
            position: 'absolute',
            right: 160,
            top: chartB + 24,
            fontSize: 23,
            fontWeight: 800,
            color: '#94A3B8',
          }}
        >
          {cfg.xAxisLabel}
        </div>

        {/* Bubbles */}
        {cfg.bubbles.map((b, idx) => {
          const cx = chartL + b.x * chartW;
          const cy = chartB - b.y * chartH;
          const pop = spring({
            frame: Math.max(0, frame - (12 + idx * 8)),
            fps,
            config: { damping: 13, stiffness: 175 },
          });
          const isHero = b.kind === 'hero';
          const isRed = b.kind === 'red';
          const dim = isHero ? 1 : 1 - lockPhase * 0.45;
          const fill = isHero
            ? 'radial-gradient(circle at 35% 30%, #34D399, #059669)'
            : isRed
              ? 'radial-gradient(circle at 35% 30%, #F87171, #DC2626)'
              : 'radial-gradient(circle at 35% 30%, #94A3B8, #475569)';

          return (
            <React.Fragment key={`sb-${idx}`}>
              {isHero && lockPhase > 0.1 && (
                <div
                  style={{
                    position: 'absolute',
                    left: cx - b.r * 1.45,
                    top: cy - b.r * 1.45,
                    width: b.r * 2.9,
                    height: b.r * 2.9,
                    borderRadius: '50%',
                    border: '2px solid rgba(52, 211, 153, 0.5)',
                    transform: `scale(${pulse})`,
                    opacity: lockPhase * 0.75,
                    pointerEvents: 'none',
                  }}
                />
              )}

              <div
                style={{
                  position: 'absolute',
                  left: cx - b.r,
                  top: cy - b.r,
                  width: b.r * 2,
                  height: b.r * 2,
                  borderRadius: '50%',
                  background: fill,
                  border: isHero
                    ? '3px solid #A7F3D0'
                    : '1.5px solid rgba(255,255,255,0.25)',
                  boxShadow: isHero
                    ? `0 16px 44px rgba(16, 185, 129, ${0.28 + lockPhase * 0.25})`
                    : '0 10px 24px rgba(0,0,0,0.35)',
                  opacity: pop * dim,
                  transform: `scale(${pop * (isHero ? 1 + lockPhase * 0.06 : 1)})`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center',
                  padding: 12,
                  boxSizing: 'border-box',
                }}
              >
                <span
                  style={{
                    fontSize: isHero ? 26 : 20,
                    fontWeight: 900,
                    color: '#FFFFFF',
                    lineHeight: 1.2,
                  }}
                >
                  {b.label}
                </span>
              </div>

              <div
                style={{
                  position: 'absolute',
                  left: cx - 150,
                  top: cy + b.r + 12,
                  width: 300,
                  textAlign: 'center',
                  fontSize: isHero ? 22 : 18,
                  fontWeight: isHero ? 900 : 700,
                  color: isHero ? '#6EE7B7' : '#94A3B8',
                  opacity: pop * dim,
                }}
              >
                {b.sub}
              </div>
            </React.Fragment>
          );
        })}
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
