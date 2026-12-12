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
  durationInFrames: 195,
};

export type ScrollStop = {
  atFrame: number;
  scrollY: number;
  targetY: number;
  targetH: number;
  side: 'left' | 'right';
  tone: 'red' | 'blue' | 'green';
  calloutTitle: string;
  calloutSub: string;
};

export const CONFIG = {
  bgTop: '#F7F9FC',
  bgMid: '#EEF2F7',
  bgBot: '#E3EAF3',
  ink: '#18181B',
  red: '#D9481E',
  blue: '#2563EB',
  green: '#15803D',
  shellBreathZoom: true,
  stops: [
    {
      atFrame: 8,
      scrollY: 16,
      targetY: 132,
      targetH: 52,
      side: 'left',
      tone: 'red',
      calloutTitle: '批次 100% 留样',
      calloutSub: '溯源编码直达原料产区',
    },
    {
      atFrame: 72,
      scrollY: 170,
      targetY: 288,
      targetH: 52,
      side: 'right',
      tone: 'blue',
      calloutTitle: '温差 ≤ ±0.5℃',
      calloutSub: '全程传感器超限即刻告警',
    },
    {
      atFrame: 134,
      scrollY: 326,
      targetY: 496,
      targetH: 52,
      side: 'left',
      tone: 'green',
      calloutTitle: '复核零差错签章',
      calloutSub: '出库双签自动不可篡改归档',
    },
  ] as ScrollStop[],

  muted: false,
  sfxVolume: 0.54,
  sfxOverrides: {} as Record<string, string>,
};

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

const CHECKLIST_ITEMS = [
  { id: '01', name: '供应商资质年审核验', status: '已通过', highlight: false },
  { id: '02', name: '入库外包装完整性抽检', status: '已完成', highlight: false },
  { id: '03', name: '原料溯源批次留样（100%）', status: '核心红线', highlight: true },
  { id: '04', name: '洁净车间正压环境监测', status: '正常', highlight: false },
  { id: '05', name: '分装计量秤每日零点校准', status: '正常', highlight: false },
  { id: '06', name: '冷链温控波动阈值（≤ ±0.5℃）', status: '重点盯防', highlight: true },
  { id: '07', name: '货架先进先出效期预警', status: '正常', highlight: false },
  { id: '08', name: '物流车辆预冷温度核查', status: '正常', highlight: false },
  { id: '09', name: '门店端收货扫码即时回传', status: '正常', highlight: false },
  { id: '10', name: '出库复核双重签章（零差错）', status: '强制归档', highlight: true },
  { id: '11', name: '异常退换批次隔离登记', status: '正常', highlight: false },
  { id: '12', name: '月度品控复盘报告归档', status: '待签署', highlight: false },
];


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  mouse_click: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAFAAADxQBZWVlZWVlZWVlZWVlZWVlZWVlZg4ODg4ODg4ODg4ODg4ODg4ODg4OsrKysrKysrKysrKysrKysrKysrNbW1tbW1tbW1tbW1tbW1tbW1tbW//////////////////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAXZAAAAAAAAA8V84rRNAAAAAAD/+zDEAAAHWEs0FYMAARCPqpc0sABiEgfd348jwWkTUQnm5xsInw3NMddc9DEOBZNNoj3ZBCPZ5O2PD8ThYHyiwfEZ+XHA+90u/858Mcp4YAAC20AXkAAMCsL7KjcqTxCDRWRJSmhNFv30caM3uAhCBgleDshCtdx788TiYyW0l/pIuXf87f/NHNAZ34YDhnZ62CwuhRAxN3Fw2Az/+zLEBAAIpHlhuYmAERAJJNu6YAEFAAAAAAe+UaS32MLVWc5XbKDJpbxfF+UADyP7eUoAsYgOBUwXN8iackCHFH02zcniqT//m5cL5ic/KgQBgDqwAGZOuAAVMJgxCA8MOx+M40ENK5wOW0iM7C3MQAGAIfgoWEo0JRc1mDzAsNRyRGZn7VVKL4itxQYFd/NAqkI7n/lVAARtNxNO//syxAMABfQfLVWRACFJB+PDPZAAC5nhnEHLQGmG8cJzXEHn7kEuqsU++umettr4otFTOW9s1aj2abf9XjB8Fu0j0YHgLkSMAcB5givDAMAPNGYxAx6EfzZ4RTcvIxggiDBKAmMcwMkwVgLZHYPENmDorp3/sknrE4FsSEwoAx2yNUz5coZf9iGo/8Tpar/8SAAgFUEpfmYSqAIIYf/7MsQGAgeYKR7dsYAAxwRiXMwkkKJGRiRgC4ebJGyNZqyqID40EqMdCmlrtYLHkFPiV232zv9ehVakWsamd++hFLd67aSMwFqcZ+IZUBdSBz4AjgZS1n1GEbDcAfZgr2kMRfE3yp234lO2sktQdKhsse4lpa7+mhLnA0yhgcBAwQMEzJgVYZioqKiop4sLNpFhYWNAIFhYSA+ZcLf/+zDEEoPFXBqcoARgIAAANIAAAAQWb/4sLC1MQU1FMy4xMDEgKGJldGEgMylVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=',
  check_ok: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAMAAAIDwApKSkpKSkpKT09PT09PT09UFBQUFBQUFBkZGRkZGRkZGR3d3d3d3d3d4uLi4uLi4uLnp6enp6enp6esrKysrKysrLFxcXFxcXFxdnZ2dnZ2dnZ2ezs7Ozs7Ozs//////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAOEAAAAAAAACA9dTOIjAAAAAAD/+zDEAAAHJE86VMeAARoMqkM1QAAACQpTtuvXr155U7M2gkAADwOwMgYB4N6jjsCsmYHms+kCJl5E1EARBDDAkOVDQQ5Q5zn/z69cP8vEmzS2t8264WBCEWlq5IQCDCJrULSjSQGiGRlAKdBRgQCSJAMViXG8OEnkErZqRUvIq/l0yWYnPhcExJ+HwGaf+kyFVN/4qrWQCAnEom7/+zLEA4AIcClpvPMAMQ4GqnTMINwA1KRDDoiJM/y3oeTgcCgep9XzooLkGOYUBAEwfKBgu4Tg/KAg7LqEAIOg+H8Qep3y4fUsH3bvicH8HHE5WAABAAk5AAXjISgSEJBEExlyNwAG0RQZd0DPCKUVhFQSRpJNKBkFQVBUFQaBrEKgaDsSgqCrtJUNVA0elQ18qC2IqYZmpmaeFD4M//syxAQDx2A1Hg37bAErDiiBvTFIAhGGGWlQFhj26wWqxItDgYKiQABPMG1TI18RuTIq8/c6MeCy1ymrvPzKhgwE2C39H//r1hyV00tbkYMKGODxoaqbrGnAoYEaAqwY86RGjGSjwngjBAro1mr/pAYOjmB83KhMiWRNv5Sfm8zOMGDjaxwHxAXfg+D40HxAv9RyDZAgDn/SB/5f9P/7MsQFAAhcm1+NME2xCxkm9Z61ELXgSwmiDJqI4OchUcClS2nznz1t6bHQhDslCkRYjKi6OtZt87XtW9Y6MnAxpWNL5n1DGeJLfgrYLgAAAsR13EADes6krbgFeT+bYIY55lx0J3eJIGERA9mjrv5Gx7lxP7H6k0Aqw2Psl7+v0hBdf/9tEnAeZsv//9Z//1UAAEjS0QAN6u0EFqz/+zDEBgAIXPExTXmowRgTZrWetRiEvEyj0CiDVhjEsFLJqVxoJUiAeTxalB0vldTevU+o6DCj6HoN1+wuP//r86P3//+dV///nP/UAQABBLrqAAP7y/JnuC25o0m6QeNBl9XB8GHhEMocBbSIFgeHGsO3c56l6zYDMDWaL1toI+vWpIFGtWpup/bugG6c/5L/2A4QBcItKwABocP/+zLEBQBIIJtPoOijuQcRYkG/FVALvflL5kg8MN/kOumGQplEw8BCggHCl8smcmWwF6MkqB4WXGAYRKLHY3msYaHgCOVHLo//iQeWyvSeDmzo+l6gw4OfvjD4AZYzJ2Yw2hUzgVpTNJ4MUwswJgcDyPARpLohKqsiIn/b8Lf//1X14r99F7c/d/4x1fUikAAJAoBCjn7/4g6bAHTW//syxAeACDhTF09oTEECEWIBr1FAoYA4AZgUATGEmF6bJi3JlDhYnuWGnImMDFsEV2cO2X6e34N91O57bGgf/+5Vue6O5H+jn8/5O5qfRb0wA8EsBF7GBxjLX1KMQ0VIAzOBBMAKLCysHAA8Qop9Nde39ssn+vtb//ZZsUVq2sG9hLxurRMsSyr//vyl0lopDGCAZhZ10GEAGKaLbP/7MsQKAAc4wRIM+KqA5wpird0JiKZliA0mDaAgHAeoRrzZk4Lpd//vYLf/p2+3477/+tKfG//yH2ZNQAAABSRz/59SJvpE34QBmCQIGK43n/HUm0I1nAKGRAloFAF3v5Gy/dLPN8G912s2vdEf/92sU2de6t8eidZlqVIqAQMAWkIaBijs4GE2EwFgJSQARW912zPnIf/8nCzOUPv/+zDEFAPGpFUSAXilQNIYIkGOlVD/UsOp7KPllfv+Q/mE65391Yk+rlLDIKmkRhoLJyfjpskCYOFomA1k8BwZKZqnt0T8Tduyf99afDM/r//+J//oZN2wAAiCACID2ugcAHCNbLcGFxufe95n8cgIOJhsMfyH6S2vqvr+D8v9Onb8X//O9tv6nf9EAyAQCYJtXjTS1/WZDgAiMQD/+zLEIoAGdIsVQfBIwM8KYlwelKDJuRDIcJi7rpUI8VHl1+17r4W7X8W6tlX+z1KW+gUcW5H9KpEAABUw2G1BU3IxCsxZUps4pFYDNQ/cVUHNquv6HL01lf2/mvfbxT/00jAAAAB/NXQwU26AhATdocwgFcCN0go7a92a9fdAtumn676vrj9PsqdOtsxojT796LyIvkbLqjAAAAAB//syxDKABTwnG6DpiEDVmCGgPZUQIgMnTWrVRYHR0BzoJOjNAVcSqeHTrSIKkRN8qd/SJfLDn5YOkLQVkvU8RbPssQEaIA+ADA5YtFlFXG5REGEiQI8y+7FllB7//8CgyKC1QsKmauAhYV/itUxBTUUzLjEwMSAoYmV0YSAzKVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7MsRGgAZYIQlAowEApodYpDMYoFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  mouse_click: 0.084,
  check_ok: 0.28,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'mouse_click', frame: 22, vol: 0.42, rate: 0.96 }, // 第 1 处长表条目停靠标亮
  { name: 'mouse_click', frame: 74, vol: 0.44, rate: 1.02 }, // 第 2 处长表条目停靠牵引气泡
  { name: 'check_ok', frame: 135, vol: 0.52 }, // 第 3 处关键条目停靠收束
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.54, overrides }) => {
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

export default function PhoneScrollCallout(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const stops = cfg.stops;
  let activeIndex = 0;
  for (let i = 0; i < stops.length; i += 1) {
    if (frame >= stops[i].atFrame - 4) activeIndex = i;
  }
  const activeStop = stops[activeIndex];

  // 平滑纵向滚动插值
  const times: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i < stops.length; i += 1) {
    const s = stops[i];
    const tAt = Math.max(0, s.atFrame);
    if (i === 0) {
      times.push(0);
      ys.push(s.scrollY);
      if (tAt > 0) {
        times.push(tAt);
        ys.push(s.scrollY);
      }
    } else {
      const prev = stops[i - 1];
      const moveStart = Math.max(times[times.length - 1] + 2, tAt - 18);
      times.push(moveStart);
      ys.push(prev.scrollY);
      times.push(tAt);
      ys.push(s.scrollY);
    }
  }
  times.push(Math.max(times[times.length - 1] + 10, meta.durationInFrames));
  ys.push(stops[stops.length - 1].scrollY);

  const scrollY = interpolate(frame, times, ys, {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const phoneEnter = spring({ frame, fps, config: { damping: 16, stiffness: 160, mass: 0.85 } });
  const breath = cfg.shellBreathZoom ? 1 + 0.015 * Math.sin(frame * 0.08) : 1;

  const toneColor = (t: ScrollStop['tone']) => (t === 'red' ? cfg.red : t === 'blue' ? cfg.blue : cfg.green);

  const screenW = 228;
  const screenH = 380;
  const shellW = screenW + 14;
  const shellX = 359;
  const shellY = 48;

  const markerP = interpolate(frame, [activeStop.atFrame + 2, activeStop.atFrame + 14], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  return (
    <div
      style={{
        position: 'relative',
        width: meta.width,
        height: meta.height,
        overflow: 'hidden',
        background: `radial-gradient(circle at 50% 45%, ${cfg.bgTop} 0%, ${cfg.bgMid} 60%, ${cfg.bgBot} 100%)`,
        fontFamily: '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", sans-serif',
      }}
    >
      <svg width={meta.width} height={meta.height} style={{ position: 'absolute', inset: 0, opacity: 0.36, pointerEvents: 'none' }}>
        <defs>
          <pattern id="tsk-grid-psc" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(100,116,139,0.16)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#tsk-grid-psc)" />
      </svg>

      {/* 居中钛金属灵动岛手机 */}
      <div
        style={{
          position: 'absolute',
          left: shellX,
          top: shellY,
          width: shellW,
          height: screenH + 48,
          borderRadius: 28,
          padding: 2.5,
          background: 'linear-gradient(145deg, #E2DFD7 0%, #ABA79F 36%, #ECEAE4 68%, #8F8B83 100%)',
          boxShadow: '0 20px 44px rgba(15, 23, 42, 0.22), 0 6px 14px rgba(15, 23, 42, 0.1)',
          transform: `translate3d(0, ${((1 - phoneEnter) * 18).toFixed(2)}px, 0) scale(${(phoneEnter * breath).toFixed(4)})`,
          opacity: clamp01(phoneEnter * 1.3),
          zIndex: 12,
        }}
      >
        <div style={{ width: '100%', height: '100%', borderRadius: 25, backgroundColor: '#121215', padding: 4.5, boxSizing: 'border-box' }}>
          <div style={{ width: '100%', height: '100%', borderRadius: 21, backgroundColor: '#FFFFFF', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            {/* 状态栏 + 灵动岛 */}
            <div style={{ height: 22, padding: '0 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', flexShrink: 0 }}>
              <span style={{ fontSize: 9, fontWeight: 800, color: '#18181B' }}>09:41</span>
              <div style={{ position: 'absolute', left: '50%', top: 5, transform: 'translateX(-50%)', width: 58, height: 12, borderRadius: 999, backgroundColor: '#0B0B0D' }} />
              <div style={{ width: 12, height: 7, borderRadius: 2, border: '1px solid #18181B', padding: 1 }}>
                <div style={{ width: '82%', height: '100%', backgroundColor: '#18181B', borderRadius: 1 }} />
              </div>
            </div>

            {/* 滚动列表视口 */}
            <div style={{ position: 'relative', width: screenW, height: screenH, overflow: 'hidden', backgroundColor: '#F8FAFC' }}>
              <div style={{ position: 'absolute', left: 0, top: 0, width: screenW, transform: `translate3d(0, ${(-scrollY).toFixed(2)}px, 0)` }}>
                {/* 列表头部 */}
                <div style={{ padding: '10px 12px 8px', backgroundColor: '#FFFFFF', borderBottom: '1px solid #E2E8F0' }}>
                  <div style={{ fontSize: 9.5, fontWeight: 700, color: '#64748B' }}>QA INSPECTION LOG</div>
                  <div style={{ fontSize: 13.5, fontWeight: 900, color: '#0F172A', marginTop: 2 }}>供应链品控巡检清单（12项）</div>
                </div>

                {/* 列表项 */}
                <div style={{ padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {CHECKLIST_ITEMS.map((it) => (
                    <div
                      key={it.id}
                      style={{
                        height: 46,
                        borderRadius: 8,
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E2E8F0',
                        padding: '0 10px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 6,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                        <span style={{ fontSize: 10, fontWeight: 900, color: '#94A3B8', fontVariantNumeric: 'tabular-nums' }}>{it.id}</span>
                        <span style={{ fontSize: 10.5, fontWeight: 800, color: '#1E293B', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{it.name}</span>
                      </div>
                      <span
                        style={{
                          fontSize: 9,
                          fontWeight: 800,
                          padding: '2px 5px',
                          borderRadius: 4,
                          backgroundColor: it.highlight ? '#FEF2F2' : '#F1F5F9',
                          color: it.highlight ? '#D9481E' : '#64748B',
                          flexShrink: 0,
                        }}
                      >
                        {it.status}
                      </span>
                    </div>
                  ))}
                </div>

                {/* 当前激活条目红/蓝/绿高亮框 */}
                <div
                  style={{
                    position: 'absolute',
                    left: 8,
                    top: activeStop.targetY,
                    width: screenW - 16,
                    height: activeStop.targetH,
                    borderRadius: 9,
                    border: `2.5px solid ${toneColor(activeStop.tone)}`,
                    backgroundColor: 'rgba(250, 204, 21, 0.14)',
                    opacity: markerP,
                    boxSizing: 'border-box',
                    pointerEvents: 'none',
                  }}
                />
              </div>
            </div>

            <div style={{ height: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <div style={{ width: 64, height: 3, borderRadius: 999, backgroundColor: '#18181B', opacity: 0.25 }} />
            </div>
          </div>
        </div>
      </div>

      {/* 左右两侧牵引线与序号标注气泡卡 */}
      {stops.map((stop, idx) => {
        if (frame < stop.atFrame - 4) return null;
        const isCurrent = idx === activeIndex;
        const isLeft = stop.side === 'left';
        const pop = spring({ frame: Math.max(0, frame - stop.atFrame + 2), fps, config: { damping: 16, stiffness: 190, mass: 0.85 } });
        const laneLeft = isLeft ? 40 : 644;
        const laneW = 276;
        const cardTop = 94 + idx * 124;
        const cColor = toneColor(stop.tone);

        const lineX1 = isLeft ? laneLeft + laneW : shellX + shellW + 2;
        const lineX2 = isLeft ? shellX - 2 : laneLeft;
        const lineY = cardTop + 36;

        return (
          <React.Fragment key={idx}>
            <svg
              width={meta.width}
              height={meta.height}
              viewBox={`0 0 ${meta.width} ${meta.height}`}
              style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 14, opacity: isCurrent ? clamp01(pop) : 0.35 }}
            >
              <line x1={lineX1} y1={lineY} x2={lineX2} y2={lineY} stroke={cColor} strokeWidth={2} strokeDasharray="5 4" />
              <circle cx={isLeft ? lineX2 : lineX1} cy={lineY} r={3.5} fill={cColor} />
            </svg>

            <div
              style={{
                position: 'absolute',
                left: laneLeft,
                top: cardTop,
                width: laneW,
                backgroundColor: '#FFFFFF',
                borderRadius: 10,
                padding: '12px 14px',
                borderLeft: `5px solid ${cColor}`,
                boxShadow: isCurrent ? '0 12px 26px rgba(15, 23, 42, 0.14)' : '0 4px 12px rgba(15, 23, 42, 0.06)',
                opacity: isCurrent ? clamp01(pop * 1.2) : 0.48,
                transform: `translate3d(${((1 - pop) * (isLeft ? -16 : 16)).toFixed(1)}px, 0, 0) scale(${isCurrent ? 1 : 0.95})`,
                zIndex: 18,
                display: 'flex',
                alignItems: 'center',
                gap: 11,
                boxSizing: 'border-box',
              }}
            >
              <div
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: '50%',
                  backgroundColor: cColor,
                  color: '#FFFFFF',
                  fontSize: 13,
                  fontWeight: 900,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                {idx + 1}
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 16, fontWeight: 900, color: cColor, lineHeight: 1.15 }}>{stop.calloutTitle}</div>
                <div style={{ fontSize: 11.5, fontWeight: 700, color: '#475569', marginTop: 3 }}>{stop.calloutSub}</div>
              </div>
            </div>
          </React.Fragment>
        );
      })}
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </div>
  );
}
