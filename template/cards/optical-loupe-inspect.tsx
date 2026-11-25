import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 180,
};

export type LoupeRimStyle = 'brass' | 'obsidian' | 'silver';

export type LoupeWaypoint = {
  atFrame: number;
  srcX: number;
  srcY: number;
  tag: string;
  tone: string;
};

export const CONFIG = {
  deskBg: '#151311',
  paperBg: '#FAF8F3',
  rimStyle: 'brass' as LoupeRimStyle,
  magnification: 2.3,
  diameter: 184,
  handleAngleDeg: 38,
  docLeft: 110,
  docTop: 48,
  docW: 740,
  docH: 444,
  waypoints: [
    { atFrame: 0, srcX: 195, srcY: 140, tag: '条款 3.1 · 协议基线', tone: '#F59E0B' },
    { atFrame: 22, srcX: 245, srcY: 205, tag: '条款 3.2 · 违约复利', tone: '#EF4444' },
    { atFrame: 94, srcX: 538, srcY: 195, tag: '结算表 · 1.2% 阶梯费率', tone: '#10B981' },
  ] as LoupeWaypoint[],
};

const LOUPE_RIM_THEMES: Record<
  LoupeRimStyle,
  { rimGradient: string; rimInsetShadow: string; handleGradient: string; reticleStroke: string }
> = {
  brass: {
    rimGradient: 'conic-gradient(from 130deg, #EED28E 0deg, #9C6C21 65deg, #F7E2AA 145deg, #7D5315 225deg, #D9A443 305deg, #EED28E 360deg)',
    rimInsetShadow: 'inset 0 2px 3px rgba(255,255,255,0.65), inset 0 -2px 5px rgba(62,40,8,0.6)',
    handleGradient: 'linear-gradient(180deg, #F3D999 0%, #C7923B 36%, #7A5216 78%, #A87628 100%)',
    reticleStroke: 'rgba(182, 130, 46, 0.46)',
  },
  obsidian: {
    rimGradient: 'conic-gradient(from 130deg, #4D4540 0deg, #1B1715 70deg, #6E635B 150deg, #141110 230deg, #3A332F 310deg, #4D4540 360deg)',
    rimInsetShadow: 'inset 0 2px 3px rgba(255,248,238,0.28), inset 0 -2px 5px rgba(0,0,0,0.78)',
    handleGradient: 'linear-gradient(180deg, #59504A 0%, #28221F 42%, #141110 82%, #2F2925 100%)',
    reticleStroke: 'rgba(230, 168, 50, 0.44)',
  },
  silver: {
    rimGradient: 'conic-gradient(from 130deg, #F2F0EC 0deg, #8F9499 68deg, #FFFFFF 148deg, #686E73 228deg, #D2D5D8 308deg, #F2F0EC 360deg)',
    rimInsetShadow: 'inset 0 2px 3px rgba(255,255,255,0.82), inset 0 -2px 5px rgba(52,58,64,0.55)',
    handleGradient: 'linear-gradient(180deg, #F5F6F7 0%, #A9AFB5 40%, #5B6066 80%, #8E949A 100%)',
    reticleStroke: 'rgba(92, 100, 108, 0.42)',
  },
};

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

const ContractLedgerSheet: React.FC<{ width: number; height: number; bg: string }> = ({ width, height, bg }) => (
  <div
    style={{
      width,
      height,
      backgroundColor: bg,
      padding: '24px 32px',
      boxSizing: 'border-box',
      fontFamily: '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", sans-serif',
      color: '#1E293B',
      position: 'relative',
    }}
  >
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderBottom: '2px solid #18181B', paddingBottom: 8 }}>
      <span style={{ fontSize: 15, fontWeight: 900, letterSpacing: 0.4 }}>企业年度技术服务与结算细则（第 4 页）</span>
      <span style={{ fontSize: 10, fontWeight: 700, color: '#64748B' }}>合同编号：AG-2025-8841</span>
    </div>

    <div style={{ marginTop: 14, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 22 }}>
      {/* 左栏细则条款 */}
      <div style={{ fontSize: 9.5, lineHeight: 1.65, color: '#334155' }}>
        <div style={{ fontSize: 11, fontWeight: 900, color: '#0F172A', marginBottom: 6 }}>第三条 · 服务交付与违约责任</div>
        <p style={{ margin: '0 0 8px' }}>
          <strong>3.1 基础交付基线：</strong>甲方应在每月第 5 个工作日前完成结算对账单确认，系统接口可用性承诺不低于 99.95%。
        </p>
        <p style={{ margin: '0 0 8px', padding: '5px 7px', backgroundColor: 'rgba(254, 226, 226, 0.55)', borderLeft: '2.5px solid #DC2626' }}>
          <strong>3.2 逾期计费细则：</strong>若未按约定期限结清服务款项，
          <span style={{ color: '#B91C1C', fontWeight: 900, textDecoration: 'underline' }}>违约滞纳金按日千分之五复利计收</span>
          ，且乙方有权暂停数据接口调用。
        </p>
        <p style={{ margin: '0 0 8px' }}>
          <strong>3.3 变更通知窗口：</strong>任何费率调整需提前 30 个自然日以书面形式送达双方授权代表签章确认。
        </p>
        <p style={{ margin: 0 }}>
          <strong>3.4 保密延续期：</strong>本协议终止后三年内，双方对交互日志与定价矩阵仍负有不可撤销保密义务。
        </p>
      </div>

      {/* 右栏结算费率表 */}
      <div>
        <div style={{ fontSize: 11, fontWeight: 900, color: '#0F172A', marginBottom: 8 }}>第四条 · 年度阶梯服务费率结算表</div>
        <div style={{ border: '1px solid #CBD5E1', borderRadius: 4, overflow: 'hidden', backgroundColor: '#FFFFFF' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 0.9fr 0.9fr', backgroundColor: '#F1F5F9', padding: '5px 8px', fontSize: 9.5, fontWeight: 900 }}>
            <span>年累计结算区间</span>
            <span>标准费率</span>
            <span>备注条款</span>
          </div>
          {[
            { range: '0 ~ 10 万元', rate: '3.0%', note: '基础档', hi: false },
            { range: '10 ~ 50 万元', rate: '2.1%', note: '常规折扣', hi: false },
            { range: '年满 50 万元以上', rate: '1.2%', note: '阶梯直降', hi: true },
            { range: '年满 200 万元', rate: '0.8%', note: '年度封顶', hi: false },
          ].map((row, idx) => (
            <div
              key={row.range}
              style={{
                display: 'grid',
                gridTemplateColumns: '1.3fr 0.9fr 0.9fr',
                padding: '7px 8px',
                fontSize: 9.5,
                fontWeight: row.hi ? 900 : 700,
                borderTop: '1px solid #E2E8F0',
                backgroundColor: row.hi ? 'rgba(209, 250, 229, 0.7)' : idx % 2 === 1 ? '#FAFCFF' : '#FFFFFF',
                color: row.hi ? '#047857' : '#334155',
              }}
            >
              <span>{row.range}</span>
              <span>{row.rate}</span>
              <span>{row.note}</span>
            </div>
          ))}
        </div>

        <div style={{ marginTop: 14, padding: '8px 10px', border: '1px dashed #CBD5E1', borderRadius: 4, fontSize: 9, color: '#64748B', lineHeight: 1.55 }}>
          <div>核对摘要：阶梯费率自达成次月 1 日生效，历史已结算部分不追溯退差；复利计息以银行日历日为核算口径。</div>
          <div style={{ marginTop: 6, fontWeight: 800, color: '#0F172A' }}>授权复核章：[ 审计部已备案 · 2025-Q4 ]</div>
        </div>
      </div>
    </div>

    <div style={{ position: 'absolute', left: 32, right: 32, bottom: 18, borderTop: '1px solid #E2E8F0', paddingTop: 6, display: 'flex', justifyContent: 'space-between', fontSize: 8.5, color: '#94A3B8' }}>
      <span>CONFIDENTIAL · STANDARD SERVICE SCHEDULE</span>
      <span>PAGE 04 OF 12</span>
    </div>
  </div>
);

export default function OpticalLoupeInspect(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const wps = cfg.waypoints;
  let activeIdx = 0;
  for (let i = 0; i < wps.length; i += 1) {
    if (frame >= wps[i].atFrame) activeIdx = i;
  }
  const activeWp = wps[activeIdx];

  const times: number[] = [];
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i < wps.length; i += 1) {
    const wp = wps[i];
    if (i === 0) {
      times.push(0);
      xs.push(wp.srcX);
      ys.push(wp.srcY);
    } else {
      const prev = wps[i - 1];
      const moveStart = Math.max(times[times.length - 1] + 2, wp.atFrame - 20);
      times.push(moveStart);
      xs.push(prev.srcX);
      ys.push(prev.srcY);
      times.push(wp.atFrame);
      xs.push(wp.srcX);
      ys.push(wp.srcY);
    }
  }
  times.push(Math.max(times[times.length - 1] + 10, meta.durationInFrames));
  xs.push(wps[wps.length - 1].srcX + 10);
  ys.push(wps[wps.length - 1].srcY - 4);

  const ease = Easing.inOut(Easing.cubic);
  const targetSrcX = interpolate(frame, times, xs, { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease });
  const targetSrcY = interpolate(frame, times, ys, { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease });

  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 150, mass: 0.9 } });
  const radius = cfg.diameter / 2;
  const loupeScale = cfg.magnification;
  const imgTx = radius - targetSrcX * loupeScale;
  const imgTy = radius - targetSrcY * loupeScale;

  const centerX = cfg.docLeft + targetSrcX;
  const centerY = cfg.docTop + targetSrcY;
  const theme = LOUPE_RIM_THEMES[cfg.rimStyle];
  const handleRad = (cfg.handleAngleDeg * Math.PI) / 180;
  const handleLeft = radius + Math.cos(handleRad) * (radius - 3);
  const handleTop = radius + Math.sin(handleRad) * (radius - 3) - 8;

  return (
    <div
      style={{
        position: 'relative',
        width: meta.width,
        height: meta.height,
        overflow: 'hidden',
        background: `radial-gradient(circle at 48% 45%, #27221E 0%, ${cfg.deskBg} 68%, #0B0A09 100%)`,
        fontFamily: '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", sans-serif',
      }}
    >
      {/* 暗房边缘暗角 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(circle at center, transparent 52%, rgba(0,0,0,0.6) 100%)',
          pointerEvents: 'none',
          zIndex: 25,
        }}
      />

      {/* 桌面平铺高密度协议明细单 */}
      <div
        style={{
          position: 'absolute',
          left: cfg.docLeft,
          top: cfg.docTop,
          width: cfg.docW,
          height: cfg.docH,
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.55), 0 4px 14px rgba(0,0,0,0.35)',
          opacity: clamp01(enter * 1.25),
          transform: `scale(${(0.97 + 0.03 * enter).toFixed(4)})`,
          zIndex: 10,
        }}
      >
        <ContractLedgerSheet width={cfg.docW} height={cfg.docH} bg={cfg.paperBg} />
      </div>

      {/* 顶部右侧光学状态胶囊 */}
      <div
        style={{
          position: 'absolute',
          top: 16,
          right: 26,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          padding: '6px 12px',
          borderRadius: 999,
          backgroundColor: 'rgba(20, 18, 16, 0.85)',
          border: '1px solid rgba(255, 255, 255, 0.14)',
          zIndex: 35,
        }}
      >
        <span style={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: activeWp.tone }} />
        <span style={{ fontSize: 11, fontWeight: 800, color: '#E2E8F0', letterSpacing: 0.4 }}>
          OPTICAL {cfg.magnification.toFixed(1)}× · {activeWp.tag}
        </span>
      </div>

      {/* 实体光学放大镜（含手柄、黄铜金属圈、真实 2.3x 折射、刻度环与高光） */}
      <div
        style={{
          position: 'absolute',
          left: centerX - radius,
          top: centerY - radius,
          width: cfg.diameter,
          height: cfg.diameter,
          opacity: clamp01(enter * 1.35),
          pointerEvents: 'none',
          zIndex: 30,
        }}
      >
        {/* 金属手柄 */}
        <div
          style={{
            position: 'absolute',
            left: handleLeft,
            top: handleTop,
            width: Math.round(cfg.diameter * 0.54),
            height: 16,
            borderRadius: 8,
            transformOrigin: '0 50%',
            transform: `rotate(${cfg.handleAngleDeg}deg)`,
            background: theme.handleGradient,
            boxShadow: '8px 14px 22px rgba(0, 0, 0, 0.55)',
          }}
        />

        {/* 投影 */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: '50%',
            boxShadow: '12px 18px 36px rgba(0, 0, 0, 0.52), 3px 6px 12px rgba(0, 0, 0, 0.35)',
          }}
        />

        {/* 金属镜圈 */}
        <div
          style={{
            position: 'absolute',
            inset: -7,
            borderRadius: '50%',
            background: theme.rimGradient,
            padding: 7,
            boxShadow: theme.rimInsetShadow,
          }}
        >
          {/* 镜片内真实倍率折射视窗 */}
          <div
            style={{
              position: 'relative',
              width: '100%',
              height: '100%',
              borderRadius: '50%',
              overflow: 'hidden',
              backgroundColor: cfg.paperBg,
              boxShadow: 'inset 0 0 18px rgba(20, 40, 52, 0.25)',
            }}
          >
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: cfg.docW,
                height: cfg.docH,
                transformOrigin: '0 0',
                transform: `translate3d(${imgTx.toFixed(2)}px, ${imgTy.toFixed(2)}px, 0) scale(${loupeScale.toFixed(4)})`,
              }}
            >
              <ContractLedgerSheet width={cfg.docW} height={cfg.docH} bg={cfg.paperBg} />
            </div>

            {/* 光学刻度内环 + 弧面玻璃高光 */}
            <svg width={cfg.diameter} height={cfg.diameter} viewBox={`0 0 ${cfg.diameter} ${cfg.diameter}`} style={{ position: 'absolute', inset: 0 }}>
              <circle
                cx={radius}
                cy={radius}
                r={Math.max(10, radius - 10)}
                fill="none"
                stroke={theme.reticleStroke}
                strokeWidth="1.2"
                strokeDasharray="4 4"
              />
              <path
                d={`M ${cfg.diameter * 0.18} ${cfg.diameter * 0.36} A ${radius * 0.78} ${radius * 0.78} 0 0 1 ${cfg.diameter * 0.68} ${cfg.diameter * 0.14}`}
                fill="none"
                stroke="rgba(255, 255, 255, 0.56)"
                strokeWidth="5.5"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
