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
  durationInFrames: 126,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  riskCode: 'RISK-ALERT · #403',
  alertTitle: '高危动作警示：检测到非官方无限制并发脚本',
  riskDesc: '强行继续将直接触发平台风控限流、通道封禁，甚至扣罚店铺保证金。',
  safeBtn: '✓ 立即拦截 · 切合规限流通道',
  dangerBtn: '强行继续高危脚本',
  safeResultTitle: '✓ 高危隐患已拦截，已切换至官方合规通道',
  safeResultSub: '单日稳定安全跑单 · 零封控零扣罚风险',
  background: '#080C16',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function WarningModalConfirm(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const modalPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 14, stiffness: 175 },
  });

  // Cursor moves to danger button (f14..30), hesitates & pivots to safe button (f34..56), clicks at f58
  const toDanger = interpolate(frame, [14, 30], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const toSafe = interpolate(frame, [34, 56], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const cx = 960 + toDanger * 280 - toSafe * 530;
  const cy = 780 - toDanger * 95 - Math.sin(toSafe * Math.PI) * 56;

  const clickRipple = interpolate(frame, [56, 72], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const safePhase = interpolate(frame, [60, 78], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const isSafe = frame >= 64;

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
          background: isSafe
            ? 'radial-gradient(ellipse 80% 70% at 50% 48%, #0E2B24 0%, #080C16 80%)'
            : 'radial-gradient(ellipse 80% 70% at 50% 48%, #2E131B 0%, #080C16 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        {/* Center Modal */}
        <div
          style={{
            position: 'absolute',
            left: 330,
            top: 190,
            width: 1260,
            height: 690,
            borderRadius: 32,
            background: '#0F172A',
            border: isSafe
              ? '3px solid #10B981'
              : '3px solid #EF4444',
            boxShadow: isSafe
              ? '0 32px 84px rgba(16, 185, 129, 0.25)'
              : '0 32px 84px rgba(239, 68, 68, 0.28)',
            padding: '54px 62px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            opacity: modalPop,
            transform: `scale(${0.86 + 0.14 * modalPop})`,
          }}
        >
          {/* Modal header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 26 }}>
            <div
              style={{
                width: 96,
                height: 96,
                borderRadius: 24,
                background: isSafe
                  ? 'rgba(16, 185, 129, 0.18)'
                  : 'rgba(239, 68, 68, 0.18)',
                border: isSafe ? '2px solid #34D399' : '2px solid #F87171',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 48,
                fontWeight: 900,
                color: isSafe ? '#34D399' : '#F87171',
                flexShrink: 0,
              }}
            >
              {isSafe ? '✓' : '⚠'}
            </div>

            <div>
              <span
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 20,
                  fontWeight: 900,
                  color: isSafe ? '#34D399' : '#F87171',
                  letterSpacing: '0.06em',
                }}
              >
                {isSafe ? 'SAFEGUARD ACTIVE · 已阻断' : cfg.riskCode}
              </span>
              <div
                style={{
                  fontSize: 42,
                  fontWeight: 900,
                  color: '#F8FAFC',
                  marginTop: 8,
                  lineHeight: 1.25,
                }}
              >
                {isSafe ? cfg.safeResultTitle : cfg.alertTitle}
              </div>
            </div>
          </div>

          {/* Description / Status box */}
          <div
            style={{
              padding: '32px 36px',
              borderRadius: 20,
              background: isSafe
                ? 'rgba(16, 185, 129, 0.1)'
                : 'rgba(239, 68, 68, 0.1)',
              border: isSafe
                ? '1.5px solid rgba(52, 211, 153, 0.35)'
                : '1.5px solid rgba(248, 113, 113, 0.35)',
              fontSize: 30,
              fontWeight: 700,
              color: isSafe ? '#A7F3D0' : '#FECACA',
              lineHeight: 1.5,
            }}
          >
            {isSafe ? cfg.safeResultSub : cfg.riskDesc}
          </div>

          {/* Two action buttons */}
          <div style={{ display: 'flex', gap: 28 }}>
            <div
              style={{
                flex: 1.3,
                height: 102,
                borderRadius: 20,
                background: isSafe
                  ? '#10B981'
                  : toSafe > 0.7
                    ? '#059669'
                    : 'rgba(16, 185, 129, 0.18)',
                border: '2.5px solid #34D399',
                color: '#FFFFFF',
                fontSize: 29,
                fontWeight: 900,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow:
                  toSafe > 0.7
                    ? '0 14px 34px rgba(16, 185, 129, 0.4)'
                    : 'none',
                transform: `scale(${frame >= 56 && frame <= 62 ? 0.96 : 1})`,
              }}
            >
              {cfg.safeBtn}
            </div>

            <div
              style={{
                flex: 0.9,
                height: 102,
                borderRadius: 20,
                background: 'rgba(239, 68, 68, 0.12)',
                border: '1.5px solid rgba(248, 113, 113, 0.35)',
                color: '#FCA5A5',
                fontSize: 25,
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: 1 - safePhase * 0.65,
                textDecoration: isSafe ? 'line-through' : 'none',
              }}
            >
              {cfg.dangerBtn}
            </div>
          </div>
        </div>

        {/* Click ripple & cursor */}
        {frame >= 14 && frame <= 78 && (
          <>
            {clickRipple > 0 && clickRipple < 1 && (
              <div
                style={{
                  position: 'absolute',
                  left: cx - 42,
                  top: cy - 42,
                  width: 84,
                  height: 84,
                  borderRadius: '50%',
                  border: '4px solid #34D399',
                  transform: `scale(${0.4 + clickRipple * 1.4})`,
                  opacity: 1 - clickRipple,
                  zIndex: 25,
                }}
              />
            )}
            <svg
              width={46}
              height={46}
              viewBox="0 0 24 24"
              style={{
                position: 'absolute',
                left: cx,
                top: cy,
                zIndex: 30,
                filter: 'drop-shadow(0 6px 12px rgba(0,0,0,0.65))',
              }}
            >
              <path
                d="M4 2 L20 11 L13 13 L10 20 Z"
                fill="#FFFFFF"
                stroke="#0F172A"
                strokeWidth={1.8}
              />
            </svg>
          </>
        )}
      </div>
    </AbsoluteFill>
  );
}
