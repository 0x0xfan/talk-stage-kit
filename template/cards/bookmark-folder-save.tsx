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

export const CONFIG = {
  title: '怕后面实操翻不到？先把这份清单收藏归档',
  docTag: '可抄作业清单 · CHEATSHEET',
  docTitle: '高频自动履约 · 三步落地核对表',
  items: [
    '01 · 选品锁死高复购标品（剔除一次性低价坑）',
    '02 · 对接官方 API 通道（保底毛利 >= 45%）',
    '03 · 开启自动回执与老客到期续费提醒',
  ],
  folderLabel: '我的实战干货收藏夹',
  savedHint: '✓ 已存入收藏夹 · 随时回看实操',
  background: '#0B1120',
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
  data_flow: {"dur":0.24,"f0":420,"f1":880,"wave":"sine","toneVol":0.26,"toneDecay":11,"noiseF0":420,"noiseF1":1750,"noiseQ":2,"noiseVol":0.38,"noiseDecay":12,"gain":0.66},
  toast_notify: {"dur":0.22,"f0":880,"f1":880,"wave":"sine","toneVol":0.38,"toneDecay":14,"f2":1318.5,"f2Vol":0.34,"f2Delay":0.032,"f2Decay":12,"gain":0.68},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'data_flow', frame: 34, vol: 0.48 }, // 干货文档缩略图沿抛物线飞向收藏夹
  { name: 'toast_notify', frame: 64, vol: 0.66 }, // 精准落入收藏夹触发弹跳与 +1 金徽章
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

export default function BookmarkFolderSave(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const docPop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 15, stiffness: 165 },
  });

  // Card shrinks and flies into bottom folder f34..66
  const flyP = interpolate(frame, [34, 66], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  // Folder pops upon receiving file f62..80
  const folderBounce = spring({
    frame: Math.max(0, frame - 62),
    fps,
    config: { damping: 10, stiffness: 220, mass: 0.7 },
  });

  const badgePop = spring({
    frame: Math.max(0, frame - 68),
    fps,
    config: { damping: 12, stiffness: 200 },
  });

  const docScale = (0.9 + 0.1 * docPop) * interpolate(flyP, [0, 1], [1, 0.28]);
  const docTy = interpolate(flyP, [0, 0.5, 1], [0, -70, 315]);
  const docOp = docPop * interpolate(flyP, [0.75, 1], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const folderScale = 1 + Math.sin(folderBounce * Math.PI) * 0.14;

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
            'radial-gradient(ellipse 80% 75% at 50% 45%, #16233E 0%, #0B1120 78%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 72,
            left: 110,
            right: 110,
            textAlign: 'center',
            fontSize: 54,
            fontWeight: 900,
            color: '#F8FAFC',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Flying document card */}
        <div
          style={{
            position: 'absolute',
            left: 420,
            top: 200,
            width: 1080,
            height: 450,
            borderRadius: 28,
            background: '#FFFFFF',
            border: '2px solid #DCE3EE',
            boxShadow: '0 26px 64px rgba(0, 0, 0, 0.45)',
            padding: '40px 50px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            opacity: docOp,
            transform: `translateY(${((1 - docPop) * 20 + docTy).toFixed(1)}px) scale(${docScale.toFixed(4)})`,
            zIndex: 8,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span
              style={{
                padding: '6px 18px',
                borderRadius: 999,
                background: '#FEF3C7',
                color: '#B45309',
                fontFamily: cfg.monoFontFamily,
                fontSize: 20,
                fontWeight: 900,
              }}
            >
              {cfg.docTag}
            </span>
            <span style={{ fontSize: 28, fontWeight: 900, color: '#F59E0B' }}>
              ★ 精选必存
            </span>
          </div>

          <div style={{ fontSize: 40, fontWeight: 900, color: '#0F172A' }}>
            {cfg.docTitle}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {cfg.items.map((it, idx) => (
              <div
                key={`bm-${idx}`}
                style={{
                  padding: '12px 20px',
                  borderRadius: 12,
                  background: '#F1F5F9',
                  fontSize: 24,
                  fontWeight: 800,
                  color: '#1E293B',
                }}
              >
                {it}
              </div>
            ))}
          </div>
        </div>

        {/* Confirmed archived summary card that pops after file tucks in */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 230,
            transform: `translateX(-50%) scale(${0.86 + 0.14 * badgePop})`,
            opacity: badgePop,
            padding: '28px 46px',
            borderRadius: 24,
            background: 'rgba(16, 185, 129, 0.14)',
            border: '2px solid rgba(52, 211, 153, 0.5)',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.35)',
            textAlign: 'center',
            zIndex: 4,
          }}
        >
          <div style={{ fontSize: 22, fontWeight: 900, color: '#34D399' }}>
            ✓ 已自动归档进收藏夹
          </div>
          <div style={{ fontSize: 40, fontWeight: 900, color: '#F8FAFC', marginTop: 10 }}>
            {cfg.docTitle}
          </div>
          <div style={{ fontSize: 23, fontWeight: 700, color: '#CBD5E1', marginTop: 10 }}>
            含 3 条核对标准与保底毛利公式 · 随时翻出抄作业
          </div>
        </div>

        {/* Bottom Bookmark Folder */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            bottom: 132,
            width: 440,
            height: 290,
            marginLeft: -220,
            transform: `scale(${folderScale.toFixed(4)})`,
            opacity: titlePop,
          }}
        >
          {/* Folder back tab */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: 190,
              height: 52,
              borderTopLeftRadius: 20,
              borderTopRightRadius: 20,
              background: '#D97706',
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 34,
              width: 440,
              height: 256,
              borderRadius: 26,
              background: '#B45309',
              zIndex: 5,
            }}
          />

          {/* Folder front pocket (higher zIndex so card tucks inside!) */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 66,
              width: 440,
              height: 224,
              borderRadius: 26,
              background: 'linear-gradient(160deg, #FBBF24 0%, #F59E0B 100%)',
              borderTop: '3px solid #FDE68A',
              boxShadow: '0 22px 54px rgba(245, 158, 11, 0.35)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 12,
            }}
          >
            <div style={{ fontSize: 54, lineHeight: 1 }}>★</div>
            <div
              style={{
                fontSize: 30,
                fontWeight: 900,
                color: '#0F172A',
                marginTop: 12,
              }}
            >
              {cfg.folderLabel}
            </div>
          </div>

          {/* +1 Saved badge */}
          <div
            style={{
              position: 'absolute',
              right: -28,
              top: 12,
              padding: '10px 26px',
              borderRadius: 999,
              background: '#10B981',
              border: '3px solid #FFFFFF',
              color: '#FFFFFF',
              fontFamily: cfg.monoFontFamily,
              fontSize: 32,
              fontWeight: 900,
              boxShadow: '0 10px 26px rgba(16, 185, 129, 0.45)',
              zIndex: 20,
              opacity: badgePop,
              transform: `scale(${badgePop})`,
            }}
          >
            +1 已归档
          </div>
        </div>

        {/* Bottom hint strip */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            bottom: 52,
            transform: 'translateX(-50%)',
            fontSize: 27,
            fontWeight: 900,
            color: '#6EE7B7',
            opacity: badgePop,
            whiteSpace: 'nowrap',
          }}
        >
          {cfg.savedHint}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
