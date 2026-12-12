import React from 'react';
import {
  Easing,
  interpolate,
  useCurrentFrame,
  Audio,
  Sequence,
  useVideoConfig,
} from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 135,
};

export const CONFIG = {
  enterFrames: 8,
  exitFrames: 6,
  overlapFrames: 3,
  acts: [
    {
      id: 'act-1',
      direction: 'left' as const,
      from: 0,
      duration: 46,
      disableEnter: true,
      bg: '#EEF2F7',
      ink: '#18181B',
      accent: '#DC2626',
      tag: 'ACT 01 · 传统切镜痛点',
      headline: '硬切停顿半秒 · 完播立掉 18%',
      metric: '0.5s 死帧空白',
      sub: '旧画面静止归零再淡入，观众注意力瞬间断流',
    },
    {
      id: 'act-2',
      direction: 'left' as const,
      from: 43,
      duration: 47,
      disableEnter: false,
      bg: '#141720',
      ink: '#F8FAFC',
      accent: '#F59E0B',
      tag: 'ACT 02 · 横向甩镜加速推入',
      headline: '8 帧高速甩入 · 惯性顺势咬合',
      metric: '135px → 0px',
      sub: '前幕退场末尾 6 帧起势，后幕重叠 3 帧丝滑接棒',
    },
    {
      id: 'act-3',
      direction: 'zoom' as const,
      from: 87,
      duration: 48,
      disableEnter: false,
      bg: '#ECFDF5',
      ink: '#064E3B',
      accent: '#15803D',
      tag: 'ACT 03 · 尾帧微缩出接下一幕',
      headline: '纵深微推落定 · 节奏全程不断流',
      metric: '0 死帧停顿',
      sub: '适用于高密度拆解片与前 13 秒连续三连击',
    },
  ],

  muted: false as boolean,
  sfxVolume: 0.66 as number,
  sfxOverrides: {} as Record<string, string>,
} as const;

type WhipDirection = 'left' | 'right' | 'up' | 'zoom';

const WhipTransitionWrap: React.FC<{
  localFrame: number;
  actDuration: number;
  direction: WhipDirection;
  disableEnter?: boolean;
  children: React.ReactNode;
}> = ({ localFrame, actDuration, direction, disableEnter = false, children }) => {
  const enterP = disableEnter
    ? 1
    : interpolate(localFrame, [0, CONFIG.enterFrames], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.out(Easing.cubic),
      });

  const exitStart = Math.max(12, actDuration - CONFIG.exitFrames);
  const exitP =
    actDuration > 24
      ? interpolate(localFrame, [exitStart, actDuration], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.in(Easing.cubic),
        })
      : 0;

  let tx = 0;
  let ty = 0;
  let scale = 1;
  if (enterP < 1) {
    const inv = 1 - enterP;
    if (direction === 'left') tx = inv * 110;
    else if (direction === 'right') tx = -inv * 110;
    else if (direction === 'up') ty = inv * 80;
    else scale = 1 - inv * 0.08;
  }
  if (exitP > 0) {
    if (direction === 'right') tx += exitP * 26;
    else tx -= exitP * 26;
    scale *= 1 + exitP * 0.018;
  }

  const opacity = disableEnter ? 1 : 0.35 + 0.65 * enterP;
  const streakOpacity = !disableEnter && enterP < 0.92 ? (1 - enterP) * 0.65 : 0;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        opacity,
        transform: `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`,
      }}
    >
      {children}
      {streakOpacity > 0.02 && direction !== 'zoom' && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            opacity: streakOpacity,
            background:
              'repeating-linear-gradient(90deg, rgba(255,255,255,0) 0px, rgba(255,255,255,0) 48px, rgba(255,255,255,0.12) 64px, rgba(255,255,255,0) 80px)',
          }}
        />
      )}
    </div>
  );
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  curtain_whoosh: 'data:audio/mpeg;base64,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',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  curtain_whoosh: 0.24,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'curtain_whoosh', frame: 4, vol: 0.62 }, // 高速横向甩镜推入第 1 幕
  { name: 'curtain_whoosh', frame: 44, vol: 0.6, rate: 1.08 }, // 中段无停顿甩镜横切第 2 幕
  { name: 'curtain_whoosh', frame: 88, vol: 0.56, rate: 0.94 }, // 尾段甩镜衔接切出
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

export default function WhipPanTransition(props?: Partial<typeof CONFIG>) {
  const frame = useCurrentFrame();

  return (
    <div
      style={{
        position: 'relative',
        width: meta.width,
        height: meta.height,
        overflow: 'hidden',
        backgroundColor: '#0F172A',
        fontFamily: '"HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif',
      }}
    >
      {CONFIG.acts.map((act, idx) => {
        const local = frame - act.from;
        if (local < 0 || local > act.duration) return null;

        const isLast = idx === CONFIG.acts.length - 1;
        const effectiveDuration = isLast ? act.duration + 999 : act.duration;

        return (
          <WhipTransitionWrap
            key={act.id}
            localFrame={local}
            actDuration={effectiveDuration}
            direction={act.direction}
            disableEnter={act.disableEnter}
          >
            <div
              style={{
                position: 'absolute',
                inset: 0,
                backgroundColor: act.bg,
                color: act.ink,
                padding: '64px 72px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span
                  style={{
                    fontSize: 13,
                    fontWeight: 800,
                    letterSpacing: 1.6,
                    color: act.accent,
                    padding: '6px 14px',
                    borderRadius: 999,
                    border: `1.5px solid ${act.accent}`,
                  }}
                >
                  {act.tag}
                </span>
                <span
                  style={{
                    fontSize: 14,
                    fontWeight: 800,
                    opacity: 0.72,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  DIRECTION: {act.direction.toUpperCase()}
                </span>
              </div>

              <div>
                <div
                  style={{
                    fontSize: 64,
                    fontWeight: 900,
                    color: act.accent,
                    lineHeight: 1.05,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {act.metric}
                </div>
                <div style={{ fontSize: 36, fontWeight: 900, marginTop: 14, lineHeight: 1.25 }}>
                  {act.headline}
                </div>
                <div style={{ fontSize: 19, fontWeight: 600, opacity: 0.75, marginTop: 12 }}>
                  {act.sub}
                </div>
              </div>

              {/* 底部三幕连续咬合轨道示意 */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {CONFIG.acts.map((bar, bi) => {
                  const active = bi === idx;
                  return (
                    <div
                      key={bar.id}
                      style={{
                        flex: active ? 2 : 1,
                        height: 8,
                        borderRadius: 999,
                        backgroundColor: active ? act.accent : 'rgba(128, 128, 128, 0.28)',
                      }}
                    />
                  );
                })}
              </div>
            </div>
          </WhipTransitionWrap>
        );
      })}
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </div>
  );
}
