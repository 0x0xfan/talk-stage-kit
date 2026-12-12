import React from 'react';
import {
  AbsoluteFill,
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
  durationInFrames: 138,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

export const CONFIG = {
  title: '两种截然不同的思维，直接决定了你能不能赚到钱',
  leftName: '跟风玩家 · 表层直觉',
  leftQuote: '“同行卖 39，那我就标 19 块 9，\n薄利多销肯定能抢光订单！”',
  leftTag: '越卖越亏',
  rightName: '操盘高手 · 算总账思维',
  rightQuote: '“把 19 块当筛选器，\n真正靠后端自动化复购连赚半年！”',
  rightTag: '稳拿复利',
  verdict: '决定胜负的从来不是首单低价，而是后端有没有留存结构',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,

  muted: false,
  sfxVolume: 0.58,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  msg_bubble: 'data:audio/mpeg;base64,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',
  pen_scribble: 'data:audio/mpeg;base64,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',
  stamp_thud: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAIAAAFnAA8PDw8PDw8PDw8PDxYWFhYWFhYWFhYWFh0dHR0dHR0dHR0dHR0kJCQkJCQkJCQkJCQrKysrKysrKysrKysrMjIyMjIyMjIyMjIyOTk5OTk5OTk5OTk5OT///////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAZoAAAAAAAABZxNhg3wAAAAAAD/+zDEAAAHMQFClBKAAReTcP8MgAIAADVof/5AUn6X853EADD7kIomLoHxd//yN+QhJCejf/9TugfPSpzoJnknD4ugfF3zh8XiZ6wfLn64iIiIiHeGZjQLa5ZAgGAAJt8SyB/E9yBMiRpNRIynSYSG2sd1mELZWy/4fDreJjXq4/rx1t42u/JoAOcBDsRM7FTX/LGTSt///5GkgEL/+zLEA4AH8GdtnMGAMRwPKfqSYADG1R228wTCZCVFQ2uVyusNHaIhh3PsYoatDz2yZmBiBS8eRGKRuUgen6QlGMAFdNRiw6PRapBQ9oR4mWg1IQgSAiXVVJQqFSQgFJCSiVCXVQqkwtFOqkubyZ990a15x//0Xv1/87+TQ0K1KIlQkHQqTPX9XYBpZ+FWihuoGsViKg6BbbarTYLA//syxAQACFxza7ijABEElS1DBNAA2JEIQEANpOPPYBhTbCgnaVQiA+UfLtoWY6BALh2bNMQIT3at/dDowknjQPKoK1FxAIFO9KWeTf/+fAinrsLK2Mt8eqqKpeMiOYuylIjADoFyByElPDirdhPSWROnHRrW7cxJFMyNjJkPV9FJmUdNIUe60AiDWx/4bERj7FmYiZYxAhGNzCfdoP/7MsQGAAiog138kYABCw+ssMMNzpFhEPaFh9MlETaOAoAhJBmkOXJjRtfpAwgcYSKAoq2665ecIMQdUlRh4zuadKqeUY8UDJ+OR7v9hO73bVNJKhBzX2RIeSxG6oyHIrCEcP6HUo7gSSoxkaEPdxAnvSNcGGCCVRjP1KwKRWRIj1xdGWfqJlntSdUlWbt/25s3qXemIQAITcAQrJf/+zDEBgAI6FtR9MMAAREY8jcKIAKLAEiqTSkiPCucD15VODM3Cf85OZrfZa1Zn9kUBCZEFHqbc8UBsWFRQLmmvuXXYSMLfYL5IVR1FUe1pUfD4eizx6IR+MWCoZADdCh/Zg+AOdAcZvHEVLFnRhfd4QQRh/wM+piPB7c8jHOgoFYT/F8iuPHQGJ/hj2hZ3zRcP6jBCsy7qpVUKKH/+zLEA4AIQDdv/JGAARgK6nqSMABIBgRAGAoTLgiBkKjKIEiZchCqqFCzqpbBmcsFVHgaPFQVAoKw6DJUFQVBV4KuLPOqPeVd//iVvwa8GUeomJYmFUQMjs7BlCIhUIRUjGjALmiVwpEj8d3SgsBxMlpdGBCqRLCJyB5SsIkjQwEnNMkPeQPVGyTBMkUQizEpFtB7J5eMWi0OhSJx//syxAOACFiRUbglgADyHh7DgjAAsGApggAAA5aYCxlwwlw2SskrfcDpkwGTXXRSxn3HLaQPOYSa45/9t05LNYNzXU4sBFMKuA3FVh2sjf+khCE5hDmEOIS8ZmoUBahRK7BgImZv4xcY+hQE1Vdm/+qWzFs36rqvG1U6qrxm2Y/2ZeMx0KAmoCdEXljyakxBTUUzLjEwMSAoYmV0Yf/7MsQHg8AAAaQAAAAgAAA0gAAABCAzKaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqo=',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  msg_bubble: 0.22,
  pen_scribble: 0.26,
  stamp_thud: 0.159,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'msg_bubble', frame: 16, vol: 0.48, rate: 0.94 }, // 左侧匿名头像抛出外行直觉观点
  { name: 'msg_bubble', frame: 52, vol: 0.5, rate: 1.06 }, // 右侧实战头像针锋相对反驳
  { name: 'pen_scribble', frame: 68, vol: 0.48 }, // 红叉否决左侧直觉误区
  { name: 'stamp_thud', frame: 88, vol: 0.66 }, // 底部金边结论卡定音压阵
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.58, overrides }) => {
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

export default function DebateDuelAvatars(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const leftP = spring({
    frame: Math.max(0, frame - 16),
    fps,
    config: { damping: 15, stiffness: 165 },
  });

  const rightP = spring({
    frame: Math.max(0, frame - 52),
    fps,
    config: { damping: 15, stiffness: 170 },
  });

  const refuteP = interpolate(frame, [66, 84], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const verdictP = spring({
    frame: Math.max(0, frame - 88),
    fps,
    config: { damping: 17, stiffness: 165 },
  });

  return (
    <AbsoluteFill style={{ background: '#0E121B', overflow: 'hidden' }}>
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
            'radial-gradient(circle at 22% 50%, rgba(239,68,68,0.12) 0%, transparent 45%), radial-gradient(circle at 78% 50%, rgba(16,185,129,0.14) 0%, transparent 45%), #0D111A',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 56,
            left: 110,
            right: 110,
            textAlign: 'center',
            fontSize: 46,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Center VS divider */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 230,
            bottom: 240,
            width: 2,
            background: 'rgba(148, 163, 184, 0.2)',
            transform: 'translateX(-50%)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 470,
            transform: 'translate(-50%, -50%)',
            width: 82,
            height: 82,
            borderRadius: '50%',
            background: '#1E293B',
            border: '3px solid #475569',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 28,
            fontWeight: 900,
            color: '#F8FAFC',
            zIndex: 4,
          }}
        >
          VS
        </div>

        {/* Left Actor & Speech Bubble */}
        <div
          style={{
            position: 'absolute',
            left: 115,
            top: 200,
            width: 760,
            opacity: leftP * (1 - refuteP * 0.32),
            transform: `translateX(${(1 - leftP) * -40}px)`,
          }}
        >
          {/* Speech Bubble */}
            <div
            style={{
              position: 'relative',
              padding: '38px 44px 82px',
              borderRadius: 28,
              background: 'rgba(30, 41, 59, 0.88)',
              border: '3px solid rgba(248, 113, 113, 0.55)',
              boxShadow: '0 22px 50px rgba(0,0,0,0.4)',
              marginBottom: 42,
            }}
          >
            <div
              style={{
                fontSize: 38,
                fontWeight: 800,
                color: '#F1F5F9',
                lineHeight: 1.48,
                whiteSpace: 'pre-line',
              }}
            >
              {cfg.leftQuote}
            </div>
            {/* Bubble tail */}
            <div
              style={{
                position: 'absolute',
                left: 84,
                bottom: -22,
                width: 34,
                height: 34,
                background: 'rgba(30, 41, 59, 0.96)',
                borderRight: '3px solid rgba(248, 113, 113, 0.55)',
                borderBottom: '3px solid rgba(248, 113, 113, 0.55)',
                transform: 'rotate(45deg)',
              }}
            />
            {/* Refute stamp */}
            <div
              style={{
                position: 'absolute',
                right: 32,
                bottom: 24,
                padding: '6px 18px',
                borderRadius: 10,
                background: '#DC2626',
                color: '#FFFFFF',
                fontSize: 24,
                fontWeight: 900,
                opacity: refuteP,
                transform: `scale(${0.8 + refuteP * 0.2})`,
              }}
            >
              ✕ {cfg.leftTag}
            </div>
          </div>

          {/* Left Avatar Row */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 24, paddingLeft: 28 }}>
            <div
              style={{
                width: 112,
                height: 112,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #EF4444 0%, #991B1B 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '4px solid #FCA5A5',
                overflow: 'hidden',
              }}
            >
              <svg width="88" height="88" viewBox="0 0 100 100">
                <circle cx="50" cy="36" r="19" fill="#FEF2F2" />
                <path d="M 16 98 C 16 68, 28 58, 50 58 C 72 58, 84 68, 84 98 Z" fill="#FECACA" />
              </svg>
            </div>
            <div>
              <div style={{ fontSize: 32, fontWeight: 900, color: '#FCA5A5' }}>
                {cfg.leftName}
              </div>
              <div style={{ fontSize: 22, fontWeight: 700, color: '#94A3B8', marginTop: 4 }}>
                只盯眼前一单毛利
              </div>
            </div>
          </div>
        </div>

        {/* Right Actor & Counter-Speech Bubble */}
        <div
          style={{
            position: 'absolute',
            right: 115,
            top: 200,
            width: 760,
            opacity: rightP,
            transform: `translateX(${(1 - rightP) * 40}px)`,
          }}
        >
          <div
            style={{
              position: 'relative',
              padding: '38px 44px 82px',
              borderRadius: 28,
              background: 'linear-gradient(145deg, rgba(6, 78, 59, 0.92) 0%, rgba(15, 23, 42, 0.96) 100%)',
              border: '3px solid #34D399',
              boxShadow: '0 24px 60px rgba(16, 185, 129, 0.25)',
              marginBottom: 42,
            }}
          >
            <div
              style={{
                fontSize: 38,
                fontWeight: 900,
                color: '#ECFDF5',
                lineHeight: 1.48,
                whiteSpace: 'pre-line',
              }}
            >
              {cfg.rightQuote}
            </div>
            <div
              style={{
                position: 'absolute',
                right: 84,
                bottom: -22,
                width: 34,
                height: 34,
                background: '#0F172A',
                borderRight: '3px solid #34D399',
                borderBottom: '3px solid #34D399',
                transform: 'rotate(45deg)',
              }}
            />
            <div
              style={{
                position: 'absolute',
                right: 32,
                bottom: 24,
                padding: '6px 18px',
                borderRadius: 10,
                background: '#10B981',
                color: '#022C22',
                fontSize: 24,
                fontWeight: 900,
              }}
            >
              ✓ {cfg.rightTag}
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: 24,
              paddingRight: 28,
            }}
          >
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 32, fontWeight: 900, color: '#6EE7B7' }}>
                {cfg.rightName}
              </div>
              <div style={{ fontSize: 22, fontWeight: 700, color: '#94A3B8', marginTop: 4 }}>
                布局高频复购全周期
              </div>
            </div>
            <div
              style={{
                width: 112,
                height: 112,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #10B981 0%, #047857 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '4px solid #A7F3D0',
                overflow: 'hidden',
              }}
            >
              <svg width="88" height="88" viewBox="0 0 100 100">
                <circle cx="50" cy="36" r="19" fill="#ECFDF5" />
                <path d="M 16 98 C 16 68, 28 58, 50 58 C 72 58, 84 68, 84 98 Z" fill="#A7F3D0" />
              </svg>
            </div>
          </div>
        </div>

        {/* Bottom Verdict Strip */}
        <div
          style={{
            position: 'absolute',
            left: 160,
            right: 160,
            bottom: 72,
            padding: '24px 44px',
            borderRadius: 18,
            background: 'rgba(250, 204, 21, 0.14)',
            border: '2.5px solid #FACC15',
            textAlign: 'center',
            fontSize: 34,
            fontWeight: 900,
            color: '#FEFCE8',
            opacity: verdictP,
            transform: `translateY(${(1 - verdictP) * 20}px)`,
          }}
        >
          {cfg.verdict}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
