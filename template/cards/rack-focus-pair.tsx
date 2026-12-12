import React from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
  Audio,
  Sequence,
} from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 150,
};

export type RackFocusCard = {
  src: string;
  conclusion: string;
  tag?: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

const makePairCard = (title: string, big: string, desc: string, tone: string, badge: string): string => {
  const ns = ['http', '://www.w3.org/2000/svg'].join('');
  const svg = `<svg xmlns="${ns}" width="640" height="580" viewBox="0 0 640 580">
    <rect width="640" height="580" fill="#FFFFFF"/>
    <rect width="640" height="90" fill="${tone}"/>
    <text x="40" y="58" font-size="28" font-weight="900" fill="#FFFFFF" font-family="sans-serif">${title}</text>
    <rect x="440" y="22" width="160" height="44" rx="22" fill="rgba(255,255,255,0.22)"/>
    <text x="520" y="52" text-anchor="middle" font-size="22" font-weight="800" fill="#FFFFFF" font-family="sans-serif">${badge}</text>
    <text x="40" y="200" font-size="82" font-weight="900" fill="${tone}" font-family="sans-serif">${big}</text>
    <text x="40" y="258" font-size="26" font-weight="700" fill="#475569" font-family="sans-serif">${desc}</text>
    <rect x="40" y="302" width="560" height="220" rx="16" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="2"/>
    <text x="70" y="366" font-size="24" font-weight="800" fill="#18181B" font-family="sans-serif">核验项 1 · 商品授权链接实测完成</text>
    <text x="70" y="422" font-size="24" font-weight="700" fill="#475569" font-family="sans-serif">核验项 2 · 客户登录权限独立隔离</text>
    <text x="70" y="478" font-size="24" font-weight="700" fill="#475569" font-family="sans-serif">核验项 3 · 规避高客诉纠纷风险</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

function resolveMediaSrc(src: string): string {
  if (!src) return '';
  if (
    src.startsWith('data:') ||
    src.startsWith('blob:') ||
    src.startsWith('/') ||
    src.indexOf('://') !== -1
  ) {
    return src;
  }
  return staticFile(src);
}

export const CONFIG = {
  left: {
    src: makePairCard('渠道 A · 跳转外链验证', '¥0.58', '需索要手机号短信验证码', '#DC2626', '高风险环节'),
    conclusion: '左图看着正常，实操却得交出短信验证码',
    tag: '非合规外链链路',
  } as RackFocusCard,
  right: {
    src: makePairCard('渠道 B · 官方卡密直兑', '¥11.90', '仅通过官方授权接口核销', '#15803D', '安全推荐'),
    conclusion: '右图官方卡密直兑，不索要账号密码才稳当',
    tag: '官方权益卡密',
  } as RackFocusCard,
  switchAtFrame: undefined as number | undefined,
  switchBackAtFrame: undefined as number | undefined,
  theme: 'paper' as 'paper' | 'darkroom',
  accentColor: '#C83E2B',
  fontFamily: SYSTEM_SANS,
  startFrame: 0,

  muted: false,
  sfxVolume: 0.56,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  shutter_snap: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAHAAAE/wBDQ0NDQ0NDQ0NDQ0NDQ2NjY2NjY2NjY2NjY2NjgoKCgoKCgoKCgoKCgoKhoaGhoaGhoaGhoaGhoaHBwcHBwcHBwcHBwcHBweDg4ODg4ODg4ODg4ODg//////////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAUiAAAAAAAABP8H/jHQAAAAAAD/+zDEAAAHNDtV9DMAAROOr28MkAAIU0MAAAAAAAg+vzRHf0CACUghHgwhB4ACAiD7yk+UGggcxIsH1OBA4XD5c/yfKejg4GC4Pjgff/9W2rSLAAAAIgAG/Hku5MOJwUjBImDrrA1FazECTWRWy064Qs7HILotTnuTUl07juKC7hYOBQToPqamZTJrTcygdz22js7ViXVVQyIgimn/+zLEBAAImJGF/PQAEQ2W73gUjDosFpwHKaD40VKXxKxbKqEyutt7wFofse4y78i+b41NKm4tD//2utrWZiP+lcaaiQgxTept9XrWE9TvV25FYZFQhARAaaAxKcRRGwqbBAozCjesGCr4dFdco2XJoSMXvKn/r+zkChf8ahXAWe/nJS2jfhAYFXNT2nRN31PxFaOOyaqetlYSAAAA//syxAOACESPceSYcIEGEe48Jgh4QIwrtJUBxCEjUAqZWKdYo8bQypGC4+xv1DBaECaeWQZH/zAac9zkP+10BoFxdRS2oUZxvDR5zz1n/ZWHbDMZCIAEJl8aCiqNJBHU4WpdrUxl8vusHu6limhBShhJwtiqY1pnHTqb5Sl/yA2ofrYUWm18ja8OENchV0OtZL0MtWJTEAAKRPxaQ//7MsQFgAiot2nAMGHBFQls/AYMOFo/Cw5tG4QUilaJ0S9I+CtE6GxgLMphBSlDwuSF5wylIwaWf/cGLK7F+fG1L+gzgVkG6hRQdI6P+6TC+mKVAIQimk8K4hhITncLiw7gJKYlGRV9+GrA2As12UcoKjCTAiRdBs9Dg4i4UaCQLTJoSLM1iyFPQdraHZWm3dtdQ+BVAOiplSMi22n/+zDEBAAITI9p4CRj4QgP6jAGGGgoEmuBQAhQRkgiB4RW4hwmb+qNJ/UYU10UCDGuVQGh9zEXjqF9P+6OKWmgLrGVEHE7TslQorKbF/0SYH9kIAARTJadGBa/TGyYpxF4tAHelxuHbPVrS1iEZSim1HONZ8yap2danlVJULCUBI8jrOLkkJKhoSiEDNZ7tmptCgL/qyCKbITUvCH/+zLEBQAIXLlHgDBjwPwR5ZQUiXCNTLiEmE91gtGxyesdWB76YCRuJ1AspSJmDCUNj4KGKNrrG/2MKIJZ8Zouxl/qDV2KPsWBVrUj/ywGgA/EKENZtDEKgZeAoGVCbytXY0mhQ4siCoZQ5H2hxgz0McBbwwpytc0tRJ564aEriIlDYayzpZ4m3iJx2CtgAAAYVEaZkhGAQS6lrynb//syxAgDxsBw+sCYL0AAADSAAAAEddtyjThJZBc1s0+yz5s0aWnhIlwKFRZprFkPFeoXZxYk//9pphpMQU1FMy4xMDEgKGJldGEgMylVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ==',
  toast_notify: 'data:audio/mpeg;base64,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',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  shutter_snap: 0.14,
  toast_notify: 0.24,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'shutter_snap', frame: 50, vol: 0.54 }, // 电影变焦从左卡虚化切换锁定右卡真相
  { name: 'toast_notify', frame: 70, vol: 0.5 }, // 右卡核心真相焦点锐化完成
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

export default function RackFocusPair(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps, durationInFrames } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const t = Math.max(0, frame - cfg.startFrame);
  const total = Math.max(1, durationInFrames - cfg.startFrame);
  const isDark = cfg.theme === 'darkroom';

  const bgGradient = isDark
    ? 'radial-gradient(ellipse 80% 68% at 50% 42%, #1D212B 0%, #0B0D12 78%)'
    : 'radial-gradient(ellipse 85% 75% at 50% 40%, #FAF9F5 0%, #ECE9E0 82%)';
  const ink = isDark ? '#F5F5F7' : '#18181B';
  const accent = cfg.accentColor || (isDark ? '#FACC15' : '#C83E2B');
  const cardBg = isDark ? '#F6F5F1' : '#FFFFFF';
  const cardInnerBg = isDark ? '#12141A' : '#F7F6F2';
  const cardBorder = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(24,24,27,0.10)';
  const cardShadow = isDark ? '0 24px 72px rgba(0,0,0,0.52)' : '0 20px 60px rgba(24,24,27,0.14)';
  const pillBg = isDark ? 'rgba(14,16,21,0.86)' : 'rgba(24,24,27,0.88)';

  const shiftFrames = Math.max(12, Math.round(fps * 0.65));
  const firstSwitch = cfg.switchAtFrame ?? Math.round(total * 0.46);

  const toRight = Easing.inOut(Easing.quad)(clamp01((t - firstSwitch) / shiftFrames));
  const backToLeft =
    cfg.switchBackAtFrame !== undefined
      ? Easing.inOut(Easing.quad)(clamp01((t - cfg.switchBackAtFrame) / shiftFrames))
      : 0;
  const focus = clamp01(toRight - backToLeft);

  const leftSharpness = 1 - focus;
  const rightSharpness = focus;

  const enterL = spring({ frame: Math.max(0, t - 2), fps, config: { damping: 19, stiffness: 145, mass: 0.9 } });
  const enterR = spring({ frame: Math.max(0, t - 6), fps, config: { damping: 19, stiffness: 145, mass: 0.9 } });

  const exitDur = Math.min(12, Math.round(total * 0.08));
  const exitOpacity = interpolate(t, [total - exitDur, total], [1, 0], {
    ...CLAMP,
    easing: Easing.in(Easing.quad),
  });

  const cardStyleFor = (sharpness: number, enter: number): React.CSSProperties => {
    const blur = (1 - sharpness) * 8.5;
    const brightness = 0.6 + sharpness * 0.4;
    const cardScale = 0.95 + sharpness * 0.08;
    const yOff = (1 - enter) * 24 + (1 - sharpness) * 10;
    return {
      width: 680,
      height: 610,
      padding: 14,
      borderRadius: 20,
      backgroundColor: cardBg,
      border: sharpness > 0.65 ? `3px solid ${accent}` : `1px solid ${cardBorder}`,
      boxShadow: cardShadow,
      boxSizing: 'border-box',
      position: 'relative',
      opacity: clamp01(enter),
      filter: `blur(${blur.toFixed(2)}px) brightness(${brightness.toFixed(3)})`,
      transform: `translateY(${yOff.toFixed(2)}px) scale(${cardScale.toFixed(4)})`,
      zIndex: sharpness >= 0.5 ? 10 : 5,
    };
  };

  return (
    <div style={{ position: 'relative', width, height, overflow: 'hidden', background: isDark ? '#0B0D12' : '#ECE9E0' }}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: 1920,
          height: 1080,
          transformOrigin: 'top left',
          transform: `scale(${scale.toFixed(5)})`,
          background: bgGradient,
          overflow: 'hidden',
          fontFamily: cfg.fontFamily || SYSTEM_SANS,
          opacity: exitOpacity,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 56,
            left: 120,
            right: 120,
            height: 110,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              position: 'absolute',
              fontSize: 50,
              fontWeight: 900,
              color: ink,
              textAlign: 'center',
              opacity: leftSharpness,
              transform: `translateY(${((1 - leftSharpness) * -14).toFixed(2)}px)`,
            }}
          >
            {cfg.left.conclusion}
          </div>
          <div
            style={{
              position: 'absolute',
              fontSize: 50,
              fontWeight: 900,
              color: ink,
              textAlign: 'center',
              opacity: rightSharpness,
              transform: `translateY(${((1 - rightSharpness) * 14).toFixed(2)}px)`,
            }}
          >
            {cfg.right.conclusion}
          </div>
        </div>

        <AbsoluteFill
          style={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 72,
            padding: '150px 120px 120px',
            boxSizing: 'border-box',
          }}
        >
          <div style={cardStyleFor(leftSharpness, enterL)}>
            <div
              style={{
                width: '100%',
                height: '100%',
                borderRadius: 10,
                overflow: 'hidden',
                backgroundColor: cardInnerBg,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Img src={resolveMediaSrc(cfg.left.src)} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            </div>
            {cfg.left.tag ? (
              <div
                style={{
                  position: 'absolute',
                  left: 28,
                  bottom: 28,
                  padding: '8px 18px',
                  borderRadius: 10,
                  backgroundColor: pillBg,
                  color: '#FAFAF9',
                  fontSize: 24,
                  fontWeight: 700,
                }}
              >
                {cfg.left.tag}
              </div>
            ) : null}
          </div>

          <div style={cardStyleFor(rightSharpness, enterR)}>
            <div
              style={{
                width: '100%',
                height: '100%',
                borderRadius: 10,
                overflow: 'hidden',
                backgroundColor: cardInnerBg,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Img src={resolveMediaSrc(cfg.right.src)} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            </div>
            {cfg.right.tag ? (
              <div
                style={{
                  position: 'absolute',
                  right: 28,
                  bottom: 28,
                  padding: '8px 18px',
                  borderRadius: 10,
                  backgroundColor: pillBg,
                  color: '#FAFAF9',
                  fontSize: 24,
                  fontWeight: 700,
                }}
              >
                {cfg.right.tag}
              </div>
            ) : null}
          </div>
        </AbsoluteFill>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </div>
  );
}
