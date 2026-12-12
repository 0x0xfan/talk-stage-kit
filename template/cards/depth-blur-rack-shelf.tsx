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
  durationInFrames: 126,
};

export type DepthLayer = {
  depthLabel: string;
  title: string;
  metric: string;
  note: string;
  color: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_LAYERS: DepthLayer[] = [
  {
    depthLabel: '表层 · 表面门槛',
    title: '发几张截图就能挂链接',
    metric: '谁都会做',
    note: '90% 新手停在这一层打价格战，一天赚不到 20 块',
    color: '#94A3B8',
  },
  {
    depthLabel: '中层 · 履约效率',
    title: '接入 API 实现 1.8s 自动交付',
    metric: '省力 90%',
    note: '彻底甩掉人工盯盘与半夜发码，单人可同时管十店',
    color: '#38BDF8',
  },
  {
    depthLabel: '底层 · 真正护城河',
    title: '高频刚需 + 52% 老客自然复购',
    metric: '净利 4.8×',
    note: '不靠天天找新流量，靠老客每月回流滚出稳定现金流',
    color: '#F59E0B',
  },
];

export const CONFIG = {
  title: '推穿三层景深，看透一门生意的真护城河',
  layers: DEFAULT_LAYERS,
  background: '#070B14',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.56,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  curtain_whoosh: 'data:audio/mpeg;base64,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',
  shutter_snap: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAHAAAE/wBDQ0NDQ0NDQ0NDQ0NDQ2NjY2NjY2NjY2NjY2NjgoKCgoKCgoKCgoKCgoKhoaGhoaGhoaGhoaGhoaHBwcHBwcHBwcHBwcHBweDg4ODg4ODg4ODg4ODg//////////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAUiAAAAAAAABP8H/jHQAAAAAAD/+zDEAAAHNDtV9DMAAROOr28MkAAIU0MAAAAAAAg+vzRHf0CACUghHgwhB4ACAiD7yk+UGggcxIsH1OBA4XD5c/yfKejg4GC4Pjgff/9W2rSLAAAAIgAG/Hku5MOJwUjBImDrrA1FazECTWRWy064Qs7HILotTnuTUl07juKC7hYOBQToPqamZTJrTcygdz22js7ViXVVQyIgimn/+zLEBAAImJGF/PQAEQ2W73gUjDosFpwHKaD40VKXxKxbKqEyutt7wFofse4y78i+b41NKm4tD//2utrWZiP+lcaaiQgxTept9XrWE9TvV25FYZFQhARAaaAxKcRRGwqbBAozCjesGCr4dFdco2XJoSMXvKn/r+zkChf8ahXAWe/nJS2jfhAYFXNT2nRN31PxFaOOyaqetlYSAAAA//syxAOACESPceSYcIEGEe48Jgh4QIwrtJUBxCEjUAqZWKdYo8bQypGC4+xv1DBaECaeWQZH/zAac9zkP+10BoFxdRS2oUZxvDR5zz1n/ZWHbDMZCIAEJl8aCiqNJBHU4WpdrUxl8vusHu6limhBShhJwtiqY1pnHTqb5Sl/yA2ofrYUWm18ja8OENchV0OtZL0MtWJTEAAKRPxaQ//7MsQFgAiot2nAMGHBFQls/AYMOFo/Cw5tG4QUilaJ0S9I+CtE6GxgLMphBSlDwuSF5wylIwaWf/cGLK7F+fG1L+gzgVkG6hRQdI6P+6TC+mKVAIQimk8K4hhITncLiw7gJKYlGRV9+GrA2As12UcoKjCTAiRdBs9Dg4i4UaCQLTJoSLM1iyFPQdraHZWm3dtdQ+BVAOiplSMi22n/+zDEBAAITI9p4CRj4QgP6jAGGGgoEmuBQAhQRkgiB4RW4hwmb+qNJ/UYU10UCDGuVQGh9zEXjqF9P+6OKWmgLrGVEHE7TslQorKbF/0SYH9kIAARTJadGBa/TGyYpxF4tAHelxuHbPVrS1iEZSim1HONZ8yap2danlVJULCUBI8jrOLkkJKhoSiEDNZ7tmptCgL/qyCKbITUvCH/+zLEBQAIXLlHgDBjwPwR5ZQUiXCNTLiEmE91gtGxyesdWB76YCRuJ1AspSJmDCUNj4KGKNrrG/2MKIJZ8Zouxl/qDV2KPsWBVrUj/ywGgA/EKENZtDEKgZeAoGVCbytXY0mhQ4siCoZQ5H2hxgz0McBbwwpytc0tRJ564aEriIlDYayzpZ4m3iJx2CtgAAAYVEaZkhGAQS6lrynb//syxAgDxsBw+sCYL0AAADSAAAAEddtyjThJZBc1s0+yz5s0aWnhIlwKFRZprFkPFeoXZxYk//9pphpMQU1FMy4xMDEgKGJldGEgMylVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ==',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  curtain_whoosh: 0.24,
  shutter_snap: 0.14,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'curtain_whoosh', frame: 26, vol: 0.44 }, // 镜头推穿第 1 层虚化表面卖点
  { name: 'shutter_snap', frame: 58, vol: 0.54 }, // 镜头定格中景锐利核心系统卡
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

export default function DepthBlurRackShelf(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const layers = (cfg.layers.length >= 3 ? cfg.layers : DEFAULT_LAYERS).slice(0, 3);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  // Rack focus depth: 0 (f0..28) -> 1 (f32..56) -> 2 (f62..88)
  const p1 = interpolate(frame, [26, 48], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const p2 = interpolate(frame, [58, 82], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const focusPos = p1 + p2; // 0..2
  const activeIdx = Math.min(2, Math.round(focusPos));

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
            'radial-gradient(ellipse 80% 70% at 50% 48%, #15213A 0%, #070B14 80%)',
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
            textAlign: 'center',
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

        {/* Depth focus gauge pills */}
        <div
          style={{
            position: 'absolute',
            top: 170,
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex',
            gap: 18,
            opacity: titlePop,
          }}
        >
          {layers.map((ly, li) => {
            const isAct = li === activeIdx;
            return (
              <span
                key={`dg-${li}`}
                style={{
                  padding: '6px 20px',
                  borderRadius: 999,
                  background: isAct ? ly.color : 'rgba(30,41,59,0.8)',
                  color: isAct ? '#0B1120' : '#94A3B8',
                  fontSize: 20,
                  fontWeight: 900,
                }}
              >
                {ly.depthLabel}
              </span>
            );
          })}
        </div>

        {/* 3 Z-depth rack shelf cards */}
        {layers.map((ly, idx) => {
          const rel = idx - focusPos; // 0 = sharp in front, >0 = behind, <0 = passed camera
          const isPassed = rel < -0.05;
          const passT = isPassed ? Math.min(1, -rel) : 0;

          const sc = isPassed ? 1 + passT * 0.22 : Math.max(0.76, 1 - rel * 0.11);
          const ty = isPassed ? passT * 240 : -rel * 62;
          const blurPx = isPassed
            ? passT * 10
            : Math.max(0, Math.abs(rel) * 6.5);
          const op = isPassed
            ? Math.max(0, 1 - passT * 1.45)
            : Math.max(0.32, 1 - rel * 0.3);
          const isSharp = Math.abs(rel) < 0.25;

          return (
            <div
              key={`dl-${idx}`}
              style={{
                position: 'absolute',
                left: 330,
                top: 330,
                width: 1260,
                height: 520,
                borderRadius: 30,
                background: isSharp
                  ? `linear-gradient(150deg, ${ly.color}24 0%, #0F172A 75%)`
                  : '#0F172A',
                border: isSharp
                  ? `3px solid ${ly.color}`
                  : '1.5px solid rgba(148,163,184,0.24)',
                boxShadow: isSharp
                  ? `0 34px 80px rgba(0,0,0,0.65), 0 0 36px ${ly.color}28`
                  : '0 18px 40px rgba(0,0,0,0.45)',
                padding: '52px 58px',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                zIndex: isPassed ? 30 - idx : 20 - idx,
                opacity: op * titlePop,
                filter: `blur(${blurPx.toFixed(1)}px)`,
                transform: `translateY(${ty.toFixed(1)}px) scale(${sc.toFixed(4)})`,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span
                  style={{
                    padding: '6px 20px',
                    borderRadius: 999,
                    background: `${ly.color}22`,
                    border: `1px solid ${ly.color}66`,
                    color: ly.color,
                    fontSize: 22,
                    fontWeight: 900,
                  }}
                >
                  {ly.depthLabel}
                </span>
                <span
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 54,
                    fontWeight: 900,
                    color: ly.color,
                  }}
                >
                  {ly.metric}
                </span>
              </div>

              <div>
                <div style={{ fontSize: 52, fontWeight: 900, color: '#F8FAFC' }}>
                  {ly.title}
                </div>
                <div
                  style={{
                    fontSize: 28,
                    fontWeight: 600,
                    color: '#CBD5E1',
                    marginTop: 18,
                    lineHeight: 1.48,
                  }}
                >
                  {ly.note}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
