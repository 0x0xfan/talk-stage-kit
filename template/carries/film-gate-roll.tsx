import React from 'react';
import { AbsoluteFill, Audio, Easing, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 120,
} as const;

export const CONFIG = {
  bg: '#09090B',
  accent: '#F59E0B',
  oldYear: '2021',
  oldTitle: '流量红利期：随便上链接都能自然出单',
  newYear: '2026',
  newTitle: '存量精耕期：算清复购账与履约壁垒者胜出',
  muted: false,
  sfxVolume: 0.58,
  sfxOverrides: {} as Record<string, string>,
};

export type FilmGateRollProps = Partial<typeof CONFIG>;

const CARRY_SFX_URIS: Record<string, string> = {
  receipt_feed: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAIAAAFnAA8PDw8PDw8PDw8PDxYWFhYWFhYWFhYWFh0dHR0dHR0dHR0dHR0kJCQkJCQkJCQkJCQrKysrKysrKysrKysrMjIyMjIyMjIyMjIyOTk5OTk5OTk5OTk5OT///////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAK+AAAAAAAABZwT+EmKAAAAAAD/+zDEAAAGzJU/FDMAASEKrzsMgAAAAIAQ/+JuAJXd+f/ZohyYACEHJkyd3n/u//He73+4iI/u7jHvWiHIEDgf/lP1ghyjonh/iMPyEtEO7OqmasiswYISAdv/Dl9OI0nA6zBSjKd9DOzqyDxrGHXeELXAM+gQBIafLhFzWzKadyQIykjM3k1OcyECCBc2M6Qs3jR6eYp2dUUk0ST/+zLEBAAIhG19/MQAEQyJsDzEjOIYMfFRNjSCUsVKVwkCO2wcFg8OIrHBNE8cPIuiDC5e47xlb1ksIBbK35ttS+oZYZmxq//AY8oOAZ6VUnXE1UOzMpppJEwMLlR+yAweQB1AWEhCSmyVIT0F1l2lUPk+VADYngERImjGbJ5QBhcWYxppykUntgSKlv+RYE07n3+IKomqhVRFJNIk//syxAQACGRPf+YEchEVEi5+mDAAmAgBMEYBQ6DeAFqFZorGwjHy7HWvnFS2z1KYN4akM9i2tFngiEAkBSIFKjBjv4zWn1RYek7foImVdkrP/3U7qplkIAcfK44NDs+Kx2NKdMcR625ZGrSMSRa5chQIZ9MpormYRL/+WWbApCBh0gb2gwYYQME/Wq+ZqDDESg0WLo21AFottttskv/7MsQDgAh9F4+4IoAZBJFu+5JwAsbbjbTDAA/kvsgxiDi9BJsgdYoaYgcQuKGOyys5UFWGCAgXSpam+IM7LX6WJ0IjE5qferefZGvlZf/4uijREOiqyC6KGVYoEYgIweLgcKm3YSnzWgiaKiQhVGfzjTXIuhfdTGelkdphn/qg+OC0o31WoPEH/Q/xYWqFhYSXaGiZZ1VEIogkCDL/+zDEBQAIjJN15hRykPwN7rzAilIiOeCWJAfjrYeSmsQoTlEblA5ruR0biu7jR3uCh6r/IysOX/v2I/rGJx3dLDIDDFhQWZ6Q3ljul2Z9TREuyqaiUSQBRfjcsL7EgDZwMG0BEoPVxUO2eyY1PM+dAaCIlI2u5A4QGGMhQClHipYNPFhb/FWfFfWkzM/yypvLqYdmNxokBCZPnEP/+zLEBoAI9G+H9PGAMQkS8LcKgALwc5rnIhqmbk4c6lTi5huKeAUGDUIyf9BI7OoE5ZSnYopHQOGFQITOKwIU+so0AE3W//DayMEw4OtdUBhttdY5ZJYmkEgiGgB8+oVGMNIA6B98WqH9Ks8aEYla+cUqCpi7RUmhR2SfieZ//03KGif5PJGjP9GASC3fd6zjnQu8hnZzNMkEDD+v//syxAWACPiTZfyTAAENimy+kjAA7ihgRyRnzApgJcFp6/mTZW0ZJd3Lbf/8vnbHv/cZmZm7s2Xfty2i/EBtQjE4PrC4Qyb6KQhFwvGi82YurC8y6qpcxUSQcP4xz1sQdCqImExUlCpYYWoCtzrNA3VUszcKGiyIVDUSxKCuIgaBkNeIjx6JXfWd8qCoK8NSr4lDRY8q/i8Rw5U03//7MsQDgAhhG04YFAAI8qDeQ4JQAdiNLf4/fLZn/xAJJNRg5NJj/zIKM6Fcgedx/9PoNEeFnSMQv/+7c8fVKPJoSULCEpUf//Fy5bf/0aD0kv/4VEJkMY2UupdDGmMbKVqlLmMaYyiJUAYAhUSDws6l+VqGFmQz2mM3838xm/+UpUAYAmEg8LOC/+ILkE1MQU1FMy4xMDEgKGJldGE=',
  shutter_snap: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAHAAAE/wBDQ0NDQ0NDQ0NDQ0NDQ2NjY2NjY2NjY2NjY2NjgoKCgoKCgoKCgoKCgoKhoaGhoaGhoaGhoaGhoaHBwcHBwcHBwcHBwcHBweDg4ODg4ODg4ODg4ODg//////////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAUiAAAAAAAABP8H/jHQAAAAAAD/+zDEAAAHNDtV9DMAAROOr28MkAAIU0MAAAAAAAg+vzRHf0CACUghHgwhB4ACAiD7yk+UGggcxIsH1OBA4XD5c/yfKejg4GC4Pjgff/9W2rSLAAAAIgAG/Hku5MOJwUjBImDrrA1FazECTWRWy064Qs7HILotTnuTUl07juKC7hYOBQToPqamZTJrTcygdz22js7ViXVVQyIgimn/+zLEBAAImJGF/PQAEQ2W73gUjDosFpwHKaD40VKXxKxbKqEyutt7wFofse4y78i+b41NKm4tD//2utrWZiP+lcaaiQgxTept9XrWE9TvV25FYZFQhARAaaAxKcRRGwqbBAozCjesGCr4dFdco2XJoSMXvKn/r+zkChf8ahXAWe/nJS2jfhAYFXNT2nRN31PxFaOOyaqetlYSAAAA//syxAOACESPceSYcIEGEe48Jgh4QIwrtJUBxCEjUAqZWKdYo8bQypGC4+xv1DBaECaeWQZH/zAac9zkP+10BoFxdRS2oUZxvDR5zz1n/ZWHbDMZCIAEJl8aCiqNJBHU4WpdrUxl8vusHu6limhBShhJwtiqY1pnHTqb5Sl/yA2ofrYUWm18ja8OENchV0OtZL0MtWJTEAAKRPxaQ//7MsQFgAiot2nAMGHBFQls/AYMOFo/Cw5tG4QUilaJ0S9I+CtE6GxgLMphBSlDwuSF5wylIwaWf/cGLK7F+fG1L+gzgVkG6hRQdI6P+6TC+mKVAIQimk8K4hhITncLiw7gJKYlGRV9+GrA2As12UcoKjCTAiRdBs9Dg4i4UaCQLTJoSLM1iyFPQdraHZWm3dtdQ+BVAOiplSMi22n/+zDEBAAITI9p4CRj4QgP6jAGGGgoEmuBQAhQRkgiB4RW4hwmb+qNJ/UYU10UCDGuVQGh9zEXjqF9P+6OKWmgLrGVEHE7TslQorKbF/0SYH9kIAARTJadGBa/TGyYpxF4tAHelxuHbPVrS1iEZSim1HONZ8yap2danlVJULCUBI8jrOLkkJKhoSiEDNZ7tmptCgL/qyCKbITUvCH/+zLEBQAIXLlHgDBjwPwR5ZQUiXCNTLiEmE91gtGxyesdWB76YCRuJ1AspSJmDCUNj4KGKNrrG/2MKIJZ8Zouxl/qDV2KPsWBVrUj/ywGgA/EKENZtDEKgZeAoGVCbytXY0mhQ4siCoZQ5H2hxgz0McBbwwpytc0tRJ564aEriIlDYayzpZ4m3iJx2CtgAAAYVEaZkhGAQS6lrynb//syxAgDxsBw+sCYL0AAADSAAAAEddtyjThJZBc1s0+yz5s0aWnhIlwKFRZprFkPFeoXZxYk//9pphpMQU1FMy4xMDEgKGJldGEgMylVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ==',
};

const CARRY_SFX_DURATIONS: Record<string, number> = {
  receipt_feed: 0.180,
  shutter_snap: 0.140,
};

const CARRY_SFX_CUES: Array<{ name: string; frame: number; vol: number }> = [
  { name: 'receipt_feed', frame: 28, vol: 0.58 },
  { name: 'shutter_snap', frame: 68, vol: 0.62 },
];

const CarrySfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.58, overrides }) => {
  const { fps, durationInFrames } = useVideoConfig();
  if (volume <= 0 || CARRY_SFX_CUES.length === 0) return null;
  return (
    <>
      {CARRY_SFX_CUES.map((c, idx) => {
        const src = overrides?.[c.name] ?? CARRY_SFX_URIS[c.name] ?? staticFile('sfx/' + c.name + '.wav');
        if (!src) return null;
        const durFrames = Math.min(
          Math.max(4, Math.ceil(((CARRY_SFX_DURATIONS[c.name] ?? 0.25) + 0.08) * fps)),
          Math.max(1, durationInFrames - c.frame),
        );
        return (
          <Sequence key={`${c.name}-${c.frame}-${idx}`} from={c.frame} durationInFrames={durFrames} layout="none">
            <Audio src={src} volume={Math.max(0, Math.min(1, c.vol * volume))} />
          </Sequence>
        );
      })}
    </>
  );
};

export default function FilmGateRoll(props: FilmGateRollProps) {
  const frame = useCurrentFrame();
  const cfg = { ...CONFIG, ...props };

  const roll = interpolate(frame, [26, 66], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const settleJitter =
    frame >= 66 && frame <= 78
      ? Math.sin((frame - 66) * 0.9) * Math.exp(-(frame - 66) * 0.25) * 6
      : 0;

  const trackY = interpolate(roll, [0, 1], [0, -540]) + settleJitter;
  const lockOpacity = interpolate(frame, [66, 82], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const sprockets = Array.from({ length: 16 }, (_, idx) => idx);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: cfg.bg,
        fontFamily: '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif',
        color: '#F8FAFC',
        overflow: 'hidden',
      }}
    >
      {!cfg.muted && <CarrySfxLayer volume={cfg.sfxVolume} overrides={cfg.sfxOverrides} />}

      {/* 胶片竖向双格走带 */}
      <div
        style={{
          position: 'absolute',
          left: 84,
          right: 84,
          top: 0,
          height: 1080,
          transform: `translate3d(0, ${trackY.toFixed(2)}px, 0)`,
        }}
      >
        {/* 上格：旧年份 */}
        <div
          style={{
            height: 516,
            margin: '12px 0',
            borderRadius: 16,
            backgroundColor: '#292018',
            border: '2px solid #78350F',
            padding: '72px 68px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
          }}
        >
          <div style={{ fontSize: 14, fontWeight: 900, color: '#FDBA74' }}>旧行业周期</div>
          <div style={{ fontSize: 82, fontWeight: 900, color: '#F59E0B', lineHeight: 1, marginTop: 8 }}>{cfg.oldYear}</div>
          <div style={{ fontSize: 28, fontWeight: 900, color: '#FEF3C7', marginTop: 18 }}>{cfg.oldTitle}</div>
        </div>

        {/* 胶片黑带分界线 */}
        <div style={{ height: 24, backgroundColor: '#000000' }} />

        {/* 下格：新年份 */}
        <div
          style={{
            height: 516,
            margin: '12px 0',
            borderRadius: 16,
            backgroundColor: '#0F172A',
            border: '2px solid #38BDF8',
            padding: '72px 68px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
          }}
        >
          <div style={{ fontSize: 13, fontWeight: 900, color: '#38BDF8', letterSpacing: 1 }}>
            CARRY 19 · 胶片片门竖向滚帧定格
          </div>
          <div style={{ fontSize: 86, fontWeight: 900, color: '#FFFFFF', lineHeight: 1, marginTop: 8 }}>{cfg.newYear}</div>
          <div style={{ fontSize: 28, fontWeight: 900, color: '#E0F2FE', marginTop: 18 }}>{cfg.newTitle}</div>
          <div style={{ marginTop: 18, fontSize: 15, fontWeight: 800, color: '#38BDF8', opacity: lockOpacity }}>
            ⌖ 片门卡准定格：跨越时间不再硬切
          </div>
        </div>
      </div>

      {/* 左右固定胶片齿孔轨道 */}
      {[18, 916].map((leftX, sideIdx) => (
        <div
          key={sideIdx}
          style={{
            position: 'absolute',
            left: leftX,
            top: 0,
            width: 26,
            height: 540,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-around',
            alignItems: 'center',
            pointerEvents: 'none',
          }}
        >
          {sprockets.map((idx) => (
            <div key={idx} style={{ width: 20, height: 14, borderRadius: 3, backgroundColor: '#1F2937', border: '1px solid #374151' }} />
          ))}
        </div>
      ))}
    </AbsoluteFill>
  );
}
