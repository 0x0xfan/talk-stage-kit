import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

/**
 * 12 种光学 / 空间 / 物理转场算子（StageTransition · 100% 原创 MIT）
 * 纯 React + Remotion 自包含实现，零外部未装依赖、零随机、零外网 URL。
 */

export type StageTransitionKind =
  | 'push-through'
  | 'whip-pan'
  | 'split-blade-wipe'
  | 'shutter'
  | 'blinds'
  | 'line-sweep'
  | 'overexpose-flip'
  | 'zoom-blur'
  | 'iris-aperture'
  | 'ink-bleed'
  | 'film-roll'
  | 'rack-focus';

export const STAGE_TRANSITION_KINDS: readonly StageTransitionKind[] = [
  'push-through',
  'whip-pan',
  'split-blade-wipe',
  'shutter',
  'blinds',
  'line-sweep',
  'overexpose-flip',
  'zoom-blur',
  'iris-aperture',
  'ink-bleed',
  'film-roll',
  'rack-focus',
] as const;

export type StageTransitionMeta = {
  kind: StageTransitionKind;
  name: string;
  en: string;
  temperament: string;
  defaultDurationFrames: number;
  budget: string;
  defaultSfx: string | null;
  use: string;
};

export const STAGE_TRANSITION_META: readonly StageTransitionMeta[] = [
  {
    kind: 'push-through',
    name: '推穿景深切入',
    en: 'Push-Through',
    temperament: '纵深推进',
    defaultDurationFrames: 20,
    budget: '常规高频可用',
    defaultSfx: 'curtain_whoosh',
    use: '从表层现象切进后台细节或核心证据页',
  },
  {
    kind: 'whip-pan',
    name: '高速甩镜横切',
    en: 'Whip Pan',
    temperament: '快节奏利落',
    defaultDurationFrames: 18,
    budget: '相邻不连用',
    defaultSfx: 'curtain_whoosh',
    use: '同品类快节奏多案例/多店铺连续串讲',
  },
  {
    kind: 'split-blade-wipe',
    name: '斜刀光刃切幕',
    en: 'Split-Blade Wipe',
    temperament: '锐利对比',
    defaultDurationFrames: 24,
    budget: '单片 <= 3 次',
    defaultSfx: 'data_flow',
    use: '正反阵营对撞、路线二选一与强反差揭秘',
  },
  {
    kind: 'shutter',
    name: '双叶相机快门',
    en: 'Camera Shutter',
    temperament: '实证定格',
    defaultDurationFrames: 18,
    budget: '常规可用',
    defaultSfx: 'shutter_snap',
    use: '切入真实网页截图、抓包录屏或现场铁证',
  },
  {
    kind: 'blinds',
    name: '错峰百叶窗换幕',
    en: 'Stagger Blinds',
    temperament: '秩序换幕',
    defaultDurationFrames: 24,
    budget: '单片 <= 2 次',
    defaultSfx: 'paper_rustle',
    use: '多行数据表格、规则清单或章节点评换页',
  },
  {
    kind: 'line-sweep',
    name: '编辑部线扫清屏',
    en: 'Editorial Line Sweep',
    temperament: '干净编辑部',
    defaultDurationFrames: 22,
    budget: '常规高频可用',
    defaultSfx: 'data_flow',
    use: '清爽切换章节段落、主题面板或卡片舞台',
  },
  {
    kind: 'overexpose-flip',
    name: '高光过曝闪白翻页',
    en: 'Overexpose Flip',
    temperament: '强情绪高潮',
    defaultDurationFrames: 22,
    budget: '强冲击 · 单片 <= 2 次',
    defaultSfx: 'heavy_press',
    use: '惊人底价曝光、全片最核心真相反转瞬间',
  },
  {
    kind: 'zoom-blur',
    name: '爆发缩放径向模糊',
    en: 'Zoom Blur',
    temperament: '空间穿越',
    defaultDurationFrames: 18,
    budget: '单片 <= 2 次',
    defaultSfx: 'curtain_whoosh',
    use: '从概括结论瞬间穿越进 3D/微距拆解舞台',
  },
  {
    kind: 'iris-aperture',
    name: '机械光圈收缩切镜',
    en: 'Iris Aperture',
    temperament: '靶心锁定',
    defaultDurationFrames: 24,
    budget: '单片 <= 2 次',
    defaultSfx: 'shutter_snap',
    use: '将散乱全景动作一步收束到唯一核心靶心',
  },
  {
    kind: 'ink-bleed',
    name: '多核水墨晕染切幕',
    en: 'Ink Bleed Matte',
    temperament: '有机纸媒',
    defaultDurationFrames: 28,
    budget: '单片 <= 2 次',
    defaultSfx: 'paper_rustle',
    use: '纸媒/纪录片叙事从铺垫悄然浸润进深场结论',
  },
  {
    kind: 'film-roll',
    name: '胶片片门竖向滚帧',
    en: 'Film Gate Roll',
    temperament: '年代推演',
    defaultDurationFrames: 24,
    budget: '单片 <= 2 次',
    defaultSfx: 'receipt_feed',
    use: '年份跨越、阶段演进或过去与现在纵向接力',
  },
  {
    kind: 'rack-focus',
    name: '前后景虚实移焦',
    en: 'Rack Focus',
    temperament: '克制沉稳',
    defaultDurationFrames: 26,
    budget: '高频百搭（克制留白）',
    defaultSfx: null,
    use: '口播沉稳转折、人物思辨或保留人声呼吸空白',
  },
] as const;

export type StageTransitionBaseProps = {
  /** 转场起始帧（双幕模式默认 16，单幕入场默认 0） */
  startFrame?: number;
  /** 转场持续帧数 */
  durationFrames?: number;
  /** 出场画面（可选；传入即进入 from -> to 双幕过渡模式） */
  from?: React.ReactNode;
  /** 入场画面（可选；缺省时回退到 children） */
  to?: React.ReactNode;
  /** 单幕包裹模式下的子内容，或双幕模式下的目标画面 */
  children?: React.ReactNode;
  /** 方向控制 */
  direction?: 'left' | 'right' | 'up' | 'down';
  /** 主色调/光效色 */
  accentColor?: string;
  /** 过曝闪白 RGB（overexpose-flip） */
  flashRgb?: string;
  /** 斜切角度（split-blade-wipe，默认 14） */
  angleDeg?: number;
  /** 百叶窗叶片数量（blinds，默认 8） */
  slatCount?: number;
  /** 是否在转场触发点挂载情景 Foley 音效（默认 false，按需开启） */
  enableSfx?: boolean;
  /** 音效整体音量倍率（默认 0.56） */
  sfxVolume?: number;
  /** 自定义音效路径映射（可覆写默认预设名） */
  sfxOverrides?: Record<string, string>;
  /** 额外容器样式 */
  style?: React.CSSProperties;
};

export type StageTransitionProps = StageTransitionBaseProps & {
  kind?: StageTransitionKind;
};

const STAGE_EASE = {
  outCubic: (x: number): number => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3),
  inOutCubic: (x: number): number => {
    const t = Math.max(0, Math.min(1, x));
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  },
  editorial: Easing.bezier(0.22, 1, 0.36, 1),
};

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

const TRANSITION_SFX_URIS: Record<string, string> = {
  curtain_whoosh: 'data:audio/mpeg;base64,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',
  shutter_snap: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAHAAAE/wBDQ0NDQ0NDQ0NDQ0NDQ2NjY2NjY2NjY2NjY2NjgoKCgoKCgoKCgoKCgoKhoaGhoaGhoaGhoaGhoaHBwcHBwcHBwcHBwcHBweDg4ODg4ODg4ODg4ODg//////////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAUiAAAAAAAABP8H/jHQAAAAAAD/+zDEAAAHNDtV9DMAAROOr28MkAAIU0MAAAAAAAg+vzRHf0CACUghHgwhB4ACAiD7yk+UGggcxIsH1OBA4XD5c/yfKejg4GC4Pjgff/9W2rSLAAAAIgAG/Hku5MOJwUjBImDrrA1FazECTWRWy064Qs7HILotTnuTUl07juKC7hYOBQToPqamZTJrTcygdz22js7ViXVVQyIgimn/+zLEBAAImJGF/PQAEQ2W73gUjDosFpwHKaD40VKXxKxbKqEyutt7wFofse4y78i+b41NKm4tD//2utrWZiP+lcaaiQgxTept9XrWE9TvV25FYZFQhARAaaAxKcRRGwqbBAozCjesGCr4dFdco2XJoSMXvKn/r+zkChf8ahXAWe/nJS2jfhAYFXNT2nRN31PxFaOOyaqetlYSAAAA//syxAOACESPceSYcIEGEe48Jgh4QIwrtJUBxCEjUAqZWKdYo8bQypGC4+xv1DBaECaeWQZH/zAac9zkP+10BoFxdRS2oUZxvDR5zz1n/ZWHbDMZCIAEJl8aCiqNJBHU4WpdrUxl8vusHu6limhBShhJwtiqY1pnHTqb5Sl/yA2ofrYUWm18ja8OENchV0OtZL0MtWJTEAAKRPxaQ//7MsQFgAiot2nAMGHBFQls/AYMOFo/Cw5tG4QUilaJ0S9I+CtE6GxgLMphBSlDwuSF5wylIwaWf/cGLK7F+fG1L+gzgVkG6hRQdI6P+6TC+mKVAIQimk8K4hhITncLiw7gJKYlGRV9+GrA2As12UcoKjCTAiRdBs9Dg4i4UaCQLTJoSLM1iyFPQdraHZWm3dtdQ+BVAOiplSMi22n/+zDEBAAITI9p4CRj4QgP6jAGGGgoEmuBQAhQRkgiB4RW4hwmb+qNJ/UYU10UCDGuVQGh9zEXjqF9P+6OKWmgLrGVEHE7TslQorKbF/0SYH9kIAARTJadGBa/TGyYpxF4tAHelxuHbPVrS1iEZSim1HONZ8yap2danlVJULCUBI8jrOLkkJKhoSiEDNZ7tmptCgL/qyCKbITUvCH/+zLEBQAIXLlHgDBjwPwR5ZQUiXCNTLiEmE91gtGxyesdWB76YCRuJ1AspSJmDCUNj4KGKNrrG/2MKIJZ8Zouxl/qDV2KPsWBVrUj/ywGgA/EKENZtDEKgZeAoGVCbytXY0mhQ4siCoZQ5H2hxgz0McBbwwpytc0tRJ564aEriIlDYayzpZ4m3iJx2CtgAAAYVEaZkhGAQS6lrynb//syxAgDxsBw+sCYL0AAADSAAAAEddtyjThJZBc1s0+yz5s0aWnhIlwKFRZprFkPFeoXZxYk//9pphpMQU1FMy4xMDEgKGJldGEgMylVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ==',
  data_flow: 'data:audio/mpeg;base64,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',
  paper_rustle: 'data:audio/mpeg;base64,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',
  heavy_press: 'data:audio/mpeg;base64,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',
  receipt_feed: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAIAAAFnAA8PDw8PDw8PDw8PDxYWFhYWFhYWFhYWFh0dHR0dHR0dHR0dHR0kJCQkJCQkJCQkJCQrKysrKysrKysrKysrMjIyMjIyMjIyMjIyOTk5OTk5OTk5OTk5OT///////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAK+AAAAAAAABZwT+EmKAAAAAAD/+zDEAAAGzJU/FDMAASEKrzsMgAAAAIAQ/+JuAJXd+f/ZohyYACEHJkyd3n/u//He73+4iI/u7jHvWiHIEDgf/lP1ghyjonh/iMPyEtEO7OqmasiswYISAdv/Dl9OI0nA6zBSjKd9DOzqyDxrGHXeELXAM+gQBIafLhFzWzKadyQIykjM3k1OcyECCBc2M6Qs3jR6eYp2dUUk0ST/+zLEBAAIhG19/MQAEQyJsDzEjOIYMfFRNjSCUsVKVwkCO2wcFg8OIrHBNE8cPIuiDC5e47xlb1ksIBbK35ttS+oZYZmxq//AY8oOAZ6VUnXE1UOzMpppJEwMLlR+yAweQB1AWEhCSmyVIT0F1l2lUPk+VADYngERImjGbJ5QBhcWYxppykUntgSKlv+RYE07n3+IKomqhVRFJNIk//syxAQACGRPf+YEchEVEi5+mDAAmAgBMEYBQ6DeAFqFZorGwjHy7HWvnFS2z1KYN4akM9i2tFngiEAkBSIFKjBjv4zWn1RYek7foImVdkrP/3U7qplkIAcfK44NDs+Kx2NKdMcR625ZGrSMSRa5chQIZ9MpormYRL/+WWbApCBh0gb2gwYYQME/Wq+ZqDDESg0WLo21AFottttskv/7MsQDgAh9F4+4IoAZBJFu+5JwAsbbjbTDAA/kvsgxiDi9BJsgdYoaYgcQuKGOyys5UFWGCAgXSpam+IM7LX6WJ0IjE5qferefZGvlZf/4uijREOiqyC6KGVYoEYgIweLgcKm3YSnzWgiaKiQhVGfzjTXIuhfdTGelkdphn/qg+OC0o31WoPEH/Q/xYWqFhYSXaGiZZ1VEIogkCDL/+zDEBQAIjJN15hRykPwN7rzAilIiOeCWJAfjrYeSmsQoTlEblA5ruR0biu7jR3uCh6r/IysOX/v2I/rGJx3dLDIDDFhQWZ6Q3ljul2Z9TREuyqaiUSQBRfjcsL7EgDZwMG0BEoPVxUO2eyY1PM+dAaCIlI2u5A4QGGMhQClHipYNPFhb/FWfFfWkzM/yypvLqYdmNxokBCZPnEP/+zLEBoAI9G+H9PGAMQkS8LcKgALwc5rnIhqmbk4c6lTi5huKeAUGDUIyf9BI7OoE5ZSnYopHQOGFQITOKwIU+so0AE3W//DayMEw4OtdUBhttdY5ZJYmkEgiGgB8+oVGMNIA6B98WqH9Ks8aEYla+cUqCpi7RUmhR2SfieZ//03KGif5PJGjP9GASC3fd6zjnQu8hnZzNMkEDD+v//syxAWACPiTZfyTAAENimy+kjAA7ihgRyRnzApgJcFp6/mTZW0ZJd3Lbf/8vnbHv/cZmZm7s2Xfty2i/EBtQjE4PrC4Qyb6KQhFwvGi82YurC8y6qpcxUSQcP4xz1sQdCqImExUlCpYYWoCtzrNA3VUszcKGiyIVDUSxKCuIgaBkNeIjx6JXfWd8qCoK8NSr4lDRY8q/i8Rw5U03//7MsQDgAhhG04YFAAI8qDeQ4JQAdiNLf4/fLZn/xAJJNRg5NJj/zIKM6Fcgedx/9PoNEeFnSMQv/+7c8fVKPJoSULCEpUf//Fy5bf/0aD0kv/4VEJkMY2UupdDGmMbKVqlLmMaYyiJUAYAhUSDws6l+VqGFmQz2mM3838xm/+UpUAYAmEg8LOC/+ILkE1MQU1FMy4xMDEgKGJldGE=',
};

const TRANSITION_SFX_DURS: Record<string, number> = {
  curtain_whoosh: 0.240,
  shutter_snap: 0.140,
  data_flow: 0.420,
  paper_rustle: 0.251,
  heavy_press: 0.360,
  receipt_feed: 0.180,
};

const TransitionSfxCue: React.FC<{
  preset: string | null;
  triggerFrame: number;
  enabled?: boolean;
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ preset, triggerFrame, enabled = false, volume = 0.56, overrides }) => {
  const { fps, durationInFrames } = useVideoConfig();
  if (!enabled || !preset || volume <= 0) return null;
  const src = overrides?.[preset] ?? TRANSITION_SFX_URIS[preset] ?? staticFile('sfx/' + preset + '.wav');
  if (!src) return null;
  const safeFrom = Math.max(0, Math.round(triggerFrame));
  if (safeFrom >= durationInFrames) return null;
  const durFrames = Math.min(
    Math.max(4, Math.ceil(((TRANSITION_SFX_DURS[preset] ?? 0.25) + 0.08) * fps)),
    Math.max(1, durationInFrames - safeFrom),
  );
  return (
    <Sequence from={safeFrom} durationInFrames={durFrames} layout="none">
      <Audio src={src} volume={clamp01(volume)} />
    </Sequence>
  );
};

const DefaultStageSlate: React.FC<{ variant: 'from' | 'to'; label: string }> = ({ variant, label }) => {
  const isFrom = variant === 'from';
  return (
    <AbsoluteFill
      style={{
        background: isFrom
          ? 'radial-gradient(circle at 35% 40%, #232634 0%, #11131A 75%)'
          : 'linear-gradient(155deg, #F8FAFC 0%, #EEF2F7 58%, #E2E8F0 100%)',
        fontFamily: '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 16,
      }}
    >
      <div
        style={{
          fontSize: 22,
          fontWeight: 800,
          color: isFrom ? '#F87171' : '#2563EB',
          padding: '8px 22px',
          borderRadius: 999,
          backgroundColor: isFrom ? 'rgba(248, 113, 113, 0.14)' : '#DBEAFE',
          border: isFrom ? '1.5px solid rgba(248, 113, 113, 0.35)' : '1.5px solid #93C5FD',
        }}
      >
        {isFrom ? '上一镜头' : '下一镜头'}
      </div>
      <div style={{ fontSize: 54, fontWeight: 900, color: isFrom ? '#F8FAFC' : '#18181B' }}>{label}</div>
    </AbsoluteFill>
  );
};

function useTransitionProgress(
  startFrame: number,
  durationFrames: number,
  easing: (t: number) => number = STAGE_EASE.editorial,
): number {
  const frame = useCurrentFrame();
  const safeDur = Math.max(1, durationFrames);
  return interpolate(frame, [startFrame, startFrame + safeDur], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing,
  });
}

function resolveSides(
  from: React.ReactNode | undefined,
  to: React.ReactNode | undefined,
  children: React.ReactNode | undefined,
  demoTitle: string,
): { hasFrom: boolean; fromNode: React.ReactNode; toNode: React.ReactNode } {
  if (from !== undefined) {
    return {
      hasFrom: true,
      fromNode: from,
      toNode: to ?? children ?? <DefaultStageSlate variant="to" label={demoTitle} />,
    };
  }
  if (to !== undefined || children !== undefined) {
    return { hasFrom: false, fromNode: null, toNode: to ?? children };
  }
  return {
    hasFrom: true,
    fromNode: <DefaultStageSlate variant="from" label={demoTitle} />,
    toNode: <DefaultStageSlate variant="to" label={demoTitle} />,
  };
}

function computeBladeGeometry(
  width: number,
  height: number,
  progress: number,
  angleDeg: number,
  direction: 'left' | 'right' | 'up' | 'down',
): { clipPath: string; seamX: number; seamY: number; rotDeg: number } {
  const p = clamp01(progress);
  const w = Math.max(1, width);
  const h = Math.max(1, height);

  let baseRad = 0;
  if (direction === 'right') baseRad = Math.PI;
  else if (direction === 'down') baseRad = Math.PI / 2;
  else if (direction === 'up') baseRad = -Math.PI / 2;

  const rad = baseRad + (angleDeg * Math.PI) / 180;
  const nx = Math.cos(rad);
  const ny = Math.sin(rad);
  const cx = w / 2;
  const cy = h / 2;

  const corners = [
    { x: 0, y: 0 },
    { x: w, y: 0 },
    { x: w, y: h },
    { x: 0, y: h },
  ];

  let minDot = Number.POSITIVE_INFINITY;
  let maxDot = Number.NEGATIVE_INFINITY;
  for (const c of corners) {
    const d = (c.x - cx) * nx + (c.y - cy) * ny;
    if (d < minDot) minDot = d;
    if (d > maxDot) maxDot = d;
  }

  const threshold = minDot + (maxDot - minDot) * p;
  const seamX = cx + threshold * nx;
  const seamY = cy + threshold * ny;
  const rotDeg = (rad * 180) / Math.PI;

  if (p <= 0) return { clipPath: 'polygon(0% 0%, 0% 0%, 0% 0%)', seamX, seamY, rotDeg };
  if (p >= 1) return { clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)', seamX, seamY, rotDeg };

  const inside = (pt: { x: number; y: number }): boolean => (pt.x - cx) * nx + (pt.y - cy) * ny <= threshold;
  const edged: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < corners.length; i += 1) {
    const cur = corners[i];
    const nxt = corners[(i + 1) % corners.length];
    const curIn = inside(cur);
    const nxtIn = inside(nxt);
    if (curIn) edged.push(cur);
    if (curIn !== nxtIn) {
      const a = (cur.x - cx) * nx + (cur.y - cy) * ny;
      const b = (nxt.x - cx) * nx + (nxt.y - cy) * ny;
      const t = Math.abs(b - a) < 1e-6 ? 0 : (threshold - a) / (b - a);
      edged.push({ x: cur.x + (nxt.x - cur.x) * t, y: cur.y + (nxt.y - cur.y) * t });
    }
  }

  if (edged.length < 3) return { clipPath: 'polygon(0% 0%, 0% 0%, 0% 0%)', seamX, seamY, rotDeg };

  const r3 = (v: number): number => Math.round(v * 1000) / 1000;
  const poly = `polygon(${edged.map((pt) => `${r3((pt.x / w) * 100)}% ${r3((pt.y / h) * 100)}%`).join(', ')})`;
  return { clipPath: poly, seamX, seamY, rotDeg };
}

// 1. PushThroughTransition
export const PushThroughTransition: React.FC<StageTransitionBaseProps> = ({
  startFrame,
  durationFrames = 20,
  from,
  to,
  children,
  enableSfx,
  sfxVolume,
  sfxOverrides,
  style,
}) => {
  const { hasFrom, fromNode, toNode } = resolveSides(from, to, children, '推穿景深切入');
  const resolvedStart = startFrame ?? (hasFrom ? 16 : 0);
  const p = useTransitionProgress(resolvedStart, durationFrames, STAGE_EASE.inOutCubic);

  const fromScale = interpolate(p, [0, 1], [1, 1.32]);
  const fromBlur = interpolate(p, [0, 0.7, 1], [0, 10, 16]);
  const fromOpacity = interpolate(p, [0.25, 0.85], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const toScale = interpolate(p, [0, 1], [0.84, 1]);
  const toBlur = interpolate(p, [0, 0.65, 1], [12, 3, 0]);
  const toOpacity = hasFrom
    ? interpolate(p, [0.2, 0.78], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
    : interpolate(p, [0, 0.55], [0.2, 1], { extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill style={{ overflow: 'hidden', ...style }}>
      <TransitionSfxCue preset="curtain_whoosh" triggerFrame={resolvedStart} enabled={enableSfx} volume={sfxVolume} overrides={sfxOverrides} />
      {hasFrom && fromOpacity > 0.005 && (
        <AbsoluteFill style={{ opacity: fromOpacity, transform: `scale(${fromScale.toFixed(4)})`, filter: fromBlur > 0.15 ? `blur(${fromBlur.toFixed(2)}px)` : undefined }}>
          {fromNode}
        </AbsoluteFill>
      )}
      <AbsoluteFill style={{ opacity: toOpacity, transform: `scale(${toScale.toFixed(4)})`, filter: toBlur > 0.15 ? `blur(${toBlur.toFixed(2)}px)` : undefined }}>
        {toNode}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// 2. WhipPanTransition
export const WhipPanTransition: React.FC<StageTransitionBaseProps> = ({
  startFrame,
  durationFrames = 18,
  from,
  to,
  children,
  direction = 'left',
  enableSfx,
  sfxVolume,
  sfxOverrides,
  style,
}) => {
  const { width, height } = useVideoConfig();
  const { hasFrom, fromNode, toNode } = resolveSides(from, to, children, '高速甩镜横切');
  const resolvedStart = startFrame ?? (hasFrom ? 16 : 0);
  const p = useTransitionProgress(resolvedStart, durationFrames, STAGE_EASE.inOutCubic);

  const isVertical = direction === 'up' || direction === 'down';
  const sign = direction === 'left' || direction === 'up' ? -1 : 1;
  const dist = isVertical ? height : width;
  const peak = Math.sin(p * Math.PI);
  const blurPx = peak * 11;
  const rotDeg = isVertical ? 0 : sign * -1.8 * peak;
  const fromOffset = sign * dist * p;
  const toOffset = hasFrom ? -sign * dist * (1 - p) : -sign * (dist * 0.24) * (1 - p);

  const makeTransform = (offset: number, scaleBoost: number) =>
    isVertical
      ? `translate3d(0, ${offset.toFixed(2)}px, 0) scale(${scaleBoost.toFixed(4)})`
      : `translate3d(${offset.toFixed(2)}px, 0, 0) rotate(${rotDeg.toFixed(2)}deg) scale(${scaleBoost.toFixed(4)})`;

  return (
    <AbsoluteFill style={{ overflow: 'hidden', ...style }}>
      <TransitionSfxCue preset="curtain_whoosh" triggerFrame={resolvedStart} enabled={enableSfx} volume={sfxVolume} overrides={sfxOverrides} />
      {hasFrom && p < 0.995 && (
        <AbsoluteFill style={{ transform: makeTransform(fromOffset, 1 + peak * 0.045), filter: blurPx > 0.15 ? `blur(${blurPx.toFixed(2)}px)` : undefined }}>
          {fromNode}
        </AbsoluteFill>
      )}
      <AbsoluteFill style={{ opacity: hasFrom ? (p > 0.005 ? 1 : 0) : 0.35 + 0.65 * p, transform: makeTransform(toOffset, 1 + peak * 0.045), filter: blurPx > 0.15 ? `blur(${blurPx.toFixed(2)}px)` : undefined }}>
        {toNode}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// 3. SplitBladeWipeTransition
export const SplitBladeWipeTransition: React.FC<StageTransitionBaseProps> = ({
  startFrame,
  durationFrames = 24,
  from,
  to,
  children,
  angleDeg = 14,
  direction = 'left',
  accentColor = '#60A5FA',
  enableSfx,
  sfxVolume,
  sfxOverrides,
  style,
}) => {
  const { width, height } = useVideoConfig();
  const { hasFrom, fromNode, toNode } = resolveSides(from, to, children, '斜刀光刃切幕');
  const resolvedStart = startFrame ?? (hasFrom ? 16 : 0);
  const p = useTransitionProgress(resolvedStart, durationFrames, STAGE_EASE.editorial);
  const { clipPath, seamX, seamY, rotDeg } = computeBladeGeometry(width, height, p, angleDeg, direction);
  const seamOpacity = p > 0.01 && p < 0.99 ? Math.sin(p * Math.PI) : 0;
  const bladeLen = Math.hypot(width, height) * 1.2;

  return (
    <AbsoluteFill style={{ overflow: 'hidden', ...style }}>
      <TransitionSfxCue preset="data_flow" triggerFrame={resolvedStart} enabled={enableSfx} volume={sfxVolume} overrides={sfxOverrides} />
      {hasFrom && p < 0.999 && (
        <AbsoluteFill style={{ transform: `scale(${(1 + p * 0.03).toFixed(4)})` }}>{fromNode}</AbsoluteFill>
      )}
      <AbsoluteFill style={{ clipPath, WebkitClipPath: clipPath, willChange: 'clip-path' }}>{toNode}</AbsoluteFill>
      {seamOpacity > 0.01 && (
        <div
          style={{
            position: 'absolute',
            left: seamX - 14,
            top: seamY - bladeLen / 2,
            width: 28,
            height: bladeLen,
            transformOrigin: 'center center',
            transform: `rotate(${rotDeg.toFixed(2)}deg)`,
            opacity: seamOpacity,
            pointerEvents: 'none',
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <div style={{ width: 4, height: '100%', backgroundColor: '#FFFFFF', boxShadow: `0 0 22px 6px ${accentColor}, 0 0 48px 12px rgba(255,255,255,0.68)` }} />
        </div>
      )}
    </AbsoluteFill>
  );
};

// 4. ShutterTransition
export const ShutterTransition: React.FC<StageTransitionBaseProps> = ({
  startFrame,
  durationFrames = 18,
  from,
  to,
  children,
  direction = 'down',
  accentColor = '#F59E0B',
  enableSfx,
  sfxVolume,
  sfxOverrides,
  style,
}) => {
  const { hasFrom, fromNode, toNode } = resolveSides(from, to, children, '双叶相机快门');
  const resolvedStart = startFrame ?? (hasFrom ? 16 : 0);
  const p = useTransitionProgress(resolvedStart, durationFrames, Easing.linear);
  const isHorizontal = direction === 'left' || direction === 'right';
  const closeP =
    p <= 0.46
      ? interpolate(p, [0, 0.46], [0, 1], { easing: Easing.in(Easing.cubic) })
      : interpolate(p, [0.46, 1], [1, 0], { easing: Easing.out(Easing.cubic) });
  const showTo = !hasFrom || p >= 0.46;
  const bladePct = closeP * 51;
  const seamGlow = closeP > 0.85 ? (closeP - 0.85) / 0.15 : 0;

  return (
    <AbsoluteFill style={{ overflow: 'hidden', ...style }}>
      <TransitionSfxCue preset="shutter_snap" triggerFrame={resolvedStart + Math.round(durationFrames * 0.42)} enabled={enableSfx} volume={sfxVolume} overrides={sfxOverrides} />
      {hasFrom && !showTo && <AbsoluteFill>{fromNode}</AbsoluteFill>}
      {showTo && <AbsoluteFill style={{ transform: `scale(${(1.03 - 0.03 * clamp01((p - 0.46) / 0.54)).toFixed(4)})` }}>{toNode}</AbsoluteFill>}
      {closeP > 0.005 && (
        <>
          <div style={{ position: 'absolute', left: 0, top: 0, width: isHorizontal ? `${bladePct.toFixed(2)}%` : '100%', height: isHorizontal ? '100%' : `${bladePct.toFixed(2)}%`, backgroundColor: '#0B0C10', pointerEvents: 'none' }} />
          <div style={{ position: 'absolute', right: 0, bottom: 0, width: isHorizontal ? `${bladePct.toFixed(2)}%` : '100%', height: isHorizontal ? '100%' : `${bladePct.toFixed(2)}%`, backgroundColor: '#0B0C10', pointerEvents: 'none' }} />
          {seamGlow > 0.02 && (
            <div style={{ position: 'absolute', left: isHorizontal ? '50%' : 0, top: isHorizontal ? 0 : '50%', width: isHorizontal ? 3 : '100%', height: isHorizontal ? '100%' : 3, transform: isHorizontal ? 'translateX(-50%)' : 'translateY(-50%)', backgroundColor: accentColor, opacity: seamGlow * 0.85, boxShadow: `0 0 18px 4px ${accentColor}`, pointerEvents: 'none' }} />
          )}
        </>
      )}
    </AbsoluteFill>
  );
};

// 5. BlindsTransition
export const BlindsTransition: React.FC<StageTransitionBaseProps> = ({
  startFrame,
  durationFrames = 24,
  from,
  to,
  children,
  slatCount = 8,
  direction = 'left',
  enableSfx,
  sfxVolume,
  sfxOverrides,
  style,
}) => {
  const { hasFrom, fromNode, toNode } = resolveSides(from, to, children, '错峰百叶窗换幕');
  const resolvedStart = startFrame ?? (hasFrom ? 16 : 0);
  const p = useTransitionProgress(resolvedStart, durationFrames, Easing.linear);
  const count = Math.max(3, Math.min(16, Math.round(slatCount)));
  const isVerticalSlats = direction === 'left' || direction === 'right';
  const reverseOrder = direction === 'right' || direction === 'up';

  return (
    <AbsoluteFill style={{ overflow: 'hidden', ...style }}>
      <TransitionSfxCue preset="paper_rustle" triggerFrame={resolvedStart} enabled={enableSfx} volume={sfxVolume} overrides={sfxOverrides} />
      {hasFrom && p < 0.999 && <AbsoluteFill>{fromNode}</AbsoluteFill>}
      {p >= 0.999 ? (
        <AbsoluteFill>{toNode}</AbsoluteFill>
      ) : (
        Array.from({ length: count }, (_, idx) => {
          const order = reverseOrder ? count - 1 - idx : idx;
          const staggerStart = (order / count) * 0.42;
          const localP = STAGE_EASE.editorial(clamp01((p - staggerStart) / (1 - 0.42)));
          if (localP <= 0.002) return null;
          const startPct = (idx / count) * 100;
          const spanPct = ((idx + 1) / count) * 100 - startPct;
          const revealedSpan = spanPct * localP;
          const clipPath = isVerticalSlats
            ? `inset(0% ${(100 - (startPct + revealedSpan)).toFixed(3)}% 0% ${startPct.toFixed(3)}%)`
            : `inset(${startPct.toFixed(3)}% 0% ${(100 - (startPct + revealedSpan)).toFixed(3)}% 0%)`;
          return (
            <AbsoluteFill key={idx} style={{ clipPath, WebkitClipPath: clipPath, willChange: 'clip-path' }}>
              {toNode}
            </AbsoluteFill>
          );
        })
      )}
    </AbsoluteFill>
  );
};

// 6. LineSweepTransition
export const LineSweepTransition: React.FC<StageTransitionBaseProps> = ({
  startFrame,
  durationFrames = 22,
  from,
  to,
  children,
  direction = 'left',
  accentColor = '#D9481E',
  enableSfx,
  sfxVolume,
  sfxOverrides,
  style,
}) => {
  const { hasFrom, fromNode, toNode } = resolveSides(from, to, children, '编辑部线扫清屏');
  const resolvedStart = startFrame ?? (hasFrom ? 16 : 0);
  const p = useTransitionProgress(resolvedStart, durationFrames, STAGE_EASE.editorial);
  const pct = p * 100;

  let clipPath = `inset(0% ${(100 - pct).toFixed(3)}% 0% 0%)`;
  let barStyle: React.CSSProperties = { left: `${pct.toFixed(3)}%`, top: 0, width: 8, height: '100%', transform: 'translateX(-50%)' };
  if (direction === 'right') {
    clipPath = `inset(0% 0% 0% ${(100 - pct).toFixed(3)}%)`;
    barStyle = { left: `${(100 - pct).toFixed(3)}%`, top: 0, width: 8, height: '100%', transform: 'translateX(-50%)' };
  } else if (direction === 'down') {
    clipPath = `inset(0% 0% ${(100 - pct).toFixed(3)}% 0%)`;
    barStyle = { left: 0, top: `${pct.toFixed(3)}%`, width: '100%', height: 8, transform: 'translateY(-50%)' };
  } else if (direction === 'up') {
    clipPath = `inset(${(100 - pct).toFixed(3)}% 0% 0% 0%)`;
    barStyle = { left: 0, top: `${(100 - pct).toFixed(3)}%`, width: '100%', height: 8, transform: 'translateY(-50%)' };
  }
  const lineOpacity = p > 0.01 && p < 0.99 ? Math.sin(p * Math.PI) : 0;

  return (
    <AbsoluteFill style={{ overflow: 'hidden', ...style }}>
      <TransitionSfxCue preset="data_flow" triggerFrame={resolvedStart} enabled={enableSfx} volume={sfxVolume} overrides={sfxOverrides} />
      {hasFrom && p < 0.999 && <AbsoluteFill>{fromNode}</AbsoluteFill>}
      <AbsoluteFill style={{ clipPath, WebkitClipPath: clipPath, willChange: 'clip-path' }}>{toNode}</AbsoluteFill>
      {lineOpacity > 0.01 && (
        <div style={{ position: 'absolute', ...barStyle, backgroundColor: accentColor, opacity: lineOpacity, boxShadow: `0 0 24px 6px ${accentColor}, 0 0 4px 1px #FFFFFF`, pointerEvents: 'none' }} />
      )}
    </AbsoluteFill>
  );
};

// 7. OverexposeFlipTransition
export const OverexposeFlipTransition: React.FC<StageTransitionBaseProps> = ({
  startFrame,
  durationFrames = 22,
  from,
  to,
  children,
  flashRgb = '255, 250, 240',
  enableSfx,
  sfxVolume,
  sfxOverrides,
  style,
}) => {
  const { hasFrom, fromNode, toNode } = resolveSides(from, to, children, '高光过曝闪白翻页');
  const resolvedStart = startFrame ?? (hasFrom ? 16 : 0);
  const p = useTransitionProgress(resolvedStart, durationFrames, Easing.linear);
  const flashCurve =
    p <= 0.48
      ? interpolate(p, [0, 0.48], [0, 1], { easing: Easing.in(Easing.quad) })
      : interpolate(p, [0.48, 1], [1, 0], { easing: Easing.out(Easing.quad) });
  const showTo = !hasFrom || p >= 0.46;
  const fromScale = interpolate(p, [0, 0.5], [1, 1.14], { extrapolateRight: 'clamp' });
  const toScale = interpolate(p, [0.44, 1], [1.1, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: STAGE_EASE.outCubic });

  return (
    <AbsoluteFill style={{ overflow: 'hidden', ...style }}>
      <TransitionSfxCue preset="heavy_press" triggerFrame={resolvedStart + Math.round(durationFrames * 0.42)} enabled={enableSfx} volume={sfxVolume} overrides={sfxOverrides} />
      {hasFrom && !showTo && (
        <AbsoluteFill style={{ transform: `scale(${fromScale.toFixed(4)})`, filter: `brightness(${(1 + flashCurve * 0.55).toFixed(3)})` }}>{fromNode}</AbsoluteFill>
      )}
      {showTo && (
        <AbsoluteFill style={{ transform: `scale(${toScale.toFixed(4)})`, filter: `brightness(${(1 + flashCurve * 0.45).toFixed(3)})` }}>{toNode}</AbsoluteFill>
      )}
      {flashCurve > 0.01 && (
        <AbsoluteFill
          style={{
            pointerEvents: 'none',
            background: `radial-gradient(ellipse at 50% 48%, rgba(${flashRgb}, ${(flashCurve * 0.96).toFixed(3)}) 0%, rgba(${flashRgb}, ${(flashCurve * 0.62).toFixed(3)}) 45%, rgba(${flashRgb}, ${(flashCurve * 0.25).toFixed(3)}) 85%, transparent 100%)`,
            mixBlendMode: 'screen',
          }}
        />
      )}
    </AbsoluteFill>
  );
};

// 8. ZoomBlurTransition
export const ZoomBlurTransition: React.FC<StageTransitionBaseProps> = ({
  startFrame,
  durationFrames = 18,
  from,
  to,
  children,
  enableSfx,
  sfxVolume,
  sfxOverrides,
  style,
}) => {
  const { hasFrom, fromNode, toNode } = resolveSides(from, to, children, '爆发缩放径向模糊');
  const resolvedStart = startFrame ?? (hasFrom ? 16 : 0);
  const p = useTransitionProgress(resolvedStart, durationFrames, Easing.linear);
  const halfA = clamp01(p / 0.5);
  const halfB = clamp01((p - 0.5) / 0.5);
  const peakBlur = Math.sin(p * Math.PI) * 18;
  const showTo = !hasFrom || p >= 0.5;
  const fromScale = 1 + Easing.in(Easing.cubic)(halfA) * 0.42;
  const toScale = 1.38 - Easing.out(Easing.cubic)(halfB) * 0.38;

  return (
    <AbsoluteFill style={{ overflow: 'hidden', ...style }}>
      <TransitionSfxCue preset="curtain_whoosh" triggerFrame={resolvedStart} enabled={enableSfx} volume={sfxVolume} overrides={sfxOverrides} />
      {hasFrom && !showTo && (
        <AbsoluteFill style={{ transform: `scale(${fromScale.toFixed(4)})`, filter: peakBlur > 0.15 ? `blur(${peakBlur.toFixed(2)}px)` : undefined }}>{fromNode}</AbsoluteFill>
      )}
      {showTo && (
        <AbsoluteFill style={{ opacity: hasFrom ? 1 : clamp01(p * 2.2), transform: `scale(${toScale.toFixed(4)})`, filter: peakBlur > 0.15 ? `blur(${peakBlur.toFixed(2)}px)` : undefined }}>{toNode}</AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

// 9. IrisApertureTransition —— 机械光圈收缩切镜
export const IrisApertureTransition: React.FC<StageTransitionBaseProps> = ({
  startFrame,
  durationFrames = 24,
  from,
  to,
  children,
  accentColor = '#F59E0B',
  enableSfx,
  sfxVolume,
  sfxOverrides,
  style,
}) => {
  const { width, height } = useVideoConfig();
  const { hasFrom, fromNode, toNode } = resolveSides(from, to, children, '机械光圈收缩切镜');
  const resolvedStart = startFrame ?? (hasFrom ? 16 : 0);
  const p = useTransitionProgress(resolvedStart, durationFrames, Easing.linear);

  const radiusPct = !hasFrom
    ? interpolate(p, [0, 1], [6, 82], { easing: STAGE_EASE.outCubic })
    : p <= 0.45
      ? interpolate(p, [0, 0.45], [82, 10], { easing: Easing.in(Easing.cubic) })
      : interpolate(p, [0.45, 1], [10, 84], { easing: STAGE_EASE.outCubic });

  const showTo = !hasFrom || p >= 0.45;
  const ringOpacity = p > 0.02 && p < 0.96 ? Math.sin(p * Math.PI) : 0;
  const maxDim = Math.hypot(width, height) * 0.55;

  return (
    <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: '#05080F', ...style }}>
      <TransitionSfxCue preset="shutter_snap" triggerFrame={resolvedStart + Math.round(durationFrames * (hasFrom ? 0.43 : 0.05))} enabled={enableSfx} volume={sfxVolume} overrides={sfxOverrides} />
      <AbsoluteFill style={{ clipPath: `circle(${radiusPct.toFixed(2)}% at 50% 50%)`, WebkitClipPath: `circle(${radiusPct.toFixed(2)}% at 50% 50%)` }}>
        {hasFrom && !showTo ? <AbsoluteFill>{fromNode}</AbsoluteFill> : <AbsoluteFill>{toNode}</AbsoluteFill>}
      </AbsoluteFill>
      {ringOpacity > 0.02 && (
        <svg width={width} height={height} style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity: ringOpacity }}>
          <circle
            cx={width / 2}
            cy={height / 2}
            r={Math.max(24, (radiusPct / 100) * maxDim)}
            fill="none"
            stroke={accentColor}
            strokeWidth={3}
            strokeDasharray="14 10"
            transform={`rotate(${(p * 72).toFixed(1)} ${width / 2} ${height / 2})`}
          />
        </svg>
      )}
    </AbsoluteFill>
  );
};

// 10. InkBleedTransition —— 多核水墨晕染切幕
const STAGE_INK_BLOBS = [
  { nx: 0.5, ny: 0.5, rScale: 0.65, delay: 0.0 },
  { nx: 0.3, ny: 0.38, rScale: 0.5, delay: 0.08 },
  { nx: 0.72, ny: 0.6, rScale: 0.52, delay: 0.12 },
  { nx: 0.2, ny: 0.72, rScale: 0.45, delay: 0.18 },
  { nx: 0.82, ny: 0.26, rScale: 0.46, delay: 0.2 },
  { nx: 0.5, ny: 0.86, rScale: 0.48, delay: 0.15 },
];

export const InkBleedTransition: React.FC<StageTransitionBaseProps> = ({
  startFrame,
  durationFrames = 28,
  from,
  to,
  children,
  enableSfx,
  sfxVolume,
  sfxOverrides,
  style,
}) => {
  const { width, height } = useVideoConfig();
  const { hasFrom, fromNode, toNode } = resolveSides(from, to, children, '多核水墨晕染切幕');
  const resolvedStart = startFrame ?? (hasFrom ? 16 : 0);
  const p = useTransitionProgress(resolvedStart, durationFrames, STAGE_EASE.inOutCubic);
  const maskId = `stage-ink-${resolvedStart}-${durationFrames}`;
  const baseRadius = Math.hypot(width, height);

  return (
    <AbsoluteFill style={{ overflow: 'hidden', ...style }}>
      <TransitionSfxCue preset="paper_rustle" triggerFrame={resolvedStart} enabled={enableSfx} volume={sfxVolume} overrides={sfxOverrides} />
      {hasFrom && p < 0.999 && <AbsoluteFill>{fromNode}</AbsoluteFill>}
      {p >= 0.999 ? (
        <AbsoluteFill>{toNode}</AbsoluteFill>
      ) : (
        <>
          <svg width={0} height={0} style={{ position: 'absolute', pointerEvents: 'none' }}>
            <defs>
              <mask id={maskId}>
                <rect width={width} height={height} fill="black" />
                {STAGE_INK_BLOBS.map((b, i) => {
                  const localP = clamp01((p - b.delay) / (1 - b.delay));
                  const eased = STAGE_EASE.outCubic(localP);
                  return (
                    <circle
                      key={i}
                      cx={b.nx * width}
                      cy={b.ny * height}
                      r={baseRadius * b.rScale * eased}
                      fill="white"
                    />
                  );
                })}
              </mask>
            </defs>
          </svg>
          <AbsoluteFill style={{ mask: `url(#${maskId})`, WebkitMask: `url(#${maskId})` }}>
            {toNode}
          </AbsoluteFill>
        </>
      )}
    </AbsoluteFill>
  );
};

// 11. FilmRollTransition —— 胶片片门竖向滚帧
export const FilmRollTransition: React.FC<StageTransitionBaseProps> = ({
  startFrame,
  durationFrames = 24,
  from,
  to,
  children,
  direction = 'up',
  enableSfx,
  sfxVolume,
  sfxOverrides,
  style,
}) => {
  const { height } = useVideoConfig();
  const { hasFrom, fromNode, toNode } = resolveSides(from, to, children, '胶片片门竖向滚帧');
  const resolvedStart = startFrame ?? (hasFrom ? 16 : 0);
  const p = useTransitionProgress(resolvedStart, durationFrames, STAGE_EASE.inOutCubic);
  const frame = useCurrentFrame();
  const endFrame = resolvedStart + durationFrames;
  const settle =
    frame >= endFrame && frame <= endFrame + 10
      ? Math.sin((frame - endFrame) * 0.95) * Math.exp(-(frame - endFrame) * 0.3) * 5
      : 0;
  const sign = direction === 'down' ? 1 : -1;
  const fromY = sign * height * p;
  const toY = (hasFrom ? -sign * height * (1 - p) : -sign * (height * 0.24) * (1 - p)) + settle;

  return (
    <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: '#050507', ...style }}>
      <TransitionSfxCue preset="receipt_feed" triggerFrame={resolvedStart} enabled={enableSfx} volume={sfxVolume} overrides={sfxOverrides} />
      {hasFrom && p < 0.995 && (
        <AbsoluteFill style={{ transform: `translate3d(0, ${fromY.toFixed(2)}px, 0)` }}>{fromNode}</AbsoluteFill>
      )}
      <AbsoluteFill style={{ transform: `translate3d(0, ${toY.toFixed(2)}px, 0)` }}>{toNode}</AbsoluteFill>
      {p > 0.02 && p < 0.98 && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: (height / 2 + toY * 0.5) - 9,
            height: 18,
            backgroundColor: '#000000',
            pointerEvents: 'none',
          }}
        />
      )}
    </AbsoluteFill>
  );
};

// 12. RackFocusTransition —— 前后景虚实移焦（默认克制留白）
export const RackFocusTransition: React.FC<StageTransitionBaseProps> = ({
  startFrame,
  durationFrames = 26,
  from,
  to,
  children,
  enableSfx,
  sfxVolume,
  sfxOverrides,
  style,
}) => {
  const { hasFrom, fromNode, toNode } = resolveSides(from, to, children, '前后景虚实移焦');
  const resolvedStart = startFrame ?? (hasFrom ? 16 : 0);
  const p = useTransitionProgress(resolvedStart, durationFrames, STAGE_EASE.inOutCubic);

  const fromBlur = interpolate(p, [0, 1], [0, 14]);
  const fromScale = interpolate(p, [0, 1], [1, 1.1]);
  const fromOpacity = interpolate(p, [0, 0.85, 1], [1, 0.14, 0]);

  const toBlur = interpolate(p, [0, 1], [12, 0]);
  const toScale = interpolate(p, [0, 1], [0.92, 1]);
  const toOpacity = hasFrom ? interpolate(p, [0, 1], [0.22, 1]) : interpolate(p, [0, 0.8], [0.35, 1], { extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill style={{ overflow: 'hidden', ...style }}>
      <TransitionSfxCue preset={null} triggerFrame={resolvedStart} enabled={enableSfx} volume={sfxVolume} overrides={sfxOverrides} />
      <AbsoluteFill
        style={{
          opacity: toOpacity,
          transform: `scale(${toScale.toFixed(4)})`,
          filter: toBlur > 0.2 ? `blur(${toBlur.toFixed(2)}px)` : undefined,
        }}
      >
        {toNode}
      </AbsoluteFill>
      {hasFrom && fromOpacity > 0.01 && (
        <AbsoluteFill
          style={{
            opacity: fromOpacity,
            transform: `scale(${fromScale.toFixed(4)})`,
            filter: fromBlur > 0.2 ? `blur(${fromBlur.toFixed(2)}px)` : undefined,
            pointerEvents: 'none',
          }}
        >
          {fromNode}
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

// 统一分发组件 <StageTransition />
export const StageTransition: React.FC<StageTransitionProps> = ({
  kind = 'split-blade-wipe',
  ...rest
}) => {
  switch (kind) {
    case 'push-through':
      return <PushThroughTransition {...rest} />;
    case 'whip-pan':
      return <WhipPanTransition {...rest} />;
    case 'split-blade-wipe':
      return <SplitBladeWipeTransition {...rest} />;
    case 'shutter':
      return <ShutterTransition {...rest} />;
    case 'blinds':
      return <BlindsTransition {...rest} />;
    case 'line-sweep':
      return <LineSweepTransition {...rest} />;
    case 'overexpose-flip':
      return <OverexposeFlipTransition {...rest} />;
    case 'zoom-blur':
      return <ZoomBlurTransition {...rest} />;
    case 'iris-aperture':
      return <IrisApertureTransition {...rest} />;
    case 'ink-bleed':
      return <InkBleedTransition {...rest} />;
    case 'film-roll':
      return <FilmRollTransition {...rest} />;
    case 'rack-focus':
      return <RackFocusTransition {...rest} />;
  }
};
