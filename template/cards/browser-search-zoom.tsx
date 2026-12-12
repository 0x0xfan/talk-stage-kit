import React, { useMemo } from 'react';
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

  muted: false,
  sfxVolume: 0.68,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
type _SfxSpec = {
  dur: number; f0: number; f1: number; wave: string; toneVol: number; toneDecay: number;
  f2?: number; f2End?: number; f2Vol?: number; f2Delay?: number; f2Decay?: number;
  f3?: number; f3Vol?: number; f3Delay?: number; f3Decay?: number;
  noiseF0?: number; noiseF1?: number; noiseQ?: number; noiseVol?: number; noiseDecay?: number;
  pulseHz?: number; gain?: number;
};

const CARD_SFX_PRESETS: Record<string, _SfxSpec> = {
  key_mech: {"dur":0.048,"f0":620,"f1":190,"wave":"triangle","toneVol":0.34,"toneDecay":58,"noiseF0":2800,"noiseF1":1400,"noiseQ":1.5,"noiseVol":0.48,"noiseDecay":72,"gain":0.72},
  key_enter: {"dur":0.088,"f0":380,"f1":110,"wave":"triangle","toneVol":0.48,"toneDecay":34,"f2":960,"f2Vol":0.18,"f2Delay":0.014,"f2Decay":55,"noiseF0":2100,"noiseF1":800,"noiseQ":1.3,"noiseVol":0.38,"noiseDecay":44,"gain":0.78},
  shutter_snap: {"dur":0.11,"f0":920,"f1":280,"wave":"triangle","toneVol":0.32,"toneDecay":45,"f2":1250,"f2End":420,"f2Vol":0.28,"f2Delay":0.042,"f2Decay":52,"noiseF0":2800,"noiseF1":950,"noiseQ":1.4,"noiseVol":0.48,"noiseDecay":48,"gain":0.76},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'key_mech', frame: 12, vol: 0.36, rate: 0.95 }, // 地址栏关键词键入 #1
  { name: 'key_mech', frame: 16, vol: 0.36, rate: 1.02 }, // 地址栏关键词键入 #2
  { name: 'key_mech', frame: 20, vol: 0.36, rate: 0.98 }, // 地址栏关键词键入 #3
  { name: 'key_mech', frame: 24, vol: 0.36, rate: 1.05 }, // 地址栏关键词键入 #4
  { name: 'key_mech', frame: 28, vol: 0.36, rate: 1.01 }, // 地址栏关键词键入 #5
  { name: 'key_enter', frame: 32, vol: 0.56 }, // 按下回车刷新搜索结果列表
  { name: 'shutter_snap', frame: 58, vol: 0.54 }, // 镜头 1.9x 推近聚焦高毛利行
  { name: 'check_ok', frame: 78, vol: 0.64 }, // 高毛利目标行高亮锁定
];

const _CARD_SFX_URI_CACHE: Record<string, string> = {};

function _buildCardSfxUri(name: string): string {
  if (_CARD_SFX_URI_CACHE[name]) return _CARD_SFX_URI_CACHE[name];
  const spec = CARD_SFX_PRESETS[name];
  if (!spec) return '';
  const sr = 22050;
  const n = Math.max(1, Math.floor(sr * spec.dur));
  const pcm = new Float32Array(n);
  let seed = 1337, x1 = 0, x2 = 0, y1 = 0, y2 = 0, p1 = 0, p2 = 0, p3 = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr, prog = t / spec.dur;
    const attack = Math.min(1, t / 0.003), tail = Math.min(1, (spec.dur - t) / 0.008);
    const gate = spec.pulseHz ? 0.45 + 0.55 * Math.max(0, Math.sin(2 * Math.PI * spec.pulseHz * t)) : 1;
    let s = 0;
    if (spec.f0 > 0 && spec.toneVol > 0) {
      const freq = spec.f1 && spec.f1 !== spec.f0 ? spec.f0 * Math.pow(spec.f1 / spec.f0, Math.min(1, prog * 1.35)) : spec.f0;
      p1 += (2 * Math.PI * freq) / sr;
      const osc = spec.wave === 'triangle' ? (2 / Math.PI) * Math.asin(Math.sin(p1)) : spec.wave === 'sawtooth' ? ((p1 / Math.PI) % 2) - 1 : Math.sin(p1);
      s += osc * spec.toneVol * Math.exp(-t * (spec.toneDecay || 18)) * gate;
    }
    if (spec.f2 && t >= (spec.f2Delay ?? 0)) {
      const dt2 = t - (spec.f2Delay ?? 0);
      const f2Now = spec.f2End ? spec.f2 * Math.pow(spec.f2End / spec.f2, dt2 / Math.max(0.01, spec.dur - (spec.f2Delay ?? 0))) : spec.f2;
      p2 += (2 * Math.PI * f2Now) / sr;
      s += Math.sin(p2) * (spec.f2Vol ?? 0.2) * Math.exp(-dt2 * (spec.f2Decay ?? 16));
    }
    if (spec.f3 && t >= (spec.f3Delay ?? 0)) {
      const dt3 = t - (spec.f3Delay ?? 0);
      p3 += (2 * Math.PI * spec.f3) / sr;
      s += Math.sin(p3) * (spec.f3Vol ?? 0.12) * Math.exp(-dt3 * (spec.f3Decay ?? 20));
    }
    if (spec.noiseVol && spec.noiseVol > 0 && spec.noiseF0 && spec.noiseF1) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const white = (seed / 4294967296) * 2 - 1;
      const nf = spec.noiseF0 * Math.pow(spec.noiseF1 / spec.noiseF0, prog);
      const w0 = (2 * Math.PI * Math.min(nf, sr * 0.42)) / sr;
      const alpha = Math.sin(w0) / (2 * (spec.noiseQ ?? 1.4));
      const yn = (alpha * white - alpha * x2 + 2 * Math.cos(w0) * y1 - (1 - alpha) * y2) / (1 + alpha);
      x2 = x1; x1 = white; y2 = y1; y1 = yn;
      s += yn * spec.noiseVol * Math.exp(-t * (spec.noiseDecay ?? 20)) * gate;
    }
    pcm[i] = Math.tanh(s * 1.15) * attack * tail * (spec.gain ?? 0.72);
  }
  let peak = 0;
  for (let i = 0; i < n; i++) { const a = Math.abs(pcm[i]); if (a > peak) peak = a; }
  const targetPeak = 0.707 * (spec.gain ?? 0.75);
  if (peak > 0.001) { const sc = Math.min(2.2, targetPeak / peak); for (let i = 0; i < n; i++) pcm[i] *= sc; }
  const bytes = new Uint8Array(44 + n * 2);
  const view = new DataView(bytes.buffer);
  const ws = (o: number, str: string) => { for (let i = 0; i < str.length; i++) bytes[o + i] = str.charCodeAt(i); };
  ws(0, 'RIFF'); view.setUint32(4, 36 + n * 2, true); ws(8, 'WAVE'); ws(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, sr, true); view.setUint32(28, sr * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  ws(36, 'data'); view.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) view.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, pcm[i])) * 32767), true);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  const uri = 'data:audio/wav;base64,' + btoa(bin);
  _CARD_SFX_URI_CACHE[name] = uri;
  return uri;
}

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.68, overrides }) => {
  const { fps, durationInFrames } = useVideoConfig();
  const items = useMemo(
    () =>
      CARD_SFX_CUES.map((c) => ({
        ...c,
        src: overrides?.[c.name] ?? _buildCardSfxUri(c.name),
        durFrames: Math.min(
          Math.max(4, Math.ceil(((CARD_SFX_PRESETS[c.name]?.dur ?? 0.25) + 0.08) * fps)),
          Math.max(1, durationInFrames - c.frame),
        ),
      })),
    [fps, durationInFrames, overrides],
  );
  if (volume <= 0 || items.length === 0) return null;
  return (
    <>
      {items.map((c, idx) => (
        <Sequence key={`${c.name}-${c.frame}-${idx}`} from={c.frame} durationInFrames={c.durFrames} layout="none">
          <Audio src={c.src} volume={Math.max(0, Math.min(1, c.vol * volume))} playbackRate={c.rate ?? 1} />
        </Sequence>
      ))}
    </>
  );
};
// === END SFX ENGINE ===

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
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
