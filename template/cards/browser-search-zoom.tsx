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
  durationInFrames: 135,
};

export type SearchResultRow = {
  title: string;
  source: string;
  price: string;
  volume: string;
  target?: boolean;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_RESULTS: SearchResultRow[] = [
  {
    title: '普通零售分销渠道 · 个人小额拿货价',
    source: 'retail-channel.example.com',
    price: '¥52.00',
    volume: '无售后保障',
  },
  {
    title: '官方授权 API 批量直充通道（秒级回调）',
    source: 'api-supply.example.com/v2',
    price: '¥14.20',
    volume: '月稳发 8.4 万单',
    target: true,
  },
  {
    title: '二级代理转包套餐 · 需人工手动核销',
    source: 'agent-pool.example.com',
    price: '¥36.50',
    volume: '延迟 15 分钟',
  },
  {
    title: '传统线下实体卡采购 · 起订 500 张',
    source: 'offline-card.example.com',
    price: '¥41.00',
    volume: '压资金 2 万+',
  },
];

export const CONFIG = {
  urlText: 'price-hub.example.com/search',
  queryText: '数字权益 API 批采直充底价',
  results: DEFAULT_RESULTS,
  calloutBadge: '锁定真底价 · 便宜 73%',
  background: '#0C1220',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function BrowserSearchZoom(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const results = (cfg.results.length >= 3 ? cfg.results : DEFAULT_RESULTS).slice(0, 4);

  const winPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 17, stiffness: 155 },
  });

  // Typing query f8..30
  const typedLen = Math.floor(
    interpolate(frame, [8, 30], [0, cfg.queryText.length], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }),
  );
  const shownQuery = cfg.queryText.slice(0, typedLen);

  // Results appear after enter at f32
  // Camera zoom into row 2 (index 1) from f58..88
  const zoomP = interpolate(frame, [58, 90], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const camScale = 1 + zoomP * 0.2;
  const camTy = zoomP * -26;

  const badgePop = spring({
    frame: Math.max(0, frame - 78),
    fps,
    config: { damping: 13, stiffness: 190 },
  });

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
            'radial-gradient(ellipse 85% 75% at 50% 40%, #16223A 0%, #0C1220 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        {/* Browser window container with smooth zoom */}
        <div
          style={{
            position: 'absolute',
            left: 160,
            top: 86,
            width: 1600,
            height: 910,
            borderRadius: 26,
            background: '#F8FAFC',
            border: '2px solid rgba(148,163,184,0.35)',
            boxShadow: '0 36px 90px rgba(0,0,0,0.6)',
            overflow: 'hidden',
            opacity: winPop,
            transform: `scale(${(0.92 + 0.08 * winPop) * camScale}) translateY(${camTy}px)`,
            transformOrigin: 'center 42%',
          }}
        >
          {/* Browser chrome bar */}
          <div
            style={{
              height: 76,
              background: '#E2E8F0',
              borderBottom: '1.5px solid #CBD5E1',
              padding: '0 28px',
              display: 'flex',
              alignItems: 'center',
              gap: 20,
            }}
          >
            <div style={{ display: 'flex', gap: 10 }}>
              <span style={{ width: 16, height: 16, borderRadius: '50%', background: '#EF4444' }} />
              <span style={{ width: 16, height: 16, borderRadius: '50%', background: '#F59E0B' }} />
              <span style={{ width: 16, height: 16, borderRadius: '50%', background: '#10B981' }} />
            </div>
            <div
              style={{
                flex: 1,
                height: 46,
                borderRadius: 12,
                background: '#FFFFFF',
                border: '1px solid #CBD5E1',
                padding: '0 20px',
                display: 'flex',
                alignItems: 'center',
                fontFamily: cfg.monoFontFamily,
                fontSize: 21,
                fontWeight: 700,
                color: '#475569',
              }}
            >
              {cfg.urlText}
            </div>
          </div>

          {/* Search bar inside page */}
          <div
            style={{
              padding: '32px 60px 24px',
              borderBottom: '1.5px solid #E2E8F0',
              background: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              gap: 18,
            }}
          >
            <div
              style={{
                flex: 1,
                height: 70,
                borderRadius: 16,
                border: '2.5px solid #2563EB',
                background: '#F8FAFC',
                padding: '0 26px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: 29,
                fontWeight: 800,
                color: '#0F172A',
              }}
            >
              <span>
                {shownQuery}
                {frame < 34 && (
                  <span
                    style={{
                      display: 'inline-block',
                      width: 3,
                      height: 30,
                      background: '#2563EB',
                      marginLeft: 4,
                      verticalAlign: 'middle',
                      opacity: Math.floor(frame / 8) % 2 === 0 ? 1 : 0,
                    }}
                  />
                )}
              </span>
              <span style={{ fontSize: 22, color: '#64748B', fontWeight: 700 }}>
                ↵ 搜索
              </span>
            </div>

            <div
              style={{
                height: 70,
                padding: '0 34px',
                borderRadius: 16,
                background: frame >= 30 && frame <= 36 ? '#1D4ED8' : '#2563EB',
                color: '#FFFFFF',
                fontSize: 26,
                fontWeight: 900,
                display: 'flex',
                alignItems: 'center',
              }}
            >
              立即查询
            </div>
          </div>

          {/* Results list */}
          <div
            style={{
              padding: '28px 60px',
              display: 'flex',
              flexDirection: 'column',
              gap: 18,
            }}
          >
            {results.map((row, idx) => {
              const rp = spring({
                frame: Math.max(0, frame - (32 + idx * 5)),
                fps,
                config: { damping: 16, stiffness: 175 },
              });
              const isTgt = Boolean(row.target);
              const dim = isTgt ? 1 : 1 - zoomP * 0.42;

              return (
                <div
                  key={`sr-${idx}`}
                  style={{
                    height: 132,
                    borderRadius: 18,
                    background: isTgt && zoomP > 0.2
                      ? 'linear-gradient(90deg, rgba(254,243,199,0.75) 0%, #FFFFFF 100%)'
                      : '#FFFFFF',
                    border: isTgt
                      ? `3px solid rgba(217, 72, 30, ${0.25 + zoomP * 0.75})`
                      : '1.5px solid #E2E8F0',
                    boxShadow: isTgt
                      ? `0 14px 36px rgba(217, 72, 30, ${0.08 + zoomP * 0.16})`
                      : '0 4px 12px rgba(15,23,42,0.03)',
                    padding: '0 32px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    opacity: rp * dim,
                    transform: `translateY(${(1 - rp) * 18}px)`,
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontFamily: cfg.monoFontFamily,
                        fontSize: 18,
                        fontWeight: 700,
                        color: isTgt ? '#D9481E' : '#64748B',
                      }}
                    >
                      {row.source}
                    </div>
                    <div
                      style={{
                        fontSize: 28,
                        fontWeight: 900,
                        color: '#0F172A',
                        marginTop: 6,
                      }}
                    >
                      {row.title}
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div
                      style={{
                        fontFamily: cfg.monoFontFamily,
                        fontSize: isTgt ? 46 : 36,
                        fontWeight: 900,
                        color: isTgt ? '#D9481E' : '#334155',
                        lineHeight: 1,
                      }}
                    >
                      {row.price}
                    </div>
                    <div
                      style={{
                        fontSize: 19,
                        fontWeight: 700,
                        color: isTgt ? '#059669' : '#94A3B8',
                        marginTop: 6,
                      }}
                    >
                      {row.volume}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Floating callout pill after zoom */}
        <div
          style={{
            position: 'absolute',
            right: 120,
            bottom: 84,
            padding: '16px 32px',
            borderRadius: 999,
            background: '#D9481E',
            color: '#FFFFFF',
            fontSize: 28,
            fontWeight: 900,
            boxShadow: '0 14px 36px rgba(217,72,30,0.45)',
            opacity: badgePop,
            transform: `scale(${badgePop})`,
          }}
        >
          {cfg.calloutBadge}
        </div>
      </div>
    </AbsoluteFill>
  );
}
