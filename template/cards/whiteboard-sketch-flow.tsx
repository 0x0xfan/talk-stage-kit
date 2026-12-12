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
  durationInFrames: 138,
};

export type SketchNode = {
  tag: string;
  title: string;
  sub: string;
  accent: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

export const CONFIG = {
  title: '为什么同样流量，利润差了整整三倍？',
  nodes: [
    { tag: '第一步', title: '低门槛钩子', sub: '过滤出精准刚需人群', accent: '#1E293B' },
    { tag: '第二步', title: '标准化履约', sub: '自动交付把人力压到零', accent: '#2563EB' },
    { tag: '第三步', title: '高频复购池', sub: '二三单全部变成纯利润', accent: '#DC2626' },
  ] as SketchNode[],
  bottomCallout: '核心拐点：别把精力耗死在第一步拉新上！',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,

  muted: false,
  sfxVolume: 0.58,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  pen_scribble: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAALAAAHcgAtLS0tLS0tLS1CQkJCQkJCQkJXV1dXV1dXV1dsbGxsbGxsbGyBgYGBgYGBgYGWlpaWlpaWlparq6urq6urq6vAwMDAwMDAwMDV1dXV1dXV1dXq6urq6urq6ur///////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAJ2AAAAAAAAB3JenBHdAAAAAAD/+zDEAAAHZHE+dJSAAQUPq8Me8AAAAxADLXbogChImCBJk6IAQDDkDGUoKAQBAUE7ckCBAwgCgAwNvUFDH1QExW3UIfwRzfiMPlNv+GP/y9z8bVRhErk0SZIzcYnxSMLpuSpYSXHUT9vQgUgUA8zsVpyqysYOQyB604rGKFK1vWCRgV+KR8q2BTLyFTPgSOhtCu204QAAFJIBqID/+zLEBQAIsH1fvJGAAQoP8HTEjO5DYHNgZiQlwqSGgaDQsqVDBmpCJUN3EkC2Z1WuEY9aRof5TIoIzmJRSVFTSaheJh8IFwvCDOLOdXvk4g+uu3tscsjYG6ZiweXzMdULbyrIKBVQDJDNabcETOsKNIyAj7sbZls5bcT7gzNx6cJl65ISixm+UGnDLimoN3fdmJnAdQAACAYPaELi//syxAUACJB7WUSYbUERDO2www2OQSAZE5wV6dcIzOgkqFLayCD9OD7vK08tZ/T+JcS578h3NxyBDEjCa0liai2csc4MfdnLB9dlKnrNrvjadcaUqoRsMAoAOEvjyB5wThoH2tShI2rBbIiWnnDevhVUr4m3PUaVGCjEucovODuHjsyUQIQG1cgF1rN1wN3dwqPLPs2A62yiiSTRK//7MsQEgAiYQV2mGAzBEwbrrBeYKE6DsYri+qJS1otsF0mqCbWClLPib1q5I4EDTmCaABYXBQOvCqXOlxdD2o0ykBBiIID0qZVFMTGXVvTeNmbljjH9WuBZEkdx4HKhUq4XC+iVQ4cgT5NrJi0rc4oODdwjE4sKgdy88pofHgU+wYGCzQ4YJjX1GXxNahgb7MPrvijY+v9r7dY42kT/+zDEA4AIWEF/o7zBcQuRa/AmDDihCrmFpLecpOFWdbtkRCcw6JIaTgQIhMcG9y+qvHxAJABE4Buh+w4gNIfQLqXhGRW/s9a31O2riVThOH6lFGiAyIAQ7hANZPCGV1acfwnQ1hUU/HZyGo1obr6CDNKQAXaB/q8J6tO8Pz+hqKuDoo8w9URDt3aBzEiQ2qKes1EF8qRQZBKQRpz/+zLEBAAISGFhhhhsQQITrLDBiiCIx+JBkcCaTmdacJ4lC7g+Avw0ShMOa5k+YYBAclgKjhNYfWMyNh2NvYh73HU0MlvFS3wsb7ioswNk/MrXITM0GYJ6odjEoEMRzIsgeMX8JhbKbV0ypp5ZlDh6kbf/a83cJ0zZE6dbMW7pd2EBhQAU1jEP+KPt9yP7WGmFUzJCQSpZAJFQyQiA//syxAaAB9SlZ8SEdMEIDvH89gx2SMk448VsPQkE23NyT+X9xH9pzQyWYDNMyacLzTHunNOrBHBR9CYQdhtNFKM8yiz8JUzLu7O8M1traQGcmeIt5CMBrFh0JNm7HXGrRW6A6MmKt0yp6ENnyWMbI1K8mGcJoYv4w0w5Y6RgcK/9O4KmQTKMYKoa3S2S5tokQcHgnJGSoDiCSRUkBf/7MsQKAAegR2ugMMCA5wltvJGZ0LgR9ym/q6R11IcgwjlAZUNJHB7CFYwgaFg7e1Wqs/upAZBn/1kGD60oh1VEIyM+ykCIOnERCvD5AzqU6R2icgQ8wCPgrdnCDgY01INmRg5Wva8kD/yKb9sfKDYjeET9P/22KoZmZmZVVxsEhDGDgyHlywkBMgWDR9EgDYYUGhPhGW0kR09r7DD/+zDEEoAHlFOH5JhuMOkOsbzBid7hhrUVwftcwv/qfNuHOe2xIVCwqlav/0TDszs6s0biRKFvOh9NVqGwfqUItHRpYvB7u8SigZo0ru0lc3IRrvf0kUFaoQ0aPVI1p2+AkbW+vrtTm3dWQyEEaUjaIEWhmKM8snSMl1hkNKyGSI7k+ZtKsDhiyBEeCRE6eix3fJSJaKEv3eBs7Wv/+zLEGoAG7EdrxaRjgOMIazgUjDD//STTCSpAIDfwElQBGADjsSpMKzGkI0VZWDCmY5VWNtQzwZMyMRgqIgM9IwKiKSeHXLbuXFjxENc99ioBDVJukByh0pPZa/9nCcw9CIkBohUbZkqi0vUofqVQUuCFKXSYKbPDzWQwqPCrjuCwjAQsVIAUid9UjqNwuEsoiYpI0xaiRY0FMXDq//syxCYAB3CHMSMkY8DTCZ/AYxnAJFzQKYlPwkJPREXJB0NFhgVcWFyIS86ekgqnIhKORArP0atLakxBTUUzLjEwMSAoYmV0YSAzKaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqg==',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  pen_scribble: 0.26,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'pen_scribble', frame: 18, vol: 0.46, rate: 0.96 }, // 马克笔手绘第 1 个核心框图
  { name: 'pen_scribble', frame: 42, vol: 0.48, rate: 1.02 }, // 手绘连接箭头与第 2 框图
  { name: 'pen_scribble', frame: 64, vol: 0.5, rate: 1.07 }, // 手绘第 3 框图与弯箭头
  { name: 'pen_scribble', frame: 86, vol: 0.52 }, // 红笔双划线点题收尾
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

export default function WhiteboardSketchFlow(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titleP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const nodes = cfg.nodes.slice(0, 3);

  const arrow1P = interpolate(frame, [42, 60], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const arrow2P = interpolate(frame, [64, 82], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const noteP = interpolate(frame, [84, 108], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const boxXs = [150, 745, 1340];

  return (
    <AbsoluteFill style={{ background: '#CBD5E1', overflow: 'hidden' }}>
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
          background: '#E2E8F0',
          padding: 36,
          boxSizing: 'border-box',
          fontFamily: cfg.fontFamily,
        }}
      >
        {/* Aluminum whiteboard frame */}
        <div
          style={{
            width: '100%',
            height: '100%',
            background: '#FCFCFA',
            borderRadius: 18,
            border: '14px solid #94A3B8',
            boxShadow: 'inset 0 4px 20px rgba(15, 23, 42, 0.08), 0 18px 40px rgba(15, 23, 42, 0.18)',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {/* Subtle dot grid */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              backgroundImage: 'radial-gradient(#CBD5E1 2px, transparent 2px)',
              backgroundSize: '40px 40px',
              opacity: 0.55,
            }}
          />

          {/* Top board heading + underline */}
          <div
            style={{
              position: 'absolute',
              top: 74,
              left: 120,
              right: 120,
              textAlign: 'center',
              opacity: titleP,
              transform: `translateY(${(1 - titleP) * 18}px)`,
            }}
          >
            <div style={{ fontSize: 54, fontWeight: 900, color: '#0F172A', letterSpacing: '-0.02em' }}>
              {cfg.title}
            </div>
            <svg width="780" height="24" viewBox="0 0 780 24" style={{ marginTop: 10 }}>
              <path
                d="M 16 14 Q 390 2 764 15"
                fill="none"
                stroke="#2563EB"
                strokeWidth={7}
                strokeLinecap="round"
                strokeDasharray={800}
                strokeDashoffset={(1 - titleP) * 800}
              />
            </svg>
          </div>

          {/* Hand-drawn arrows & circles SVG */}
          <svg
            width="1820"
            height="980"
            viewBox="0 0 1820 980"
            style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
          >
            {/* Arrow 1 -> 2 */}
            <path
              d="M 565 445 Q 640 390 715 445"
              fill="none"
              stroke="#2563EB"
              strokeWidth={7}
              strokeLinecap="round"
              strokeDasharray={260}
              strokeDashoffset={(1 - arrow1P) * 260}
            />
            <path
              d="M 692 422 L 720 448 L 686 462"
              fill="none"
              stroke="#2563EB"
              strokeWidth={7}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={arrow1P > 0.7 ? 1 : 0}
            />

            {/* Arrow 2 -> 3 */}
            <path
              d="M 1160 445 Q 1235 500 1310 445"
              fill="none"
              stroke="#DC2626"
              strokeWidth={7}
              strokeLinecap="round"
              strokeDasharray={260}
              strokeDashoffset={(1 - arrow2P) * 260}
            />
            <path
              d="M 1286 426 L 1314 443 L 1294 468"
              fill="none"
              stroke="#DC2626"
              strokeWidth={7}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={arrow2P > 0.7 ? 1 : 0}
            />

            {/* Red highlight oval around Node 3 */}
            <path
              d="M 1312 316 C 1312 276, 1756 274, 1762 440 C 1766 606, 1312 612, 1308 446 C 1306 368, 1330 326, 1390 318"
              fill="none"
              stroke="#DC2626"
              strokeWidth={6}
              strokeLinecap="round"
              strokeDasharray={1600}
              strokeDashoffset={(1 - noteP) * 1600}
            />
          </svg>

          {/* Sketch cards */}
          {nodes.map((node, idx) => {
            const boxStart = 18 + idx * 20;
            const p = spring({
              frame: Math.max(0, frame - boxStart),
              fps,
              config: { damping: 16, stiffness: 170 },
            });
            const rot = idx === 0 ? -1.2 : idx === 1 ? 0.8 : -0.9;
            return (
              <div
                key={idx}
                style={{
                  position: 'absolute',
                  left: boxXs[idx],
                  top: 310,
                  width: 410,
                  height: 270,
                  padding: '32px 34px',
                  boxSizing: 'border-box',
                  background: '#FFFFFF',
                  border: `5px solid ${node.accent}`,
                  borderRadius: 22,
                  boxShadow: `10px 12px 0 rgba(15, 23, 42, 0.1)`,
                  transform: `rotate(${rot}deg) scale(${0.86 + p * 0.14})`,
                  opacity: p,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div
                  style={{
                    display: 'inline-block',
                    alignSelf: 'flex-start',
                    padding: '6px 18px',
                    borderRadius: 999,
                    background: node.accent,
                    color: '#FFFFFF',
                    fontSize: 22,
                    fontWeight: 900,
                  }}
                >
                  {node.tag}
                </div>
                <div style={{ fontSize: 42, fontWeight: 900, color: '#0F172A' }}>
                  {node.title}
                </div>
                <div style={{ fontSize: 26, fontWeight: 700, color: '#475569' }}>
                  {node.sub}
                </div>
              </div>
            );
          })}

          {/* Bottom marker takeaway */}
          <div
            style={{
              position: 'absolute',
              bottom: 112,
              left: 150,
              right: 150,
              display: 'flex',
              justifyContent: 'center',
              opacity: noteP,
              transform: `translateY(${(1 - noteP) * 20}px)`,
            }}
          >
            <div
              style={{
                padding: '20px 44px',
                borderRadius: 16,
                background: '#FEF2F2',
                border: '4px dashed #DC2626',
                fontSize: 36,
                fontWeight: 900,
                color: '#B91C1C',
              }}
            >
              {cfg.bottomCallout}
            </div>
          </div>

          {/* Whiteboard marker tray at bottom */}
          <div
            style={{
              position: 'absolute',
              bottom: 0,
              left: '50%',
              marginLeft: -220,
              width: 440,
              height: 28,
              background: '#CBD5E1',
              borderRadius: '10px 10px 0 0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 32,
            }}
          >
            <div style={{ width: 92, height: 12, borderRadius: 6, background: '#1E293B' }} />
            <div style={{ width: 92, height: 12, borderRadius: 6, background: '#2563EB' }} />
            <div style={{ width: 92, height: 12, borderRadius: 6, background: '#DC2626' }} />
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
