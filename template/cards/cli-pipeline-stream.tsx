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

export type CliStage = {
  step: string;
  label: string;
  ms: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_STAGES: CliStage[] = [
  { step: '[1/4]', label: '拉取上游实时报价表', ms: '340ms' },
  { step: '[2/4]', label: '过滤低毛利与缺货 SKU', ms: '520ms' },
  { step: '[3/4]', label: '重算净利率并自动改价', ms: '680ms' },
  { step: '[4/4]', label: '推送至多端自动履约池', ms: '790ms' },
];

export const CONFIG = {
  title: '一条终端流水线命令，自动跑完四道苦力活',
  command: '$ auto-kit pipeline --sync --filter-margin=35',
  stages: DEFAULT_STAGES,
  jsonPairs: [
    ['scannedTotal', '1,420'],
    ['qualifiedItems', '68'],
    ['avgMarginPct', '"54.2%"'],
    ['syncStatus', '"ALL_LIVE"'],
  ],
  summaryLine: '✓ Pipeline finished in 2.33s (0 errors)',
  background: '#070B12',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.66,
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
  key_enter: {"dur":0.088,"f0":380,"f1":110,"wave":"triangle","toneVol":0.48,"toneDecay":34,"f2":960,"f2Vol":0.18,"f2Delay":0.014,"f2Decay":55,"noiseF0":2100,"noiseF1":800,"noiseQ":1.3,"noiseVol":0.38,"noiseDecay":44,"gain":0.78},
  key_mech: {"dur":0.048,"f0":620,"f1":190,"wave":"triangle","toneVol":0.34,"toneDecay":58,"noiseF0":2800,"noiseF1":1400,"noiseQ":1.5,"noiseVol":0.48,"noiseDecay":72,"gain":0.72},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'key_enter', frame: 14, vol: 0.5 }, // 启动 CLI 流水线任务
  { name: 'key_mech', frame: 28, vol: 0.36, rate: 0.96 }, // JSON 清洗结果行 #1 吐出
  { name: 'key_mech', frame: 43, vol: 0.36, rate: 1.01 }, // JSON 清洗结果行 #2 吐出
  { name: 'key_mech', frame: 58, vol: 0.36, rate: 1.05 }, // JSON 清洗结果行 #3 吐出
  { name: 'key_mech', frame: 73, vol: 0.36, rate: 1.09 }, // JSON 清洗结果行 #4 吐出
  { name: 'check_ok', frame: 82, vol: 0.64 }, // 全量入库完成汇总亮灯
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
}> = ({ volume = 0.66, overrides }) => {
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

export default function CliPipelineStream(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const termPop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 16, stiffness: 160 },
  });

  const donePop = spring({
    frame: Math.max(0, frame - 82),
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
          background:
            'radial-gradient(ellipse 85% 75% at 50% 45%, #121B2E 0%, #070B12 80%)',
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

        {/* Split-pane terminal window */}
        <div
          style={{
            position: 'absolute',
            left: 110,
            top: 204,
            width: 1700,
            height: 756,
            borderRadius: 24,
            background: '#0D131F',
            border: '1.5px solid rgba(148,163,184,0.26)',
            boxShadow: '0 30px 76px rgba(0,0,0,0.65)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            opacity: termPop,
            transform: `translateY(${(1 - termPop) * 20}px)`,
          }}
        >
          {/* Terminal top bar */}
          <div
            style={{
              height: 76,
              background: '#161F30',
              borderBottom: '1px solid rgba(148,163,184,0.18)',
              padding: '0 32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ width: 15, height: 15, borderRadius: '50%', background: '#EF4444' }} />
              <span style={{ width: 15, height: 15, borderRadius: '50%', background: '#F59E0B' }} />
              <span style={{ width: 15, height: 15, borderRadius: '50%', background: '#10B981' }} />
              <span
                style={{
                  marginLeft: 18,
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 23,
                  fontWeight: 800,
                  color: '#38BDF8',
                }}
              >
                {cfg.command}
              </span>
            </div>
            <span
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 19,
                fontWeight: 800,
                color: '#34D399',
              }}
            >
              zsh · worker-01
            </span>
          </div>

          {/* Two panes */}
          <div style={{ flex: 1, display: 'flex' }}>
            {/* Left pane: 4 pipeline stages */}
            <div
              style={{
                flex: 1.12,
                borderRight: '1.5px solid rgba(148,163,184,0.16)',
                padding: '34px 36px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
                {cfg.stages.map((st, si) => {
                  const sStart = 14 + si * 15;
                  const sEnd = sStart + 16;
                  const prog = interpolate(frame, [sStart, sEnd], [0, 1], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                    easing: Easing.out(Easing.cubic),
                  });
                  const isDone = prog >= 0.99;
                  const isStarted = prog > 0.02;

                  return (
                    <div
                      key={`cli-s-${si}`}
                      style={{
                        opacity: isStarted ? 1 : 0.28,
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginBottom: 12,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <span
                            style={{
                              fontFamily: cfg.monoFontFamily,
                              fontSize: 23,
                              fontWeight: 900,
                              color: isDone ? '#34D399' : '#38BDF8',
                            }}
                          >
                            {st.step}
                          </span>
                          <span
                            style={{
                              fontSize: 27,
                              fontWeight: 800,
                              color: '#F1F5F9',
                            }}
                          >
                            {st.label}
                          </span>
                        </div>
                        <span
                          style={{
                            fontFamily: cfg.monoFontFamily,
                            fontSize: 21,
                            fontWeight: 800,
                            color: isDone ? '#34D399' : '#64748B',
                          }}
                        >
                          {isDone ? `✓ ${st.ms}` : `${Math.round(prog * 100)}%`}
                        </span>
                      </div>

                      <div
                        style={{
                          height: 16,
                          borderRadius: 8,
                          background: 'rgba(148,163,184,0.14)',
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            height: '100%',
                            width: `${(prog * 100).toFixed(1)}%`,
                            borderRadius: 8,
                            background: isDone
                              ? 'linear-gradient(90deg, #10B981, #34D399)'
                              : 'linear-gradient(90deg, #2563EB, #38BDF8)',
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div
                style={{
                  padding: '16px 24px',
                  borderRadius: 14,
                  background: 'rgba(16,185,129,0.14)',
                  border: '1.5px solid rgba(52,211,153,0.45)',
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 23,
                  fontWeight: 900,
                  color: '#34D399',
                  opacity: donePop,
                  transform: `translateY(${(1 - donePop) * 10}px)`,
                }}
              >
                {cfg.summaryLine}
              </div>
            </div>

            {/* Right pane: Live JSON output */}
            <div
              style={{
                flex: 0.88,
                background: '#090D16',
                padding: '34px 38px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 20,
                    fontWeight: 800,
                    color: '#64748B',
                    marginBottom: 22,
                  }}
                >
                  // 实时结构化输出 · output.json
                </div>
                <div
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 28,
                    fontWeight: 700,
                    color: '#94A3B8',
                    lineHeight: 1.9,
                  }}
                >
                  <div>{'{'}</div>
                  {cfg.jsonPairs.map(([jk, jv], ji) => {
                    const jp = spring({
                      frame: Math.max(0, frame - (28 + ji * 15)),
                      fps,
                      config: { damping: 16, stiffness: 175 },
                    });
                    return (
                      <div
                        key={`jp-${ji}`}
                        style={{
                          paddingLeft: 32,
                          opacity: jp,
                          transform: `translateX(${(1 - jp) * 16}px)`,
                        }}
                      >
                        <span style={{ color: '#7DD3FC' }}>{`"${jk}"`}</span>
                        <span style={{ color: '#64748B' }}>: </span>
                        <span
                          style={{
                            color: ji >= 2 ? '#34D399' : '#FBBF24',
                            fontWeight: 900,
                          }}
                        >
                          {jv}
                        </span>
                        {ji < cfg.jsonPairs.length - 1 ? ',' : ''}
                      </div>
                    );
                  })}
                  <div>{'}'}</div>
                </div>
              </div>

              <div
                style={{
                  borderRadius: 18,
                  background: 'rgba(30,41,59,0.72)',
                  border: '1px solid rgba(148,163,184,0.2)',
                  padding: '22px 26px',
                  opacity: donePop,
                }}
              >
                <div style={{ fontSize: 21, fontWeight: 700, color: '#94A3B8' }}>
                  人工等价工时对比
                </div>
                <div
                  style={{
                    fontSize: 32,
                    fontWeight: 900,
                    color: '#FACC15',
                    marginTop: 6,
                  }}
                >
                  2.5 小时手工 → 2.33 秒搞定
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
