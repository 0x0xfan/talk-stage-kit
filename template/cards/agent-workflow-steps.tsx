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
  durationInFrames: 150,
};

export type ProDemoTheme = 'darkroom' | 'paper';

export type AgentWorkflowStep = {
  label: string;
  resultTag?: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

const DEFAULT_AGENT_STEPS: AgentWorkflowStep[] = [
  { label: '检索同行高赞在售链接', resultTag: '提取 18 条样本' },
  { label: '比对源头卡券批发渠道价', resultTag: '底价 ¥0.42' },
  { label: '扣除平台费与退款损耗', resultTag: '综合费率 4.2%' },
  { label: '输出可复制单品利润模型', resultTag: '净利 82%' },
];

export const CONFIG = {
  headline: '四步自动拆出单品真实利润',
  steps: DEFAULT_AGENT_STEPS,
  conclusionLabel: '测算结论',
  conclusionText: '单笔进货 ¥0.42、售价 ¥2.90，扣费后纯利超过八成，可直接起号跑单。',
  theme: 'darkroom' as ProDemoTheme,
  accentColor: '#FACC15',
  fontFamily: SYSTEM_SANS,
  startFrame: 0,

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
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
  toast_notify: {"dur":0.22,"f0":880,"f1":880,"wave":"sine","toneVol":0.38,"toneDecay":14,"f2":1318.5,"f2Vol":0.34,"f2Delay":0.032,"f2Decay":12,"gain":0.68},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'key_mech', frame: 8, vol: 0.34, rate: 0.95 }, // 指令字流第 1 节拍敲击
  { name: 'key_mech', frame: 12, vol: 0.34, rate: 1.02 }, // 指令字流第 2 节拍敲击
  { name: 'key_mech', frame: 16, vol: 0.34, rate: 0.98 }, // 指令字流第 3 节拍敲击
  { name: 'key_mech', frame: 20, vol: 0.34, rate: 1.05 }, // 指令字流第 4 节拍敲击
  { name: 'key_mech', frame: 24, vol: 0.34, rate: 0.94 }, // 指令字流第 5 节拍敲击
  { name: 'key_mech', frame: 28, vol: 0.34 }, // 指令字流第 6 节拍敲击
  { name: 'key_mech', frame: 32, vol: 0.34, rate: 1.04 }, // 指令字流第 7 节拍敲击
  { name: 'key_enter', frame: 36, vol: 0.55 }, // 命令键入完毕回车启动
  { name: 'check_ok', frame: 54, vol: 0.52, rate: 0.96 }, // 第 1 步执行打勾亮灯
  { name: 'check_ok', frame: 76, vol: 0.54 }, // 第 2 步执行打勾亮灯
  { name: 'check_ok', frame: 98, vol: 0.56, rate: 1.04 }, // 第 3 步执行打勾亮灯
  { name: 'toast_notify', frame: 120, vol: 0.65 }, // 全部排查完毕弹出总结卡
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

export default function AgentWorkflowSteps(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps, durationInFrames } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const t = Math.max(0, frame - cfg.startFrame);
  const total = Math.max(1, durationInFrames - cfg.startFrame);

  const isDark = cfg.theme === 'darkroom';
  const palette = isDark
    ? {
        bgGradient:
          'radial-gradient(ellipse 84% 72% at 50% 40%, #1B202C 0%, #090B10 80%)',
        surface: '#151922',
        surfaceAlt: '#1D2230',
        surfaceBorder: 'rgba(255, 255, 255, 0.13)',
        ink: '#F8FAFC',
        muted: 'rgba(248, 250, 252, 0.72)',
        accent: cfg.accentColor || '#FACC15',
        success: '#22C55E',
        shadow: '0 26px 72px rgba(0, 0, 0, 0.54)',
      }
    : {
        bgGradient:
          'radial-gradient(ellipse 86% 76% at 50% 38%, #FAF9F4 0%, #EAE6DC 84%)',
        surface: '#FFFFFF',
        surfaceAlt: '#F7F5EF',
        surfaceBorder: 'rgba(24, 24, 27, 0.11)',
        ink: '#18181B',
        muted: '#52525B',
        accent: cfg.accentColor || '#C83E2B',
        success: '#16A34A',
        shadow: '0 22px 60px rgba(24, 24, 27, 0.14)',
      };

  const safeSteps = (cfg.steps.length ? cfg.steps : DEFAULT_AGENT_STEPS).slice(0, 4);
  const n = Math.max(1, safeSteps.length);
  const stepsEnd = Math.round(total * 0.58);
  const perStep = stepsEnd / n;
  const concludeStart = stepsEnd + 2;
  const streamDur = Math.max(16, Math.round(total * 0.28));

  const concludePop = spring({
    frame: Math.max(0, t - concludeStart),
    fps,
    config: { damping: 18, stiffness: 155, mass: 0.85 },
  });

  const chars = Array.from(cfg.conclusionText);
  const streamedCount = Math.floor(
    interpolate(t, [concludeStart + 3, concludeStart + 3 + streamDur], [0, chars.length], CLAMP),
  );
  const streamedText = chars.slice(0, streamedCount).join('');
  const isStreaming = t >= concludeStart + 3 && streamedCount < chars.length;

  const exitDur = Math.min(10, Math.round(total * 0.08));
  const exitOpacity = interpolate(t, [total - exitDur, total], [1, 0], {
    ...CLAMP,
    easing: Easing.in(Easing.quad),
  });

  return (
    <AbsoluteFill style={{ background: palette.bgGradient, overflow: 'hidden' }}>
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
          fontFamily: cfg.fontFamily,
          opacity: exitOpacity,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 28,
          padding: '54px 160px 148px',
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            fontSize: 56,
            fontWeight: 900,
            color: palette.ink,
            textAlign: 'center',
            letterSpacing: '-0.02em',
          }}
        >
          {cfg.headline}
        </div>

        <div
          style={{
            width: '100%',
            maxWidth: 1460,
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
          }}
        >
          {safeSteps.map((step, i) => {
            const startAt = Math.round(i * perStep);
            const doneAt = Math.round((i + 0.72) * perStep);
            const isStarted = t >= startAt;
            const isDone = t >= doneAt;
            const rowEnter = spring({
              frame: Math.max(0, t - startAt),
              fps,
              config: { damping: 20, stiffness: 170, mass: 0.8 },
            });
            const checkP = interpolate(t, [doneAt, doneAt + 8], [0, 1], {
              ...CLAMP,
              easing: Easing.out(Easing.cubic),
            });
            const spinDeg = (t - startAt) * 14;

            return (
              <div
                key={`${i}-${step.label}`}
                style={{
                  height: 92,
                  padding: '0 32px',
                  borderRadius: 18,
                  backgroundColor: isDone
                    ? isDark
                      ? 'rgba(34, 197, 94, 0.12)'
                      : 'rgba(22, 163, 74, 0.08)'
                    : palette.surface,
                  border: isDone
                    ? `1.5px solid ${palette.success}`
                    : isStarted
                      ? `1.5px solid ${palette.accent}`
                      : `1px solid ${palette.surfaceBorder}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 24,
                  opacity: isStarted ? 0.25 + 0.75 * rowEnter : 0.28,
                  transform: `translateY(${((1 - (isStarted ? rowEnter : 0)) * 16).toFixed(
                    2,
                  )}px)`,
                  boxSizing: 'border-box',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: '50%',
                      backgroundColor: isDone ? palette.success : 'transparent',
                      border: isDone
                        ? 'none'
                        : isStarted
                          ? `3px solid ${palette.accent}33`
                          : `2px solid ${palette.surfaceBorder}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      position: 'relative',
                      flexShrink: 0,
                    }}
                  >
                    {isDone ? (
                      <svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                        <path
                          d="M5 12.5 L10 17.5 L19 7.5"
                          stroke="#FFFFFF"
                          strokeWidth={3.2}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeDasharray={26}
                          strokeDashoffset={26 * (1 - checkP)}
                        />
                      </svg>
                    ) : isStarted ? (
                      <div
                        style={{
                          position: 'absolute',
                          inset: -3,
                          borderRadius: '50%',
                          border: '3px solid transparent',
                          borderTopColor: palette.accent,
                          transform: `rotate(${spinDeg}deg)`,
                        }}
                      />
                    ) : null}
                  </div>

                  <div
                    style={{
                      fontSize: 36,
                      fontWeight: 700,
                      color: palette.ink,
                    }}
                  >
                    {step.label}
                  </div>
                </div>

                {step.resultTag ? (
                  <div
                    style={{
                      fontSize: 32,
                      fontWeight: 800,
                      color: isDone ? palette.success : palette.muted,
                      opacity: isDone ? checkP : 0,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {step.resultTag}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>

        <div
          style={{
            width: '100%',
            maxWidth: 1460,
            minHeight: 164,
            padding: '28px 38px',
            borderRadius: 20,
            backgroundColor: palette.surfaceAlt,
            border: `2px solid ${palette.accent}`,
            boxShadow: palette.shadow,
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            opacity: concludePop,
            transform: `translateY(${((1 - concludePop) * 20).toFixed(2)}px)`,
          }}
        >
          <div
            style={{
              fontSize: 32,
              fontWeight: 800,
              color: palette.accent,
            }}
          >
            {cfg.conclusionLabel}
          </div>
          <div
            style={{
              fontSize: 38,
              fontWeight: 800,
              lineHeight: 1.42,
              color: palette.ink,
            }}
          >
            <span>{streamedText}</span>
            {isStreaming ? (
              <span
                style={{
                  display: 'inline-block',
                  width: 5,
                  height: 36,
                  marginLeft: 6,
                  verticalAlign: 'middle',
                  backgroundColor: palette.accent,
                  opacity: Math.floor(t / 5) % 2 === 0 ? 1 : 0.2,
                }}
              />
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
