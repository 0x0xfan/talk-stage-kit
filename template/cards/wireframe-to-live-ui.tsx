import React from 'react';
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
  title: '同样的产品，改完首屏结构转化翻三倍',
  beforeLabel: '改造前：堆砌文字无焦点',
  afterLabel: '改造后：首屏大数字 + 行动钩子',
  heroHeadline: '极速自动交付引擎',
  heroMetric: '¥0.08 / 次',
  heroAction: '立即开通自动对接',
  liftBadge: '首屏点击转化率：1.2% → 4.6%',
  accentColor: '#38BDF8',
  background: '#0B1120',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.58,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  scan_laser: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAVAAANkQAYGBgYJCQkJCQwMDAwMDs7Ozs7R0dHR1JSUlJSXl5eXl5paWlpaXV1dXWAgICAgIyMjIyMmJiYmJijo6Ojr6+vr6+6urq6usbGxsbG0dHR0d3d3d3d6Ojo6Oj09PT09P////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAKsAAAAAAAADZFA6/Y9AAAAAAD/+zDEAAAHCFMoFPSAARwOL7cSUAJ5qGr1ez7gPFen0Pc1IQQTQXBCG6UIBQSQ8866MVitHIgAGBsVt8EDgY/y/EYPxA4EP8uD4PwTB+tyQASXSRLWaHRRMIgBnZzFZvjHKaQqMTFgfPBrHIHwIxbwEZxKLvYQaLCm3up6Cjm2JoOQ+fXSUkSZrnOUOa0mDL/4gP9CVbb/Q7q3W43/+zLEA4AIHL+DvJKAER0j7X6eIAFAMyHg0PvbUUj1fyEXyIs6zCRw6neWiuVv70sJOqeYy6lKICIqFAEIqXsl1L8tFYSe4rU9H/8VMArUzv1YAs7LUCs0RUciXR1NKOJU8NdFjIo2CyIOvQMFEzg1Dyt+cGBrUqGlm0oX/6GoGcyl/tW67ysW7+1Ldb+Vv//oZCEBIwoqlv/JH3+j//syxAMACFCbibi0ABD/hrD/npAGrEqSjdYCAAPrigOTV0lCWcN1K68lhNB9CihOI6wuNn+KF3X//7/iV/+KTqGJN/GFXObpcr4na5LKP/x5l3aplGh3krLRYMw6T9OZQzvifPS2s58UlT5N2Sg8gL3vVWNipxRM+cxc4tIkdM6Qy4HHGu+h/3bHdP/cGxCHBDVu62SxyMAIQNCAMP/7MsQFgAhgVXWk5epRJBJtvrBQAFwNrJn9RNNTLAToKDIpdmhVnuNXv/TO8trkhaNhC2QoqsgRBra0t/ICcLB//+wYAB5++X/61GIFZmu5KHaJIA2EHritE+bz/TwRSu9dmN7CpDYJSx5AEAQUHEiIiNIPOqlVWMY5WmTp3f9bcqibFCIjRzyqoU4o+4mjhH/ETzJ4FrHawBbba4r/+zDEA4AITFVtuPGAAQuVbncegACKmUE2SAAErbNH1LPaNtJVObRG0qNnKxEGRvzxcerwGIPBnpYtl94SXmEpPnaPIVLblVh7u9YK+D5/rVYtsAJBgElHABAAAAAAUT1lj/Hx4Gtomfx8T0q15jinz/pWOq+P6h6G/fH/NpYLGu2KaI91fGrNsL02S9vq/0mXcmSVim2IO222ssr/+zLEBAAInI9vuJMAAQ+ZsDcQIAIAiBDAIAJg2xKP6JdbOcaOdbHd/u6n88U7Nfk+HyQfe1VRB8bKbMt/0Cq3/ms/LCoNmDv/f8XA/tf1hrw/EttdbrK01kmBWmEiQAUOKHL24oG2amPMosxTgTpYMFDgZnK5nhiHOhdQhx29PTdmfnb0wTOaWq77+asV/izPBrwT9KkgeAwWBAMj//syxAOACF01YBhTgAEKCjC3DGACHr2Zn161TXHjdzaKZvva7j3qzhAMjx6sAeLAhLsaOABXU/0KJeka/vRUppvstf5ximoe30aVGw//Q1Bt4v9/vr9LZ9LTq7A0QAAWpVKej9q8hbEz2dTzDIQhl78wZnkjhcohZVTQm8YoVA6ThufeBDiVRK8/VhfAD/+jyLepKv/x+Px9/J9+A//7MsQEgAi1NX24cQABERQxfxJQApNL3KAAciSOEhKGFP5rJ3L22A0UKzxCtT2Z1TP0ZnO59wH1TxAGzObQtfyUpVEPZfmX5aTXr6C/5U/t3EMzxEMDxDQ7MyUZgUYSSMAAIPM6TCQaM7F8dz+Vh13IZBFg4U4lOEB5akAiQ+PbvL+hU6sVv/xGn4YPnvq8GemFfIeWJXL9OR9fAkX/+zDEA4AIYJ93uMKAAQySLf+eIABASIkiACAI3DGJj8mT28NqHZ+FpGeKsJbHZhHxZpCPTvz5oj/EBQeyKKAEZdFxcWcHy0WCvn/b/iD1s+x2faoAWHuoUioRCrhIlkZlWhB1H8okKy9EwOK3UBAYUMOyTLpxBxb1qlfNc3/zBxgYQUFA5a/52RvmG0Mi7v8YVaeKqmareQWIjfD/+zLEA4AHNJN55IxPAOYR8fyRieZSLAsYFZAOomWoViXoBi14IMtKz0yfPQQEUqZ7sX8n//OYABjA5bP/Lv45BT/+w00IFHO7zNGkPE1aaTCQUJgYL68HRUHx1v8PjmeYIeW4mG9VV/b1Z1tPWdf/MwMpQQoDH7qn/3//iIgBRJdVZmyqRXpJ8AIcBGNgmffpJGJpRHSJMUu+99w9//syxA2AB0iPc+SgUMDnkm58bAkQv/poLw4hguJhY5dmTQlv/0kIIOf/3pYEWeT/58+HpxFmoxoZmSoDQQEmyEujA+gJusqsQMYqC+GbwhArM6sY7ty6GNb5VVaf/6qpqhUN0Qa9ga/R7v8lAMmqNVmIJER1IAEKKtqbfWM4/Ka85em6d9yzY1CpxCBDWIgTVaMxEIIaZ5LNzVN/+f/7MsQXAAdwj2n1gQABkpmuPx7QAJ1ATup//rT//0hcAMmEI6mAAKqIaENakAIjAQAAC3qt1bUz8oXFtYXMqbnqtwUGTSCSiROY+YE1GYD2YOpsaM5cNskTZMxNGqZ7zuujTTc3dBjccTsuYnWqTTdBBjU2ZSzZvW2o1B8HIub6PLh/lBj/A1WOa0A7bbW2WIqsNhoAALt88JWSoWL/+zDECoAJdKt/uJQAESQTcfcGcALCKiiTzmlpGD8Lg2LMKNEwlONrEu9O9uQH9r/TrJ7g1/24IQ/+bv/X13vsw9b/fSKs+tCjnWCNk20c222kuuqeslkDADuBiwAVkZASghsgYk+ehgqzGc4uOhc8hu2KRLJL5inu2pjinSvzLowwRGjFwTfKv1mtRt2PaO4nOf6BEv/7w4//0Tv/+zLEA4AIgTVxOGKAAQwkMLcWUAL6wJgHP0z59+iVTO/5jV60GmRy9TtqWlrLoyIUSCT6jVJqJAI7ehpU9TPMmUpTOnqr/Sutl5UN/uc/7RsE2l2A2220c2rDllskQAANHSbm5PXbdr27/ZVCDRNXaLkECNvz+3u7e7MdNat/O5HIX87d5D7vr19zt+5v/b+lgHF/kPL////tbmJa//syxAQACDkFjbjxABESJqvDDqAAm45AGgAAtAoq+HmTdNwtN89WHWxJ3ZTiohofUAK5C/06aMZG03AzeWmhm3ShE+0/7LZp////YEBftLiUEpFamN/3fevt0RDpzzyhl7kJF5tX2KAugZAqKacKwXR3mWKFzifQ3q1/MZt1MZ/0zUICQn6zjZUbi19NFHv5keFj6rp////tpI7JGv/7MsQEgAgwkY248oAQ4wWwN5gwBg3YAgAJ7DYS9bTeHCvPA1CzvIucgmZ5BhHD61Dw5sc1Uzr95q5ZJxexhUBBZ6/vtZqDr3z4c//xXa/+PbSQhEIDQHpyPxrHyssHDCuEEzYwclBAkcQhxJkqVBUeD2EkoSYd8Qw293+nusHO6/+OPrYHqmVoh0d1W2AAhhoQCiK7woKMFCMH6sv/+zDECwAHaFeJ5OTKcPMR7v6eMABHCAeSmK5vMETrRHe9YhDkHASlbzEHVDf+sPf/0Qh+//aHDLUGWd4ySWWifkSrhdvXBaVea4VNrMd8jfBqZ1AoAdXkOEh1VKlIf84S9uk///8tmBHvX4p0OiV3Wz/JGBzFmJJNgBtpdMpYQJW2kyABxFGBExq6ALsCYPzKvw+xPZ6qq9fW3f3/+zLEEoAJZGV7uJeAERgT8HcScAJquN61g7wHNV2fY3/7eEXaZLMg1/HUEQGHnNq7FECnJO6g74IfDUs2xI22kbFgZEQbCQAALGQy3CTAekUUik+W/lB4uiqKyQrOjupQtzW+p557bx77lBFCcmbqb/kgbDA/R7Wzig4livwc9ArVQzmYZWh5ZoNX8As/RAJydYfdKpgltyeJFHUA//syxA2ACtkJadjFAADyhrH/nmAGHEhxFK4AwQhATHFVNYsQO5x5UkdRVC8MUx3KEGdf9R8Rs1SEw1vy1WdVOSav/W1b1e2tWrb96GkHzvh+Gi5hYmIu0UagPhQxornMxqej/MvqMkm7qWVCb+Wo0TJqGsNNi+TZqdFQ4QBxnU7TWipK0btP+sESoEFDCmh6uQKJd6guKAsgBZcGnP/7MMQHgAcEj2fkjE8A6AosfJCmQNJEpJ0f4CBLPsDKgqcl1Vc2yeMevt9E/+piIDSLf7EXMw1v/+SKLKD3PFXdg1y3/QFXBGmRCAwOT8sJ/+CQGPRE3CC8278GuPmZEwlWtgIRkul/qYkHzH/9jg2Mf0f8eB1uCVW3/9L6uYORACEEQySjgqFRE3oMvmgFH+QDGvMkYmZmVqFEof/7MsQRgAeck2mkmElQ4KKiQGYU4Z/LM/Uv/92MGAigJ4lhrxEJQ1Iyrr3f/LPWDHoJZs1/4qEEaheB0ej9+n1zLrplMh0VvT//sk5BYAQkJjAiEQgLir9f/+vR+ZaL/l/3VvyiUyVMQU1FMy4xMDEgKGJldGEgMylVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=',
  check_ok: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAMAAAIDwApKSkpKSkpKT09PT09PT09UFBQUFBQUFBkZGRkZGRkZGR3d3d3d3d3d4uLi4uLi4uLnp6enp6enp6esrKysrKysrLFxcXFxcXFxdnZ2dnZ2dnZ2ezs7Ozs7Ozs//////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAOEAAAAAAAACA9dTOIjAAAAAAD/+zDEAAAHJE86VMeAARoMqkM1QAAACQpTtuvXr155U7M2gkAADwOwMgYB4N6jjsCsmYHms+kCJl5E1EARBDDAkOVDQQ5Q5zn/z69cP8vEmzS2t8264WBCEWlq5IQCDCJrULSjSQGiGRlAKdBRgQCSJAMViXG8OEnkErZqRUvIq/l0yWYnPhcExJ+HwGaf+kyFVN/4qrWQCAnEom7/+zLEA4AIcClpvPMAMQ4GqnTMINwA1KRDDoiJM/y3oeTgcCgep9XzooLkGOYUBAEwfKBgu4Tg/KAg7LqEAIOg+H8Qep3y4fUsH3bvicH8HHE5WAABAAk5AAXjISgSEJBEExlyNwAG0RQZd0DPCKUVhFQSRpJNKBkFQVBUFQaBrEKgaDsSgqCrtJUNVA0elQ18qC2IqYZmpmaeFD4M//syxAQDx2A1Hg37bAErDiiBvTFIAhGGGWlQFhj26wWqxItDgYKiQABPMG1TI18RuTIq8/c6MeCy1ymrvPzKhgwE2C39H//r1hyV00tbkYMKGODxoaqbrGnAoYEaAqwY86RGjGSjwngjBAro1mr/pAYOjmB83KhMiWRNv5Sfm8zOMGDjaxwHxAXfg+D40HxAv9RyDZAgDn/SB/5f9P/7MsQFAAhcm1+NME2xCxkm9Z61ELXgSwmiDJqI4OchUcClS2nznz1t6bHQhDslCkRYjKi6OtZt87XtW9Y6MnAxpWNL5n1DGeJLfgrYLgAAAsR13EADes6krbgFeT+bYIY55lx0J3eJIGERA9mjrv5Gx7lxP7H6k0Aqw2Psl7+v0hBdf/9tEnAeZsv//9Z//1UAAEjS0QAN6u0EFqz/+zDEBgAIXPExTXmowRgTZrWetRiEvEyj0CiDVhjEsFLJqVxoJUiAeTxalB0vldTevU+o6DCj6HoN1+wuP//r86P3//+dV///nP/UAQABBLrqAAP7y/JnuC25o0m6QeNBl9XB8GHhEMocBbSIFgeHGsO3c56l6zYDMDWaL1toI+vWpIFGtWpup/bugG6c/5L/2A4QBcItKwABocP/+zLEBQBIIJtPoOijuQcRYkG/FVALvflL5kg8MN/kOumGQplEw8BCggHCl8smcmWwF6MkqB4WXGAYRKLHY3msYaHgCOVHLo//iQeWyvSeDmzo+l6gw4OfvjD4AZYzJ2Yw2hUzgVpTNJ4MUwswJgcDyPARpLohKqsiIn/b8Lf//1X14r99F7c/d/4x1fUikAAJAoBCjn7/4g6bAHTW//syxAeACDhTF09oTEECEWIBr1FAoYA4AZgUATGEmF6bJi3JlDhYnuWGnImMDFsEV2cO2X6e34N91O57bGgf/+5Vue6O5H+jn8/5O5qfRb0wA8EsBF7GBxjLX1KMQ0VIAzOBBMAKLCysHAA8Qop9Nde39ssn+vtb//ZZsUVq2sG9hLxurRMsSyr//vyl0lopDGCAZhZ10GEAGKaLbP/7MsQKAAc4wRIM+KqA5wpird0JiKZliA0mDaAgHAeoRrzZk4Lpd//vYLf/p2+3477/+tKfG//yH2ZNQAAABSRz/59SJvpE34QBmCQIGK43n/HUm0I1nAKGRAloFAF3v5Gy/dLPN8G912s2vdEf/92sU2de6t8eidZlqVIqAQMAWkIaBijs4GE2EwFgJSQARW912zPnIf/8nCzOUPv/+zDEFAPGpFUSAXilQNIYIkGOlVD/UsOp7KPllfv+Q/mE65391Yk+rlLDIKmkRhoLJyfjpskCYOFomA1k8BwZKZqnt0T8Tduyf99afDM/r//+J//oZN2wAAiCACID2ugcAHCNbLcGFxufe95n8cgIOJhsMfyH6S2vqvr+D8v9Onb8X//O9tv6nf9EAyAQCYJtXjTS1/WZDgAiMQD/+zLEIoAGdIsVQfBIwM8KYlwelKDJuRDIcJi7rpUI8VHl1+17r4W7X8W6tlX+z1KW+gUcW5H9KpEAABUw2G1BU3IxCsxZUps4pFYDNQ/cVUHNquv6HL01lf2/mvfbxT/00jAAAAB/NXQwU26AhATdocwgFcCN0go7a92a9fdAtumn676vrj9PsqdOtsxojT796LyIvkbLqjAAAAAB//syxDKABTwnG6DpiEDVmCGgPZUQIgMnTWrVRYHR0BzoJOjNAVcSqeHTrSIKkRN8qd/SJfLDn5YOkLQVkvU8RbPssQEaIA+ADA5YtFlFXG5REGEiQI8y+7FllB7//8CgyKC1QsKmauAhYV/itUxBTUUzLjEwMSAoYmV0YSAzKVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7MsRGgAZYIQlAowEApodYpDMYoFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  scan_laser: 0.52,
  check_ok: 0.28,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'scan_laser', frame: 20, vol: 0.54 }, // 竖直发光扫描光刃扫过蓝图线框
  { name: 'check_ok', frame: 78, vol: 0.58 }, // 高质感成品 UI 界面蜕变完成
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

export default function WireframeToLiveUi(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const enterPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const scanP = interpolate(frame, [20, 74], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const badgePop = spring({
    frame: Math.max(0, frame - 78),
    fps,
    config: { damping: 14, stiffness: 180 },
  });

  const boxW = 1480;
  const boxH = 600;
  const scanX = scanP * boxW;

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
          background: 'radial-gradient(ellipse 85% 75% at 50% 45%, #162238 0%, #090E1A 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 80,
            left: 220,
            right: 220,
            fontSize: 56,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: enterPop,
            transform: `translateY(${(1 - enterPop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Stage Container */}
        <div
          style={{
            position: 'absolute',
            left: 220,
            top: 205,
            width: boxW,
            height: boxH,
            borderRadius: 26,
            overflow: 'hidden',
            boxShadow: '0 30px 80px rgba(0, 0, 0, 0.52)',
            opacity: enterPop,
            transform: `scale(${0.95 + 0.05 * enterPop})`,
          }}
        >
          {/* Layer 1: Blueprint Wireframe */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: '#0F1A2E',
              border: '2px dashed rgba(56, 189, 248, 0.45)',
              borderRadius: 26,
              padding: '48px 56px',
              boxSizing: 'border-box',
              display: 'flex',
              justifyContent: 'space-between',
              gap: 48,
            }}
          >
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 24,
                  fontWeight: 800,
                  color: '#38BDF8',
                }}
              >
                {cfg.beforeLabel}
              </div>
              <div
                style={{
                  width: '85%',
                  height: 76,
                  border: '2px dashed rgba(56, 189, 248, 0.45)',
                  borderRadius: 12,
                  display: 'flex',
                  alignItems: 'center',
                  paddingLeft: 24,
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 24,
                  color: 'rgba(56,189,248,0.7)',
                }}
              >
                [ 标题线框占位 · 640×76 ]
              </div>
              <div
                style={{
                  width: '62%',
                  height: 110,
                  border: '2px dashed rgba(56, 189, 248, 0.45)',
                  borderRadius: 12,
                  display: 'flex',
                  alignItems: 'center',
                  paddingLeft: 24,
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 24,
                  color: 'rgba(56,189,248,0.7)',
                }}
              >
                [ 价格数字占位 ]
              </div>
              <div
                style={{
                  width: 340,
                  height: 76,
                  border: '2px dashed rgba(56, 189, 248, 0.5)',
                  borderRadius: 16,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 22,
                  color: 'rgba(56,189,248,0.75)',
                }}
              >
                [ CTA 按钮 ]
              </div>
            </div>

            <div
              style={{
                width: 520,
                height: '100%',
                border: '2px dashed rgba(56, 189, 248, 0.45)',
                borderRadius: 20,
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <svg width={520} height={500} style={{ position: 'absolute', inset: 0 }}>
                <line x1={0} y1={0} x2={520} y2={500} stroke="rgba(56,189,248,0.2)" strokeWidth={2} />
                <line x1={520} y1={0} x2={0} y2={500} stroke="rgba(56,189,248,0.2)" strokeWidth={2} />
              </svg>
              <span style={{ fontFamily: cfg.monoFontFamily, fontSize: 26, color: '#38BDF8' }}>
                520 × 500 视图框
              </span>
            </div>
          </div>

          {/* Layer 2: Live Finished UI clipped to scanX */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              clipPath: `inset(0 ${(boxW - scanX).toFixed(1)}px 0 0)`,
              background: 'linear-gradient(135deg, #FAF9F4 0%, #EDE9DF 100%)',
              padding: '48px 56px',
              boxSizing: 'border-box',
              display: 'flex',
              justifyContent: 'space-between',
              gap: 48,
            }}
          >
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div
                style={{
                  display: 'inline-block',
                  alignSelf: 'flex-start',
                  padding: '8px 20px',
                  borderRadius: 999,
                  background: '#15803D',
                  color: '#FFFFFF',
                  fontSize: 24,
                  fontWeight: 900,
                }}
              >
                {cfg.afterLabel}
              </div>
              <div style={{ fontSize: 64, fontWeight: 900, color: '#18181B', lineHeight: 1.1 }}>
                {cfg.heroHeadline}
              </div>
              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 108,
                  fontWeight: 900,
                  lineHeight: 1,
                  color: '#D9481E',
                }}
              >
                {cfg.heroMetric}
              </div>
              <div
                style={{
                  width: 380,
                  height: 76,
                  borderRadius: 16,
                  background: '#18181B',
                  color: '#FACC15',
                  fontSize: 30,
                  fontWeight: 900,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 14px 32px rgba(24,24,27,0.24)',
                }}
              >
                {cfg.heroAction}
              </div>
            </div>

            <div
              style={{
                width: 520,
                height: '100%',
                borderRadius: 20,
                background: '#18181B',
                padding: 36,
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                boxShadow: '0 22px 50px rgba(24, 24, 27, 0.28)',
              }}
            >
              <div style={{ fontSize: 26, fontWeight: 800, color: '#94A3B8' }}>
                近 30 天自动成交趋势
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 18, height: 220 }}>
                {[38, 52, 65, 84, 100, 128, 165].map((h, i) => (
                  <div
                    key={`bar-${i}`}
                    style={{
                      flex: 1,
                      height: h * 1.25,
                      borderRadius: 8,
                      background:
                        i >= 5
                          ? 'linear-gradient(180deg, #FACC15 0%, #D9481E 100%)'
                          : '#334155',
                    }}
                  />
                ))}
              </div>
              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 32,
                  fontWeight: 900,
                  color: '#34D399',
                }}
              >
                稳定交付率 99.8%
              </div>
            </div>
          </div>

          {/* Scan Beam */}
          {scanP > 0.01 && scanP < 0.99 && (
            <div
              style={{
                position: 'absolute',
                left: scanX - 3,
                top: 0,
                bottom: 0,
                width: 6,
                background: '#FACC15',
                boxShadow: '0 0 28px 8px rgba(250, 204, 21, 0.55)',
                zIndex: 20,
              }}
            />
          )}
        </div>

        {/* Bottom Metric Lift Callout */}
        <div
          style={{
            position: 'absolute',
            left: 220,
            right: 220,
            top: 842,
            height: 92,
            borderRadius: 18,
            background: 'rgba(16, 185, 129, 0.16)',
            border: '2px solid #34D399',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 38,
            fontWeight: 900,
            color: '#FACC15',
            opacity: badgePop,
            transform: `translateY(${(1 - badgePop) * 14}px)`,
          }}
        >
          {cfg.liftBadge}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
