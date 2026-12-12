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
  title: '怕后面实操翻不到？先把这份清单收藏归档',
  docTag: '可抄作业清单 · CHEATSHEET',
  docTitle: '高频自动履约 · 三步落地核对表',
  items: [
    '01 · 选品锁死高复购标品（剔除一次性低价坑）',
    '02 · 对接官方 API 通道（保底毛利 >= 45%）',
    '03 · 开启自动回执与老客到期续费提醒',
  ],
  folderLabel: '我的实战干货收藏夹',
  savedHint: '✓ 已存入收藏夹 · 随时回看实操',
  background: '#0B1120',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function BookmarkFolderSave(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const docPop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 15, stiffness: 165 },
  });

  // Card shrinks and flies into bottom folder f34..66
  const flyP = interpolate(frame, [34, 66], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  // Folder pops upon receiving file f62..80
  const folderBounce = spring({
    frame: Math.max(0, frame - 62),
    fps,
    config: { damping: 10, stiffness: 220, mass: 0.7 },
  });

  const badgePop = spring({
    frame: Math.max(0, frame - 68),
    fps,
    config: { damping: 12, stiffness: 200 },
  });

  const docScale = (0.9 + 0.1 * docPop) * interpolate(flyP, [0, 1], [1, 0.28]);
  const docTy = interpolate(flyP, [0, 0.5, 1], [0, -70, 315]);
  const docOp = docPop * interpolate(flyP, [0.75, 1], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const folderScale = 1 + Math.sin(folderBounce * Math.PI) * 0.14;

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
            'radial-gradient(ellipse 80% 75% at 50% 45%, #16233E 0%, #0B1120 78%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 72,
            left: 110,
            right: 110,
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

        {/* Flying document card */}
        <div
          style={{
            position: 'absolute',
            left: 420,
            top: 200,
            width: 1080,
            height: 450,
            borderRadius: 28,
            background: '#FFFFFF',
            border: '2px solid #DCE3EE',
            boxShadow: '0 26px 64px rgba(0, 0, 0, 0.45)',
            padding: '40px 50px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            opacity: docOp,
            transform: `translateY(${((1 - docPop) * 20 + docTy).toFixed(1)}px) scale(${docScale.toFixed(4)})`,
            zIndex: 8,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span
              style={{
                padding: '6px 18px',
                borderRadius: 999,
                background: '#FEF3C7',
                color: '#B45309',
                fontFamily: cfg.monoFontFamily,
                fontSize: 20,
                fontWeight: 900,
              }}
            >
              {cfg.docTag}
            </span>
            <span style={{ fontSize: 28, fontWeight: 900, color: '#F59E0B' }}>
              ★ 精选必存
            </span>
          </div>

          <div style={{ fontSize: 40, fontWeight: 900, color: '#0F172A' }}>
            {cfg.docTitle}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {cfg.items.map((it, idx) => (
              <div
                key={`bm-${idx}`}
                style={{
                  padding: '12px 20px',
                  borderRadius: 12,
                  background: '#F1F5F9',
                  fontSize: 24,
                  fontWeight: 800,
                  color: '#1E293B',
                }}
              >
                {it}
              </div>
            ))}
          </div>
        </div>

        {/* Confirmed archived summary card that pops after file tucks in */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 230,
            transform: `translateX(-50%) scale(${0.86 + 0.14 * badgePop})`,
            opacity: badgePop,
            padding: '28px 46px',
            borderRadius: 24,
            background: 'rgba(16, 185, 129, 0.14)',
            border: '2px solid rgba(52, 211, 153, 0.5)',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.35)',
            textAlign: 'center',
            zIndex: 4,
          }}
        >
          <div style={{ fontSize: 22, fontWeight: 900, color: '#34D399' }}>
            ✓ 已自动归档进收藏夹
          </div>
          <div style={{ fontSize: 40, fontWeight: 900, color: '#F8FAFC', marginTop: 10 }}>
            {cfg.docTitle}
          </div>
          <div style={{ fontSize: 23, fontWeight: 700, color: '#CBD5E1', marginTop: 10 }}>
            含 3 条核对标准与保底毛利公式 · 随时翻出抄作业
          </div>
        </div>

        {/* Bottom Bookmark Folder */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            bottom: 132,
            width: 440,
            height: 290,
            marginLeft: -220,
            transform: `scale(${folderScale.toFixed(4)})`,
            opacity: titlePop,
          }}
        >
          {/* Folder back tab */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: 190,
              height: 52,
              borderTopLeftRadius: 20,
              borderTopRightRadius: 20,
              background: '#D97706',
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 34,
              width: 440,
              height: 256,
              borderRadius: 26,
              background: '#B45309',
              zIndex: 5,
            }}
          />

          {/* Folder front pocket (higher zIndex so card tucks inside!) */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 66,
              width: 440,
              height: 224,
              borderRadius: 26,
              background: 'linear-gradient(160deg, #FBBF24 0%, #F59E0B 100%)',
              borderTop: '3px solid #FDE68A',
              boxShadow: '0 22px 54px rgba(245, 158, 11, 0.35)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 12,
            }}
          >
            <div style={{ fontSize: 54, lineHeight: 1 }}>★</div>
            <div
              style={{
                fontSize: 30,
                fontWeight: 900,
                color: '#0F172A',
                marginTop: 12,
              }}
            >
              {cfg.folderLabel}
            </div>
          </div>

          {/* +1 Saved badge */}
          <div
            style={{
              position: 'absolute',
              right: -28,
              top: 12,
              padding: '10px 26px',
              borderRadius: 999,
              background: '#10B981',
              border: '3px solid #FFFFFF',
              color: '#FFFFFF',
              fontFamily: cfg.monoFontFamily,
              fontSize: 32,
              fontWeight: 900,
              boxShadow: '0 10px 26px rgba(16, 185, 129, 0.45)',
              zIndex: 20,
              opacity: badgePop,
              transform: `scale(${badgePop})`,
            }}
          >
            +1 已归档
          </div>
        </div>

        {/* Bottom hint strip */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            bottom: 52,
            transform: 'translateX(-50%)',
            fontSize: 27,
            fontWeight: 900,
            color: '#6EE7B7',
            opacity: badgePop,
            whiteSpace: 'nowrap',
          }}
        >
          {cfg.savedHint}
        </div>
      </div>
    </AbsoluteFill>
  );
}
