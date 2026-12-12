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
};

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
    </AbsoluteFill>
  );
}
