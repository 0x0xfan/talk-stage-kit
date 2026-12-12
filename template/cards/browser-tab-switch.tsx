import React, { useMemo } from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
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
  durationInFrames: 126,
};

export type BrowserTabItem = {
  tabName: string;
  url: string;
  headline: string;
  metric: string;
  note: string;
  badge: string;
  accent?: string;
  imageSrc?: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_TABS: BrowserTabItem[] = [
  {
    tabName: '前台商品页',
    url: 'shop.example.com/item/8921',
    headline: '前台对客零售报价',
    metric: '¥68.00',
    note: '标准套餐月销 1,400+，用户默认按此价下单',
    badge: '表面售价',
    accent: '#3B82F6',
  },
  {
    tabName: '源头供货后台',
    url: 'supply.example.com/wholesale',
    headline: 'API 批量直采结算价',
    metric: '¥11.50',
    note: '同源官方直充通道，无中间加价环节',
    badge: '真实底价',
    accent: '#F59E0B',
  },
  {
    tabName: '近 7 天利润流水',
    url: 'console.example.com/analytics',
    headline: '扣除渠道费后实收毛利',
    metric: '+83.1%',
    note: '单单净赚 ¥56.50，自动化回调零人工介入',
    badge: '利润实证',
    accent: '#10B981',
  },
];

function resolveSrc(src?: string): string {
  if (!src) return '';
  if (src.startsWith('data:') || src.startsWith('blob:') || src.startsWith('/')) return src;
  return staticFile(src);
}

export const CONFIG = {
  title: '三个标签页，看穿前后台真实差价',
  tabs: DEFAULT_TABS,
  background: '#0C111D',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.64,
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
  mouse_click: {"dur":0.038,"f0":1100,"f1":340,"wave":"triangle","toneVol":0.32,"toneDecay":74,"noiseF0":2500,"noiseF1":1100,"noiseQ":1.7,"noiseVol":0.44,"noiseDecay":86,"gain":0.68},
  toast_notify: {"dur":0.22,"f0":880,"f1":880,"wave":"sine","toneVol":0.38,"toneDecay":14,"f2":1318.5,"f2Vol":0.34,"f2Delay":0.032,"f2Decay":12,"gain":0.68},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'mouse_click', frame: 35, vol: 0.64, rate: 0.98 }, // 光标点击切换至第 2 个证据标签页
  { name: 'mouse_click', frame: 75, vol: 0.66, rate: 1.04 }, // 光标点击切换至第 3 个核心实证页
  { name: 'toast_notify', frame: 88, vol: 0.58 }, // 标亮关键差异数据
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
}> = ({ volume = 0.64, overrides }) => {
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

export default function BrowserTabSwitch(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const tabs = (cfg.tabs.length >= 2 ? cfg.tabs : DEFAULT_TABS).slice(0, 3);

  const winPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 155 },
  });

  // Tab switch timing: 0 (f0..38), 1 (f38..78), 2 (f78..126)
  const switch1 = interpolate(frame, [34, 46], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const switch2 = interpolate(frame, [74, 86], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const activeIdx = frame >= 78 ? 2 : frame >= 38 ? 1 : 0;
  const slideOffset = switch1 + switch2;

  // Cursor path moving from Tab 0 -> Tab 1 -> Tab 2
  const cursorToTab1 = interpolate(frame, [20, 35], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  const cursorToTab2 = interpolate(frame, [60, 75], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  const tabCentersX = [395, 725, 1055];
  const cursorX =
    tabCentersX[0] +
    (tabCentersX[1] - tabCentersX[0]) * cursorToTab1 +
    (tabCentersX[2] - tabCentersX[1]) * cursorToTab2;
  const cursorY =
    frame < 20
      ? 420
      : frame < 36
        ? 420 - (420 - 252) * cursorToTab1
        : frame < 60
          ? 252 + (frame - 36) * 1.2
          : 252 + 28 * (1 - cursorToTab2);

  const clickRipple1 = interpolate(frame, [36, 52], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const clickRipple2 = interpolate(frame, [76, 92], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const winW = 1600;
  const winH = 740;
  const activeTab = tabs[activeIdx];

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
          background: 'radial-gradient(ellipse 85% 75% at 50% 42%, #17233B 0%, #0A0F1A 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 76,
            left: 160,
            right: 160,
            fontSize: 54,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: winPop,
            transform: `translateY(${(1 - winPop) * 14}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Browser Window Shell */}
        <div
          style={{
            position: 'absolute',
            left: 160,
            top: 190,
            width: winW,
            height: winH,
            borderRadius: 24,
            background: '#111827',
            border: '1.5px solid rgba(148, 163, 184, 0.24)',
            boxShadow: '0 32px 84px rgba(0, 0, 0, 0.56)',
            overflow: 'hidden',
            opacity: winPop,
            transform: `scale(${0.94 + 0.06 * winPop})`,
          }}
        >
          {/* Tab Strip */}
          <div
            style={{
              height: 82,
              background: '#0B1120',
              borderBottom: '1px solid rgba(148, 163, 184, 0.16)',
              display: 'flex',
              alignItems: 'flex-end',
              padding: '0 28px',
              gap: 14,
            }}
          >
            <div style={{ display: 'flex', gap: 10, alignSelf: 'center', marginRight: 22 }}>
              <span style={{ width: 14, height: 14, borderRadius: '50%', background: '#EF4444' }} />
              <span style={{ width: 14, height: 14, borderRadius: '50%', background: '#F59E0B' }} />
              <span style={{ width: 14, height: 14, borderRadius: '50%', background: '#10B981' }} />
            </div>

            {tabs.map((tb, idx) => {
              const isAct = idx === activeIdx;
              return (
                <div
                  key={`tb-${idx}`}
                  style={{
                    width: 316,
                    height: 62,
                    borderTopLeftRadius: 16,
                    borderTopRightRadius: 16,
                    background: isAct ? '#1E293B' : 'rgba(30, 41, 59, 0.35)',
                    borderTop: isAct
                      ? `3px solid ${tb.accent || '#3B82F6'}`
                      : '3px solid transparent',
                    padding: '0 24px',
                    boxSizing: 'border-box',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <span
                    style={{
                      fontSize: 26,
                      fontWeight: isAct ? 900 : 700,
                      color: isAct ? '#F8FAFC' : '#64748B',
                    }}
                  >
                    {tb.tabName}
                  </span>
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      background: isAct ? tb.accent || '#3B82F6' : 'transparent',
                    }}
                  />
                </div>
              );
            })}
          </div>

          {/* Address Bar */}
          <div
            style={{
              height: 62,
              background: '#1E293B',
              borderBottom: '1px solid rgba(148, 163, 184, 0.14)',
              display: 'flex',
              alignItems: 'center',
              padding: '0 28px',
              gap: 18,
            }}
          >
            <div
              style={{
                flex: 1,
                height: 40,
                borderRadius: 10,
                background: '#0F172A',
                display: 'flex',
                alignItems: 'center',
                padding: '0 18px',
                fontFamily: cfg.monoFontFamily,
                fontSize: 22,
                color: '#94A3B8',
              }}
            >
              {activeTab.url}
            </div>
            <div
              style={{
                padding: '6px 18px',
                borderRadius: 999,
                background: activeTab.accent || '#3B82F6',
                color: '#0B1120',
                fontSize: 22,
                fontWeight: 900,
              }}
            >
              {activeTab.badge}
            </div>
          </div>

          {/* Sliding Tab Viewport */}
          <div style={{ position: 'relative', width: winW, height: winH - 144, overflow: 'hidden' }}>
            <div
              style={{
                display: 'flex',
                width: winW * tabs.length,
                height: '100%',
                transform: `translateX(${-slideOffset * winW}px)`,
              }}
            >
              {tabs.map((tb, idx) => {
                const imgUrl = resolveSrc(tb.imageSrc);
                return (
                  <div
                    key={`vp-${idx}`}
                    style={{
                      width: winW,
                      height: '100%',
                      padding: '54px 72px',
                      boxSizing: 'border-box',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 56,
                      background:
                        'radial-gradient(ellipse 70% 80% at 75% 50%, rgba(30,41,59,0.65) 0%, #111827 80%)',
                    }}
                  >
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 22 }}>
                      <div
                        style={{
                          fontSize: 34,
                          fontWeight: 800,
                          color: tb.accent || '#38BDF8',
                        }}
                      >
                        {tb.headline}
                      </div>
                      <div
                        style={{
                          fontFamily: cfg.monoFontFamily,
                          fontSize: 136,
                          fontWeight: 900,
                          lineHeight: 1,
                          color: '#F8FAFC',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {tb.metric}
                      </div>
                      <div
                        style={{
                          fontSize: 32,
                          fontWeight: 600,
                          color: '#CBD5E1',
                          lineHeight: 1.45,
                        }}
                      >
                        {tb.note}
                      </div>
                    </div>

                    {/* Right Proof Container (aspect-safe contain or structured mock) */}
                    <div
                      style={{
                        width: 620,
                        height: 440,
                        borderRadius: 20,
                        background: '#0B1120',
                        border: `2px solid ${tb.accent || '#3B82F6'}55`,
                        overflow: 'hidden',
                        position: 'relative',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {imgUrl ? (
                        <>
                          <Img
                            src={imgUrl}
                            style={{
                              position: 'absolute',
                              inset: 0,
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover',
                              filter: 'blur(26px)',
                              opacity: 0.4,
                              transform: 'scale(1.15)',
                            }}
                          />
                          <Img
                            src={imgUrl}
                            style={{
                              position: 'relative',
                              width: '100%',
                              height: '100%',
                              objectFit: 'contain',
                            }}
                          />
                        </>
                      ) : (
                        <div
                          style={{
                            width: '100%',
                            height: '100%',
                            padding: 36,
                            boxSizing: 'border-box',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: 24, fontWeight: 800, color: '#94A3B8' }}>
                              页面核心条目摘录
                            </span>
                            <span
                              style={{
                                fontFamily: cfg.monoFontFamily,
                                fontSize: 22,
                                fontWeight: 800,
                                color: tb.accent || '#38BDF8',
                              }}
                            >
                              {tb.badge}
                            </span>
                          </div>
                          {[0.88, 0.72, 0.95].map((wRatio, rIdx) => (
                            <div
                              key={`row-${rIdx}`}
                              style={{
                                height: 68,
                                borderRadius: 12,
                                background:
                                  rIdx === 1
                                    ? `${tb.accent || '#3B82F6'}22`
                                    : 'rgba(30, 41, 59, 0.7)',
                                border:
                                  rIdx === 1
                                    ? `2px solid ${tb.accent || '#3B82F6'}`
                                    : '1px solid rgba(148,163,184,0.14)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '0 24px',
                              }}
                            >
                              <div
                                style={{
                                  width: `${wRatio * 52}%`,
                                  height: 14,
                                  borderRadius: 7,
                                  background: rIdx === 1 ? '#F8FAFC' : 'rgba(148,163,184,0.35)',
                                }}
                              />
                              <span
                                style={{
                                  fontFamily: cfg.monoFontFamily,
                                  fontSize: 26,
                                  fontWeight: 900,
                                  color: rIdx === 1 ? tb.accent || '#FACC15' : '#64748B',
                                }}
                              >
                                {rIdx === 1 ? tb.metric : '---'}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Click Ripples & Pointer */}
        {[
          { p: clickRipple1, x: tabCentersX[1], y: 235 },
          { p: clickRipple2, x: tabCentersX[2], y: 235 },
        ].map((rp, i) =>
          rp.p > 0 && rp.p < 1 ? (
            <div
              key={`rp-${i}`}
              style={{
                position: 'absolute',
                left: rp.x - 36 * rp.p,
                top: rp.y - 36 * rp.p,
                width: 72 * rp.p,
                height: 72 * rp.p,
                borderRadius: '50%',
                border: '3px solid #FACC15',
                opacity: 1 - rp.p,
                pointerEvents: 'none',
              }}
            />
          ) : null,
        )}

        <svg
          width={42}
          height={48}
          viewBox="0 0 28 32"
          style={{
            position: 'absolute',
            left: cursorX,
            top: cursorY,
            filter: 'drop-shadow(0 6px 14px rgba(0,0,0,0.5))',
            pointerEvents: 'none',
            opacity: winPop,
          }}
        >
          <path
            d="M2 2 L24 14 L14 17 L10 27 Z"
            fill="#FFFFFF"
            stroke="#0F172A"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
