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

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

type GraphNode = { x: number; y: number; ring: 0 | 1 | 2 | 3; parent: number };

const NODES: GraphNode[] = (() => {
  const cx = 960;
  const cy = 535;
  const list: GraphNode[] = [{ x: cx, y: cy, ring: 0, parent: -1 }];
  const r1 = 185;
  const r2 = 345;
  const r3 = 465;

  for (let i = 0; i < 3; i++) {
    const a1 = -Math.PI / 2 + i * ((2 * Math.PI) / 3);
    const p1Idx = list.length;
    list.push({ x: cx + Math.cos(a1) * r1, y: cy + Math.sin(a1) * r1 * 0.78, ring: 1, parent: 0 });
    for (let j = -1; j <= 1; j++) {
      const a2 = a1 + j * 0.42;
      const p2Idx = list.length;
      list.push({ x: cx + Math.cos(a2) * r2, y: cy + Math.sin(a2) * r2 * 0.72, ring: 2, parent: p1Idx });
      for (let k = -1; k <= 1; k += 2) {
        const a3 = a2 + k * 0.16;
        list.push({ x: cx + Math.cos(a3) * r3 * 1.15, y: cy + Math.sin(a3) * r3 * 0.68, ring: 3, parent: p2Idx });
      }
    }
  }
  return list;
})();

export const CONFIG = {
  title: '一次极致的售后体验，到底能裂变出多大的自然口碑网？',
  formulaTag: '自然裂变级数：1 → 3 → 9 → 27',
  bottomBar: '新增 30 位精准客户 · 广告投放费用 ¥0 · 转介绍成交率 68%',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.58,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  radar_ping: 'data:audio/mpeg;base64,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',
  msg_bubble: 'data:audio/mpeg;base64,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',
  reveal_chime: 'data:audio/mpeg;base64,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',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  radar_ping: 0.46,
  msg_bubble: 0.22,
  reveal_chime: 0.52,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'radar_ping', frame: 12, vol: 0.46, rate: 0.94 }, // 中心种子用户节点首亮
  { name: 'msg_bubble', frame: 50, vol: 0.48, rate: 1.04 }, // 第 2 圈 9 人级联口碑扩散
  { name: 'reveal_chime', frame: 90, vol: 0.58 }, // 累计裂变客户总数亮起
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

export default function ViralWordOfMouth(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const bottomP = spring({
    frame: Math.max(0, frame - 90),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  const ringTime: Record<number, number> = { 0: 10, 1: 24, 2: 48, 3: 70 };

  const activeCount = NODES.filter((n) => frame >= ringTime[n.ring] + 4).length;

  return (
    <AbsoluteFill style={{ background: '#090D16', overflow: 'hidden' }}>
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
          background: 'radial-gradient(circle at 50% 50%, #1C2541 0%, #070B14 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 52,
            left: 110,
            right: 110,
            textAlign: 'center',
            fontSize: 45,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Left & Right HUD Counters */}
        <div
          style={{
            position: 'absolute',
            left: 100,
            top: 158,
            padding: '16px 28px',
            borderRadius: 16,
            background: 'rgba(15, 23, 42, 0.88)',
            border: '2px solid rgba(251, 191, 36, 0.5)',
            opacity: hdrP,
          }}
        >
          <div style={{ fontSize: 20, fontWeight: 800, color: '#94A3B8', marginBottom: 4 }}>
            口碑触达累计人数
          </div>
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 48,
              fontWeight: 900,
              color: '#FBBF24',
            }}
          >
            {activeCount} <span style={{ fontSize: 24, color: '#E2E8F0' }}>位精准客户</span>
          </div>
        </div>

        <div
          style={{
            position: 'absolute',
            right: 100,
            top: 158,
            padding: '16px 28px',
            borderRadius: 16,
            background: 'rgba(16, 185, 129, 0.14)',
            border: '2px solid rgba(52, 211, 153, 0.5)',
            fontFamily: cfg.monoFontFamily,
            fontSize: 24,
            fontWeight: 900,
            color: '#6EE7B7',
            opacity: hdrP,
          }}
        >
          {cfg.formulaTag}
        </div>

        {/* Network Graph SVG */}
        <svg
          width="1920"
          height="1080"
          viewBox="0 0 1920 1080"
          style={{ position: 'absolute', inset: 0 }}
        >
          {/* Ambient guide rings */}
          {[175, 315, 440].map((r, ri) => (
            <ellipse
              key={ri}
              cx={960}
              cy={535}
              rx={r * 1.18}
              ry={r * 0.72}
              fill="none"
              stroke="rgba(148, 163, 184, 0.12)"
              strokeWidth={2}
              strokeDasharray="8 8"
            />
          ))}

          {/* Edges */}
          {NODES.map((node, idx) => {
            if (node.parent === -1) return null;
            const par = NODES[node.parent];
            const start = ringTime[node.ring] - 6;
            const ep = interpolate(frame, [start, start + 14], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.out(Easing.cubic),
            });
            const strokeColor =
              node.ring === 1 ? '#FBBF24' : node.ring === 2 ? '#38BDF8' : '#34D399';
            const len = Math.hypot(node.x - par.x, node.y - par.y);
            return (
              <line
                key={`e-${idx}`}
                x1={par.x}
                y1={par.y}
                x2={node.x}
                y2={node.y}
                stroke={strokeColor}
                strokeWidth={node.ring === 1 ? 5 : node.ring === 2 ? 3.5 : 2.5}
                strokeOpacity={0.78}
                strokeDasharray={len}
                strokeDashoffset={(1 - ep) * len}
              />
            );
          })}

          {/* Nodes */}
          {NODES.map((node, idx) => {
            const p = spring({
              frame: Math.max(0, frame - ringTime[node.ring]),
              fps,
              config: { damping: 14, stiffness: 190 },
            });
            const r = node.ring === 0 ? 44 : node.ring === 1 ? 30 : node.ring === 2 ? 22 : 16;
            const fill =
              node.ring === 0
                ? '#F59E0B'
                : node.ring === 1
                  ? '#FBBF24'
                  : node.ring === 2
                    ? '#38BDF8'
                    : '#10B981';

            return (
              <g
                key={`n-${idx}`}
                transform={`translate(${node.x}, ${node.y}) scale(${p})`}
                opacity={p}
              >
                {node.ring <= 1 && (
                  <circle r={r + 12} fill={`${fill}28`} />
                )}
                <circle r={r} fill={fill} stroke="#F8FAFC" strokeWidth={node.ring === 0 ? 4 : 2} />
                {/* Inner human silhouette */}
                <circle cx={0} cy={-r * 0.22} r={r * 0.28} fill="#0F172A" />
                <path
                  d={`M ${-r * 0.48} ${r * 0.54} C ${-r * 0.48} ${r * 0.1}, ${r * 0.48} ${r * 0.1}, ${r * 0.48} ${r * 0.54} Z`}
                  fill="#0F172A"
                />
                {node.ring === 0 && (
                  <text
                    y={72}
                    textAnchor="middle"
                    fill="#FDE047"
                    fontSize="24"
                    fontWeight="900"
                  >
                    1 名种子老客
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {/* Bottom Viral Summary */}
        <div
          style={{
            position: 'absolute',
            left: 240,
            right: 240,
            bottom: 52,
            padding: '20px 42px',
            borderRadius: 18,
            background: 'rgba(16, 185, 129, 0.18)',
            border: '2px solid #34D399',
            textAlign: 'center',
            fontSize: 30,
            fontWeight: 900,
            color: '#ECFDF5',
            opacity: bottomP,
            transform: `translateY(${(1 - bottomP) * 18}px)`,
          }}
        >
          {cfg.bottomBar}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
