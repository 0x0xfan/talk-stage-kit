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
  durationInFrames: 120,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_CHIPS = [
  '官网包月直充',
  '渠道共享七天卡',
  '大牌联名年卡',
  '普通单天体验',
  '代下自动发货',
];

export const CONFIG = {
  title: '选对这一档拿货，直接省下九成成本',
  chips: DEFAULT_CHIPS,
  selectedIndex: 1,
  originalPrice: '¥89.00',
  bottomPrice: '¥9.90',
  savingsBadge: '立省 89% · 单笔毛利 ¥19',
  selectFrame: 24,
  accentColor: '#D9481E',
  background: '#EEF2F7',
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.74,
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
  pen_scribble: {"dur":0.17,"f0":0,"f1":0,"wave":"sine","toneVol":0,"toneDecay":10,"noiseF0":1400,"noiseF1":2400,"noiseQ":2.2,"noiseVol":0.46,"noiseDecay":16,"gain":0.6},
  coin_cash: {"dur":0.28,"f0":1318.5,"f1":1318.5,"wave":"sine","toneVol":0.38,"toneDecay":12,"f2":1760,"f2Vol":0.42,"f2Delay":0.055,"f2Decay":10,"f3":3520,"f3Vol":0.14,"f3Delay":0.055,"f3Decay":18,"gain":0.72},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'mouse_click', frame: 30, vol: 0.66 }, // 光标点击选中核心标签反黑锁定
  { name: 'pen_scribble', frame: 48, vol: 0.56 }, // 红线斜划淘汰原价
  { name: 'coin_cash', frame: 60, vol: 0.74 }, // 底价放大结算亮出最终徽章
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
}> = ({ volume = 0.74, overrides }) => {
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

export default function ChipSelectPrice(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const safeChips = (
    cfg.chips.length > 0 ? cfg.chips : DEFAULT_CHIPS
  ).slice(0, 6);
  const targetIdx = Math.max(0, Math.min(safeChips.length - 1, cfg.selectedIndex));

  const enterProgress = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const isFlashFrame = frame >= cfg.selectFrame && frame < cfg.selectFrame + 2;
  const blackoutProgress = interpolate(
    frame,
    [cfg.selectFrame + 1, cfg.selectFrame + 7],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );

  const settleLift = spring({
    frame: Math.max(0, frame - (cfg.selectFrame + 10)),
    fps,
    config: { damping: 16, stiffness: 135 },
  });

  const slashProgress = interpolate(
    frame,
    [cfg.selectFrame + 18, cfg.selectFrame + 30],
    [0, 1],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    },
  );

  const bottomPop = spring({
    frame: Math.max(0, frame - (cfg.selectFrame + 26)),
    fps,
    config: { damping: 11, stiffness: 220 },
  });

  const badgePop = spring({
    frame: Math.max(0, frame - (cfg.selectFrame + 34)),
    fps,
    config: { damping: 15, stiffness: 180 },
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
          background: cfg.background,
          overflow: 'hidden',
          fontFamily: cfg.fontFamily,
        }}
      >
        {cfg.title ? (
          <div
            style={{
              position: 'absolute',
              top: 84,
              left: 110,
              right: 110,
              textAlign: 'center',
              fontFamily: cfg.fontFamily,
              fontSize: 56,
              fontWeight: 900,
              color: '#18181B',
              letterSpacing: '0.02em',
              opacity: enterProgress,
              transform: `translateY(${(1 - enterProgress) * 18}px)`,
            }}
          >
            {cfg.title}
          </div>
        ) : null}

        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 290,
            width: 1520,
            transform: `translate(-50%, ${-settleLift * 68}px)`,
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: 24,
          }}
        >
          {safeChips.map((chip, idx) => {
            const isSelected = idx === targetIdx;
            const chipEnter = spring({
              frame: Math.max(0, frame - idx * 3),
              fps,
              config: { damping: 16, stiffness: 160 },
            });

            let chipBg = '#FFFFFF';
            let chipColor = '#18181B';
            let chipBorder = '2.5px solid rgba(15, 23, 42, 0.14)';
            let chipScale = 1;
            let chipOpacity = chipEnter;

            if (isSelected) {
              if (isFlashFrame) {
                chipBg = '#CBD5E1';
                chipScale = 0.95;
              } else if (blackoutProgress > 0) {
                chipBg = '#18181B';
                chipColor = '#FACC15';
                chipBorder = `3.5px solid ${cfg.accentColor}`;
                chipScale = 1 + blackoutProgress * 0.06;
              }
            } else {
              chipOpacity =
                chipEnter * interpolate(blackoutProgress, [0, 1], [1, 0.18]);
            }

            return (
              <div
                key={`chip-${idx}`}
                style={{
                  padding: '22px 44px',
                  borderRadius: 20,
                  background: chipBg,
                  color: chipColor,
                  border: chipBorder,
                  fontFamily: cfg.fontFamily,
                  fontSize: 38,
                  fontWeight: 900,
                  boxShadow:
                    isSelected && blackoutProgress > 0.3
                      ? '0 22px 48px rgba(15, 23, 42, 0.28)'
                      : '0 10px 26px rgba(15, 23, 42, 0.08)',
                  opacity: chipOpacity,
                  transform: `translateY(${(1 - chipEnter) * 20}px) scale(${chipScale})`,
                  whiteSpace: 'nowrap',
                }}
              >
                {chip}
              </div>
            );
          })}
        </div>

        <div
          style={{
            position: 'absolute',
            left: '50%',
            bottom: 158,
            width: 1360,
            transform: `translate(-50%, ${(1 - settleLift) * 48}px)`,
            opacity: settleLift,
            background: '#FFFFFF',
            borderRadius: 34,
            padding: '44px 64px',
            boxSizing: 'border-box',
            border: `3px solid ${cfg.accentColor}44`,
            boxShadow: '0 28px 72px rgba(15, 23, 42, 0.14)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 36,
          }}
        >
          <div
            style={{
              position: 'relative',
              display: 'inline-flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: 8,
            }}
          >
            <div
              style={{
                fontFamily: cfg.fontFamily,
                fontSize: 32,
                fontWeight: 700,
                color: '#64748B',
              }}
            >
              公开标价
            </div>
            <div
              style={{
                position: 'relative',
                fontFamily: cfg.monoFontFamily,
                fontSize: 78,
                fontWeight: 800,
                fontVariantNumeric: 'tabular-nums',
                color: slashProgress > 0.4 ? '#94A3B8' : '#18181B',
                lineHeight: 1.05,
              }}
            >
              {cfg.originalPrice}
              <svg
                width="100%"
                height="100%"
                viewBox="0 0 260 90"
                preserveAspectRatio="none"
                style={{
                  position: 'absolute',
                  inset: 0,
                  overflow: 'visible',
                  pointerEvents: 'none',
                }}
                aria-hidden="true"
              >
                <line
                  x1={-8}
                  y1={72}
                  x2={-8 + 276 * slashProgress}
                  y2={72 - 54 * slashProgress}
                  stroke="#DC2626"
                  strokeWidth={11}
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>

          <svg width={76} height={54} viewBox="0 0 76 54" fill="none" aria-hidden="true">
            <path
              d="M6 27H66M66 27L44 8M66 27L44 46"
              stroke={cfg.accentColor}
              strokeWidth={7}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-end',
              gap: 14,
            }}
          >
            <div
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 112,
                fontWeight: 900,
                lineHeight: 1,
                fontVariantNumeric: 'tabular-nums',
                color: cfg.accentColor,
                transform: `scale(${0.8 + bottomPop * 0.2})`,
                opacity: bottomPop,
              }}
            >
              {cfg.bottomPrice}
            </div>
            {cfg.savingsBadge ? (
              <div
                style={{
                  padding: '12px 30px',
                  borderRadius: 999,
                  background: '#18181B',
                  color: '#FACC15',
                  fontFamily: cfg.fontFamily,
                  fontSize: 32,
                  fontWeight: 800,
                  opacity: badgePop,
                  transform: `translateY(${(1 - badgePop) * 14}px)`,
                }}
              >
                {cfg.savingsBadge}
              </div>
            ) : null}
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
