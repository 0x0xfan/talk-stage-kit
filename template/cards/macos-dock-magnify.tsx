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

export type DockTool = {
  abbr: string;
  name: string;
  role: string;
  metric: string;
  note: string;
  color: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_TOOLS: DockTool[] = [
  {
    abbr: 'SPY',
    name: '选品词根雷达',
    role: '抓取长尾蓝海词',
    metric: '5 分钟出表',
    note: '自动剔除红海高竞争大词，只留转化高的精准长尾需求',
    color: '#38BDF8',
  },
  {
    abbr: 'AI',
    name: '智能话术助手',
    role: '自动生成高转化文案',
    metric: '点击 +42%',
    note: '针对不同买家痛点生成 3 套首屏钩子，无需人工瞎猜',
    color: '#A78BFA',
  },
  {
    abbr: 'PRC',
    name: '动态毛利计算器',
    role: '实时比对上游底价',
    metric: '保底 45% 利',
    note: '自动扣除通道与技术费，低于安全毛利线直接预警',
    color: '#FBBF24',
  },
  {
    abbr: 'BOT',
    name: 'API 自动履约引擎',
    role: '24 小时无人值守发码',
    metric: '1.8 秒交付',
    note: '核心王牌工具：买家付款瞬间自动回调核销并回执，零人工盯盘',
    color: '#10B981',
  },
  {
    abbr: 'LED',
    name: '云端对账台账',
    role: '每日流水自动归档',
    metric: '0 漏算',
    note: '每笔收入成本纯利自动落账，月底不用对着表格对半天',
    color: '#F472B6',
  },
  {
    abbr: 'CRM',
    name: '老客复购提醒器',
    role: '到期前自动续费触达',
    metric: '复购 52%',
    note: '在会员到期前 3 天温和提醒续费，把一锤子变成长期现金流',
    color: '#FB923C',
  },
];

export const CONFIG = {
  title: '整套自动化流水线，核心就靠这 6 个效率工具',
  tools: DEFAULT_TOOLS,
  targetIdx: 3,
  background: '#080D18',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.6,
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
  num_tick: {"dur":0.036,"f0":1320,"f1":880,"wave":"sine","toneVol":0.42,"toneDecay":72,"noiseF0":3400,"noiseF1":2200,"noiseQ":2,"noiseVol":0.18,"noiseDecay":95,"gain":0.62},
  mouse_click: {"dur":0.038,"f0":1100,"f1":340,"wave":"triangle","toneVol":0.32,"toneDecay":74,"noiseF0":2500,"noiseF1":1100,"noiseQ":1.7,"noiseVol":0.44,"noiseDecay":86,"gain":0.68},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'num_tick', frame: 24, vol: 0.3, rate: 0.95 }, // Dock 工具图标波浪放大 #1
  { name: 'num_tick', frame: 40, vol: 0.3, rate: 1.02 }, // Dock 工具图标波浪放大 #2
  { name: 'num_tick', frame: 56, vol: 0.3, rate: 1.08 }, // Dock 工具图标波浪放大 #3
  { name: 'mouse_click', frame: 80, vol: 0.58 }, // 光标点中核心效率工具亮出详卡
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
}> = ({ volume = 0.6, overrides }) => {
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

export default function MacosDockMagnify(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const tools = (cfg.tools.length >= 5 ? cfg.tools : DEFAULT_TOOLS).slice(0, 6);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const dockPop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 15, stiffness: 165 },
  });

  // Sweeping dock hover index: 0 -> 5 -> targetIdx (3)
  const sweepVal =
    frame < 64
      ? interpolate(frame, [18, 64], [0, tools.length - 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.inOut(Easing.cubic),
        })
      : interpolate(frame, [64, 84], [tools.length - 1, cfg.targetIdx], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.out(Easing.cubic),
        });

  const activeIdx = Math.max(0, Math.min(tools.length - 1, Math.round(sweepVal)));
  const activeTool = tools[activeIdx];
  const isLocked = frame >= 82;

  const lockPhase = interpolate(frame, [80, 96], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const iconBase = 138;
  const iconGap = 42;
  const dockContentW = tools.length * iconBase + (tools.length - 1) * iconGap;
  const dockStartX = (1920 - dockContentW) / 2;
  const dockTop = 766;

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
            'radial-gradient(ellipse 80% 70% at 50% 45%, #16223A 0%, #080D18 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 72,
            left: 120,
            right: 120,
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

        {/* Center active tool spotlight card */}
        <div
          style={{
            position: 'absolute',
            left: 330,
            top: 230,
            width: 1260,
            height: 410,
            borderRadius: 30,
            background:
              'linear-gradient(155deg, rgba(30,41,59,0.86) 0%, rgba(15,23,42,0.96) 100%)',
            border: `2.5px solid ${activeTool.color}${isLocked ? 'EE' : '77'}`,
            boxShadow: `0 26px 70px rgba(0,0,0,0.5), 0 0 ${24 + lockPhase * 32}px ${activeTool.color}33`,
            padding: '44px 52px',
            boxSizing: 'border-box',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 48,
            opacity: dockPop,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 36, flex: 1 }}>
            <div
              style={{
                width: 152,
                height: 152,
                borderRadius: 34,
                background: `linear-gradient(145deg, ${activeTool.color}, ${activeTool.color}99)`,
                boxShadow: `0 18px 42px ${activeTool.color}44`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: cfg.monoFontFamily,
                fontSize: 44,
                fontWeight: 900,
                color: '#0B1120',
                flexShrink: 0,
              }}
            >
              {activeTool.abbr}
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <span
                  style={{
                    padding: '5px 16px',
                    borderRadius: 999,
                    background: `${activeTool.color}22`,
                    color: activeTool.color,
                    fontSize: 20,
                    fontWeight: 900,
                  }}
                >
                  {isLocked ? '★ 最核心引擎' : `工具 0${activeIdx + 1}`}
                </span>
                <span style={{ fontSize: 24, fontWeight: 700, color: '#94A3B8' }}>
                  {activeTool.role}
                </span>
              </div>

              <div
                style={{
                  fontSize: 48,
                  fontWeight: 900,
                  color: '#F8FAFC',
                  marginTop: 12,
                }}
              >
                {activeTool.name}
              </div>
              <div
                style={{
                  fontSize: 25,
                  fontWeight: 600,
                  color: '#CBD5E1',
                  marginTop: 12,
                  lineHeight: 1.45,
                }}
              >
                {activeTool.note}
              </div>
            </div>
          </div>

          <div
            style={{
              textAlign: 'right',
              paddingLeft: 36,
              borderLeft: '1.5px solid rgba(148,163,184,0.2)',
              flexShrink: 0,
            }}
          >
            <div style={{ fontSize: 21, fontWeight: 700, color: '#94A3B8' }}>
              实测效率增益
            </div>
            <div
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 54,
                fontWeight: 900,
                color: activeTool.color,
                marginTop: 10,
              }}
            >
              {activeTool.metric}
            </div>
          </div>
        </div>

        {/* Frosted glass macOS Dock tray (no overflow:hidden so icons lift cleanly) */}
        <div
          style={{
            position: 'absolute',
            left: dockStartX - 64,
            top: dockTop + 26,
            width: dockContentW + 128,
            height: 164,
            borderRadius: 36,
            background: 'rgba(30, 41, 59, 0.58)',
            border: '1.5px solid rgba(255, 255, 255, 0.16)',
            boxShadow: '0 24px 60px rgba(0, 0, 0, 0.55)',
            opacity: dockPop,
            transform: `translateY(${(1 - dockPop) * 32}px)`,
          }}
        />

        {/* 6 Dock icons with Gaussian wave magnification */}
        {tools.map((tl, idx) => {
          const dist = Math.abs(sweepVal - idx);
          const wave = Math.exp(-(dist * dist) / 0.9);
          const mag = 1 + wave * 0.44;
          const liftY = -wave * 34;
          const cx = dockStartX + idx * (iconBase + iconGap) + iconBase / 2;
          const isAct = idx === activeIdx;

          return (
            <React.Fragment key={`dk-${idx}`}>
              <div
                style={{
                  position: 'absolute',
                  left: cx - iconBase / 2,
                  top: dockTop,
                  width: iconBase,
                  height: iconBase,
                  borderRadius: 30,
                  background: `linear-gradient(145deg, ${tl.color}, ${tl.color}AA)`,
                  border: isAct
                    ? '3px solid #FFFFFF'
                    : '1.5px solid rgba(255,255,255,0.28)',
                  boxShadow: isAct
                    ? `0 20px 44px ${tl.color}66`
                    : '0 10px 24px rgba(0,0,0,0.4)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 34,
                  fontWeight: 900,
                  color: '#0B1120',
                  opacity: dockPop,
                  transform: `translateY(${(1 - dockPop) * 32 + liftY}px) scale(${mag})`,
                  zIndex: isAct ? 15 : 5,
                }}
              >
                {tl.abbr}
              </div>

              {/* Active indicator dot below icon */}
              <div
                style={{
                  position: 'absolute',
                  left: cx - 5,
                  top: dockTop + 162,
                  width: 10,
                  height: 10,
                  borderRadius: '50%',
                  background: isAct ? tl.color : 'rgba(148,163,184,0.35)',
                  opacity: dockPop,
                }}
              />
            </React.Fragment>
          );
        })}
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
