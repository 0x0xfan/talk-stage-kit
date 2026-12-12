import React from 'react';
import {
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
  durationInFrames: 165,
};

export const CONFIG = {
  bgTop: '#F7F9FC',
  bgMid: '#EEF2F7',
  bgBot: '#E3EAF3',
  ink: '#18181B',
  muted: '#64748B',
  red: '#D9481E',
  circleRed: '#DC2626',
  green: '#15803D',
  leftTitle: '基础版方案',
  rightTitle: '企业版方案',
  rightEnterFrame: 68,
  strikeLeftOnRightEnter: true,
  showArrow: true,

  sfxVolume: 0.64,
  sfxOverrides: {} as Record<string, string>,
};

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

const TitaniumPhone: React.FC<{
  left: number;
  top: number;
  screenW: number;
  screenH: number;
  scale: number;
  opacity: number;
  children: React.ReactNode;
}> = ({ left, top, screenW, screenH, scale, opacity, children }) => {
  const statusH = 22;
  const homeH = 12;
  const pad = 7;
  const totalW = screenW + pad * 2;
  const totalH = screenH + statusH + homeH + pad * 2;

  return (
    <div
      style={{
        position: 'absolute',
        left,
        top,
        width: totalW,
        height: totalH,
        borderRadius: 28,
        padding: 2.5,
        background: 'linear-gradient(145deg, #E2DFD7 0%, #ABA79F 36%, #ECEAE4 68%, #8F8B83 100%)',
        boxShadow: '0 18px 40px rgba(15, 23, 42, 0.2), 0 5px 12px rgba(15, 23, 42, 0.1), inset 0 1px 1px rgba(255,255,255,0.75)',
        transform: `scale(${scale.toFixed(4)})`,
        transformOrigin: 'center center',
        opacity,
        zIndex: 12,
      }}
    >
      {/* 侧边物理按键 */}
      <div style={{ position: 'absolute', left: -2, top: 68, width: 2, height: 14, borderRadius: '2px 0 0 2px', backgroundColor: '#949088' }} />
      <div style={{ position: 'absolute', left: -2, top: 92, width: 2, height: 24, borderRadius: '2px 0 0 2px', backgroundColor: '#949088' }} />
      <div style={{ position: 'absolute', right: -2, top: 102, width: 2, height: 34, borderRadius: '0 2px 2px 0', backgroundColor: '#949088' }} />

      <div
        style={{
          width: '100%',
          height: '100%',
          borderRadius: 25,
          backgroundColor: '#121215',
          padding: 4.5,
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            borderRadius: 21,
            backgroundColor: '#FFFFFF',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {/* 状态栏 + 灵动岛 */}
          <div
            style={{
              height: statusH,
              padding: '0 14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              position: 'relative',
              flexShrink: 0,
            }}
          >
            <span style={{ fontSize: 9, fontWeight: 800, color: '#18181B' }}>09:41</span>
            <div
              style={{
                position: 'absolute',
                left: '50%',
                top: 5,
                transform: 'translateX(-50%)',
                width: 56,
                height: 12,
                borderRadius: 999,
                backgroundColor: '#0B0B0D',
              }}
            />
            <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
              <div style={{ width: 12, height: 7, borderRadius: 2, border: '1px solid #18181B', padding: 1, display: 'flex', alignItems: 'center' }}>
                <div style={{ width: '80%', height: '100%', backgroundColor: '#18181B', borderRadius: 1 }} />
              </div>
            </div>
          </div>

          {/* 屏幕主体 */}
          <div style={{ position: 'relative', width: screenW, height: screenH, overflow: 'hidden' }}>
            {children}
          </div>

          {/* 底部 Home 指示条 */}
          <div style={{ height: homeH, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <div style={{ width: 64, height: 3, borderRadius: 999, backgroundColor: '#18181B', opacity: 0.25 }} />
          </div>
        </div>
      </div>
    </div>
  );
};

const PlanPhoneUI: React.FC<{
  variant: 'basic' | 'enterprise';
  zoom: number;
  boxDraw: number;
}> = ({ variant, zoom, boxDraw }) => {
  const isEnt = variant === 'enterprise';
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        padding: '10px 14px',
        boxSizing: 'border-box',
        backgroundColor: isEnt ? '#FFFBF9' : '#FFFFFF',
        transformOrigin: '50% 42%',
        transform: `scale(${zoom.toFixed(4)})`,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 10, fontWeight: 800, color: '#64748B' }}>云效订阅方案</span>
        <span
          style={{
            fontSize: 9,
            fontWeight: 800,
            padding: '2px 7px',
            borderRadius: 999,
            backgroundColor: isEnt ? '#DCFCE7' : '#F1F5F9',
            color: isEnt ? '#15803D' : '#64748B',
          }}
        >
          {isEnt ? '推荐升级' : '个人试用'}
        </span>
      </div>

      <div style={{ fontSize: 16, fontWeight: 900, color: '#0F172A', marginTop: 8 }}>
        {isEnt ? '企业全量旗舰版' : '基础入门标准版'}
      </div>

      {/* 价格区 */}
      <div style={{ position: 'relative', marginTop: 10, padding: '10px 10px', borderRadius: 8, backgroundColor: isEnt ? '#FEF2F2' : '#F8FAFC', border: isEnt ? '1px solid #FECACA' : '1px solid #E2E8F0' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
          <span style={{ fontSize: 28, fontWeight: 900, color: isEnt ? '#D9481E' : '#18181B', fontVariantNumeric: 'tabular-nums' }}>
            {isEnt ? '¥299' : '¥99'}
          </span>
          <span style={{ fontSize: 11, fontWeight: 700, color: '#64748B' }}>/ 月</span>
        </div>
        <div style={{ fontSize: 10, fontWeight: 700, color: isEnt ? '#B91C1C' : '#64748B', marginTop: 3 }}>
          {isEnt ? '支持全员协同 + API 实时同步' : '仅含单点基础权限'}
        </div>

        {boxDraw > 0.01 ? (
          <svg
            width={186}
            height={66}
            viewBox="0 0 186 66"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible', pointerEvents: 'none' }}
          >
            <rect
              x={1}
              y={1}
              width={184}
              height={64}
              rx={8}
              fill="none"
              stroke={isEnt ? '#DC2626' : '#F59E0B'}
              strokeWidth={2.5}
              pathLength={100}
              strokeDasharray="100"
              strokeDashoffset={100 * (1 - boxDraw)}
            />
          </svg>
        ) : null}
      </div>

      {/* 权益清单 */}
      <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 9 }}>
        {(isEnt
          ? [
              { ok: true, txt: '不限空间存储与版本回溯' },
              { ok: true, txt: '全员席位协同 + SSO 单点登录' },
              { ok: true, txt: '开放全量 Webhook & API' },
              { ok: true, txt: '专属安全审计日志导出' },
            ]
          : [
              { ok: true, txt: '50 GB 标准文件存储空间' },
              { ok: false, txt: '最多仅限 3 个协作席位' },
              { ok: false, txt: '不支持外部 API 数据同步' },
              { ok: false, txt: '无审计日志与自动备份' },
            ]
        ).map((item, idx) => (
          <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 10.5, fontWeight: 700, color: item.ok ? '#1E293B' : '#94A3B8' }}>
            <span
              style={{
                width: 14,
                height: 14,
                borderRadius: '50%',
                backgroundColor: item.ok ? '#DCFCE7' : '#FEE2E2',
                color: item.ok ? '#15803D' : '#DC2626',
                fontSize: 9,
                fontWeight: 900,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              {item.ok ? '✓' : '✕'}
            </span>
            <span>{item.txt}</span>
          </div>
        ))}
      </div>

      {/* 底部按钮 */}
      <div
        style={{
          marginTop: 18,
          height: 30,
          borderRadius: 8,
          backgroundColor: isEnt ? '#D9481E' : '#E2E8F0',
          color: isEnt ? '#FFFFFF' : '#475569',
          fontSize: 11,
          fontWeight: 900,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {isEnt ? '立即启用企业版' : '当前基础配置'}
      </div>
    </div>
  );
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  curtain_whoosh: 'data:audio/mpeg;base64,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',
  pen_scribble: 'data:audio/mpeg;base64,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',
  stamp_thud: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAIAAAFnAA8PDw8PDw8PDw8PDxYWFhYWFhYWFhYWFh0dHR0dHR0dHR0dHR0kJCQkJCQkJCQkJCQrKysrKysrKysrKysrMjIyMjIyMjIyMjIyOTk5OTk5OTk5OTk5OT///////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAZoAAAAAAAABZxNhg3wAAAAAAD/+zDEAAAHMQFClBKAAReTcP8MgAIAADVof/5AUn6X853EADD7kIomLoHxd//yN+QhJCejf/9TugfPSpzoJnknD4ugfF3zh8XiZ6wfLn64iIiIiHeGZjQLa5ZAgGAAJt8SyB/E9yBMiRpNRIynSYSG2sd1mELZWy/4fDreJjXq4/rx1t42u/JoAOcBDsRM7FTX/LGTSt///5GkgEL/+zLEA4AH8GdtnMGAMRwPKfqSYADG1R228wTCZCVFQ2uVyusNHaIhh3PsYoatDz2yZmBiBS8eRGKRuUgen6QlGMAFdNRiw6PRapBQ9oR4mWg1IQgSAiXVVJQqFSQgFJCSiVCXVQqkwtFOqkubyZ990a15x//0Xv1/87+TQ0K1KIlQkHQqTPX9XYBpZ+FWihuoGsViKg6BbbarTYLA//syxAQACFxza7ijABEElS1DBNAA2JEIQEANpOPPYBhTbCgnaVQiA+UfLtoWY6BALh2bNMQIT3at/dDowknjQPKoK1FxAIFO9KWeTf/+fAinrsLK2Mt8eqqKpeMiOYuylIjADoFyByElPDirdhPSWROnHRrW7cxJFMyNjJkPV9FJmUdNIUe60AiDWx/4bERj7FmYiZYxAhGNzCfdoP/7MsQGAAiog138kYABCw+ssMMNzpFhEPaFh9MlETaOAoAhJBmkOXJjRtfpAwgcYSKAoq2665ecIMQdUlRh4zuadKqeUY8UDJ+OR7v9hO73bVNJKhBzX2RIeSxG6oyHIrCEcP6HUo7gSSoxkaEPdxAnvSNcGGCCVRjP1KwKRWRIj1xdGWfqJlntSdUlWbt/25s3qXemIQAITcAQrJf/+zDEBgAI6FtR9MMAAREY8jcKIAKLAEiqTSkiPCucD15VODM3Cf85OZrfZa1Zn9kUBCZEFHqbc8UBsWFRQLmmvuXXYSMLfYL5IVR1FUe1pUfD4eizx6IR+MWCoZADdCh/Zg+AOdAcZvHEVLFnRhfd4QQRh/wM+piPB7c8jHOgoFYT/F8iuPHQGJ/hj2hZ3zRcP6jBCsy7qpVUKKH/+zLEA4AIQDdv/JGAARgK6nqSMABIBgRAGAoTLgiBkKjKIEiZchCqqFCzqpbBmcsFVHgaPFQVAoKw6DJUFQVBV4KuLPOqPeVd//iVvwa8GUeomJYmFUQMjs7BlCIhUIRUjGjALmiVwpEj8d3SgsBxMlpdGBCqRLCJyB5SsIkjQwEnNMkPeQPVGyTBMkUQizEpFtB7J5eMWi0OhSJx//syxAOACFiRUbglgADyHh7DgjAAsGApggAAA5aYCxlwwlw2SskrfcDpkwGTXXRSxn3HLaQPOYSa45/9t05LNYNzXU4sBFMKuA3FVh2sjf+khCE5hDmEOIS8ZmoUBahRK7BgImZv4xcY+hQE1Vdm/+qWzFs36rqvG1U6qrxm2Y/2ZeMx0KAmoCdEXljyakxBTUUzLjEwMSAoYmV0Yf/7MsQHg8AAAaQAAAAgAAA0gAAABCAzKaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqo=',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  curtain_whoosh: 0.24,
  pen_scribble: 0.26,
  stamp_thud: 0.159,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'curtain_whoosh', frame: 68, vol: 0.5 }, // 视觉焦点切换至右机企业版
  { name: 'pen_scribble', frame: 74, vol: 0.52 }, // 对左机顶标干脆划出否定红斜线
  { name: 'stamp_thud', frame: 84, vol: 0.66 }, // 右机对比胜出定调
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.64, overrides }) => {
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

export default function DualPhoneClash(props?: Omit<Partial<typeof CONFIG>, 'muted'> & { muted?: boolean; sfxVolume?: number; sfxOverrides?: Record<string, string> }) {
  const { muted: _sfxMuted, ..._restProps } = props ?? {};
  const cfg = { ...CONFIG, ..._restProps };
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const rightStart = cfg.rightEnterFrame;
  const leftEnter = spring({ frame, fps, config: { damping: 16, stiffness: 165, mass: 0.85 } });
  const rightVisible = frame >= rightStart;
  const rightEnter = rightVisible
    ? spring({ frame: Math.max(0, frame - rightStart), fps, config: { damping: 15, stiffness: 165, mass: 0.85 } })
    : 0;
  const rightPhase = rightVisible
    ? interpolate(frame, [rightStart, rightStart + 16], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) })
    : 0;

  const leftBoxDraw = interpolate(frame, [6, 20], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const rightBoxDraw = rightVisible
    ? interpolate(frame, [rightStart + 6, rightStart + 20], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) })
    : 0;

  const leftZoom = interpolate(frame, [0, 24], [1.02, 1.09], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) }) * (1 - 0.08 * rightPhase);
  const rightZoom = rightVisible
    ? interpolate(frame, [rightStart, rightStart + 24], [1.0, 1.07], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) })
    : 1.0;

  const leftScale = (0.94 + 0.08 * leftEnter) * (1 - 0.085 * rightPhase);
  const leftOpacity = clamp01(leftEnter * 1.35) * (1 - 0.14 * rightPhase);
  const rightScale = 0.92 + 0.1 * rightEnter;
  const rightOpacity = clamp01(rightEnter * 1.35);

  const strikeP =
    cfg.strikeLeftOnRightEnter && rightVisible
      ? interpolate(frame, [rightStart + 2, rightStart + 16], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) })
      : 0;
  const arrowDraw =
    cfg.showArrow && rightVisible
      ? interpolate(frame, [rightStart, rightStart + 14], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) })
      : 0;

  const screenW = 216;
  const screenH = 342;
  const shellW = screenW + 14;
  const leftX = 166;
  const rightX = 564;
  const phoneY = 104;

  return (
    <div
      style={{
        position: 'relative',
        width: meta.width,
        height: meta.height,
        overflow: 'hidden',
        background: `radial-gradient(circle at 50% 42%, ${cfg.bgTop} 0%, ${cfg.bgMid} 60%, ${cfg.bgBot} 100%)`,
        fontFamily: '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", sans-serif',
      }}
    >
      <svg width={meta.width} height={meta.height} style={{ position: 'absolute', inset: 0, opacity: 0.36, pointerEvents: 'none' }}>
        <defs>
          <pattern id="tsk-grid-dpc" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(100,116,139,0.16)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#tsk-grid-dpc)" />
      </svg>

      {/* 左机顶部纯裸大字 + 红斜线划掉 */}
      <div
        style={{
          position: 'absolute',
          left: leftX,
          top: 40,
          width: shellW,
          display: 'flex',
          justifyContent: 'center',
          opacity: clamp01(leftEnter * 1.3),
          transform: `translate3d(0, ${((1 - leftEnter) * 10).toFixed(2)}px, 0)`,
          zIndex: 14,
        }}
      >
        <div style={{ position: 'relative', display: 'inline-block' }}>
          <span style={{ fontSize: 34, fontWeight: 900, color: cfg.ink, opacity: 1 - rightPhase, whiteSpace: 'nowrap', display: 'block' }}>
            {cfg.leftTitle}
          </span>
          {rightPhase > 0.01 ? (
            <span style={{ position: 'absolute', inset: 0, fontSize: 34, fontWeight: 900, color: cfg.muted, opacity: rightPhase, whiteSpace: 'nowrap' }}>
              {cfg.leftTitle}
            </span>
          ) : null}
          {strikeP > 0.01 ? (
            <svg viewBox="0 0 100 40" preserveAspectRatio="none" style={{ position: 'absolute', left: -6, top: 4, width: 'calc(100% + 12px)', height: 'calc(100% - 8px)', overflow: 'visible' }}>
              <line
                x1="0"
                y1="32"
                x2="100"
                y2="8"
                pathLength={100}
                stroke={cfg.circleRed}
                strokeWidth={4.5}
                strokeLinecap="round"
                strokeDasharray="100"
                strokeDashoffset={(1 - strikeP) * 100}
              />
            </svg>
          ) : null}
        </div>
      </div>

      {/* 左钛金属手机 */}
      <TitaniumPhone left={leftX} top={phoneY} screenW={screenW} screenH={screenH} scale={leftScale} opacity={leftOpacity}>
        <PlanPhoneUI variant="basic" zoom={leftZoom} boxDraw={leftBoxDraw} />
      </TitaniumPhone>

      {/* 中间手绘碳素弯箭头 */}
      {arrowDraw > 0.01 ? (
        <svg width={120} height={68} viewBox="0 0 120 68" fill="none" style={{ position: 'absolute', left: 420, top: 248, zIndex: 15, overflow: 'visible' }}>
          <path
            d="M 6 38 C 40 16, 78 16, 112 34"
            pathLength={100}
            stroke={cfg.ink}
            strokeWidth={3.5}
            strokeLinecap="round"
            strokeDasharray="100"
            strokeDashoffset={(1 - arrowDraw) * 100}
          />
          <path
            d="M 98 22 L 114 35 L 96 44"
            pathLength={100}
            stroke={cfg.ink}
            strokeWidth={3.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="100"
            strokeDashoffset={(1 - clamp01((arrowDraw - 0.62) / 0.38)) * 100}
          />
        </svg>
      ) : null}

      {/* 右机顶部纯裸大字 */}
      {rightVisible ? (
        <div
          style={{
            position: 'absolute',
            left: rightX,
            top: 40,
            width: shellW,
            display: 'flex',
            justifyContent: 'center',
            opacity: rightOpacity,
            transform: `translate3d(0, ${((1 - rightEnter) * 10).toFixed(2)}px, 0) scale(${(0.95 + 0.05 * rightEnter).toFixed(4)})`,
            zIndex: 14,
          }}
        >
          <span style={{ fontSize: 34, fontWeight: 900, color: cfg.red, whiteSpace: 'nowrap' }}>{cfg.rightTitle}</span>
        </div>
      ) : null}

      {/* 右钛金属手机 */}
      {rightVisible ? (
        <TitaniumPhone left={rightX} top={phoneY} screenW={screenW} screenH={screenH} scale={rightScale} opacity={rightOpacity}>
          <PlanPhoneUI variant="enterprise" zoom={rightZoom} boxDraw={rightBoxDraw} />
        </TitaniumPhone>
      ) : null}
      {!(props?.muted ?? false) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </div>
  );
}
