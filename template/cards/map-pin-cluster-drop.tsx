import React from 'react';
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
  durationInFrames: 135,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const PINS = [
  { x: 430, y: 415, name: '成渝圈', hero: false },
  { x: 640, y: 310, name: '京津冀', hero: true },
  { x: 860, y: 495, name: '长三角', hero: true },
  { x: 710, y: 690, name: '珠三角', hero: true },
  { x: 560, y: 530, name: '华中枢纽', hero: false },
  { x: 930, y: 310, name: '东北区', hero: false },
  { x: 320, y: 605, name: '西南区', hero: false },
  { x: 825, y: 615, name: '海峡带', hero: false },
  { x: 495, y: 315, name: '西北圈', hero: false },
  { x: 695, y: 435, name: '中原带', hero: false },
  { x: 960, y: 585, name: '沿海港', hero: false },
  { x: 585, y: 745, name: '南疆线', hero: false },
];

export const CONFIG = {
  title: '这套模型一旦在一个点跑通，就能迅速复制铺满全国版图',
  targetCities: 328,
  footerText: '单城标准模型已验证 → 无差别横向复制，边际落地成本递减 70%',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.58,
  sfxOverrides: {} as Record<string, string>,
};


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
  { name: 'mouse_click', frame: 24, vol: 0.44, rate: 0.95 }, // 首批区域网点图钉批量落位
  { name: 'mouse_click', frame: 48, vol: 0.48, rate: 1.06 }, // 第二批区域网点图钉密集吸附
  { name: 'check_ok', frame: 86, vol: 0.58 }, // 右侧已跑通城市数跳涨定格
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.58, overrides }) => {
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

export default function MapPinClusterDrop(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const footP = spring({
    frame: Math.max(0, frame - 86),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  const droppedCount = PINS.filter((_, i) => frame >= 16 + i * 5 + 4).length;
  const cityNum = Math.round((droppedCount / PINS.length) * cfg.targetCities);

  return (
    <AbsoluteFill style={{ background: '#ECE5D8', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 45%, #F6F1E7 0%, #E6DDD0 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 54,
            left: 110,
            right: 110,
            textAlign: 'center',
            fontSize: 45,
            fontWeight: 900,
            color: '#1C1917',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Cartographic Stylised Landmass + Pins SVG */}
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          {/* Grid lines */}
          {[240, 400, 560, 720, 880].map((y, i) => (
            <line key={`g1-${i}`} x1="120" y1={y} x2="1220" y2={y} stroke="rgba(120, 113, 108, 0.16)" strokeWidth="2" />
          ))}
          {[220, 440, 660, 880, 1100].map((x, i) => (
            <line key={`g2-${i}`} x1={x} y1="180" x2={x} y2="900" stroke="rgba(120, 113, 108, 0.16)" strokeWidth="2" />
          ))}

          {/* Stylized Editorial Landmass Polygon */}
          <path
            d="M 250 510 L 340 270 L 570 250 L 760 220 L 1060 230 L 1110 380 L 980 460 L 1045 615 L 870 760 L 660 805 L 480 765 L 265 675 Z"
            fill="#DED3C0"
            stroke="#A89F91"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path
            d="M 330 500 L 420 330 L 740 290 L 930 340 L 950 560 L 755 720 L 470 690 Z"
            fill="#D4C7B2"
            stroke="rgba(120, 113, 108, 0.3)"
            strokeWidth="2.5"
            strokeDasharray="10 8"
          />

          {/* Network links between major hubs */}
          <polyline
            points="640,310 560,530 860,495 710,690 560,530 430,415"
            fill="none"
            stroke="#DC2626"
            strokeWidth="3.5"
            strokeOpacity={droppedCount > 6 ? 0.55 : 0}
            strokeDasharray="10 8"
          />

          {/* Dropping Pins */}
          {PINS.map((pin, idx) => {
            const trig = 16 + idx * 5;
            const p = spring({
              frame: Math.max(0, frame - trig),
              fps,
              config: { damping: 12, stiffness: 210 },
            });
            if (frame < trig) return null;
            const dropY = interpolate(p, [0, 1], [-120, 0]);
            const col = pin.hero ? '#DC2626' : '#EA580C';
            const s = pin.hero ? 1.18 : 0.92;
            return (
              <g key={idx}>
                {/* Shadow ellipse on map */}
                <ellipse cx={pin.x} cy={pin.y + 4} rx={16 * p} ry={6 * p} fill="rgba(28, 25, 23, 0.28)" />
                {/* Teardrop Pin */}
                <g transform={`translate(${pin.x}, ${pin.y + dropY}) scale(${s})`}>
                  <path
                    d="M 0 0 C -18 -22, -26 -38, -26 -50 C -26 -64, -14 -76, 0 -76 C 14 -76, 26 -64, 26 -50 C 26 -38, 18 -22, 0 0 Z"
                    fill={col}
                    stroke="#FFFDF9"
                    strokeWidth="4"
                  />
                  <circle cx="0" cy="-50" r="9" fill="#FFFDF9" />
                  {pin.hero && (
                    <rect x="-56" y="-112" width="112" height="32" rx="8" fill="#1C1917" />
                  )}
                  {pin.hero && (
                    <text x="0" y="-89" textAnchor="middle" fill="#FEF3C7" fontSize="20" fontWeight="900">
                      {pin.name}
                    </text>
                  )}
                </g>
              </g>
            );
          })}
        </svg>

        {/* Right HUD Card */}
        <div
          style={{
            position: 'absolute',
            right: 110,
            top: 230,
            width: 560,
            padding: '44px 42px',
            borderRadius: 26,
            background: '#1C1917',
            border: '3px solid #D97706',
            boxShadow: '0 28px 64px rgba(28, 25, 23, 0.35)',
            boxSizing: 'border-box',
          }}
        >
          <div style={{ fontSize: 25, fontWeight: 800, color: '#FCD34D', marginBottom: 12 }}>
            已完成标准化铺设网点
          </div>
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 128,
              fontWeight: 900,
              color: '#FFFFFF',
              lineHeight: 1,
              marginBottom: 18,
            }}
          >
            {cityNum}
            <span style={{ fontSize: 38, color: '#F59E0B', marginLeft: 12 }}>座城市</span>
          </div>
          <div style={{ borderTop: '1px solid #44403C', paddingTop: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ fontSize: 26, fontWeight: 700, color: '#E7E5E4' }}>
              • 核心城市群已连点成网
            </div>
            <div style={{ fontSize: 26, fontWeight: 700, color: '#A7F3D0' }}>
              • 新落城直接复用总部成熟剧本
            </div>
          </div>
        </div>

        {/* Bottom Conclusion */}
        <div
          style={{
            position: 'absolute',
            left: 220,
            right: 220,
            bottom: 54,
            padding: '20px 42px',
            borderRadius: 16,
            background: '#DC2626',
            color: '#FFFFFF',
            textAlign: 'center',
            fontSize: 30,
            fontWeight: 900,
            boxShadow: '0 14px 32px rgba(220, 38, 38, 0.3)',
            opacity: footP,
            transform: `translateY(${(1 - footP) * 18}px)`,
          }}
        >
          {cfg.footerText}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
