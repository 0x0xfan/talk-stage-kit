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
  durationInFrames: 150,
};

export type TactileTheme = 'paper' | 'darkroom';
export type ChatPlatform = 'wechat' | 'c2c';

export type ChatMessageItem = {
  from: 'them' | 'me';
  text: string;
  atFrame?: number;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

const DEFAULT_MESSAGES: ChatMessageItem[] = [
  { from: 'them', text: '你们这张月卡怎么比官网便宜这么多？' },
  { from: 'me', text: '源头渠道直采，扫码直充到你本人账号。' },
  { from: 'them', text: '会中途失效或者被找回吗？' },
  { from: 'me', text: '支持官方后台实时核验订单，先充后确认。' },
];

export const CONFIG = {
  contactName: '直采老客户 · 小陈',
  messages: DEFAULT_MESSAGES,
  platform: 'wechat' as ChatPlatform,
  headline: '成交前最后一问，决定转化率高出三倍',
  theme: 'paper' as TactileTheme,
  accentColor: '#C83E2B',
  fontFamily: SYSTEM_SANS,
  startFrame: 0,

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
  msg_bubble: {"dur":0.13,"f0":523.25,"f1":784,"wave":"sine","toneVol":0.48,"toneDecay":22,"f2":1046.5,"f2Vol":0.16,"f2Delay":0.015,"f2Decay":28,"gain":0.68},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'msg_bubble', frame: 18, vol: 0.56, rate: 0.94 }, // 对方第 1 条气泡消息弹出
  { name: 'msg_bubble', frame: 52, vol: 0.58, rate: 1.06 }, // 我方回复气泡弹出
  { name: 'msg_bubble', frame: 86, vol: 0.58, rate: 0.96 }, // 对方追问气泡弹出
  { name: 'check_ok', frame: 112, vol: 0.62 }, // 最终成交确认气泡弹出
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

export default function ChatFlowDialogue(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps, durationInFrames } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const t = Math.max(0, frame - cfg.startFrame);
  const total = Math.max(1, durationInFrames - cfg.startFrame);

  const isDark = cfg.theme === 'darkroom';
  const palette = isDark
    ? {
        bgGradient:
          'radial-gradient(ellipse 82% 70% at 50% 42%, #1C202A 0%, #0A0C10 80%)',
        surfaceBorder: 'rgba(255, 255, 255, 0.12)',
        ink: '#F5F5F7',
        accent: cfg.accentColor || '#FACC15',
        shadow: '0 26px 70px rgba(0, 0, 0, 0.52)',
      }
    : {
        bgGradient:
          'radial-gradient(ellipse 85% 75% at 50% 38%, #FAF9F4 0%, #E9E5DB 84%)',
        surfaceBorder: 'rgba(24, 24, 27, 0.10)',
        ink: '#18181B',
        accent: cfg.accentColor || '#C83E2B',
        shadow: '0 22px 60px rgba(24, 24, 27, 0.14)',
      };

  const safeMsgs = (cfg.messages.length ? cfg.messages : DEFAULT_MESSAGES).slice(0, 6);
  const count = Math.max(1, safeMsgs.length);
  const typingDur = Math.round(fps * 0.55);
  const lead = Math.round(fps * 0.25);
  const usable = Math.max(1, total - lead - Math.round(fps * 0.6));
  const stepFrames = usable / count;

  const schedule = useMemo(
    () =>
      safeMsgs.map((msg, i) => ({
        ...msg,
        appearAt:
          msg.atFrame ??
          Math.round(lead + i * stepFrames + (msg.from === 'them' ? typingDur : 0)),
      })),
    [safeMsgs, lead, stepFrames, typingDur],
  );

  const isTypingNow = schedule.some(
    (m) => m.from === 'them' && t >= m.appearAt - typingDur && t < m.appearAt,
  );

  const chatBg =
    cfg.platform === 'c2c'
      ? isDark
        ? '#141519'
        : '#F6F7F9'
      : isDark
        ? '#111214'
        : '#EDEDED';
  const headerBg = isDark ? '#1A1C21' : '#F7F7F7';
  const theirBubbleBg = isDark ? '#262932' : '#FFFFFF';
  const theirBubbleText = isDark ? '#F4F4F5' : '#18181B';
  const myBubbleBg = cfg.platform === 'c2c' ? '#FFE60F' : '#95EC69';
  const myBubbleText = '#111827';

  const frameEnter = spring({
    frame: t,
    fps,
    config: { damping: 20, stiffness: 150, mass: 0.9 },
  });

  const exitDur = Math.min(12, Math.round(total * 0.08));
  const exitOpacity = interpolate(t, [total - exitDur, total], [1, 0], {
    ...CLAMP,
    easing: Easing.in(Easing.quad),
  });

  return (
    <AbsoluteFill style={{ background: palette.bgGradient, overflow: 'hidden' }}>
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
          fontFamily: cfg.fontFamily,
          opacity: exitOpacity,
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 92,
          padding: '64px 128px 154px',
          boxSizing: 'border-box',
        }}
      >
        {cfg.headline ? (
          <div
            style={{
              flex: '0 0 540px',
              display: 'flex',
              flexDirection: 'column',
              gap: 22,
              opacity: frameEnter,
              transform: `translateY(${((1 - frameEnter) * 20).toFixed(2)}px)`,
            }}
          >
            <div
              style={{
                width: 52,
                height: 5,
                borderRadius: 3,
                backgroundColor: palette.accent,
              }}
            />
            <div
              style={{
                fontSize: 54,
                fontWeight: 800,
                lineHeight: 1.24,
                color: palette.ink,
                letterSpacing: '-0.02em',
              }}
            >
              {cfg.headline}
            </div>
          </div>
        ) : null}

        <div
          style={{
            width: cfg.headline ? 760 : 880,
            height: 780,
            borderRadius: 28,
            backgroundColor: chatBg,
            border: `1.5px solid ${palette.surfaceBorder}`,
            boxShadow: palette.shadow,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            opacity: frameEnter,
            transform: `translateY(${((1 - frameEnter) * 24).toFixed(2)}px) scale(${(
              0.95 +
              0.05 * frameEnter
            ).toFixed(4)})`,
          }}
        >
          <div
            style={{
              height: 82,
              backgroundColor: headerBg,
              borderBottom: `1px solid ${palette.surfaceBorder}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0 28px',
              flexShrink: 0,
            }}
          >
            <div
              style={{
                fontSize: 28,
                fontWeight: 700,
                color: isDark ? '#F4F4F5' : '#18181B',
              }}
            >
              {isTypingNow ? '对方正在输入...' : cfg.contactName}
            </div>
          </div>

          <div
            style={{
              flex: 1,
              padding: '32px 34px',
              display: 'flex',
              flexDirection: 'column',
              gap: 22,
              overflow: 'hidden',
            }}
          >
            {schedule.map((msg, i) => {
              if (t < msg.appearAt) return null;
              const pop = spring({
                frame: t - msg.appearAt,
                fps,
                config: { damping: 16, stiffness: 210, mass: 0.78 },
              });
              const isMe = msg.from === 'me';

              return (
                <div
                  key={`${i}-${msg.text}`}
                  style={{
                    display: 'flex',
                    justifyContent: isMe ? 'flex-end' : 'flex-start',
                    opacity: pop,
                    transform: `translateY(${((1 - pop) * 18).toFixed(2)}px) scale(${(
                      0.9 +
                      0.1 * pop
                    ).toFixed(4)})`,
                    transformOrigin: isMe ? 'right bottom' : 'left bottom',
                  }}
                >
                  <div
                    style={{
                      maxWidth: '78%',
                      padding: '18px 24px',
                      borderRadius: isMe ? '20px 6px 20px 20px' : '6px 20px 20px 20px',
                      backgroundColor: isMe ? myBubbleBg : theirBubbleBg,
                      color: isMe ? myBubbleText : theirBubbleText,
                      fontSize: 30,
                      fontWeight: 600,
                      lineHeight: 1.45,
                      boxShadow: '0 4px 14px rgba(0, 0, 0, 0.08)',
                    }}
                  >
                    {msg.text}
                  </div>
                </div>
              );
            })}

            {isTypingNow ? (
              <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                <div
                  style={{
                    padding: '18px 26px',
                    borderRadius: '6px 20px 20px 20px',
                    backgroundColor: theirBubbleBg,
                    boxShadow: '0 4px 14px rgba(0, 0, 0, 0.08)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  {[0, 1, 2].map((dot) => {
                    const phase = (t * 0.28 + dot * 1.1) % (Math.PI * 2);
                    const bounce = Math.max(0, Math.sin(phase));
                    return (
                      <div
                        key={dot}
                        style={{
                          width: 11,
                          height: 11,
                          borderRadius: '50%',
                          backgroundColor: isDark ? '#A1A1AA' : '#71717A',
                          opacity: 0.45 + 0.55 * bounce,
                          transform: `translateY(${(-bounce * 7).toFixed(2)}px)`,
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
