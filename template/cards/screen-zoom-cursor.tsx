import React from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  OffthreadVideo,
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
  durationInFrames: 135,
};

export type ProDemoTheme = 'darkroom' | 'paper';

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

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

const isVideoAsset = (src: string): boolean =>
  /\.(mp4|webm|mov|m4v)(?:[?#]|$)/i.test(src);

export const CONFIG = {
  src: '',
  headline: '实操定位：直接锁定源头低价入口',
  zoom: 2.2,
  focusX: 0.62,
  focusY: 0.44,
  clickAtFrame: undefined as number | undefined,
  clickLabel: '底价直通 · ¥0.42',
  trimBefore: 0,
  theme: 'darkroom' as ProDemoTheme,
  accentColor: '#FACC15',
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
  startFrame: 0,

  muted: false,
  sfxVolume: 0.6,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  shutter_snap: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAHAAAE/wBDQ0NDQ0NDQ0NDQ0NDQ2NjY2NjY2NjY2NjY2NjgoKCgoKCgoKCgoKCgoKhoaGhoaGhoaGhoaGhoaHBwcHBwcHBwcHBwcHBweDg4ODg4ODg4ODg4ODg//////////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAUiAAAAAAAABP8H/jHQAAAAAAD/+zDEAAAHNDtV9DMAAROOr28MkAAIU0MAAAAAAAg+vzRHf0CACUghHgwhB4ACAiD7yk+UGggcxIsH1OBA4XD5c/yfKejg4GC4Pjgff/9W2rSLAAAAIgAG/Hku5MOJwUjBImDrrA1FazECTWRWy064Qs7HILotTnuTUl07juKC7hYOBQToPqamZTJrTcygdz22js7ViXVVQyIgimn/+zLEBAAImJGF/PQAEQ2W73gUjDosFpwHKaD40VKXxKxbKqEyutt7wFofse4y78i+b41NKm4tD//2utrWZiP+lcaaiQgxTept9XrWE9TvV25FYZFQhARAaaAxKcRRGwqbBAozCjesGCr4dFdco2XJoSMXvKn/r+zkChf8ahXAWe/nJS2jfhAYFXNT2nRN31PxFaOOyaqetlYSAAAA//syxAOACESPceSYcIEGEe48Jgh4QIwrtJUBxCEjUAqZWKdYo8bQypGC4+xv1DBaECaeWQZH/zAac9zkP+10BoFxdRS2oUZxvDR5zz1n/ZWHbDMZCIAEJl8aCiqNJBHU4WpdrUxl8vusHu6limhBShhJwtiqY1pnHTqb5Sl/yA2ofrYUWm18ja8OENchV0OtZL0MtWJTEAAKRPxaQ//7MsQFgAiot2nAMGHBFQls/AYMOFo/Cw5tG4QUilaJ0S9I+CtE6GxgLMphBSlDwuSF5wylIwaWf/cGLK7F+fG1L+gzgVkG6hRQdI6P+6TC+mKVAIQimk8K4hhITncLiw7gJKYlGRV9+GrA2As12UcoKjCTAiRdBs9Dg4i4UaCQLTJoSLM1iyFPQdraHZWm3dtdQ+BVAOiplSMi22n/+zDEBAAITI9p4CRj4QgP6jAGGGgoEmuBQAhQRkgiB4RW4hwmb+qNJ/UYU10UCDGuVQGh9zEXjqF9P+6OKWmgLrGVEHE7TslQorKbF/0SYH9kIAARTJadGBa/TGyYpxF4tAHelxuHbPVrS1iEZSim1HONZ8yap2danlVJULCUBI8jrOLkkJKhoSiEDNZ7tmptCgL/qyCKbITUvCH/+zLEBQAIXLlHgDBjwPwR5ZQUiXCNTLiEmE91gtGxyesdWB76YCRuJ1AspSJmDCUNj4KGKNrrG/2MKIJZ8Zouxl/qDV2KPsWBVrUj/ywGgA/EKENZtDEKgZeAoGVCbytXY0mhQ4siCoZQ5H2hxgz0McBbwwpytc0tRJ564aEriIlDYayzpZ4m3iJx2CtgAAAYVEaZkhGAQS6lrynb//syxAgDxsBw+sCYL0AAADSAAAAEddtyjThJZBc1s0+yz5s0aWnhIlwKFRZprFkPFeoXZxYk//9pphpMQU1FMy4xMDEgKGJldGEgMylVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ==',
  mouse_click: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAFAAADxQBZWVlZWVlZWVlZWVlZWVlZWVlZg4ODg4ODg4ODg4ODg4ODg4ODg4OsrKysrKysrKysrKysrKysrKysrNbW1tbW1tbW1tbW1tbW1tbW1tbW//////////////////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAXZAAAAAAAAA8V84rRNAAAAAAD/+zDEAAAHWEs0FYMAARCPqpc0sABiEgfd348jwWkTUQnm5xsInw3NMddc9DEOBZNNoj3ZBCPZ5O2PD8ThYHyiwfEZ+XHA+90u/858Mcp4YAAC20AXkAAMCsL7KjcqTxCDRWRJSmhNFv30caM3uAhCBgleDshCtdx788TiYyW0l/pIuXf87f/NHNAZ34YDhnZ62CwuhRAxN3Fw2Az/+zLEBAAIpHlhuYmAERAJJNu6YAEFAAAAAAe+UaS32MLVWc5XbKDJpbxfF+UADyP7eUoAsYgOBUwXN8iackCHFH02zcniqT//m5cL5ic/KgQBgDqwAGZOuAAVMJgxCA8MOx+M40ENK5wOW0iM7C3MQAGAIfgoWEo0JRc1mDzAsNRyRGZn7VVKL4itxQYFd/NAqkI7n/lVAARtNxNO//syxAMABfQfLVWRACFJB+PDPZAAC5nhnEHLQGmG8cJzXEHn7kEuqsU++umettr4otFTOW9s1aj2abf9XjB8Fu0j0YHgLkSMAcB5givDAMAPNGYxAx6EfzZ4RTcvIxggiDBKAmMcwMkwVgLZHYPENmDorp3/sknrE4FsSEwoAx2yNUz5coZf9iGo/8Tpar/8SAAgFUEpfmYSqAIIYf/7MsQGAgeYKR7dsYAAxwRiXMwkkKJGRiRgC4ebJGyNZqyqID40EqMdCmlrtYLHkFPiV232zv9ehVakWsamd++hFLd67aSMwFqcZ+IZUBdSBz4AjgZS1n1GEbDcAfZgr2kMRfE3yp234lO2sktQdKhsse4lpa7+mhLnA0yhgcBAwQMEzJgVYZioqKiop4sLNpFhYWNAIFhYSA+ZcLf/+zDEEoPFXBqcoARgIAAANIAAAAQWb/4sLC1MQU1FMy4xMDEgKGJldGEgMylVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=',
  toast_notify: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAALAAAHcgAtLS0tLS0tLS1CQkJCQkJCQkJXV1dXV1dXV1dsbGxsbGxsbGyBgYGBgYGBgYGWlpaWlpaWlparq6urq6urq6vAwMDAwMDAwMDV1dXV1dXV1dXq6urq6urq6ur///////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAXoAAAAAAAAB3JHKzAsAAAAAAD/+zDEAAAHYIMuFMQAAQQSrIMwgAACY7oQSAAAAAcBoIgNyfGwYLKUOAFwFw/YOAaA0DykRERERHd+EROK+ESnRKd3e0LPD5QEFO8EHeCEEHcoW5CBbtsjl91F5/iC6Ir/6jDWpBD4LzgeCICApSnlbGihiaUWLWbXCV9S60qo8Xd//6t8mB4I9SnwIcKO/y4fhFAkQyEgkrBEhwn/+zLEBYAI3Dtz3PGAKQ6IKemHmNCirS4tSePlsevZGar2Lp8pYYUdWAIlEN/+uCvKioWJs3PivBYRwNFNG9G48O////6C/kNi/bI7zYOQ2+TAFQAgFOASuEPLALpzE0d4DzR54szIlHpEChTSSaZqsfkVCAqaMFHiZYTMpPl4usH0B0VF0zDZBqlNNQr1oUx/63tetWGq2uF6UJeD//syxAQAiJCvRgewx0EGkSn0xIxwEGsqQlBEYoXQKPq2epSHKgprDsBFt5tyZil39fee9Pvw704cQvoZdYndrzHuoLecffpgYFAGBXsd9mn+hFFNZAFQBCXOjFsMguGQSV5gUnC6M85GiYpmClTyJvnay3D0qXivplu1tVs8QDBiRGgobewmJCTGBxTL/4ss1O03qjJH3GQAAA6Bbf/7MsQEgAigLVG0wYAJExPpwxKAAF5NeGosEohEuAuQyeRydUWQ6IDghxecF2h1c63HEUvMXi4jjdeug9op//o77O3J3n//7RhXkWYe4LToe7tSbCPwRCZIUpSRzWgaNhqKKE9hOYPJMjeIJRBS5i5PNRVskYaUPJOY1WiKbpMkVq0nJCwgUDwuh5JwBJdVLpgw5lHrrsl0M59PZ2//+zDEA4AIVHuPuPKAERCGbDOeIAABwPJwAAAAzxS21WSuD6PEj32zv94f3DomULUPi44VF0OdhMXMwuljvrJGf/ExIH2fWbMjxEZRciwagNlAExHAUWImLEzG8N4UoNxGmixCHKp/FYXr1hAhT2Eq5QNA0DQ48sFQmWBoGnqg0DQNOJAqCpMGlCmKSwMgq79n//lgZlGAbrY40Sr/+zLEA4AIbFFdpiRooP8ZaYCXjMgAUh+QCUnLKYOwODuI8J+lrRqQEtNwt4dzVkjAzFjzhhJgHrNtsUXbdn4rSUTjGCRG0TtpMEByjhhY44KNIUJIjwRDagDhFMbRc7XHpgnTpkDucJTVGoR+5kX6DpfK9OOr9LmCWZZFTeCBrxCpe/qgMEjMwLFQ8QPW3ec1VZbICoxCgIAUeRAa//syxAWACLi/UYSEVsEAEK/xgw3GBwFzYYAyFFQ0gFZAVfAiZe58COoVDNcaapKMzt6EIyYEQmTDoIgCVt9xMdofZvK40qVCuIV297XO1aJbbba3dqAXsI/AD0svaRDK71g1/llDCsEEMtU5m6xYLTIShPvTSmhaRKLgzskBgcS8+vol4YQgIXEC/UnIEyGl/usntf2qgERiIIgFpP/7MsQGgAikhX2GPGkw740uMPYMpqFK4RVbLQHyYsQSc1KJ1dMZknc5ulFT9SDWGYCgrVxIaNVI1hsKoDGZU6JBoC7/7QqAoqwW/7P07/2q5z/pgdKVhjrIVouPyVfUbJi4R3/COFXKwWtP1s1I89V9vUbPKNoFyxazRdTyLX4C7M0kcH0hv62q3/++2kbaQQDaJeiYLBpEiGh4QkH/+zDECgAHfDVvpJTMMPGI7TQUjHZkkA0vFHNQXIgB1MJvtEKw+Xj0IU8+tS3HV4vmkvKDlf+WQsGKhjvRB/9/7a420gF41IPloplVTQPhAoRCJEWI4cYUzFicMy24NgwZEKqJ0FaVKU0GujtqaFHCoUoZsLJKjK6q1QBLlAw/722myiEkgpEtRbUVQCNNafyU1Wo3GCieyGXdjjL/+zLEEQCHSM03AJhngN8To4A0jkCon4abOU1W3+f/3/XU+ioKERVLZZ5D6vqy/+gLiYak2zHKpMYVNKkuVVgEJjUBARLHxquqq1UrAJjDCqpN7fhhVAR7iU8GoKhN2V06ga9vkj8zIyJpzRpxZZlxuVLM+blSzms7ScaBAYGUfFxef/KmpKLLEYZMt1iopgUVFpoKigt+LC7FTEFN//syxBwDxpCSwiAEyoAAADSAAAAERTMuMTAxIChiZXRhIDMpVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ==',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  shutter_snap: 0.14,
  mouse_click: 0.084,
  toast_notify: 0.24,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'shutter_snap', frame: 22, vol: 0.44 }, // 镜头启动 2.2x 变焦推近网页
  { name: 'mouse_click', frame: 56, vol: 0.62 }, // 矢量光标点击目标区域激起波纹
  { name: 'toast_notify', frame: 62, vol: 0.52 }, // 点击后弹出实证结果浮签
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.6, overrides }) => {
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

export default function ScreenZoomCursor(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps, durationInFrames } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const t = Math.max(0, frame - cfg.startFrame);
  const total = Math.max(1, durationInFrames - cfg.startFrame);

  const isDark = cfg.theme === 'darkroom';
  const palette = isDark
    ? {
        bgGradient:
          'radial-gradient(ellipse 84% 72% at 50% 40%, #1B202C 0%, #090B10 80%)',
        surfaceBorder: 'rgba(255, 255, 255, 0.13)',
        ink: '#F8FAFC',
        accent: cfg.accentColor || '#FACC15',
        shadow: '0 26px 72px rgba(0, 0, 0, 0.54)',
      }
    : {
        bgGradient:
          'radial-gradient(ellipse 86% 76% at 50% 38%, #FAF9F4 0%, #EAE6DC 84%)',
        surfaceBorder: 'rgba(24, 24, 27, 0.11)',
        ink: '#18181B',
        accent: cfg.accentColor || '#C83E2B',
        shadow: '0 22px 60px rgba(24, 24, 27, 0.14)',
      };

  const resolvedSrc = cfg.src ? resolveMediaSrc(cfg.src) : '';
  const isVideo = resolvedSrc ? isVideoAsset(resolvedSrc) : false;

  const zoomStart = Math.round(total * 0.16);
  const zoomEnd = Math.round(total * 0.46);
  const pullStart = Math.round(total * 0.82);
  const pullEnd = Math.round(total * 0.94);
  const clickAt = cfg.clickAtFrame ?? Math.round(total * 0.52);

  const pushIn = interpolate(t, [zoomStart, zoomEnd], [0, 1], {
    ...CLAMP,
    easing: Easing.inOut(Easing.cubic),
  });
  const pullOut = interpolate(t, [pullStart, pullEnd], [0, 1], {
    ...CLAMP,
    easing: Easing.inOut(Easing.cubic),
  });
  const zoomFactor = clamp01(pushIn - pullOut * 0.35);
  const currentZoom = 1 + (cfg.zoom - 1) * zoomFactor;

  const rawTx = (0.5 - cfg.focusX) * 100 * (currentZoom - 1);
  const rawTy = (0.5 - cfg.focusY) * 100 * (currentZoom - 1);
  const maxShift = ((currentZoom - 1) / 2) * 100;
  const txPct = Math.max(-maxShift, Math.min(maxShift, rawTx));
  const tyPct = Math.max(-maxShift, Math.min(maxShift, rawTy));

  const cursorP = interpolate(t, [Math.round(total * 0.1), clickAt - 4], [0, 1], {
    ...CLAMP,
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  const cursorX = 0.24 + (cfg.focusX - 0.24) * cursorP;
  const cursorY = 0.74 + (cfg.focusY - 0.74) * cursorP;

  const clickLocal = t - clickAt;
  const pressScale =
    clickLocal >= 0 && clickLocal <= 10
      ? 1 - Math.sin((clickLocal / 10) * Math.PI) * 0.18
      : 1;
  const rippleP = interpolate(clickLocal, [0, Math.round(fps * 0.65)], [0, 1], {
    ...CLAMP,
    easing: Easing.out(Easing.cubic),
  });
  const badgePop = spring({
    frame: Math.max(0, clickLocal - 2),
    fps,
    config: { damping: 16, stiffness: 185, mass: 0.8 },
  });

  const exitDur = Math.min(10, Math.round(total * 0.08));
  const exitOpacity = interpolate(t, [total - exitDur, total], [1, 0], {
    ...CLAMP,
    easing: Easing.in(Easing.quad),
  });

  const renderFallbackMock = () => (
    <div
      style={{
        width: '100%',
        height: '100%',
        backgroundColor: '#111520',
        padding: '44px 56px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        gap: 28,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid rgba(255,255,255,0.12)',
          paddingBottom: 22,
        }}
      >
        <div style={{ fontSize: 34, fontWeight: 800, color: '#F8FAFC' }}>
          渠道货源比价面板
        </div>
        <div style={{ fontSize: 32, fontWeight: 600, color: '#94A3B8' }}>
          实时结算口径
        </div>
      </div>
      {[
        { name: '常规零售直充周卡', price: '¥5.80', tag: '公开价' },
        { name: '源头渠道批量周卡', price: '¥0.42', tag: '核心底价', hot: true },
        { name: '散户拼单月卡通道', price: '¥3.60', tag: '二道加价' },
      ].map((row) => (
        <div
          key={row.name}
          style={{
            flex: 1,
            borderRadius: 16,
            padding: '0 36px',
            backgroundColor: row.hot
              ? 'rgba(250, 204, 21, 0.12)'
              : 'rgba(255, 255, 255, 0.04)',
            border: row.hot
              ? `2px solid ${palette.accent}`
              : '1px solid rgba(255,255,255,0.08)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ fontSize: 36, fontWeight: 700, color: '#F8FAFC' }}>
            {row.name}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
            <div style={{ fontSize: 32, fontWeight: 600, color: '#CBD5E1' }}>
              {row.tag}
            </div>
            <div
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 44,
                fontWeight: 900,
                color: row.hot ? palette.accent : '#E2E8F0',
              }}
            >
              {row.price}
            </div>
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <AbsoluteFill style={{ background: palette.bgGradient, overflow: 'hidden' }}>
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
          fontFamily: cfg.fontFamily,
          opacity: exitOpacity,
          overflow: 'hidden',
        }}
      >
        {cfg.headline ? (
          <div
            style={{
              position: 'absolute',
              top: 40,
              left: 110,
              right: 110,
              textAlign: 'center',
              fontSize: 54,
              fontWeight: 900,
              color: palette.ink,
              letterSpacing: '-0.02em',
              lineHeight: 1.18,
            }}
          >
            {cfg.headline}
          </div>
        ) : null}

        <div
          style={{
            position: 'absolute',
            left: 110,
            right: 110,
            top: cfg.headline ? 126 : 64,
            bottom: 146,
            borderRadius: 24,
            overflow: 'hidden',
            border: `1.5px solid ${palette.surfaceBorder}`,
            boxShadow: palette.shadow,
            backgroundColor: '#0E1118',
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: 0,
              transform: `translate3d(${txPct.toFixed(3)}%, ${tyPct.toFixed(
                3,
              )}%, 0) scale(${currentZoom.toFixed(4)})`,
              transformOrigin: '50% 50%',
            }}
          >
            {resolvedSrc ? (
              <>
                <AbsoluteFill
                  style={{
                    transform: 'scale(1.22)',
                    filter: 'blur(28px) brightness(0.45) saturate(0.85)',
                  }}
                >
                  {isVideo ? (
                    <OffthreadVideo
                      src={resolvedSrc}
                      muted
                      trimBefore={cfg.trimBefore}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    <Img
                      src={resolvedSrc}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  )}
                </AbsoluteFill>
                <AbsoluteFill
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: 12,
                    boxSizing: 'border-box',
                  }}
                >
                  {isVideo ? (
                    <OffthreadVideo
                      src={resolvedSrc}
                      muted
                      trimBefore={cfg.trimBefore}
                      style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                    />
                  ) : (
                    <Img
                      src={resolvedSrc}
                      style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                    />
                  )}
                </AbsoluteFill>
              </>
            ) : (
              renderFallbackMock()
            )}

            {clickLocal >= 0 && rippleP < 1 ? (
              <>
                <div
                  style={{
                    position: 'absolute',
                    left: `${(cfg.focusX * 100).toFixed(2)}%`,
                    top: `${(cfg.focusY * 100).toFixed(2)}%`,
                    width: 24 + rippleP * 120,
                    height: 24 + rippleP * 120,
                    marginLeft: -(12 + rippleP * 60),
                    marginTop: -(12 + rippleP * 60),
                    borderRadius: '50%',
                    border: `3px solid ${palette.accent}`,
                    opacity: 1 - rippleP,
                    pointerEvents: 'none',
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    left: `${(cfg.focusX * 100).toFixed(2)}%`,
                    top: `${(cfg.focusY * 100).toFixed(2)}%`,
                    width: 14 + rippleP * 68,
                    height: 14 + rippleP * 68,
                    marginLeft: -(7 + rippleP * 34),
                    marginTop: -(7 + rippleP * 34),
                    borderRadius: '50%',
                    backgroundColor: `${palette.accent}33`,
                    opacity: (1 - rippleP) * 0.9,
                    pointerEvents: 'none',
                  }}
                />
              </>
            ) : null}

            <div
              style={{
                position: 'absolute',
                left: `${(cursorX * 100).toFixed(2)}%`,
                top: `${(cursorY * 100).toFixed(2)}%`,
                transform: `scale(${(pressScale / Math.sqrt(currentZoom)).toFixed(4)})`,
                transformOrigin: '4px 4px',
                filter: 'drop-shadow(0 6px 14px rgba(0,0,0,0.45))',
                pointerEvents: 'none',
              }}
            >
              <svg width={44} height={44} viewBox="0 0 36 36" fill="none">
                <path
                  d="M6 4 L6 28 L13 22 L18 32 L22 30 L17 20 L26 20 Z"
                  fill="#FFFFFF"
                  stroke="#111827"
                  strokeWidth={2.4}
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </div>

          {cfg.clickLabel && clickLocal >= 2 ? (
            <div
              style={{
                position: 'absolute',
                right: 34,
                bottom: 30,
                padding: '14px 28px',
                borderRadius: 14,
                backgroundColor: 'rgba(12, 14, 20, 0.90)',
                border: `2px solid ${palette.accent}`,
                color: palette.accent,
                fontSize: 34,
                fontWeight: 800,
                boxShadow: '0 14px 36px rgba(0, 0, 0, 0.42)',
                opacity: badgePop,
                transform: `translateY(${((1 - badgePop) * 18).toFixed(
                  2,
                )}px) scale(${(0.92 + 0.08 * badgePop).toFixed(4)})`,
              }}
            >
              {cfg.clickLabel}
            </div>
          ) : null}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
