import React from 'react';
import { interpolate, interpolateColors, spring, useCurrentFrame, useVideoConfig } from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 180,
};

type WordToken = {
  text: string;
  startFrame: number;
  endFrame: number;
  isKey?: boolean;
};

type StyleVariant =
  | 'brush-stroke'
  | 'word-pop-karaoke'
  | 'editorial-underline'
  | 'typewriter-stamp';

type QuadrantItem = {
  id: StyleVariant;
  badge: string;
  title: string;
  accent: string;
  activeRange: [number, number];
  words: WordToken[];
};

export const CONFIG = {
  bg: '#101218',
  panelBg: '#171A23',
  headerTitle: '无框动态字幕四式 · 词级开口同步高亮',
  quadrants: [
    {
      id: 'brush-stroke' as const,
      badge: '01 · BRUSH STROKE',
      title: '马克笔涂抹',
      accent: '#FFB800',
      activeRange: [6, 48] as [number, number],
      words: [
        { text: '好内容', startFrame: 6, endFrame: 14 },
        { text: '靠', startFrame: 14, endFrame: 18 },
        { text: '前三秒', startFrame: 18, endFrame: 32, isKey: true },
        { text: '留人', startFrame: 32, endFrame: 44 },
      ],
    },
    {
      id: 'word-pop-karaoke' as const,
      badge: '02 · WORD POP KARAOKE',
      title: '逐词弹簧弹跳',
      accent: '#38BDF8',
      activeRange: [30, 74] as [number, number],
      words: [
        { text: '每个词', startFrame: 30, endFrame: 40 },
        { text: '开口', startFrame: 40, endFrame: 50, isKey: true },
        { text: '即亮', startFrame: 50, endFrame: 62, isKey: true },
        { text: '不抢拍', startFrame: 62, endFrame: 72 },
      ],
    },
    {
      id: 'editorial-underline' as const,
      badge: '03 · EDITORIAL UNDERLINE',
      title: '编辑部下划线',
      accent: '#F59E0B',
      activeRange: [54, 98] as [number, number],
      words: [
        { text: '极简', startFrame: 54, endFrame: 62 },
        { text: '无框排印', startFrame: 62, endFrame: 80, isKey: true },
        { text: '更显', startFrame: 80, endFrame: 88 },
        { text: '高级', startFrame: 88, endFrame: 96 },
      ],
    },
    {
      id: 'typewriter-stamp' as const,
      badge: '04 · TYPEWRITER STAMP',
      title: '打字印章落定',
      accent: '#FB7185',
      activeRange: [78, 124] as [number, number],
      words: [
        { text: '节奏', startFrame: 78, endFrame: 86 },
        { text: '锁死', startFrame: 86, endFrame: 96 },
        { text: '零违和', startFrame: 96, endFrame: 114, isKey: true },
        { text: '输出', startFrame: 114, endFrame: 122 },
      ],
    },
  ] satisfies QuadrantItem[],

  muted: false as boolean,
  sfxVolume: 0 as number,
  sfxOverrides: {} as Record<string, string>,
} as const;

// 音效设计：克制留白（零主动音效，保留口播与情绪呼吸感）

const FONT_DISPLAY = '"HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const FONT_MONO = '"JetBrains Mono", "Consolas", monospace';
const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

const renderCaptionPreview = (
  item: QuadrantItem,
  frame: number,
  fps: number,
): React.ReactNode => {
  const { id, accent, words } = item;

  if (id === 'brush-stroke') {
    return (
      <div
        style={{
          fontFamily: FONT_DISPLAY,
          fontSize: 32,
          fontWeight: 900,
          lineHeight: 1.3,
          color: '#FFFFFF',
          textShadow: '0 3px 0 #000, 2px 0 0 #000, -2px 0 0 #000, 0 10px 22px rgba(0,0,0,0.85)',
          textAlign: 'center',
        }}
      >
        {words.map((w, idx) => {
          const appear = clamp01((frame - w.startFrame + 2) / 6);
          if (!w.isKey) {
            return (
              <span key={idx} style={{ opacity: appear }}>
                {w.text}
              </span>
            );
          }
          const smear = clamp01((frame - w.startFrame) / 11);
          const active = frame >= w.startFrame && frame <= w.endFrame;
          const pulse = active ? 1 + 0.05 * Math.sin((frame - w.startFrame) * 0.5) : 1;
          return (
            <span
              key={idx}
              style={{
                position: 'relative',
                display: 'inline-block',
                padding: '0 5px',
                margin: '0 3px',
                opacity: appear,
                transform: `scale(${pulse.toFixed(3)})`,
              }}
            >
              <span
                style={{
                  position: 'absolute',
                  left: 0,
                  bottom: 2,
                  width: `${(smear * 100).toFixed(1)}%`,
                  height: 12,
                  backgroundColor: accent,
                  borderRadius: 4,
                  transform: 'skewX(-12deg)',
                  opacity: 0.92,
                  zIndex: 0,
                }}
              />
              <span style={{ position: 'relative', zIndex: 1 }}>{w.text}</span>
            </span>
          );
        })}
      </div>
    );
  }

  if (id === 'word-pop-karaoke') {
    return (
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          alignItems: 'flex-end',
          gap: '0 12px',
          fontFamily: FONT_DISPLAY,
          fontSize: 31,
          fontWeight: 900,
        }}
      >
        {words.map((w, idx) => {
          const local = frame - w.startFrame;
          if (local < 0) {
            return (
              <span key={idx} style={{ display: 'inline-block', opacity: 0.14, color: '#94A3B8' }}>
                {w.text}
              </span>
            );
          }
          const pop = spring({
            frame: local,
            fps,
            config: { damping: 11, stiffness: 210, mass: 0.7 },
          });
          const rise = clamp01(local / 3);
          const fall = clamp01((frame - w.endFrame) / 3);
          const activeMix = frame < w.endFrame ? rise : 1 - fall;
          const scale = (0.76 + 0.24 * pop) * (1 + 0.22 * activeMix);
          const color = interpolateColors(activeMix, [0, 1], ['#FFFFFF', accent]);

          return (
            <span
              key={idx}
              style={{
                display: 'inline-block',
                transform: `scale(${scale.toFixed(3)})`,
                transformOrigin: 'center bottom',
                color,
                opacity: clamp01(pop * 1.2),
                textShadow: [
                  '0 3px 0 #000',
                  '2px 0 0 #000',
                  '-2px 0 0 #000',
                  activeMix > 0.02 ? `0 0 ${(16 * activeMix).toFixed(1)}px ${accent}` : '',
                ]
                  .filter(Boolean)
                  .join(', '),
              }}
            >
              {w.text}
            </span>
          );
        })}
      </div>
    );
  }

  if (id === 'editorial-underline') {
    return (
      <div
        style={{
          fontFamily: FONT_DISPLAY,
          fontSize: 32,
          fontWeight: 900,
          lineHeight: 1.32,
          color: '#FFFFFF',
          textShadow: '0 2.5px 0 #141110, 2px 0 0 #141110, -2px 0 0 #141110, 0 10px 22px rgba(0,0,0,0.8)',
          textAlign: 'center',
        }}
      >
        {words.map((w, idx) => {
          const appear = clamp01((frame - w.startFrame + 2) / 6);
          if (!w.isKey) {
            return (
              <span key={idx} style={{ opacity: appear }}>
                {w.text}
              </span>
            );
          }
          const local = frame - w.startFrame;
          const ulPct = clamp01(local / 10) * 100;
          const active = frame >= w.startFrame && frame <= w.endFrame;
          return (
            <span
              key={idx}
              style={{
                position: 'relative',
                display: 'inline-block',
                padding: '0 4px 5px',
                margin: '0 2px',
                opacity: appear,
                color: local >= 0 ? '#FFF8E8' : '#FFFFFF',
                transform: `translate3d(0, ${active ? -2 : 0}px, 0)`,
              }}
            >
              <span>{w.text}</span>
              <span
                style={{
                  position: 'absolute',
                  left: 0,
                  bottom: 0,
                  width: `${ulPct.toFixed(1)}%`,
                  height: 4.5,
                  borderRadius: 2,
                  backgroundColor: accent,
                }}
              />
              <span
                style={{
                  position: 'absolute',
                  left: 0,
                  bottom: -4,
                  width: `${ulPct.toFixed(1)}%`,
                  height: 2,
                  borderRadius: 1,
                  backgroundColor: accent,
                  opacity: 0.48 * appear,
                }}
              />
            </span>
          );
        })}
      </div>
    );
  }

  // typewriter-stamp
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        alignItems: 'baseline',
        fontFamily: `${FONT_MONO}, ${FONT_DISPLAY}`,
        fontSize: 30,
        fontWeight: 800,
        letterSpacing: 1.2,
      }}
    >
      {words.map((w, idx) => {
        const local = frame - w.startFrame;
        if (local < 0) {
          return (
            <span
              key={idx}
              style={{
                display: 'inline-block',
                opacity: 0.14,
                color: '#94A3B8',
                padding: w.isKey ? '2px 8px' : 0,
                margin: w.isKey ? '0 4px' : 0,
              }}
            >
              {w.text}
            </span>
          );
        }
        if (!w.isKey) {
          const strike = clamp01((local + 1) / 4);
          return (
            <span
              key={idx}
              style={{
                display: 'inline-block',
                opacity: strike,
                color: '#FFFFFF',
                transform: `translate3d(0, ${((1 - strike) * 5).toFixed(2)}px, 0)`,
                textShadow: '0 2.5px 0 #111, 2px 0 0 #111, -2px 0 0 #111, 0 8px 18px rgba(0,0,0,0.8)',
              }}
            >
              {w.text}
            </span>
          );
        }
        const stampPop = spring({
          frame: local,
          fps,
          config: { damping: 10, stiffness: 250, mass: 0.65 },
        });
        const scale = 1.24 - 0.24 * stampPop;
        return (
          <span
            key={idx}
            style={{
              display: 'inline-block',
              padding: '1px 9px 2px',
              margin: '0 5px',
              color: '#FFFFFF',
              backgroundColor: 'rgba(18, 16, 15, 0.7)',
              border: `2px solid ${accent}`,
              borderRadius: 4,
              transform: `rotate(-1.4deg) scale(${scale.toFixed(3)})`,
              opacity: clamp01(stampPop * 1.3),
              boxShadow: `2.5px 3.5px 0 ${accent}`,
            }}
          >
            {w.text}
          </span>
        );
      })}
    </div>
  );
};

export default function KineticCaptionStyles(props?: Partial<typeof CONFIG>) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const progressPct = interpolate(frame, [0, meta.durationInFrames], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // 4.2s ~ 6.0s 轮巡高光（每个面板 13 帧）
  const sweepIdx = frame >= 126 ? Math.min(3, Math.floor((frame - 126) / 13)) : -1;

  return (
    <div
      style={{
        position: 'relative',
        width: meta.width,
        height: meta.height,
        backgroundColor: CONFIG.bg,
        overflow: 'hidden',
        fontFamily: FONT_DISPLAY,
        padding: '22px 34px 24px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
      }}
    >
      {/* 顶部栏 + 时间进度指示 */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span
            style={{
              fontSize: 12,
              fontWeight: 800,
              letterSpacing: 1.6,
              color: '#FFB800',
              padding: '4px 10px',
              borderRadius: 4,
              border: '1px solid rgba(255, 184, 0, 0.4)',
              backgroundColor: 'rgba(255, 184, 0, 0.1)',
            }}
          >
            KINETIC CAPTIONS · 4 STYLES
          </span>
          <span style={{ fontSize: 18, fontWeight: 900, color: '#F8FAFC' }}>
            {CONFIG.headerTitle}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 120,
              height: 6,
              borderRadius: 999,
              backgroundColor: 'rgba(255,255,255,0.12)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${progressPct.toFixed(1)}%`,
                height: '100%',
                backgroundColor: '#FFB800',
              }}
            />
          </div>
          <span
            style={{
              fontSize: 12,
              fontWeight: 800,
              color: '#94A3B8',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {(frame / fps).toFixed(1)}s
          </span>
        </div>
      </div>

      {/* 2x2 无框字幕对比舞台 */}
      <div
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gridTemplateRows: '1fr 1fr',
          gap: 16,
        }}
      >
        {CONFIG.quadrants.map((item, idx) => {
          const isSpeaking = frame >= item.activeRange[0] && frame <= item.activeRange[1];
          const isSwept = sweepIdx === idx;
          const highlighted = isSpeaking || isSwept;

          return (
            <div
              key={item.id}
              style={{
                position: 'relative',
                backgroundColor: CONFIG.panelBg,
                borderRadius: 14,
                border: highlighted
                  ? `1.5px solid ${item.accent}`
                  : '1px solid rgba(255, 255, 255, 0.08)',
                boxShadow: highlighted
                  ? `0 12px 28px rgba(0, 0, 0, 0.4), inset 0 0 24px ${item.accent}18`
                  : '0 8px 20px rgba(0, 0, 0, 0.25)',
                padding: '16px 20px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                overflow: 'hidden',
              }}
            >
              {/* 面板角标 */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    letterSpacing: 1.4,
                    color: item.accent,
                  }}
                >
                  {item.badge}
                </span>
                <span
                  style={{
                    fontSize: 13,
                    fontWeight: 800,
                    color: highlighted ? '#F8FAFC' : '#94A3B8',
                  }}
                >
                  {item.title}
                </span>
              </div>

              {/* 字幕居中演示区（0 闭合字幕条） */}
              <div
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingTop: 6,
                }}
              >
                {renderCaptionPreview(item, frame, fps)}
              </div>

              {/* 底部极细开口进度条 */}
              <div
                style={{
                  height: 3,
                  borderRadius: 999,
                  backgroundColor: 'rgba(255,255,255,0.06)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: `${(
                      clamp01(
                        (frame - item.activeRange[0]) /
                          Math.max(1, item.activeRange[1] - item.activeRange[0]),
                      ) * 100
                    ).toFixed(1)}%`,
                    backgroundColor: item.accent,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
