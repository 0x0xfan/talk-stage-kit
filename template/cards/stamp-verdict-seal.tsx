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

export const CONFIG = {
  docTag: 'AUDIT REPORT · 终审评估单',
  docTitle: '纯低价搬砖模式 · 实测可行性复核',
  evidence: [
    '01 · 利润率不足 10%，退换一单赔穿十单利润',
    '02 · 毫无差异化护城河，同行压价 1 毛立刻失单',
    '03 · 全程靠人工回复盯盘，时间时薪低于端盘子',
  ],
  verdict: 'reject' as 'reject' | 'pass',
  stampMain: '直接避雷',
  stampSub: '2026 实盘终审结论',
  background: '#E8ECF2',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function StampVerdictSeal(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const docPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 16, stiffness: 155 },
  });

  // Stamp slam starts at f52, hits paper at f60
  const stampHit = interpolate(frame, [52, 60], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.in(Easing.cubic),
  });
  const stampBounce = spring({
    frame: Math.max(0, frame - 58),
    fps,
    config: { damping: 12, stiffness: 240, mass: 0.7 },
  });

  // Micro paper impact shake f60..68
  const shakeDecay = interpolate(frame, [60, 70], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const shakeX = frame >= 60 && frame <= 70 ? Math.sin(frame * 2.7) * 9 * shakeDecay : 0;
  const shakeY = frame >= 60 && frame <= 70 ? Math.cos(frame * 3.1) * 7 * shakeDecay : 0;

  const isPass = cfg.verdict === 'pass';
  const sealColor = isPass ? '#059669' : '#DC2626';

  const stampScale =
    frame < 52
      ? 2.8
      : frame < 60
        ? interpolate(stampHit, [0, 1], [2.8, 0.94])
        : 0.94 + 0.06 * stampBounce;

  const stampOpacity = frame < 52 ? 0 : Math.min(1, stampHit * 1.4);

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
          background: '#E8ECF2',
          backgroundImage:
            'linear-gradient(rgba(15,23,42,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(15,23,42,0.05) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        {/* Audit report sheet */}
        <div
          style={{
            position: 'absolute',
            left: 170,
            top: 120,
            width: 1580,
            height: 840,
            borderRadius: 28,
            background: '#FAF8F3',
            border: '2px solid #D5DCE6',
            boxShadow: '0 28px 70px rgba(15, 23, 42, 0.14)',
            padding: '62px 72px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            opacity: docPop,
            transform: `translate(${shakeX.toFixed(1)}px, ${((1 - docPop) * 28 + shakeY).toFixed(1)}px)`,
          }}
        >
          {/* Sheet Header */}
          <div style={{ borderBottom: '2.5px dashed #CBD5E1', paddingBottom: 30 }}>
            <div
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 22,
                fontWeight: 900,
                color: '#64748B',
                letterSpacing: '0.08em',
              }}
            >
              {cfg.docTag}
            </div>
            <div
              style={{
                fontSize: 56,
                fontWeight: 900,
                color: '#0F172A',
                marginTop: 12,
                letterSpacing: '-0.02em',
              }}
            >
              {cfg.docTitle}
            </div>
          </div>

          {/* 3 evidence checklist lines on left */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 32,
              paddingRight: 440,
            }}
          >
            {cfg.evidence.map((ev, ei) => {
              const ep = spring({
                frame: Math.max(0, frame - (16 + ei * 11)),
                fps,
                config: { damping: 16, stiffness: 170 },
              });
              return (
                <div
                  key={`ev-${ei}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 18,
                    padding: '22px 28px',
                    borderRadius: 16,
                    background: '#FFFFFF',
                    border: '1.5px solid #E2E8F0',
                    boxShadow: '0 6px 16px rgba(15,23,42,0.04)',
                    opacity: ep,
                    transform: `translateX(${(1 - ep) * -22}px)`,
                  }}
                >
                  <span
                    style={{
                      width: 14,
                      height: 14,
                      borderRadius: '50%',
                      background: sealColor,
                      flexShrink: 0,
                    }}
                  />
                  <span style={{ fontSize: 30, fontWeight: 800, color: '#1E293B' }}>
                    {ev}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Footer rule */}
          <div
            style={{
              borderTop: '2px solid #E2E8F0',
              paddingTop: 22,
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 22,
              fontWeight: 700,
              color: '#64748B',
            }}
          >
            <span>核验依据：近 30 天实盘对照统计</span>
            <span style={{ fontFamily: cfg.monoFontFamily }}>STATUS: SEALED</span>
          </div>

          {/* Giant Physical Verdict Stamp */}
          <div
            style={{
              position: 'absolute',
              right: 84,
              bottom: 148,
              width: 390,
              height: 230,
              borderRadius: 24,
              border: `10px solid ${sealColor}`,
              background: isPass
                ? 'rgba(236, 253, 245, 0.92)'
                : 'rgba(254, 242, 242, 0.92)',
              boxShadow: `0 18px 46px ${sealColor}38`,
              padding: 12,
              boxSizing: 'border-box',
              opacity: stampOpacity,
              transform: `rotate(-12deg) scale(${stampScale.toFixed(4)})`,
              zIndex: 20,
            }}
          >
            <div
              style={{
                width: '100%',
                height: '100%',
                borderRadius: 14,
                border: `3px dashed ${sealColor}`,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <div
                style={{
                  fontSize: 78,
                  fontWeight: 900,
                  color: sealColor,
                  letterSpacing: '0.06em',
                  lineHeight: 1.05,
                }}
              >
                {cfg.stampMain}
              </div>
              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 20,
                  fontWeight: 900,
                  color: sealColor,
                  marginTop: 10,
                }}
              >
                {cfg.stampSub}
              </div>
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
