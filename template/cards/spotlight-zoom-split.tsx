import React, { useMemo } from 'react';
import {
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
  durationInFrames: 210,
};

export type SpotlightMarkerType = 'yellow-brush' | 'red-circle' | 'highlight-box' | 'red-underline' | 'none';

export type SpotlightStop = {
  atFrame: number;
  focusX: number;
  focusY: number;
  zoom: number;
  box: { x: number; y: number; w: number; h: number };
  markerType: SpotlightMarkerType;
  leftValue: string;
  leftNote: string;
  tone: 'ink' | 'red' | 'green';
};

export const CONFIG = {
  bgTop: '#F7F9FC',
  bgMid: '#EEF2F7',
  bgBot: '#E3EAF3',
  ink: '#18181B',
  muted: '#475569',
  red: '#D9481E',
  circleRed: '#DC2626',
  green: '#15803D',
  yellow: '#FACC15',
  browserUrl: 'analytics.acme-saas.internal/q3-revenue',
  leadFrames: -6,
  showCursor: true,
  bottomFog: true,
  edgePad: 16,
  reportWidth: 760,
  reportHeight: 500,
  stops: [
    {
      atFrame: 0,
      focusX: 380,
      focusY: 224,
      zoom: 1.15,
      box: { x: 46, y: 202, w: 668, h: 44 },
      markerType: 'yellow-brush',
      leftValue: '¥18.4万',
      leftNote: '基础版 Q3 订阅基准额',
      tone: 'ink',
    },
    {
      atFrame: 69,
      focusX: 430,
      focusY: 324,
      zoom: 1.72,
      box: { x: 428, y: 310, w: 94, h: 34 },
      markerType: 'red-circle',
      leftValue: '124.8%',
      leftNote: '企业旗舰席位年扩购率',
      tone: 'red',
    },
    {
      atFrame: 138,
      focusX: 455,
      focusY: 376,
      zoom: 1.82,
      box: { x: 524, y: 358, w: 94, h: 34 },
      markerType: 'highlight-box',
      leftValue: '+42.6%',
      leftNote: '续费净毛利同比跃升',
      tone: 'green',
    },
  ] as SpotlightStop[],

  sfxVolume: 0.6,
  sfxOverrides: {} as Record<string, string>,
};

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

function evaluateCamera(
  frame: number,
  stops: SpotlightStop[],
  imgW: number,
  imgH: number,
  viewW: number,
  viewH: number,
  edgePad: number,
  leadFrames: number,
) {
  const baseScale = Math.max(viewW / imgW, viewH / imgH);
  let activeIndex = 0;
  for (let i = 0; i < stops.length; i += 1) {
    if (frame >= stops[i].atFrame + leadFrames) {
      activeIndex = i;
    }
  }
  const activeStop = stops[activeIndex];

  const times: number[] = [];
  const xs: number[] = [];
  const ys: number[] = [];
  const zs: number[] = [];
  const pushKf = (t: number, x: number, y: number, z: number) => {
    const safeT = times.length === 0 ? Math.round(t) : Math.max(times[times.length - 1] + 1, Math.round(t));
    times.push(safeT);
    xs.push(x);
    ys.push(y);
    zs.push(Math.max(baseScale, z));
  };

  for (let i = 0; i < stops.length; i += 1) {
    const cur = stops[i];
    const curZ = baseScale * cur.zoom;
    const curAt = Math.max(0, Math.round(cur.atFrame));
    if (i === 0) {
      pushKf(curAt, cur.focusX, cur.focusY, curZ);
    }
    const next = i + 1 < stops.length ? stops[i + 1] : null;
    if (next) {
      const nextAt = Math.max(curAt + 14, Math.round(next.atFrame));
      const panDur = Math.min(26, Math.max(12, Math.round((nextAt - curAt) * 0.32)));
      const moveStart = Math.max(times[times.length - 1] + 2, nextAt - panDur);
      pushKf(moveStart, cur.focusX, cur.focusY, curZ * 1.03);
      pushKf(nextAt, next.focusX, next.focusY, baseScale * next.zoom);
    } else {
      pushKf(Math.max(times[times.length - 1] + 12, meta.durationInFrames), cur.focusX, cur.focusY, curZ * 1.04);
    }
  }

  const ease = Easing.inOut(Easing.cubic);
  const focusX = interpolate(frame, times, xs, { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease });
  const focusY = interpolate(frame, times, ys, { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease });
  const zoom = interpolate(frame, times, zs, { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease });

  const minTx = Math.min(0, viewW - imgW * zoom);
  const minTy = Math.min(0, viewH - imgH * zoom);
  const rawTx = viewW * 0.5 - focusX * zoom;
  const rawTy = viewH * 0.5 - focusY * zoom;
  const tx = Math.max(minTx + Math.min(0, edgePad), Math.min(0, rawTx));
  const ty = Math.max(minTy, Math.min(0, rawTy));

  const markerStart = activeStop.atFrame + 8;
  const markerProgress = interpolate(frame, [markerStart, markerStart + 14], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const calloutStart = activeStop.atFrame + leadFrames;
  const calloutProgress = interpolate(frame, [calloutStart, calloutStart + 12], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  return { focusX, focusY, zoom, baseScale, tx, ty, activeIndex, activeStop, markerProgress, calloutProgress };
}

const SaasReportSheet: React.FC<{ width: number; height: number }> = ({ width, height }) => {
  const rows = [
    { plan: '基础版 · Starter', seats: '12 席位', arr: '¥18.4 万', ndr: '102.4%', margin: '+14.2%', tag: '基准' },
    { plan: '成长版 · Growth', seats: '48 席位', arr: '¥196.0 万', ndr: '114.6%', margin: '+28.5%', tag: '稳健' },
    { plan: '企业旗舰 · Enterprise', seats: '320 席位', arr: '¥527.6 万', ndr: '124.8%', margin: '+37.8%', tag: '核心增量' },
    { plan: '续费净毛利 · Gross Margin', seats: '全口径', arr: '¥604.2 万', ndr: '81.4%', margin: '+42.6%', tag: '同比跃升' },
  ];

  return (
    <div
      style={{
        width,
        height,
        backgroundColor: '#FFFFFF',
        padding: '22px 28px',
        fontFamily: '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", sans-serif',
        color: '#0F172A',
        boxSizing: 'border-box',
      }}
    >
      {/* 顶栏 */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #E2E8F0', paddingBottom: 14 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#64748B', letterSpacing: 0.6 }}>QUARTERLY FINANCIAL AUDIT · FY2025</div>
          <div style={{ fontSize: 18, fontWeight: 900, color: '#0F172A', marginTop: 2 }}>2025 Q3 订阅财务与席位对比总览</div>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          {['Q1', 'Q2', 'Q3 实核'].map((q, idx) => (
            <div
              key={q}
              style={{
                padding: '4px 10px',
                borderRadius: 6,
                fontSize: 11,
                fontWeight: 700,
                backgroundColor: idx === 2 ? '#18181B' : '#F1F5F9',
                color: idx === 2 ? '#FFFFFF' : '#64748B',
              }}
            >
              {q}
            </div>
          ))}
        </div>
      </div>

      {/* KPI 三卡 */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginTop: 14 }}>
        {[
          { k: '总年度经常性收入 (ARR)', v: '¥742.0 万', d: '+31.4% YoY' },
          { k: '净金额留存率 (NDR)', v: '124.8%', d: '+10.2 pts' },
          { k: '综合续费毛利率', v: '81.4%', d: '高于行业均值' },
        ].map((kpi) => (
          <div key={kpi.k} style={{ padding: '10px 12px', borderRadius: 8, backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
            <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748B' }}>{kpi.k}</div>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 4 }}>
              <span style={{ fontSize: 18, fontWeight: 900, color: '#0F172A', fontVariantNumeric: 'tabular-nums' }}>{kpi.v}</span>
              <span style={{ fontSize: 10.5, fontWeight: 700, color: '#15803D' }}>{kpi.d}</span>
            </div>
          </div>
        ))}
      </div>

      {/* 表头 */}
      <div
        style={{
          marginTop: 16,
          display: 'grid',
          gridTemplateColumns: '2.1fr 0.9fr 1.1fr 1fr 1.1fr 0.9fr',
          padding: '8px 18px',
          backgroundColor: '#F1F5F9',
          borderRadius: 6,
          fontSize: 11,
          fontWeight: 800,
          color: '#475569',
        }}
      >
        <span>套餐分层 / 指标维度</span>
        <span>平均席位</span>
        <span>季度收入</span>
        <span>年扩购率</span>
        <span>毛利同比</span>
        <span style={{ textAlign: 'right' }}>评级</span>
      </div>

      {/* 表格主体 */}
      <div style={{ marginTop: 4 }}>
        {rows.map((r, i) => (
          <div
            key={r.plan}
            style={{
              height: 48,
              display: 'grid',
              gridTemplateColumns: '2.1fr 0.9fr 1.1fr 1fr 1.1fr 0.9fr',
              alignItems: 'center',
              padding: '0 18px',
              borderBottom: '1px solid #F1F5F9',
              fontSize: 12.5,
              fontWeight: 700,
              backgroundColor: i % 2 === 1 ? '#FAFCFF' : '#FFFFFF',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            <span style={{ fontWeight: 800, color: '#0F172A' }}>{r.plan}</span>
            <span style={{ color: '#64748B' }}>{r.seats}</span>
            <span style={{ fontWeight: 800, color: '#0F172A' }}>{r.arr}</span>
            <span style={{ fontWeight: 900, color: i === 2 ? '#D9481E' : '#334155' }}>{r.ndr}</span>
            <span style={{ fontWeight: 900, color: i === 3 ? '#15803D' : '#334155' }}>{r.margin}</span>
            <span style={{ textAlign: 'right' }}>
              <span
                style={{
                  padding: '2px 7px',
                  borderRadius: 4,
                  fontSize: 10,
                  fontWeight: 800,
                  backgroundColor: i === 2 ? '#FEE2E2' : i === 3 ? '#DCFCE7' : '#E2E8F0',
                  color: i === 2 ? '#B91C1C' : i === 3 ? '#15803D' : '#475569',
                }}
              >
                {r.tag}
              </span>
            </span>
          </div>
        ))}
      </div>

      {/* 底部审计注释与迷你趋势条 */}
      <div style={{ marginTop: 18, display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 10.5, color: '#64748B' }}>
        <span>口径说明：统计周期 2025-07-01 至 2025-09-30 · 已剔除一次性实施费</span>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 20 }}>
          {[8, 11, 10, 14, 16, 19].map((h, idx) => (
            <div key={idx} style={{ width: 6, height: h, borderRadius: 2, backgroundColor: idx >= 4 ? '#D9481E' : '#CBD5E1' }} />
          ))}
        </div>
      </div>
    </div>
  );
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
  pen_scribble: {"dur":0.17,"f0":0,"f1":0,"wave":"sine","toneVol":0,"toneDecay":10,"noiseF0":1400,"noiseF1":2400,"noiseQ":2.2,"noiseVol":0.46,"noiseDecay":16,"gain":0.6},
  shutter_snap: {"dur":0.11,"f0":920,"f1":280,"wave":"triangle","toneVol":0.32,"toneDecay":45,"f2":1250,"f2End":420,"f2Vol":0.28,"f2Delay":0.042,"f2Decay":52,"noiseF0":2800,"noiseF1":950,"noiseQ":1.4,"noiseVol":0.48,"noiseDecay":48,"gain":0.76},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'pen_scribble', frame: 24, vol: 0.46 }, // 第 1 处高密度报表手绘红圈标注
  { name: 'shutter_snap', frame: 78, vol: 0.44 }, // 视窗平滑推焦切换至第 2 停靠点
  { name: 'pen_scribble', frame: 142, vol: 0.5 }, // 终段重点区域红圈收尾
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

export default function SpotlightZoomSplit(props?: Omit<Partial<typeof CONFIG>, 'muted'> & { muted?: boolean; sfxVolume?: number; sfxOverrides?: Record<string, string> }) {
  const { muted: _sfxMuted, ..._restProps } = props ?? {};
  const cfg = { ...CONFIG, ..._restProps };
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const viewW = 584;
  const viewH = 414;
  const cam = evaluateCamera(frame, cfg.stops, cfg.reportWidth, cfg.reportHeight, viewW, viewH, cfg.edgePad, cfg.leadFrames);
  const windowEnter = spring({ frame, fps, config: { damping: 16, stiffness: 165, mass: 0.85 } });

  const visualUnits = Array.from(cam.activeStop.leftValue).reduce(
    (sum, ch) => sum + (/[\u4e00-\u9fff]/.test(ch) ? 1.0 : /[.\-\s/]/.test(ch) ? 0.36 : 0.62),
    0,
  );
  const leftFontSize = Math.max(34, Math.min(68, Math.floor(236 / Math.max(1, visualUnits))));
  const toneColor = cam.activeStop.tone === 'red' ? cfg.red : cam.activeStop.tone === 'green' ? cfg.green : cfg.ink;

  const box = cam.activeStop.box;
  const boxPad = 4;
  const boxLeft = Math.max(0, box.x - boxPad);
  const boxTop = Math.max(0, box.y - boxPad);
  const boxW = Math.max(16, box.w + boxPad * 2);
  const boxH = Math.max(14, box.h + boxPad * 2);
  const p = cam.markerProgress;
  const strokeW = Math.max(2.2, 3.2 / Math.sqrt(Math.max(1, cam.zoom / cam.baseScale)));

  const targetX = box.x + box.w * 0.86;
  const targetY = box.y + box.h * 0.78;
  const cursorX = Math.max(16, Math.min(viewW - 28, cam.tx + targetX * cam.zoom + 8));
  const cursorY = Math.max(16, Math.min(viewH - 32, cam.ty + targetY * cam.zoom + 6));

  return (
    <div
      style={{
        position: 'relative',
        width: meta.width,
        height: meta.height,
        overflow: 'hidden',
        background: `radial-gradient(circle at 28% 35%, ${cfg.bgTop} 0%, ${cfg.bgMid} 58%, ${cfg.bgBot} 100%)`,
        fontFamily: '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", sans-serif',
      }}
    >
      {/* 微十字网格底纹 */}
      <svg width={meta.width} height={meta.height} style={{ position: 'absolute', inset: 0, opacity: 0.36, pointerEvents: 'none' }}>
        <defs>
          <pattern id="tsk-grid-szs" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(100,116,139,0.16)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#tsk-grid-szs)" />
      </svg>

      {/* 左侧 30% 纯裸大字结论区 */}
      <div
        style={{
          position: 'absolute',
          left: 44,
          top: 172,
          width: 262,
          opacity: clamp01(cam.calloutProgress * 1.25),
          transform: `translate3d(0, ${((1 - cam.calloutProgress) * 12).toFixed(2)}px, 0)`,
          zIndex: 10,
        }}
      >
        <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: 2, color: cfg.muted, marginBottom: 8 }}>
          焦点 {String(cam.activeIndex + 1).padStart(2, '0')} / {String(cfg.stops.length).padStart(2, '0')}
        </div>
        <div
          style={{
            fontSize: leftFontSize,
            fontWeight: 900,
            color: toneColor,
            lineHeight: 0.98,
            letterSpacing: '-2px',
            whiteSpace: 'nowrap',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {cam.activeStop.leftValue}
        </div>
        <div style={{ position: 'relative', display: 'inline-block', marginTop: 14 }}>
          <span style={{ position: 'relative', zIndex: 2, fontSize: 18, fontWeight: 800, color: cfg.ink, lineHeight: 1.35 }}>
            {cam.activeStop.leftNote}
          </span>
          <div
            style={{
              position: 'absolute',
              left: -2,
              bottom: 0,
              height: 7,
              width: `${(clamp01(cam.calloutProgress * 1.1) * 100).toFixed(1)}%`,
              backgroundColor: 'rgba(250, 204, 21, 0.72)',
              mixBlendMode: 'multiply',
              zIndex: 1,
            }}
          />
        </div>
      </div>

      {/* 右侧浏览器单窗连续推拉 */}
      <div
        style={{
          position: 'absolute',
          left: 332,
          top: 46,
          width: viewW,
          height: viewH + 28,
          borderRadius: 12,
          backgroundColor: '#FFFFFF',
          border: '1px solid rgba(15, 23, 42, 0.14)',
          boxShadow: '0 22px 48px rgba(15, 23, 42, 0.16), 0 4px 12px rgba(15, 23, 42, 0.06)',
          overflow: 'hidden',
          opacity: clamp01(windowEnter * 1.3),
          transform: `translate3d(0, ${((1 - windowEnter) * 16).toFixed(2)}px, 0) scale(${(0.97 + 0.03 * windowEnter).toFixed(4)})`,
          zIndex: 12,
        }}
      >
        {/* MacOS 浏览器顶栏 */}
        <div
          style={{
            height: 28,
            backgroundColor: '#F8FAFC',
            borderBottom: '1px solid rgba(15, 23, 42, 0.08)',
            padding: '0 12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', gap: 5 }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#FF5F57' }} />
            <div style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#FEBC2E' }} />
            <div style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#28C840' }} />
          </div>
          <div
            style={{
              height: 18,
              width: 280,
              borderRadius: 999,
              backgroundColor: '#FFFFFF',
              border: '1px solid rgba(15, 23, 42, 0.08)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 5,
              fontSize: 9.5,
              fontWeight: 700,
              color: '#64748B',
            }}
          >
            <span style={{ width: 5, height: 5, borderRadius: '50%', backgroundColor: '#16A34A' }} />
            <span>{cfg.browserUrl}</span>
          </div>
          <div style={{ width: 34 }} />
        </div>

        {/* 推拉视口 */}
        <div style={{ position: 'relative', width: viewW, height: viewH, overflow: 'hidden', backgroundColor: '#FFFFFF' }}>
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: cfg.reportWidth,
              height: cfg.reportHeight,
              transformOrigin: '0 0',
              transform: `translate3d(${cam.tx.toFixed(2)}px, ${cam.ty.toFixed(2)}px, 0) scale(${cam.zoom.toFixed(4)})`,
            }}
          >
            <SaasReportSheet width={cfg.reportWidth} height={cfg.reportHeight} />

            {/* 停靠点内部标注 */}
            {p > 0.01 && cam.activeStop.markerType === 'yellow-brush' ? (
              <div
                style={{
                  position: 'absolute',
                  left: boxLeft,
                  top: boxTop,
                  width: Math.max(4, boxW * p),
                  height: boxH,
                  backgroundColor: cfg.yellow,
                  mixBlendMode: 'multiply',
                  opacity: 0.45,
                  transform: 'rotate(-0.4deg)',
                  pointerEvents: 'none',
                }}
              />
            ) : null}

            {p > 0.01 && cam.activeStop.markerType === 'red-circle' ? (
              <svg width={boxW} height={boxH} viewBox={`0 0 ${boxW} ${boxH}`} style={{ position: 'absolute', left: boxLeft, top: boxTop, overflow: 'visible', pointerEvents: 'none' }}>
                <path
                  d={`M ${boxW * 0.08},2 C ${boxW * 0.36},-8 ${boxW * 0.74},-7 ${boxW},2 C ${boxW + 9},${boxH * 0.35} ${boxW + 9},${boxH * 0.8} ${boxW},${boxH + 2} C ${boxW * 0.66},${boxH + 8} ${boxW * 0.26},${boxH + 7} 0,${boxH + 2} C -9,${boxH * 0.7} -9,${boxH * 0.2} ${boxW * 0.12},-2`}
                  pathLength={100}
                  fill="none"
                  stroke={cfg.circleRed}
                  strokeWidth={strokeW}
                  strokeLinecap="round"
                  strokeDasharray="100"
                  strokeDashoffset={100 * (1 - p)}
                />
              </svg>
            ) : null}

            {p > 0.01 && cam.activeStop.markerType === 'highlight-box' ? (
              <>
                <div
                  style={{
                    position: 'absolute',
                    left: boxLeft,
                    top: boxTop,
                    width: boxW,
                    height: boxH,
                    borderRadius: 5,
                    backgroundColor: 'rgba(250, 204, 21, 0.35)',
                    mixBlendMode: 'multiply',
                    opacity: clamp01(p * 1.2),
                  }}
                />
                <svg width={boxW} height={boxH} viewBox={`0 0 ${boxW} ${boxH}`} style={{ position: 'absolute', left: boxLeft, top: boxTop, overflow: 'visible' }}>
                  <rect
                    x={0}
                    y={0}
                    width={boxW}
                    height={boxH}
                    rx={5}
                    fill="none"
                    stroke={cfg.circleRed}
                    strokeWidth={strokeW}
                    pathLength={100}
                    strokeDasharray="100"
                    strokeDashoffset={100 * (1 - p)}
                  />
                </svg>
              </>
            ) : null}
          </div>

          {cfg.bottomFog ? (
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                height: 52,
                background: 'linear-gradient(to top, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0) 100%)',
                pointerEvents: 'none',
                zIndex: 14,
              }}
            />
          ) : null}

          {cfg.showCursor ? (
            <svg
              width={20}
              height={24}
              viewBox="0 0 24 30"
              fill="none"
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                transform: `translate3d(${cursorX.toFixed(2)}px, ${cursorY.toFixed(2)}px, 0)`,
                filter: 'drop-shadow(0 3px 6px rgba(0,0,0,0.28))',
                pointerEvents: 'none',
                zIndex: 20,
              }}
            >
              <path
                d="M2 2 L2 24 L7.5 18.5 L12.2 27.5 L15.6 25.8 L11.0 16.8 L18.5 16.8 Z"
                fill={cfg.ink}
                stroke="#FFFFFF"
                strokeWidth={2}
                strokeLinejoin="round"
              />
            </svg>
          ) : null}
        </div>
      </div>
      {!(props?.muted ?? false) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </div>
  );
}
