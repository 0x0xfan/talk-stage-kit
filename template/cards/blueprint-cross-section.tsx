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

export const CONFIG = {
  title: '拆开这套跑通系统的外壳，底层是四层精密工程架构',
  specCode: 'DWG NO. TK-200 // SCALE 1:1',
  callouts: [
    { tag: 'LAYER 01', title: '前端入口触发器', desc: '过滤出精准付费意向', side: 'left', y: 230, anchor: [750, 355], knee: [620, 290] },
    { tag: 'LAYER 02', title: '核心校验中枢', desc: '0.8s 自动拦截异常风险', side: 'left', y: 640, anchor: [750, 625], knee: [620, 700] },
    { tag: 'LAYER 03', title: '标准化发货接口', desc: '全自动回传免人工盯盘', side: 'right', y: 230, anchor: [1170, 445], knee: [1300, 290] },
    { tag: 'LAYER 04', title: '复购唤醒账本', desc: '周期到期自动回捞留存', side: 'right', y: 640, anchor: [1170, 715], knee: [1300, 700] },
  ],
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.54,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  scan_laser: 'data:audio/mpeg;base64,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',
  mouse_click: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAFAAADxQBZWVlZWVlZWVlZWVlZWVlZWVlZg4ODg4ODg4ODg4ODg4ODg4ODg4OsrKysrKysrKysrKysrKysrKysrNbW1tbW1tbW1tbW1tbW1tbW1tbW//////////////////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAXZAAAAAAAAA8V84rRNAAAAAAD/+zDEAAAHWEs0FYMAARCPqpc0sABiEgfd348jwWkTUQnm5xsInw3NMddc9DEOBZNNoj3ZBCPZ5O2PD8ThYHyiwfEZ+XHA+90u/858Mcp4YAAC20AXkAAMCsL7KjcqTxCDRWRJSmhNFv30caM3uAhCBgleDshCtdx788TiYyW0l/pIuXf87f/NHNAZ34YDhnZ62CwuhRAxN3Fw2Az/+zLEBAAIpHlhuYmAERAJJNu6YAEFAAAAAAe+UaS32MLVWc5XbKDJpbxfF+UADyP7eUoAsYgOBUwXN8iackCHFH02zcniqT//m5cL5ic/KgQBgDqwAGZOuAAVMJgxCA8MOx+M40ENK5wOW0iM7C3MQAGAIfgoWEo0JRc1mDzAsNRyRGZn7VVKL4itxQYFd/NAqkI7n/lVAARtNxNO//syxAMABfQfLVWRACFJB+PDPZAAC5nhnEHLQGmG8cJzXEHn7kEuqsU++umettr4otFTOW9s1aj2abf9XjB8Fu0j0YHgLkSMAcB5givDAMAPNGYxAx6EfzZ4RTcvIxggiDBKAmMcwMkwVgLZHYPENmDorp3/sknrE4FsSEwoAx2yNUz5coZf9iGo/8Tpar/8SAAgFUEpfmYSqAIIYf/7MsQGAgeYKR7dsYAAxwRiXMwkkKJGRiRgC4ebJGyNZqyqID40EqMdCmlrtYLHkFPiV232zv9ehVakWsamd++hFLd67aSMwFqcZ+IZUBdSBz4AjgZS1n1GEbDcAfZgr2kMRfE3yp234lO2sktQdKhsse4lpa7+mhLnA0yhgcBAwQMEzJgVYZioqKiop4sLNpFhYWNAIFhYSA+ZcLf/+zDEEoPFXBqcoARgIAAANIAAAAQWb/4sLC1MQU1FMy4xMDEgKGJldGEgMylVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  scan_laser: 0.52,
  mouse_click: 0.084,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'scan_laser', frame: 16, vol: 0.44 }, // 工程蓝图等距机械剖面线框绘出
  { name: 'mouse_click', frame: 82, vol: 0.5 }, // 四条引线精密参数标注全面定格
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.54, overrides }) => {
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

export default function BlueprintCrossSection(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const drawP = interpolate(frame, [16, 58], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  return (
    <AbsoluteFill style={{ background: '#072442', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 48%, #0E3F73 0%, #072240 100%)',
          fontFamily: cfg.fontFamily,
          border: '18px solid #05182E',
          boxSizing: 'border-box',
        }}
      >
        {/* Blueprint Engineering Grid */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage:
              'linear-gradient(rgba(186, 230, 253, 0.14) 1px, transparent 1px), linear-gradient(90deg, rgba(186, 230, 253, 0.14) 1px, transparent 1px), linear-gradient(rgba(186, 230, 253, 0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(186, 230, 253, 0.06) 1px, transparent 1px)',
            backgroundSize: '120px 120px, 120px 120px, 24px 24px, 24px 24px',
          }}
        />

        {/* Inner Technical Frame */}
        <div
          style={{
            position: 'absolute',
            inset: 34,
            border: '2px solid rgba(186, 230, 253, 0.4)',
            pointerEvents: 'none',
          }}
        />

        <div
          style={{
            position: 'absolute',
            top: 66,
            left: 110,
            right: 110,
            textAlign: 'center',
            fontSize: 44,
            fontWeight: 900,
            color: '#F0F9FF',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 14}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Isometric Cross-Section Stack & Leader Lines SVG */}
        <svg
          width="1920"
          height="1080"
          viewBox="0 0 1920 1080"
          style={{ position: 'absolute', inset: 0 }}
        >
          {/* Central 3 isometric plates */}
          {[0, 1, 2, 3].map((li) => {
            const cy = 355 + li * 120;
            const isCore = li === 1 || li === 2;
            const d = `M 960 ${cy - 76} L 1185 ${cy} L 960 ${cy + 76} L 735 ${cy} Z`;
            return (
              <g key={li}>
                <path
                  d={d}
                  fill={isCore ? 'rgba(56, 189, 248, 0.18)' : 'rgba(224, 242, 254, 0.08)'}
                  stroke={isCore ? '#7DD3FC' : '#E0F2FE'}
                  strokeWidth="4"
                  strokeDasharray={1000}
                  strokeDashoffset={(1 - drawP) * 1000}
                />
                {/* Vertical cross-section ticks */}
                <path
                  d={`M 735 ${cy} L 735 ${cy + 26} L 960 ${cy + 102} L 1185 ${cy + 26} L 1185 ${cy}`}
                  fill="none"
                  stroke="rgba(186, 230, 253, 0.65)"
                  strokeWidth="3"
                  strokeDasharray={1000}
                  strokeDashoffset={(1 - drawP) * 1000}
                />
              </g>
            );
          })}

          {/* Vertical center axis dashed */}
          <line
            x1="960"
            y1="230"
            x2="960"
            y2="870"
            stroke="#FACC15"
            strokeWidth="2.5"
            strokeDasharray="10 8"
            opacity={drawP * 0.85}
          />

          {/* Leader callout polylines */}
          {cfg.callouts.map((c, idx) => {
            const lp = interpolate(frame, [54 + idx * 9, 76 + idx * 9], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.out(Easing.cubic),
            });
            const endX = c.side === 'left' ? 500 : 1420;
            return (
              <g key={idx}>
                <polyline
                  points={`${c.anchor[0]},${c.anchor[1]} ${c.knee[0]},${c.knee[1]} ${endX},${c.knee[1]}`}
                  fill="none"
                  stroke="#FACC15"
                  strokeWidth="3.5"
                  strokeDasharray={500}
                  strokeDashoffset={(1 - lp) * 500}
                />
                <circle cx={c.anchor[0]} cy={c.anchor[1]} r="8" fill="#FACC15" opacity={lp} />
              </g>
            );
          })}
        </svg>

        {/* 4 Callout Spec Boxes */}
        {cfg.callouts.map((c, idx) => {
          const p = spring({
            frame: Math.max(0, frame - (62 + idx * 9)),
            fps,
            config: { damping: 16, stiffness: 170 },
          });
          return (
            <div
              key={idx}
              style={{
                position: 'absolute',
                left: c.side === 'left' ? 92 : undefined,
                right: c.side === 'right' ? 92 : undefined,
                top: c.y,
                width: 400,
                padding: '22px 26px',
                background: 'rgba(6, 31, 58, 0.92)',
                border: '2px solid #7DD3FC',
                boxShadow: '0 14px 32px rgba(0,0,0,0.35)',
                boxSizing: 'border-box',
                opacity: p,
                transform: `translateY(${(1 - p) * 14}px)`,
              }}
            >
              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 18,
                  fontWeight: 900,
                  color: '#FACC15',
                  letterSpacing: '0.1em',
                  marginBottom: 8,
                }}
              >
                {c.tag}
              </div>
              <div style={{ fontSize: 32, fontWeight: 900, color: '#FFFFFF', marginBottom: 8 }}>
                {c.title}
              </div>
              <div style={{ fontSize: 23, fontWeight: 600, color: '#BAE6FD', lineHeight: 1.45 }}>
                {c.desc}
              </div>
            </div>
          );
        })}

        {/* Bottom-Right Blueprint Stamp Block */}
        <div
          style={{
            position: 'absolute',
            right: 60,
            bottom: 54,
            padding: '12px 26px',
            border: '2px solid rgba(186, 230, 253, 0.55)',
            background: 'rgba(5, 24, 46, 0.85)',
            fontFamily: cfg.monoFontFamily,
            fontSize: 20,
            fontWeight: 800,
            color: '#BAE6FD',
            letterSpacing: '0.08em',
          }}
        >
          {cfg.specCode}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
