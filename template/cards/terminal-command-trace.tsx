import React, { useMemo } from 'react';
import {
  AbsoluteFill,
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
  durationInFrames: 126,
};

export type TerminalLogLine = {
  tag: string;
  text: string;
  tone?: 'info' | 'ok' | 'accent';
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_LOGS: TerminalLogLine[] = [
  { tag: '[1/3]', text: '已拉取待处理订单队列：120 条记录', tone: 'info' },
  { tag: '[2/3]', text: '正在校验核销凭证并自动回填流水...', tone: 'info' },
  { tag: '[OK]', text: '全部 120 单校验通过 · 0 异常拦截', tone: 'ok' },
  { tag: '[DONE]', text: '执行完毕：累计耗时 3.4s（节省人工 2.5 小时）', tone: 'accent' },
];

export const CONFIG = {
  title: '一条命令跑完原本两小时的人工活',
  prompt: '~/workspace $',
  command: 'node run-batch.mjs --orders 120 --auto-verify',
  logs: DEFAULT_LOGS,
  summaryBadge: '全流程 3.4 秒跑完 · 准确率 100%',
  background: '#090D16',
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
  num_tick: {"dur":0.036,"f0":1320,"f1":880,"wave":"sine","toneVol":0.42,"toneDecay":72,"noiseF0":3400,"noiseF1":2200,"noiseQ":2,"noiseVol":0.18,"noiseDecay":95,"gain":0.62},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'key_mech', frame: 13, vol: 0.36, rate: 0.94 }, // 命令行字符键入波次 #1
  { name: 'key_mech', frame: 17, vol: 0.36, rate: 1.01 }, // 命令行字符键入波次 #2
  { name: 'key_mech', frame: 21, vol: 0.36, rate: 0.97 }, // 命令行字符键入波次 #3
  { name: 'key_mech', frame: 25, vol: 0.36, rate: 1.05 }, // 命令行字符键入波次 #4
  { name: 'key_mech', frame: 29, vol: 0.36, rate: 0.93 }, // 命令行字符键入波次 #5
  { name: 'key_mech', frame: 33, vol: 0.36, rate: 1.02 }, // 命令行字符键入波次 #6
  { name: 'key_mech', frame: 37, vol: 0.36, rate: 0.99 }, // 命令行字符键入波次 #7
  { name: 'key_mech', frame: 41, vol: 0.36, rate: 1.07 }, // 命令行字符键入波次 #8
  { name: 'key_enter', frame: 47, vol: 0.6 }, // 回车提交自动化脚本命令
  { name: 'num_tick', frame: 52, vol: 0.28 }, // 第 1 行执行日志状态回显
  { name: 'num_tick', frame: 62, vol: 0.28 }, // 第 2 行执行日志状态回显
  { name: 'num_tick', frame: 72, vol: 0.28 }, // 第 3 行执行日志状态回显
  { name: 'check_ok', frame: 88, vol: 0.68 }, // 底部绿金 100% 交付横幅弹出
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

export default function TerminalCommandTrace(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const logs = (cfg.logs.length >= 2 ? cfg.logs : DEFAULT_LOGS).slice(0, 5);

  const winPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 155 },
  });

  const chars = Array.from(cfg.command);
  const typedLen = Math.floor(
    interpolate(frame, [12, 46], [0, chars.length], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }),
  );
  const visibleCmd = chars.slice(0, typedLen).join('');
  const cursorVisible = frame >= 10 && frame < 52 && frame % 14 < 8;

  const badgePop = spring({
    frame: Math.max(0, frame - 88),
    fps,
    config: { damping: 14, stiffness: 185 },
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
          background: 'radial-gradient(ellipse 85% 75% at 50% 42%, #131D31 0%, #070A12 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 84,
            left: 160,
            right: 160,
            fontSize: 58,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: winPop,
            transform: `translateY(${(1 - winPop) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Terminal Window */}
        <div
          style={{
            position: 'absolute',
            left: 160,
            right: 160,
            top: 205,
            height: 580,
            borderRadius: 24,
            background: '#0D131F',
            border: '1.5px solid rgba(56, 189, 248, 0.28)',
            boxShadow: '0 28px 80px rgba(0, 0, 0, 0.62)',
            overflow: 'hidden',
            opacity: winPop,
            transform: `scale(${0.94 + 0.06 * winPop})`,
          }}
        >
          {/* Title Bar */}
          <div
            style={{
              height: 68,
              background: '#161F33',
              borderBottom: '1px solid rgba(148, 163, 184, 0.14)',
              display: 'flex',
              alignItems: 'center',
              padding: '0 30px',
              gap: 12,
            }}
          >
            <span style={{ width: 16, height: 16, borderRadius: '50%', background: '#EF4444' }} />
            <span style={{ width: 16, height: 16, borderRadius: '50%', background: '#F59E0B' }} />
            <span style={{ width: 16, height: 16, borderRadius: '50%', background: '#10B981' }} />
            <span
              style={{
                marginLeft: 20,
                fontFamily: cfg.monoFontFamily,
                fontSize: 22,
                fontWeight: 700,
                color: '#94A3B8',
              }}
            >
              automation-runner — zsh
            </span>
          </div>

          {/* Terminal Body */}
          <div style={{ padding: '40px 48px', display: 'flex', flexDirection: 'column', gap: 26 }}>
            {/* Prompt + Command */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
              <span
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 32,
                  fontWeight: 800,
                  color: '#34D399',
                }}
              >
                {cfg.prompt}
              </span>
              <span
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 32,
                  fontWeight: 700,
                  color: '#F8FAFC',
                }}
              >
                {visibleCmd}
                {cursorVisible ? (
                  <span
                    style={{
                      display: 'inline-block',
                      width: 16,
                      height: 34,
                      background: '#FACC15',
                      verticalAlign: 'middle',
                      marginLeft: 6,
                    }}
                  />
                ) : null}
              </span>
            </div>

            {/* Output Logs */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 22, marginTop: 10 }}>
              {logs.map((lg, idx) => {
                const start = 50 + idx * 10;
                const lp = spring({
                  frame: Math.max(0, frame - start),
                  fps,
                  config: { damping: 18, stiffness: 180 },
                });
                const tagColor =
                  lg.tone === 'ok'
                    ? '#34D399'
                    : lg.tone === 'accent'
                      ? '#FACC15'
                      : '#38BDF8';
                const textColor = lg.tone === 'accent' ? '#FEF08A' : '#CBD5E1';

                return (
                  <div
                    key={`tl-${idx}`}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 18,
                      opacity: lp,
                      transform: `translateX(${(1 - lp) * 16}px)`,
                    }}
                  >
                    <span
                      style={{
                        fontFamily: cfg.monoFontFamily,
                        fontSize: 28,
                        fontWeight: 900,
                        color: tagColor,
                        minWidth: 112,
                      }}
                    >
                      {lg.tag}
                    </span>
                    <span
                      style={{
                        fontSize: 30,
                        fontWeight: lg.tone === 'accent' ? 900 : 600,
                        color: textColor,
                      }}
                    >
                      {lg.text}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Verdict Pill */}
        <div
          style={{
            position: 'absolute',
            left: 160,
            right: 160,
            top: 822,
            height: 108,
            borderRadius: 20,
            background: 'linear-gradient(90deg, #065F46 0%, #047857 100%)',
            border: '2.5px solid #34D399',
            boxShadow: '0 20px 50px rgba(16, 185, 129, 0.28)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 40,
            fontWeight: 900,
            color: '#FFFFFF',
            opacity: badgePop,
            transform: `translateY(${(1 - badgePop) * 16}px)`,
          }}
        >
          {cfg.summaryBadge}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
