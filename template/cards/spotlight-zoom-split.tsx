import React from 'react';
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

  sfxVolume: 0.52,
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
const CARD_SFX_URIS: Record<string, string> = {
  pen_scribble: 'data:audio/mpeg;base64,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',
  shutter_snap: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAHAAAE/wBDQ0NDQ0NDQ0NDQ0NDQ2NjY2NjY2NjY2NjY2NjgoKCgoKCgoKCgoKCgoKhoaGhoaGhoaGhoaGhoaHBwcHBwcHBwcHBwcHBweDg4ODg4ODg4ODg4ODg//////////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAUiAAAAAAAABP8H/jHQAAAAAAD/+zDEAAAHNDtV9DMAAROOr28MkAAIU0MAAAAAAAg+vzRHf0CACUghHgwhB4ACAiD7yk+UGggcxIsH1OBA4XD5c/yfKejg4GC4Pjgff/9W2rSLAAAAIgAG/Hku5MOJwUjBImDrrA1FazECTWRWy064Qs7HILotTnuTUl07juKC7hYOBQToPqamZTJrTcygdz22js7ViXVVQyIgimn/+zLEBAAImJGF/PQAEQ2W73gUjDosFpwHKaD40VKXxKxbKqEyutt7wFofse4y78i+b41NKm4tD//2utrWZiP+lcaaiQgxTept9XrWE9TvV25FYZFQhARAaaAxKcRRGwqbBAozCjesGCr4dFdco2XJoSMXvKn/r+zkChf8ahXAWe/nJS2jfhAYFXNT2nRN31PxFaOOyaqetlYSAAAA//syxAOACESPceSYcIEGEe48Jgh4QIwrtJUBxCEjUAqZWKdYo8bQypGC4+xv1DBaECaeWQZH/zAac9zkP+10BoFxdRS2oUZxvDR5zz1n/ZWHbDMZCIAEJl8aCiqNJBHU4WpdrUxl8vusHu6limhBShhJwtiqY1pnHTqb5Sl/yA2ofrYUWm18ja8OENchV0OtZL0MtWJTEAAKRPxaQ//7MsQFgAiot2nAMGHBFQls/AYMOFo/Cw5tG4QUilaJ0S9I+CtE6GxgLMphBSlDwuSF5wylIwaWf/cGLK7F+fG1L+gzgVkG6hRQdI6P+6TC+mKVAIQimk8K4hhITncLiw7gJKYlGRV9+GrA2As12UcoKjCTAiRdBs9Dg4i4UaCQLTJoSLM1iyFPQdraHZWm3dtdQ+BVAOiplSMi22n/+zDEBAAITI9p4CRj4QgP6jAGGGgoEmuBQAhQRkgiB4RW4hwmb+qNJ/UYU10UCDGuVQGh9zEXjqF9P+6OKWmgLrGVEHE7TslQorKbF/0SYH9kIAARTJadGBa/TGyYpxF4tAHelxuHbPVrS1iEZSim1HONZ8yap2danlVJULCUBI8jrOLkkJKhoSiEDNZ7tmptCgL/qyCKbITUvCH/+zLEBQAIXLlHgDBjwPwR5ZQUiXCNTLiEmE91gtGxyesdWB76YCRuJ1AspSJmDCUNj4KGKNrrG/2MKIJZ8Zouxl/qDV2KPsWBVrUj/ywGgA/EKENZtDEKgZeAoGVCbytXY0mhQ4siCoZQ5H2hxgz0McBbwwpytc0tRJ564aEriIlDYayzpZ4m3iJx2CtgAAAYVEaZkhGAQS6lrynb//syxAgDxsBw+sCYL0AAADSAAAAEddtyjThJZBc1s0+yz5s0aWnhIlwKFRZprFkPFeoXZxYk//9pphpMQU1FMy4xMDEgKGJldGEgMylVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ==',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  pen_scribble: 0.26,
  shutter_snap: 0.14,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'pen_scribble', frame: 24, vol: 0.44 }, // 第 1 处高密度报表手绘红圈标注
  { name: 'shutter_snap', frame: 78, vol: 0.42 }, // 视窗平滑推焦切换至第 2 停靠点
  { name: 'pen_scribble', frame: 142, vol: 0.46 }, // 终段重点区域红圈收尾
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.52, overrides }) => {
  const { fps, durationInFrames } = useVideoConfig();
  if (volume <= 0 || CARD_SFX_CUES.length === 0) return null;
  return (
    <>
      {CARD_SFX_CUES.map((c, idx) => {
        const src = overrides?.[c.name] ?? CARD_SFX_URIS[c.name];
        if (!src) return null;
        const durFrames = Math.min(
          Math.max(4, Math.ceil(((CARD_SFX_DURATIONS[c.name] ?? 0.25) + 0.08) * fps)),
          Math.max(1, durationInFrames - c.frame),
        );
        return (
          <Sequence key={`${c.name}-${c.frame}-${idx}`} from={c.frame} durationInFrames={durFrames} layout="none">
            <Audio src={src} volume={Math.max(0, Math.min(1, c.vol * volume))} playbackRate={c.rate ?? 1} />
          </Sequence>
        );
      })}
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
