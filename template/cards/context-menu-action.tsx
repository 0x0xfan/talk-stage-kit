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
  durationInFrames: 126,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '不用手动算半天，右键点一下直接自动跑完',
  tableRows: [
    { name: '旗舰数字年卡 · 自动发码版', cost: '¥38.00', tag: '高频刚需' },
    { name: '专业协作工具 · 月度直充', cost: '¥14.20', tag: '推荐测算', target: true },
    { name: '企业团队 5 席位 · 年付包', cost: '¥188.00', tag: '高客单' },
  ],
  menuItems: [
    '复制商品链接',
    '查看历史波动曲线',
    '⚡ 一键测算毛利并自动上架',
    '导出 CSV 明细表',
  ],
  resultTitle: '自动测算与上架已执行',
  resultMetric: '净利率 58.4%',
  resultRows: [
    ['建议前端售价', '¥34.10（卡在黄金心理区间）'],
    ['自动利润锁死', '每单保底净赚 ¥19.90'],
    ['同步上架状态', '✓ 已推送至 3 个自动渠道'],
  ],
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
  mouse_click: {"dur":0.038,"f0":1100,"f1":340,"wave":"triangle","toneVol":0.32,"toneDecay":74,"noiseF0":2500,"noiseF1":1100,"noiseQ":1.7,"noiseVol":0.44,"noiseDecay":86,"gain":0.68},
  num_tick: {"dur":0.036,"f0":1320,"f1":880,"wave":"sine","toneVol":0.42,"toneDecay":72,"noiseF0":3400,"noiseF1":2200,"noiseQ":2,"noiseVol":0.18,"noiseDecay":95,"gain":0.62},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'mouse_click', frame: 18, vol: 0.5, rate: 0.9 }, // 鼠标右键唤醒毛玻璃快捷菜单
  { name: 'num_tick', frame: 34, vol: 0.28 }, // 光标下移滑过菜单项
  { name: 'mouse_click', frame: 52, vol: 0.66, rate: 1.06 }, // 左键点击「一键批量测算」
  { name: 'check_ok', frame: 60, vol: 0.64 }, // 弹出绿色自动生成结果面板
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

export default function ContextMenuAction(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const basePop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 16, stiffness: 160 },
  });

  // Context menu pops at f18
  const menuPop = spring({
    frame: Math.max(0, frame - 18),
    fps,
    config: { damping: 14, stiffness: 200 },
  });

  // Hover moves from item 0 to item 2 (f26..48)
  const hoverStep = interpolate(frame, [26, 48], [0, 2], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const hoverIdx = Math.round(hoverStep);

  // Click ripple at f52
  const clickP = interpolate(frame, [50, 66], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Result drawer pops at f58
  const resPop = spring({
    frame: Math.max(0, frame - 58),
    fps,
    config: { damping: 14, stiffness: 175 },
  });

  const menuFadeOut = interpolate(frame, [62, 74], [1, 0.25], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const menuX = 480;
  const menuY = 470;
  const itemH = 68;
  const cursorX = menuX + 260;
  const cursorY = menuY + 24 + hoverStep * itemH + 34;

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
            'radial-gradient(ellipse 85% 75% at 45% 45%, #162238 0%, #0B1120 78%)',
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

        {/* Left data table card */}
        <div
          style={{
            position: 'absolute',
            left: 110,
            top: 210,
            width: 960,
            height: 730,
            borderRadius: 24,
            background: '#0F172A',
            border: '1.5px solid rgba(148,163,184,0.22)',
            boxShadow: '0 22px 54px rgba(0,0,0,0.45)',
            padding: '32px 34px',
            boxSizing: 'border-box',
            opacity: basePop,
            transform: `translateY(${(1 - basePop) * 18}px)`,
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 24,
            }}
          >
            <span style={{ fontSize: 27, fontWeight: 900, color: '#E2E8F0' }}>
              货源选品池列表
            </span>
            <span
              style={{
                fontSize: 20,
                fontWeight: 700,
                color: '#94A3B8',
              }}
            >
              右键选中项即可触发动作
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {cfg.tableRows.map((row, ri) => {
              const isTgt = Boolean(row.target);
              return (
                <div
                  key={`tr-${ri}`}
                  style={{
                    height: 152,
                    borderRadius: 18,
                    background: isTgt
                      ? 'rgba(37, 99, 235, 0.16)'
                      : 'rgba(30, 41, 59, 0.68)',
                    border: isTgt
                      ? '2px solid #3B82F6'
                      : '1px solid rgba(148,163,184,0.14)',
                    padding: '0 28px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <div>
                    <span
                      style={{
                        padding: '4px 12px',
                        borderRadius: 999,
                        background: isTgt ? '#2563EB' : 'rgba(148,163,184,0.18)',
                        color: '#FFFFFF',
                        fontSize: 18,
                        fontWeight: 800,
                      }}
                    >
                      {row.tag}
                    </span>
                    <div
                      style={{
                        fontSize: 28,
                        fontWeight: 900,
                        color: '#F8FAFC',
                        marginTop: 10,
                      }}
                    >
                      {row.name}
                    </div>
                  </div>
                  <div
                    style={{
                      fontFamily: cfg.monoFontFamily,
                      fontSize: 38,
                      fontWeight: 900,
                      color: isTgt ? '#60A5FA' : '#CBD5E1',
                    }}
                  >
                    {row.cost}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Frosted glass right-click context menu */}
        <div
          style={{
            position: 'absolute',
            left: menuX,
            top: menuY,
            width: 470,
            borderRadius: 20,
            background: 'rgba(30, 41, 59, 0.96)',
            border: '1.5px solid rgba(148, 163, 184, 0.35)',
            boxShadow: '0 28px 64px rgba(0, 0, 0, 0.65)',
            padding: '18px 14px',
            boxSizing: 'border-box',
            zIndex: 15,
            opacity: menuPop * menuFadeOut,
            transform: `scale(${0.86 + 0.14 * menuPop})`,
            transformOrigin: 'top left',
          }}
        >
          {cfg.menuItems.map((item, mi) => {
            const isHover = mi === hoverIdx;
            const isAction = mi === 2;
            return (
              <div
                key={`cm-${mi}`}
                style={{
                  height: itemH,
                  borderRadius: 12,
                  padding: '0 20px',
                  display: 'flex',
                  alignItems: 'center',
                  background: isHover
                    ? isAction
                      ? '#2563EB'
                      : 'rgba(148, 163, 184, 0.16)'
                    : 'transparent',
                  color: isHover ? '#FFFFFF' : isAction ? '#93C5FD' : '#CBD5E1',
                  fontSize: 24,
                  fontWeight: isAction ? 900 : 700,
                }}
              >
                {item}
              </div>
            );
          })}
        </div>

        {/* Click ripple & pointer cursor */}
        {frame >= 18 && frame <= 68 && (
          <>
            {clickP > 0 && clickP < 1 && (
              <div
                style={{
                  position: 'absolute',
                  left: cursorX - 36,
                  top: cursorY - 36,
                  width: 72,
                  height: 72,
                  borderRadius: '50%',
                  border: '4px solid #60A5FA',
                  transform: `scale(${0.4 + clickP * 1.3})`,
                  opacity: 1 - clickP,
                  zIndex: 25,
                }}
              />
            )}
            <svg
              width={44}
              height={44}
              viewBox="0 0 24 24"
              style={{
                position: 'absolute',
                left: cursorX,
                top: cursorY,
                zIndex: 30,
                filter: 'drop-shadow(0 6px 12px rgba(0,0,0,0.6))',
              }}
            >
              <path
                d="M4 2 L20 11 L13 13 L10 20 Z"
                fill="#FFFFFF"
                stroke="#0F172A"
                strokeWidth={1.8}
              />
            </svg>
          </>
        )}

        {/* Right execution result panel */}
        <div
          style={{
            position: 'absolute',
            left: 1110,
            top: 210,
            width: 700,
            height: 730,
            borderRadius: 24,
            background:
              'linear-gradient(155deg, rgba(16,185,129,0.2) 0%, rgba(15,23,42,0.96) 72%)',
            border: '2.5px solid #10B981',
            boxShadow: '0 26px 64px rgba(16,185,129,0.2)',
            padding: '42px 42px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            opacity: resPop,
            transform: `translateX(${(1 - resPop) * 36}px) scale(${0.94 + 0.06 * resPop})`,
          }}
        >
          <div>
            <div
              style={{
                display: 'inline-block',
                padding: '6px 18px',
                borderRadius: 999,
                background: 'rgba(16,185,129,0.2)',
                border: '1px solid #34D399',
                color: '#34D399',
                fontSize: 21,
                fontWeight: 900,
              }}
            >
              ✓ 动作触发成功
            </div>
            <div
              style={{
                fontSize: 38,
                fontWeight: 900,
                color: '#F8FAFC',
                marginTop: 18,
              }}
            >
              {cfg.resultTitle}
            </div>
            <div
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 72,
                fontWeight: 900,
                color: '#34D399',
                marginTop: 18,
                lineHeight: 1.05,
              }}
            >
              {cfg.resultMetric}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {cfg.resultRows.map(([k, v], ri) => (
              <div
                key={`rr-${ri}`}
                style={{
                  borderRadius: 16,
                  background: 'rgba(15, 23, 42, 0.85)',
                  border: '1px solid rgba(148,163,184,0.2)',
                  padding: '22px 26px',
                }}
              >
                <div style={{ fontSize: 20, fontWeight: 700, color: '#94A3B8' }}>
                  {k}
                </div>
                <div
                  style={{
                    fontSize: 26,
                    fontWeight: 900,
                    color: '#F1F5F9',
                    marginTop: 6,
                  }}
                >
                  {v}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
