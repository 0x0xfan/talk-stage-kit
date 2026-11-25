import React from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 144,
};

export type BeatIconKind = 'search-doc' | 'data-board' | 'auto-report';
export type BeatTone = 'blue' | 'teal' | 'red';

export type CollageBeatItem = {
  iconKind: BeatIconKind;
  spokenKeyword: string;
  subKeyword: string;
  tone: BeatTone;
  atFrame: number;
};

export const CONFIG = {
  beats: [
    {
      iconKind: 'search-doc' as BeatIconKind,
      spokenKeyword: '文档检索',
      subKeyword: '毫秒级全文索引定位',
      tone: 'blue' as BeatTone,
      atFrame: 0,
    },
    {
      iconKind: 'data-board' as BeatIconKind,
      spokenKeyword: '数据看板',
      subKeyword: '多维指标实时聚合',
      tone: 'teal' as BeatTone,
      atFrame: 48,
    },
    {
      iconKind: 'auto-report' as BeatIconKind,
      spokenKeyword: '自动报表',
      subKeyword: '定时生成一键归档',
      tone: 'red' as BeatTone,
      atFrame: 96,
    },
  ] as CollageBeatItem[],
  showBeatDots: true,
  cardSize: 176,
  palette: {
    bgTop: '#F7F9FC',
    bgBottom: '#E3EAF3',
    ink: '#18181B',
    tail: '#475569',
    blue: '#2563EB',
    teal: '#0F766E',
    red: '#D9481E',
  },
  fontFamily:
    '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei UI", sans-serif',
};

export type VisualCollageBeatProps = Partial<typeof CONFIG>;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

function renderHeroIcon(kind: BeatIconKind): React.ReactNode {
  switch (kind) {
    case 'search-doc':
      return (
        <svg width={104} height={104} viewBox="0 0 120 120" fill="none">
          <rect x={10} y={10} width={100} height={100} rx={26} fill="#2563EB" />
          <rect x={30} y={24} width={44} height={58} rx={7} fill="#FFFFFF" />
          <path
            d="M40 40 H64 M40 52 H60 M40 64 H52"
            stroke="#93C5FD"
            strokeWidth={5.5}
            strokeLinecap="round"
          />
          <circle cx={74} cy={72} r={16} fill="#FACC15" stroke="#1E3A8A" strokeWidth={5} />
          <path d="M85 83 L96 94" stroke="#1E3A8A" strokeWidth={7} strokeLinecap="round" />
        </svg>
      );
    case 'data-board':
      return (
        <svg width={104} height={104} viewBox="0 0 120 120" fill="none">
          <rect x={10} y={10} width={100} height={100} rx={26} fill="#0F766E" />
          <rect x={28} y={64} width={14} height={26} rx={4} fill="#99F6E4" />
          <rect x={52} y={48} width={14} height={42} rx={4} fill="#FFFFFF" />
          <rect x={76} y={34} width={14} height={56} rx={4} fill="#FACC15" />
          <path
            d="M32 48 L56 34 L82 24"
            stroke="#FFFFFF"
            strokeWidth={5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'auto-report':
    default:
      return (
        <svg width={104} height={104} viewBox="0 0 120 120" fill="none">
          <rect x={10} y={10} width={100} height={100} rx={26} fill="#D9481E" />
          <rect x={28} y={24} width={64} height={72} rx={10} fill="#FFFFFF" />
          <path
            d="M42 46 L52 56 L74 36"
            stroke="#15803D"
            strokeWidth={7.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M42 70 H78 M42 82 H66"
            stroke="#CBD5E1"
            strokeWidth={6}
            strokeLinecap="round"
          />
        </svg>
      );
  }
}

export default function VisualCollageBeat(props?: VisualCollageBeatProps) {
  const cfg = {
    ...CONFIG,
    ...props,
    beats: props?.beats ?? CONFIG.beats,
    palette: { ...CONFIG.palette, ...(props?.palette ?? {}) },
  };

  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  let activeIdx = 0;
  for (let i = 0; i < cfg.beats.length; i += 1) {
    if (frame >= cfg.beats[i].atFrame) activeIdx = i;
  }
  const activeBeat = cfg.beats[activeIdx] || cfg.beats[0];

  const beatPop = spring({
    frame: Math.max(0, frame - activeBeat.atFrame),
    fps,
    config: { damping: 14, stiffness: 210, mass: 0.78 },
  });

  const toneColor = (t: BeatTone): string => {
    if (t === 'red') return cfg.palette.red;
    if (t === 'teal') return cfg.palette.teal;
    return cfg.palette.blue;
  };
  const col = toneColor(activeBeat.tone);

  return (
    <div
      style={{
        position: 'relative',
        width: 960,
        height: 540,
        overflow: 'hidden',
        background: `linear-gradient(160deg, ${cfg.palette.bgTop} 0%, ${cfg.palette.bgBottom} 100%)`,
        fontFamily: cfg.fontFamily,
      }}
    >
      {/* 浅十字网底 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'radial-gradient(rgba(15, 23, 42, 0.055) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
          pointerEvents: 'none',
        }}
      />

      {/* 顶部节拍指示点 */}
      {cfg.showBeatDots ? (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 44,
            transform: 'translateX(-50%)',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
          }}
        >
          {cfg.beats.map((b, idx) => {
            const isCurrent = idx === activeIdx;
            const c = toneColor(b.tone);
            return (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '4px 12px',
                  borderRadius: 999,
                  backgroundColor: isCurrent ? '#FFFFFF' : 'rgba(255,255,255,0.45)',
                  border: `1.5px solid ${isCurrent ? c : 'rgba(148,163,184,0.35)'}`,
                  boxShadow: isCurrent ? '0 6px 14px rgba(15,23,42,0.08)' : 'none',
                }}
              >
                <span
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: '50%',
                    backgroundColor: isCurrent ? c : '#94A3B8',
                  }}
                />
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 900,
                    color: isCurrent ? c : '#64748B',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {String(idx + 1).padStart(2, '0')}
                </span>
              </div>
            );
          })}
        </div>
      ) : null}

      {/* 正中唯一大主角 */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 112,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          opacity: clamp01(0.45 + 0.55 * beatPop),
          transform: `scale(${(0.86 + 0.14 * beatPop).toFixed(4)}) translate3d(0, ${((1 - beatPop) * 16).toFixed(1)}px, 0)`,
        }}
      >
        <div
          style={{
            width: cfg.cardSize,
            height: cfg.cardSize,
            borderRadius: 30,
            backgroundColor: '#FFFFFF',
            border: `2.5px solid ${col}22`,
            boxShadow: '0 20px 48px rgba(15, 23, 42, 0.14)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {renderHeroIcon(activeBeat.iconKind)}
        </div>

        <div
          style={{
            marginTop: 28,
            fontSize: 44,
            fontWeight: 900,
            color: col,
            textAlign: 'center',
            lineHeight: 1.12,
            letterSpacing: '-0.5px',
            whiteSpace: 'nowrap',
          }}
        >
          {activeBeat.spokenKeyword}
        </div>

        {activeBeat.subKeyword ? (
          <div
            style={{
              marginTop: 10,
              fontSize: 20,
              fontWeight: 700,
              color: cfg.palette.tail,
              textAlign: 'center',
              lineHeight: 1.25,
              whiteSpace: 'nowrap',
            }}
          >
            {activeBeat.subKeyword}
          </div>
        ) : null}
      </div>
    </div>
  );
}
