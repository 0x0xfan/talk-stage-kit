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

  muted: false,
  sfxVolume: 0.56,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  data_flow: 'data:audio/mpeg;base64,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',
  toast_notify: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAALAAAHcgAtLS0tLS0tLS1CQkJCQkJCQkJXV1dXV1dXV1dsbGxsbGxsbGyBgYGBgYGBgYGWlpaWlpaWlparq6urq6urq6vAwMDAwMDAwMDV1dXV1dXV1dXq6urq6urq6ur///////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAXoAAAAAAAAB3JHKzAsAAAAAAD/+zDEAAAHYIMuFMQAAQQSrIMwgAACY7oQSAAAAAcBoIgNyfGwYLKUOAFwFw/YOAaA0DykRERERHd+EROK+ESnRKd3e0LPD5QEFO8EHeCEEHcoW5CBbtsjl91F5/iC6Ir/6jDWpBD4LzgeCICApSnlbGihiaUWLWbXCV9S60qo8Xd//6t8mB4I9SnwIcKO/y4fhFAkQyEgkrBEhwn/+zLEBYAI3Dtz3PGAKQ6IKemHmNCirS4tSePlsevZGar2Lp8pYYUdWAIlEN/+uCvKioWJs3PivBYRwNFNG9G48O////6C/kNi/bI7zYOQ2+TAFQAgFOASuEPLALpzE0d4DzR54szIlHpEChTSSaZqsfkVCAqaMFHiZYTMpPl4usH0B0VF0zDZBqlNNQr1oUx/63tetWGq2uF6UJeD//syxAQAiJCvRgewx0EGkSn0xIxwEGsqQlBEYoXQKPq2epSHKgprDsBFt5tyZil39fee9Pvw704cQvoZdYndrzHuoLecffpgYFAGBXsd9mn+hFFNZAFQBCXOjFsMguGQSV5gUnC6M85GiYpmClTyJvnay3D0qXivplu1tVs8QDBiRGgobewmJCTGBxTL/4ss1O03qjJH3GQAAA6Bbf/7MsQEgAigLVG0wYAJExPpwxKAAF5NeGosEohEuAuQyeRydUWQ6IDghxecF2h1c63HEUvMXi4jjdeug9op//o77O3J3n//7RhXkWYe4LToe7tSbCPwRCZIUpSRzWgaNhqKKE9hOYPJMjeIJRBS5i5PNRVskYaUPJOY1WiKbpMkVq0nJCwgUDwuh5JwBJdVLpgw5lHrrsl0M59PZ2//+zDEA4AIVHuPuPKAERCGbDOeIAABwPJwAAAAzxS21WSuD6PEj32zv94f3DomULUPi44VF0OdhMXMwuljvrJGf/ExIH2fWbMjxEZRciwagNlAExHAUWImLEzG8N4UoNxGmixCHKp/FYXr1hAhT2Eq5QNA0DQ48sFQmWBoGnqg0DQNOJAqCpMGlCmKSwMgq79n//lgZlGAbrY40Sr/+zLEA4AIbFFdpiRooP8ZaYCXjMgAUh+QCUnLKYOwODuI8J+lrRqQEtNwt4dzVkjAzFjzhhJgHrNtsUXbdn4rSUTjGCRG0TtpMEByjhhY44KNIUJIjwRDagDhFMbRc7XHpgnTpkDucJTVGoR+5kX6DpfK9OOr9LmCWZZFTeCBrxCpe/qgMEjMwLFQ8QPW3ec1VZbICoxCgIAUeRAa//syxAWACLi/UYSEVsEAEK/xgw3GBwFzYYAyFFQ0gFZAVfAiZe58COoVDNcaapKMzt6EIyYEQmTDoIgCVt9xMdofZvK40qVCuIV297XO1aJbbba3dqAXsI/AD0svaRDK71g1/llDCsEEMtU5m6xYLTIShPvTSmhaRKLgzskBgcS8+vol4YQgIXEC/UnIEyGl/usntf2qgERiIIgFpP/7MsQGgAikhX2GPGkw740uMPYMpqFK4RVbLQHyYsQSc1KJ1dMZknc5ulFT9SDWGYCgrVxIaNVI1hsKoDGZU6JBoC7/7QqAoqwW/7P07/2q5z/pgdKVhjrIVouPyVfUbJi4R3/COFXKwWtP1s1I89V9vUbPKNoFyxazRdTyLX4C7M0kcH0hv62q3/++2kbaQQDaJeiYLBpEiGh4QkH/+zDECgAHfDVvpJTMMPGI7TQUjHZkkA0vFHNQXIgB1MJvtEKw+Xj0IU8+tS3HV4vmkvKDlf+WQsGKhjvRB/9/7a420gF41IPloplVTQPhAoRCJEWI4cYUzFicMy24NgwZEKqJ0FaVKU0GujtqaFHCoUoZsLJKjK6q1QBLlAw/722myiEkgpEtRbUVQCNNafyU1Wo3GCieyGXdjjL/+zLEEQCHSM03AJhngN8To4A0jkCon4abOU1W3+f/3/XU+ioKERVLZZ5D6vqy/+gLiYak2zHKpMYVNKkuVVgEJjUBARLHxquqq1UrAJjDCqpN7fhhVAR7iU8GoKhN2V06ga9vkj8zIyJpzRpxZZlxuVLM+blSzms7ScaBAYGUfFxef/KmpKLLEYZMt1iopgUVFpoKigt+LC7FTEFN//syxBwDxpCSwiAEyoAAADSAAAAERTMuMTAxIChiZXRhIDMpVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ==',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  data_flow: 0.42,
  toast_notify: 0.24,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'data_flow', frame: 34, vol: 0.42 }, // 干货文档缩略图沿抛物线飞向收藏夹
  { name: 'toast_notify', frame: 64, vol: 0.56 }, // 精准落入收藏夹触发弹跳与 +1 金徽章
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
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
