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
  durationInFrames: 120,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

function resolveSrc(src?: string): string {
  if (!src) return '';
  if (src.startsWith('data:') || src.startsWith('blob:') || src.startsWith('/')) return src;
  return staticFile(src);
}

export const CONFIG = {
  title: '前台一键触发，后台窗口实时联动响应',
  mainSrc: '',
  pipSrc: '',
  mainHead: '客户提交需求表单',
  mainSub: '订单号 #9042 · 标准套餐 ¥128',
  pipTitle: '后台自动履约回执',
  pipValue: '0.4s 完成',
  pipNote: '凭证已自动下发至用户端',
  accentColor: '#38BDF8',
  background: '#0B1120',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.52,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  toast_notify: 'data:audio/mpeg;base64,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',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  toast_notify: 0.24,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'toast_notify', frame: 34, vol: 0.52 }, // 高对比画中画特写小窗弹出
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.52, overrides }) => {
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

export default function PipCornerCommentary(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const mainPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const slowZoom = interpolate(frame, [0, 120], [1, 1.045], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const pipPop = spring({
    frame: Math.max(0, frame - 32),
    fps,
    config: { damping: 14, stiffness: 185 },
  });

  const linkP = interpolate(frame, [26, 46], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const mainImg = resolveSrc(cfg.mainSrc);
  const pipImg = resolveSrc(cfg.pipSrc);
  const triggered = frame >= 48;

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
          background: 'radial-gradient(ellipse 85% 75% at 45% 45%, #162238 0%, #090E1A 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 76,
            left: 140,
            right: 140,
            fontSize: 56,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: mainPop,
            transform: `translateY(${(1 - mainPop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Main Viewport */}
        <div
          style={{
            position: 'absolute',
            left: 140,
            top: 190,
            width: 1280,
            height: 700,
            borderRadius: 24,
            background: '#111827',
            border: '1.5px solid rgba(148, 163, 184, 0.24)',
            boxShadow: '0 28px 72px rgba(0, 0, 0, 0.52)',
            overflow: 'hidden',
            opacity: mainPop,
            transform: `scale(${(0.95 + 0.05 * mainPop) * slowZoom})`,
          }}
        >
          {mainImg ? (
            <Img
              src={mainImg}
              style={{ width: '100%', height: '100%', objectFit: 'contain' }}
            />
          ) : (
            <div style={{ padding: '44px 54px', display: 'flex', flexDirection: 'column', gap: 28 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 36, fontWeight: 900, color: '#F8FAFC' }}>
                  {cfg.mainHead}
                </span>
                <span
                  style={{
                    padding: '8px 20px',
                    borderRadius: 999,
                    background: triggered ? 'rgba(16,185,129,0.2)' : 'rgba(56,189,248,0.16)',
                    border: `1.5px solid ${triggered ? '#34D399' : '#38BDF8'}`,
                    color: triggered ? '#34D399' : '#38BDF8',
                    fontSize: 24,
                    fontWeight: 800,
                  }}
                >
                  {triggered ? '✓ 回调已发出' : '等待触发'}
                </span>
              </div>
              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 28,
                  fontWeight: 700,
                  color: '#94A3B8',
                }}
              >
                {cfg.mainSub}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginTop: 12 }}>
                <div
                  style={{
                    height: 220,
                    borderRadius: 18,
                    background: '#1E293B',
                    padding: 28,
                    boxSizing: 'border-box',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <span style={{ fontSize: 24, fontWeight: 700, color: '#94A3B8' }}>
                    订单核验状态
                  </span>
                  <span style={{ fontSize: 42, fontWeight: 900, color: '#F8FAFC' }}>
                    校验通过
                  </span>
                </div>
                <div
                  style={{
                    height: 220,
                    borderRadius: 18,
                    background: triggered ? 'rgba(16, 185, 129, 0.14)' : '#1E293B',
                    border: triggered
                      ? '2px solid #34D399'
                      : '1px solid rgba(148,163,184,0.16)',
                    padding: 28,
                    boxSizing: 'border-box',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <span style={{ fontSize: 24, fontWeight: 700, color: '#94A3B8' }}>
                    回调触发动作
                  </span>
                  <span
                    style={{
                      fontSize: 40,
                      fontWeight: 900,
                      color: triggered ? '#34D399' : '#38BDF8',
                    }}
                  >
                    {triggered ? '自动派单成功' : '准备发送指令'}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Connecting Callout Line */}
        <svg
          width={1920}
          height={1080}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 15 }}
        >
          <path
            d="M 1050 530 L 1220 530 L 1220 595"
            fill="none"
            stroke="#FACC15"
            strokeWidth={4}
            strokeDasharray="10 8"
            opacity={linkP}
          />
          <circle cx={1050} cy={530} r={10 * linkP} fill="#FACC15" />
        </svg>

        {/* Corner PIP Window */}
        <div
          style={{
            position: 'absolute',
            right: 120,
            bottom: 125,
            width: 620,
            height: 360,
            borderRadius: 24,
            background: '#18181B',
            border: '3px solid #FACC15',
            boxShadow: '0 28px 72px rgba(0, 0, 0, 0.72)',
            padding: '34px 40px',
            boxSizing: 'border-box',
            zIndex: 25,
            opacity: pipPop,
            transform: `scale(${0.75 + 0.25 * pipPop}) translateY(${(1 - pipPop) * 24}px)`,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          {pipImg ? (
            <Img src={pipImg} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          ) : (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 30, fontWeight: 900, color: '#FEF08A' }}>
                  {cfg.pipTitle}
                </span>
                <span
                  style={{
                    width: 16,
                    height: 16,
                    borderRadius: '50%',
                    background: triggered ? '#34D399' : '#F59E0B',
                    boxShadow: '0 0 14px #34D399',
                  }}
                />
              </div>

              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 82,
                  fontWeight: 900,
                  lineHeight: 1,
                  color: '#34D399',
                }}
              >
                {cfg.pipValue}
              </div>

              <div style={{ fontSize: 28, fontWeight: 700, color: '#CBD5E1' }}>
                {cfg.pipNote}
              </div>
            </>
          )}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
