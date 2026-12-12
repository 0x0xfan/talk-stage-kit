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

export type SearchSuggestionItem = {
  text: string;
  badge?: string;
  metric?: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

const DEFAULT_SUGGESTIONS: SearchSuggestionItem[] = [
  { text: '会员直充 官方官方直连店', badge: '高竞争', metric: '同质店铺 > 1200' },
  { text: '会员直充 低价秒发月卡', badge: '价格战', metric: '利润不足 5%' },
  { text: '会员直充 企业福利渠道直供', badge: '蓝海词', metric: '搜多供少' },
  { text: '会员直充 自动化接口核销', badge: '高复购', metric: '留存率 34%' },
];

export const CONFIG = {
  title: '同样做数字商品，真正有溢价的是这一个搜索长尾词',
  query: '会员直充',
  suggestions: DEFAULT_SUGGESTIONS,
  targetIndex: 2,
  placeholder: '输入核心词根',
  typeStartFrame: 10,
  typeDurationFrames: 24,
  selectStartFrame: 48,
  accentColor: '#D9481E',
  background: '#EEF2F7',
  fontFamily: SYSTEM_SANS,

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
  key_mech: {"dur":0.048,"f0":620,"f1":190,"wave":"triangle","toneVol":0.34,"toneDecay":58,"noiseF0":2800,"noiseF1":1400,"noiseQ":1.5,"noiseVol":0.48,"noiseDecay":72,"gain":0.72},
  toast_notify: {"dur":0.22,"f0":880,"f1":880,"wave":"sine","toneVol":0.38,"toneDecay":14,"f2":1318.5,"f2Vol":0.34,"f2Delay":0.032,"f2Decay":12,"gain":0.68},
  mouse_click: {"dur":0.038,"f0":1100,"f1":340,"wave":"triangle","toneVol":0.32,"toneDecay":74,"noiseF0":2500,"noiseF1":1100,"noiseQ":1.7,"noiseVol":0.44,"noiseDecay":86,"gain":0.68},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'key_mech', frame: 10, vol: 0.36, rate: 0.95 }, // 搜索词根第 1 拍敲入
  { name: 'key_mech', frame: 14, vol: 0.36, rate: 1.01 }, // 搜索词根第 2 拍敲入
  { name: 'key_mech', frame: 18, vol: 0.36, rate: 0.98 }, // 搜索词根第 3 拍敲入
  { name: 'key_mech', frame: 22, vol: 0.36, rate: 1.06 }, // 搜索词根第 4 拍敲入
  { name: 'toast_notify', frame: 26, vol: 0.48 }, // 弹性弹出联想词下拉列表
  { name: 'mouse_click', frame: 68, vol: 0.7 }, // 光标点击锁定目标蓝海词激起波纹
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

export default function SearchDropdownDemo(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const safeSuggestions = (
    cfg.suggestions.length ? cfg.suggestions : DEFAULT_SUGGESTIONS
  ).slice(0, 5);
  const clampedTarget = Math.max(
    0,
    Math.min(Math.max(0, safeSuggestions.length - 1), cfg.targetIndex),
  );

  const enterProgress = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 140 },
  });

  const queryChars = Array.from(cfg.query);
  const typedCount = Math.floor(
    interpolate(
      frame,
      [cfg.typeStartFrame, cfg.typeStartFrame + Math.max(1, cfg.typeDurationFrames)],
      [0, queryChars.length],
      { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
    ),
  );
  const typedText = queryChars.slice(0, typedCount).join('');
  const isTyping = frame >= cfg.typeStartFrame && typedCount < queryChars.length;
  const caretVisible =
    (isTyping || frame < cfg.selectStartFrame) && Math.floor(frame / 12) % 2 === 0;

  const dropdownOpenFrame =
    cfg.typeStartFrame + Math.round(cfg.typeDurationFrames * 0.55);
  const dropdownProgress = spring({
    frame: Math.max(0, frame - dropdownOpenFrame),
    fps,
    config: { damping: 16, stiffness: 150 },
  });

  const cursorMoveDuration = 18;
  const clickFrame = cfg.selectStartFrame + cursorMoveDuration + 2;
  const cursorMove = interpolate(
    frame,
    [cfg.selectStartFrame, cfg.selectStartFrame + cursorMoveDuration],
    [0, 1],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.bezier(0.25, 0.9, 0.25, 1),
    },
  );
  const cursorOpacity = interpolate(
    frame,
    [cfg.selectStartFrame - 6, cfg.selectStartFrame],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );

  const isSelected = frame >= clickFrame;
  const clickRipple = interpolate(
    frame,
    [clickFrame, clickFrame + 14],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );
  const cursorClickScale =
    frame >= clickFrame && frame <= clickFrame + 6
      ? interpolate(frame, [clickFrame, clickFrame + 3, clickFrame + 6], [1, 0.84, 1])
      : 1;

  const boxWidth = 1140;
  const searchBarHeight = 94;
  const dropdownGap = 18;
  const rowHeight = 88;
  const rowGap = 10;
  const dropdownPadTop = 16;

  const cursorStartX = boxWidth * 0.72;
  const cursorStartY = searchBarHeight * 0.55;
  const cursorEndX = boxWidth * 0.62;
  const cursorEndY =
    searchBarHeight +
    dropdownGap +
    dropdownPadTop +
    clampedTarget * (rowHeight + rowGap) +
    rowHeight * 0.52;

  const cursorX = interpolate(cursorMove, [0, 1], [cursorStartX, cursorEndX]);
  const cursorY = interpolate(cursorMove, [0, 1], [cursorStartY, cursorEndY]);

  const highlightMatch = (fullText: string) => {
    if (!typedText) {
      return fullText;
    }
    const idx = fullText.indexOf(typedText);
    if (idx < 0) {
      return fullText;
    }
    return (
      <>
        {fullText.slice(0, idx)}
        <span style={{ color: cfg.accentColor, fontWeight: 900 }}>{typedText}</span>
        {fullText.slice(idx + typedText.length)}
      </>
    );
  };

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
          background: cfg.background,
          overflow: 'hidden',
          fontFamily: cfg.fontFamily,
        }}
      >
        {cfg.title ? (
          <div
            style={{
              position: 'absolute',
              top: 76,
              left: 120,
              right: 120,
              textAlign: 'center',
              fontFamily: cfg.fontFamily,
              fontSize: 52,
              fontWeight: 900,
              color: '#18181B',
              letterSpacing: '0.02em',
              opacity: enterProgress,
              transform: `translateY(${(1 - enterProgress) * 18}px)`,
            }}
          >
            {cfg.title}
          </div>
        ) : null}

        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: cfg.title ? 190 : 140,
            width: boxWidth,
            transform: `translate(-50%, ${(1 - enterProgress) * 28}px)`,
            opacity: enterProgress,
          }}
        >
          <div
            style={{
              height: searchBarHeight,
              borderRadius: 22,
              background: '#FFFFFF',
              border: `3px solid ${
                typedCount > 0 ? cfg.accentColor : 'rgba(15, 23, 42, 0.16)'
              }`,
              boxShadow: '0 18px 46px rgba(15, 23, 42, 0.10)',
              padding: '0 34px',
              boxSizing: 'border-box',
              display: 'flex',
              alignItems: 'center',
              gap: 20,
            }}
          >
            <svg width={34} height={34} viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx={11} cy={11} r={7.5} stroke={cfg.accentColor} strokeWidth={2.6} />
              <path
                d="M16.8 16.8L21.5 21.5"
                stroke={cfg.accentColor}
                strokeWidth={2.6}
                strokeLinecap="round"
              />
            </svg>

            <div
              style={{
                flex: 1,
                fontFamily: cfg.fontFamily,
                fontSize: 38,
                fontWeight: 700,
                color: typedText ? '#18181B' : '#64748B',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <span>{typedText || cfg.placeholder}</span>
              {caretVisible ? (
                <span
                  style={{
                    display: 'inline-block',
                    width: 3.5,
                    height: 40,
                    marginLeft: 4,
                    background: cfg.accentColor,
                    borderRadius: 2,
                  }}
                />
              ) : null}
            </div>
          </div>

          {safeSuggestions.length > 0 ? (
            <div
              style={{
                marginTop: dropdownGap,
                borderRadius: 24,
                background: '#FFFFFF',
                border: '1.5px solid rgba(15, 23, 42, 0.10)',
                boxShadow: '0 28px 64px rgba(15, 23, 42, 0.14)',
                padding: `${dropdownPadTop}px 20px`,
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                gap: rowGap,
                opacity: dropdownProgress,
                transform: `translateY(${(1 - dropdownProgress) * -18}px) scaleY(${
                  0.94 + dropdownProgress * 0.06
                })`,
                transformOrigin: 'top center',
              }}
            >
              {safeSuggestions.map((item, idx) => {
                const isTarget = idx === clampedTarget;
                const isHovered = isTarget && cursorMove > 0.85;
                const isLocked = isTarget && isSelected;
                const rowEnter = spring({
                  frame: Math.max(0, frame - (dropdownOpenFrame + idx * 3)),
                  fps,
                  config: { damping: 18, stiffness: 170 },
                });

                return (
                  <div
                    key={`sug-${idx}`}
                    style={{
                      height: rowHeight,
                      borderRadius: 16,
                      padding: '0 26px',
                      boxSizing: 'border-box',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      background: isLocked
                        ? `${cfg.accentColor}16`
                        : isHovered
                          ? '#F1F5F9'
                          : 'transparent',
                      border: isLocked
                        ? `2.5px solid ${cfg.accentColor}`
                        : '2.5px solid transparent',
                      opacity: rowEnter * (isSelected && !isTarget ? 0.42 : 1),
                      transform: `translateX(${(1 - rowEnter) * 18}px) scale(${
                        isLocked ? 1.015 : 1
                      })`,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                      <svg
                        width={24}
                        height={24}
                        viewBox="0 0 24 24"
                        fill="none"
                        aria-hidden="true"
                      >
                        <circle
                          cx={11}
                          cy={11}
                          r={7}
                          stroke={isLocked ? cfg.accentColor : '#64748B'}
                          strokeWidth={2.2}
                        />
                        <path
                          d="M16.5 16.5L21 21"
                          stroke={isLocked ? cfg.accentColor : '#64748B'}
                          strokeWidth={2.2}
                          strokeLinecap="round"
                        />
                      </svg>
                      <span
                        style={{
                          fontFamily: cfg.fontFamily,
                          fontSize: 34,
                          fontWeight: isLocked ? 800 : 600,
                          color: '#18181B',
                        }}
                      >
                        {highlightMatch(item.text)}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                      {item.metric ? (
                        <span
                          style={{
                            fontFamily: cfg.fontFamily,
                            fontSize: 24,
                            fontWeight: 600,
                            color: isLocked ? '#18181B' : '#64748B',
                          }}
                        >
                          {item.metric}
                        </span>
                      ) : null}
                      {item.badge ? (
                        <span
                          style={{
                            fontFamily: cfg.fontFamily,
                            fontSize: 22,
                            fontWeight: 800,
                            padding: '6px 16px',
                            borderRadius: 999,
                            background: isLocked ? cfg.accentColor : '#E2E8F0',
                            color: isLocked ? '#F8FAFC' : '#18181B',
                          }}
                        >
                          {item.badge}
                        </span>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : null}

          {cursorOpacity > 0.01 ? (
            <div
              style={{
                position: 'absolute',
                left: cursorX,
                top: cursorY,
                pointerEvents: 'none',
                zIndex: 40,
                opacity: cursorOpacity,
              }}
            >
              {isSelected && clickRipple < 1 ? (
                <div
                  style={{
                    position: 'absolute',
                    left: -26,
                    top: -26,
                    width: 52,
                    height: 52,
                    borderRadius: '50%',
                    border: `3.5px solid ${cfg.accentColor}`,
                    transform: `scale(${0.4 + clickRipple * 1.4})`,
                    opacity: 1 - clickRipple,
                  }}
                />
              ) : null}
              <svg
                width={44}
                height={44}
                viewBox="0 0 28 28"
                style={{
                  transform: `scale(${cursorClickScale})`,
                  transformOrigin: 'top left',
                  filter: 'drop-shadow(0 6px 12px rgba(15, 23, 42, 0.35))',
                }}
                aria-hidden="true"
              >
                <path
                  d="M4 3L4 23L10.2 17.6L14.8 25L18 23.2L13.5 15.8L21.5 15.2L4 3Z"
                  fill="#18181B"
                  stroke="#FFFFFF"
                  strokeWidth={2}
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          ) : null}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
