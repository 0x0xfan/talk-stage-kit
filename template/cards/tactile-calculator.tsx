import React, { useMemo } from 'react';
import {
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
  durationInFrames: 165,
};

export type CalcTone = 'ink' | 'red' | 'green' | 'blue';

export type CalcStep = {
  keyLabel: string;
  lcdText: string;
  noteLabel: string;
  tone?: CalcTone;
  atFrame: number;
};

export const CONFIG = {
  titleTag: '月度效率工具订阅回本账',
  topBadge: '省下 14.5 小时/月',
  steps: [
    {
      keyLabel: '8',
      lcdText: '¥180',
      noteLabel: '检索节省工时折算',
      tone: 'ink' as CalcTone,
      atFrame: 12,
    },
    {
      keyLabel: '−',
      lcdText: '− ¥68',
      noteLabel: '月度工具订阅费用',
      tone: 'blue' as CalcTone,
      atFrame: 42,
    },
    {
      keyLabel: '÷',
      lcdText: '÷ ¥8/h',
      noteLabel: '折合等效工时单价',
      tone: 'green' as CalcTone,
      atFrame: 72,
    },
  ] as CalcStep[],
  resultFrame: 102,
  resultBadge: '+14.5 h',
  resultSub: '每月净赚出近 2 个工作日',
  complianceNote: '* 演示口径：按个人周报检索频率测算',
  palette: {
    bgTop: '#F7F9FC',
    bgBottom: '#E3EAF3',
    ink: '#18181B',
    muted: '#64748B',
    red: '#D9481E',
    green: '#15803D',
    blue: '#2563EB',
    paper: '#FFFFFF',
    yellow: '#FACC15',
  },
  fontFamily:
    '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei UI", sans-serif',

  muted: false,
  sfxVolume: 0.76,
  sfxOverrides: {} as Record<string, string>,
};

export type TactileCalculatorProps = Partial<typeof CONFIG>;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

const KEYPAD: string[][] = [
  ['AC', '÷', '×', '−'],
  ['7', '8', '9', '+'],
  ['4', '5', '6', '='],
  ['1', '2', '3', '0'],
];


// === TALK-STAGE-KIT SFX ENGINE ===
type _SfxSpec = {
  dur: number; f0: number; f1: number; wave: string; toneVol: number; toneDecay: number;
  f2?: number; f2End?: number; f2Vol?: number; f2Delay?: number; f2Decay?: number;
  f3?: number; f3Vol?: number; f3Delay?: number; f3Decay?: number;
  noiseF0?: number; noiseF1?: number; noiseQ?: number; noiseVol?: number; noiseDecay?: number;
  pulseHz?: number; gain?: number;
};

const CARD_SFX_PRESETS: Record<string, _SfxSpec> = {
  calc_press: {"dur":0.055,"f0":760,"f1":240,"wave":"sine","toneVol":0.46,"toneDecay":52,"noiseF0":1500,"noiseF1":850,"noiseQ":1.4,"noiseVol":0.26,"noiseDecay":68,"gain":0.7},
  key_enter: {"dur":0.088,"f0":380,"f1":110,"wave":"triangle","toneVol":0.48,"toneDecay":34,"f2":960,"f2Vol":0.18,"f2Delay":0.014,"f2Decay":55,"noiseF0":2100,"noiseF1":800,"noiseQ":1.3,"noiseVol":0.38,"noiseDecay":44,"gain":0.78},
  coin_cash: {"dur":0.28,"f0":1318.5,"f1":1318.5,"wave":"sine","toneVol":0.38,"toneDecay":12,"f2":1760,"f2Vol":0.42,"f2Delay":0.055,"f2Decay":10,"f3":3520,"f3Vol":0.14,"f3Delay":0.055,"f3Decay":18,"gain":0.72},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'calc_press', frame: 12, vol: 0.68, rate: 0.96 }, // 物理按键 1 按下更新账目
  { name: 'calc_press', frame: 42, vol: 0.7 }, // 物理按键 2 按下更新账目
  { name: 'calc_press', frame: 72, vol: 0.72, rate: 1.06 }, // 物理按键 3 按下更新账目
  { name: 'key_enter', frame: 102, vol: 0.78 }, // 按下等号键汇总结算
  { name: 'coin_cash', frame: 107, vol: 0.72 }, // 弹出最终利润总结徽章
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
}> = ({ volume = 0.76, overrides }) => {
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

export default function TactileCalculator(props?: TactileCalculatorProps) {
  const cfg = {
    ...CONFIG,
    ...props,
    steps: props?.steps ?? CONFIG.steps,
    palette: { ...CONFIG.palette, ...(props?.palette ?? {}) },
  };

  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  let activeIdx = -1;
  for (let i = 0; i < cfg.steps.length; i += 1) {
    if (frame >= cfg.steps[i].atFrame) activeIdx = i;
  }
  const activeStep = activeIdx >= 0 ? cfg.steps[activeIdx] : undefined;
  const isResultReached = frame >= cfg.resultFrame;
  const pressedKey = isResultReached ? '=' : activeStep?.keyLabel || '';

  const calcEnter = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 175, mass: 0.85 },
  });
  const resPop = spring({
    frame: Math.max(0, frame - cfg.resultFrame),
    fps,
    config: { damping: 13, stiffness: 200, mass: 0.8 },
  });
  const badgePop = spring({
    frame: Math.max(0, frame - (cfg.resultFrame + 4)),
    fps,
    config: { damping: 11, stiffness: 220, mass: 0.72 },
  });

  const toneColor = (t?: CalcTone): string => {
    if (t === 'red') return cfg.palette.red;
    if (t === 'green') return cfg.palette.green;
    if (t === 'blue') return cfg.palette.blue;
    return cfg.palette.ink;
  };

  const historyLine =
    activeIdx >= 0
      ? cfg.steps
          .slice(0, activeIdx + 1)
          .map((s) => s.lcdText)
          .join(' ')
      : 'READY';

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
      {/* 浅网格底床 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'linear-gradient(rgba(37, 99, 235, 0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(37, 99, 235, 0.045) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
          pointerEvents: 'none',
        }}
      />

      {/* 顶部总结弹出徽章 */}
      {frame >= cfg.resultFrame + 4 ? (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 24,
            transform: `translate(-50%, ${((1 - badgePop) * -14).toFixed(1)}px) scale(${(0.84 + 0.16 * badgePop).toFixed(4)})`,
            opacity: clamp01(badgePop * 1.4),
            backgroundColor: cfg.palette.ink,
            color: '#FFFFFF',
            padding: '8px 22px',
            borderRadius: 999,
            border: `2px solid ${cfg.palette.yellow}`,
            boxShadow: '0 10px 26px rgba(15, 23, 42, 0.22)',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            zIndex: 10,
            whiteSpace: 'nowrap',
          }}
        >
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              backgroundColor: cfg.palette.yellow,
              display: 'inline-block',
            }}
          />
          <span style={{ fontSize: 16, fontWeight: 900, letterSpacing: '0.5px' }}>
            {cfg.topBadge}
          </span>
        </div>
      ) : null}

      {/* 左侧拟真实体计算器 */}
      <div
        style={{
          position: 'absolute',
          left: 84,
          top: 86,
          width: 280,
          borderRadius: 18,
          backgroundColor: cfg.palette.paper,
          padding: 16,
          border: '1.5px solid rgba(15, 23, 42, 0.10)',
          boxShadow: '0 18px 42px rgba(15, 23, 42, 0.14)',
          transform: `translate3d(0, ${((1 - calcEnter) * 18).toFixed(1)}px, 0)`,
          opacity: clamp01(calcEnter * 1.3),
        }}
      >
        {/* LCD 显示窗 */}
        <div
          style={{
            height: 84,
            borderRadius: 12,
            backgroundColor: '#1E293B',
            padding: '10px 14px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            marginBottom: 14,
            boxShadow: 'inset 0 3px 8px rgba(0, 0, 0, 0.34)',
          }}
        >
          <div
            style={{
              fontSize: 13.5,
              fontWeight: 700,
              color: '#94A3B8',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {historyLine}
          </div>
          <div
            style={{
              fontSize: 30,
              fontWeight: 900,
              color: isResultReached ? cfg.palette.yellow : '#FFFFFF',
              textAlign: 'right',
              letterSpacing: '-0.5px',
              lineHeight: 1.05,
              fontVariantNumeric: 'tabular-nums',
              whiteSpace: 'nowrap',
            }}
          >
            {isResultReached ? cfg.resultBadge : activeStep?.lcdText || '0'}
          </div>
        </div>

        {/* 物理按键矩阵 */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {KEYPAD.map((row, rIdx) => (
            <div key={rIdx} style={{ display: 'flex', gap: 8 }}>
              {row.map((key) => {
                const isPressed = pressedKey === key;
                const isOp = ['÷', '×', '−', '+', '=', 'AC'].includes(key);
                return (
                  <div
                    key={key}
                    style={{
                      flex: 1,
                      height: 44,
                      borderRadius: 9,
                      backgroundColor: isPressed
                        ? key === '='
                          ? cfg.palette.red
                          : cfg.palette.blue
                        : isOp
                          ? '#E2E8F0'
                          : '#F8FAFC',
                      color: isPressed
                        ? '#FFFFFF'
                        : key === '='
                          ? cfg.palette.red
                          : cfg.palette.ink,
                      fontSize: 18,
                      fontWeight: 900,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      border: '1px solid rgba(15, 23, 42, 0.1)',
                      boxShadow: isPressed
                        ? '0 1px 2px rgba(15, 23, 42, 0.18)'
                        : '0 3.5px 0 rgba(148, 163, 184, 0.55)',
                      transform: `translate3d(0, ${isPressed ? 2.5 : 0}px, 0) scale(${isPressed ? 0.96 : 1})`,
                    }}
                  >
                    {key}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* 右侧裸字递进算账与结账结论 */}
      <div
        style={{
          position: 'absolute',
          left: 416,
          top: 96,
          right: 60,
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        {cfg.titleTag ? (
          <div
            style={{
              fontSize: 20,
              fontWeight: 800,
              color: cfg.palette.muted,
              opacity: clamp01(calcEnter * 1.4),
            }}
          >
            {cfg.titleTag}
          </div>
        ) : null}

        {cfg.steps.map((st, idx) => {
          const pop = spring({
            frame: Math.max(0, frame - st.atFrame),
            fps,
            config: { damping: 16, stiffness: 185, mass: 0.85 },
          });
          if (frame < st.atFrame - 3) return null;
          return (
            <div
              key={idx}
              style={{
                display: 'flex',
                alignItems: 'baseline',
                gap: 14,
                opacity: clamp01(pop * 1.25),
                transform: `translate3d(${((1 - pop) * 18).toFixed(1)}px, 0, 0)`,
              }}
            >
              <span
                style={{
                  fontSize: 30,
                  fontWeight: 900,
                  color: toneColor(st.tone),
                  letterSpacing: '-0.5px',
                  fontVariantNumeric: 'tabular-nums',
                  whiteSpace: 'nowrap',
                }}
              >
                {st.lcdText}
              </span>
              <span
                style={{
                  fontSize: 18,
                  fontWeight: 700,
                  color: cfg.palette.ink,
                  whiteSpace: 'nowrap',
                }}
              >
                {st.noteLabel}
              </span>
            </div>
          );
        })}

        {isResultReached ? (
          <div
            style={{
              marginTop: 6,
              paddingTop: 14,
              borderTop: '2px solid rgba(15, 23, 42, 0.14)',
              opacity: clamp01(resPop * 1.3),
              transform: `scale(${(0.88 + 0.12 * resPop).toFixed(4)})`,
              transformOrigin: 'left center',
            }}
          >
            <div
              style={{
                fontSize: 56,
                fontWeight: 900,
                lineHeight: 1.0,
                color: cfg.palette.red,
                letterSpacing: '-1px',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {cfg.resultBadge}
            </div>
            {cfg.resultSub ? (
              <div
                style={{
                  marginTop: 8,
                  fontSize: 18,
                  fontWeight: 800,
                  color: cfg.palette.ink,
                }}
              >
                {cfg.resultSub}
              </div>
            ) : null}
          </div>
        ) : null}

        {cfg.complianceNote ? (
          <div
            style={{
              marginTop: 4,
              fontSize: 13.5,
              fontWeight: 600,
              color: cfg.palette.muted,
              opacity: isResultReached ? clamp01(resPop) : 0.65,
            }}
          >
            {cfg.complianceNote}
          </div>
        ) : null}
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </div>
  );
}
