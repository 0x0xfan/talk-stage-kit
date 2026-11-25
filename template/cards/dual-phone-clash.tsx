import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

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

export default function DualPhoneClash(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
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
    </div>
  );
}
