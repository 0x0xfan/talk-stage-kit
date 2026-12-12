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
  durationInFrames: 135,
};

export type SearchResultRow = {
  title: string;
  source: string;
  price: string;
  volume: string;
  target?: boolean;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_RESULTS: SearchResultRow[] = [
  {
    title: '普通零售分销渠道 · 个人小额拿货价',
    source: 'retail-channel.example.com',
    price: '¥52.00',
    volume: '无售后保障',
  },
  {
    title: '官方授权 API 批量直充通道（秒级回调）',
    source: 'api-supply.example.com/v2',
    price: '¥14.20',
    volume: '月稳发 8.4 万单',
    target: true,
  },
  {
    title: '二级代理转包套餐 · 需人工手动核销',
    source: 'agent-pool.example.com',
    price: '¥36.50',
    volume: '延迟 15 分钟',
  },
  {
    title: '传统线下实体卡采购 · 起订 500 张',
    source: 'offline-card.example.com',
    price: '¥41.00',
    volume: '压资金 2 万+',
  },
];

export const CONFIG = {
  urlText: 'price-hub.example.com/search',
  queryText: '数字权益 API 批采直充底价',
  results: DEFAULT_RESULTS,
  calloutBadge: '锁定真底价 · 便宜 73%',
  background: '#0C1220',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.58,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  key_mech: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAFAAADxQBZWVlZWVlZWVlZWVlZWVlZWVlZg4ODg4ODg4ODg4ODg4ODg4ODg4OsrKysrKysrKysrKysrKysrKysrNbW1tbW1tbW1tbW1tbW1tbW1tbW//////////////////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAPiAAAAAAAAA8UJ3W9VAAAAAAD/+zDEAAAG5Lk/FBKAASKVbPMSMAAg1CwAApmN3m5AUhGzn85/kb85CVO//+hG853U5zuh3IRhMBw+gDh8+sHwO+J3g/ky74nHA+/L2CUlz/W0ptAAApASPDaAVttr6Uj6ySE0UC5jinjDMD1MM7717QS2PPTmZ3jl5oT+WbbRYxssAhIsFxLLB+811tZvQs2FG/+Nva5pdnpdbpL/+zLEA4AIbKmXuMKAEQ0XLTeeMABG0IhQKAADBrY2IXG1tfi/QpPs8CCjlVCC8yFfdRgo0SpZRN2nRDWcvsfSrspP2FHqLoP1cuaBAEGf8GFW3zTXapogrg4yRnuZBc0NQw85Fa4rtU21LIzLHQCFL7r+vgi/6qqa1Yf/+q1abQ/PXP+M2pS51aGFQLJp57+sGg7/agmpJZD2AwDV//syxAQACDSvT4ewYcEcFGh1hgw4DiHVWBUxKxROhJD10tH13T1t5dfhSpq35lavxuZl9azaL/P+kgo9V3LWSch4IUwMiYl6FZH2rds8eCXY9bY40iwACwRBCFEO5SEojiSZmRaqiTD2WeVRQPhaoGwshWwZn3bNRP+7PtDtyWn+mGHKdX81+DrGlUl6KgVv/qS0avyVAbkcbV9bAP/7MsQDgAhYVTmMJGWBAQvkAYYMUabJDNDuUzixHgqdUGyUUqC7BEhx1ptsskjKVmFLMqMZ0o06CR6tEOpWTGQ0PMKaw4E4wAtcRLK/mUlXrOATR1XDfhDGUrpkIHATlNmwwEGwzkzKarHJuqjsdDHCy37xRPoUNGmus2Kytz/k7x+9+NhNNiuXv9r5f/3/jaI0eD3YWOy0bWAwCAL/+zDEBgEH+FUIDJhjCL8EVBj0pFBEiYSpjX8KTNV4zqvVqqTCv5jlC8Lcx8+TbJIFBTTTsTYWUJ435/xNhQn4u/9f/+b02E+bFBIQElHMVZPA2EB4lRIioeXUXUXCAkNP4LBIXFWapoVFBYW/6xUWEgef7f/xYXFVTEFNRTMuMTAxIChiZXRhIDMpVVVVVVVVVVVVVVVVVVVVVVU=',
  key_enter: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAGAAAEYgBNTU1NTU1NTU1NTU1NTU1NcHBwcHBwcHBwcHBwcHBwcHCUlJSUlJSUlJSUlJSUlJSUuLi4uLi4uLi4uLi4uLi4uLjc3Nzc3Nzc3Nzc3Nzc3Nzc3P////////////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAUvAAAAAAAABGKq9a4XAAAAAAD/+zDEAAAHVMszNBEACRMN8rcYYAIAUAoAAD4AYAf/+d/56NOc6AYt0JOdDnkZTnnO/oQDOeQIIJIQjav9TizkAwMsACP/wBkA74Bg74DIBtLWNdtttZJAgmJAKABWw5hplKOB2JLOTJaLDPXxJLn5lmiwinR3c6ZIsg/7a+72LOJJ2t0Egt7uJgK/v6xV7TP/lgRDiimbZgROciz/+zLEA4AIdEVRHYGAAQsLqPGGCHC4rssReT6F8b81YlUin7j9VQzKQoFd1UiJgZy8sKHhp0FQmeFQlDctBo65r2CUqdYIgKdsoJOcWf9L9HDQwKEjTqloBA0FVYA19kJRj8AERJqlJQfGyVxg5guEOWBzBc0piQpQ3BvJNDrEPHnFjyIVEThhm0AqLIXbJPauxmu5dQpCZmQl14CG//syxAQACHyHQYwkYcEPFGlw9I2eY8oJCwJBtdkVi4BlA6iPvOiGDKSohqPeHtkakdll8qVXyPuYm0j4wcNRR50JrLSuzNsvhVqkMrnSSffeHI3I2wakAsBHo275anP9Jnk3IhkMtKAeSFqQhtxPRO1UyDw/jkamjzyNLDR52bE+RH8nUmvZhWix4KB8YbcqFEXYTMIAKkAPwAwuwP/7MsQEAAh4cy81pIAI74vlmzBQAORP7a13HkIhrF4YlDUjnYZrrwBNAjiVMMfNRS9TxZOiqUaz/wrKyUfisWiqXwysY81EVUuvEU4s6///6AAlRkAAQAGDueJWft/sLkUoZRutTWK9NW6Jiw1bAKpToatBZG16MowLHnXBhkki51MkScrLmg/S1Hu/TSikGg2JBYNhEEQAAAABPQf/+zDECAAJlK09uLaAAK2A5GuYMAKGgzydUb5vw/zU3MuXDjF5fl8xSL+tHxCh+EgC6HsxPDiLx345CiNwLYJYHLVmSn/JAfh9KRLFhvEQv6TIAErElJNUABA1sDSQkRInkWrMuLEaMeIzIMsI7yvRsCrCJk9/T70pv72f6ABEhtOcAao+C1QkCuJAoOEscgVr9uypHNW/d/+K+L7/+zLED4PEXBb+54hiAAAANIAAAASW+z/STEFNRTMuMTAxIChiZXRhIDMpqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq',
  shutter_snap: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAHAAAE/wBDQ0NDQ0NDQ0NDQ0NDQ2NjY2NjY2NjY2NjY2NjgoKCgoKCgoKCgoKCgoKhoaGhoaGhoaGhoaGhoaHBwcHBwcHBwcHBwcHBweDg4ODg4ODg4ODg4ODg//////////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAUiAAAAAAAABP8H/jHQAAAAAAD/+zDEAAAHNDtV9DMAAROOr28MkAAIU0MAAAAAAAg+vzRHf0CACUghHgwhB4ACAiD7yk+UGggcxIsH1OBA4XD5c/yfKejg4GC4Pjgff/9W2rSLAAAAIgAG/Hku5MOJwUjBImDrrA1FazECTWRWy064Qs7HILotTnuTUl07juKC7hYOBQToPqamZTJrTcygdz22js7ViXVVQyIgimn/+zLEBAAImJGF/PQAEQ2W73gUjDosFpwHKaD40VKXxKxbKqEyutt7wFofse4y78i+b41NKm4tD//2utrWZiP+lcaaiQgxTept9XrWE9TvV25FYZFQhARAaaAxKcRRGwqbBAozCjesGCr4dFdco2XJoSMXvKn/r+zkChf8ahXAWe/nJS2jfhAYFXNT2nRN31PxFaOOyaqetlYSAAAA//syxAOACESPceSYcIEGEe48Jgh4QIwrtJUBxCEjUAqZWKdYo8bQypGC4+xv1DBaECaeWQZH/zAac9zkP+10BoFxdRS2oUZxvDR5zz1n/ZWHbDMZCIAEJl8aCiqNJBHU4WpdrUxl8vusHu6limhBShhJwtiqY1pnHTqb5Sl/yA2ofrYUWm18ja8OENchV0OtZL0MtWJTEAAKRPxaQ//7MsQFgAiot2nAMGHBFQls/AYMOFo/Cw5tG4QUilaJ0S9I+CtE6GxgLMphBSlDwuSF5wylIwaWf/cGLK7F+fG1L+gzgVkG6hRQdI6P+6TC+mKVAIQimk8K4hhITncLiw7gJKYlGRV9+GrA2As12UcoKjCTAiRdBs9Dg4i4UaCQLTJoSLM1iyFPQdraHZWm3dtdQ+BVAOiplSMi22n/+zDEBAAITI9p4CRj4QgP6jAGGGgoEmuBQAhQRkgiB4RW4hwmb+qNJ/UYU10UCDGuVQGh9zEXjqF9P+6OKWmgLrGVEHE7TslQorKbF/0SYH9kIAARTJadGBa/TGyYpxF4tAHelxuHbPVrS1iEZSim1HONZ8yap2danlVJULCUBI8jrOLkkJKhoSiEDNZ7tmptCgL/qyCKbITUvCH/+zLEBQAIXLlHgDBjwPwR5ZQUiXCNTLiEmE91gtGxyesdWB76YCRuJ1AspSJmDCUNj4KGKNrrG/2MKIJZ8Zouxl/qDV2KPsWBVrUj/ywGgA/EKENZtDEKgZeAoGVCbytXY0mhQ4siCoZQ5H2hxgz0McBbwwpytc0tRJ564aEriIlDYayzpZ4m3iJx2CtgAAAYVEaZkhGAQS6lrynb//syxAgDxsBw+sCYL0AAADSAAAAEddtyjThJZBc1s0+yz5s0aWnhIlwKFRZprFkPFeoXZxYk//9pphpMQU1FMy4xMDEgKGJldGEgMylVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ==',
  check_ok: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAMAAAIDwApKSkpKSkpKT09PT09PT09UFBQUFBQUFBkZGRkZGRkZGR3d3d3d3d3d4uLi4uLi4uLnp6enp6enp6esrKysrKysrLFxcXFxcXFxdnZ2dnZ2dnZ2ezs7Ozs7Ozs//////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAOEAAAAAAAACA9dTOIjAAAAAAD/+zDEAAAHJE86VMeAARoMqkM1QAAACQpTtuvXr155U7M2gkAADwOwMgYB4N6jjsCsmYHms+kCJl5E1EARBDDAkOVDQQ5Q5zn/z69cP8vEmzS2t8264WBCEWlq5IQCDCJrULSjSQGiGRlAKdBRgQCSJAMViXG8OEnkErZqRUvIq/l0yWYnPhcExJ+HwGaf+kyFVN/4qrWQCAnEom7/+zLEA4AIcClpvPMAMQ4GqnTMINwA1KRDDoiJM/y3oeTgcCgep9XzooLkGOYUBAEwfKBgu4Tg/KAg7LqEAIOg+H8Qep3y4fUsH3bvicH8HHE5WAABAAk5AAXjISgSEJBEExlyNwAG0RQZd0DPCKUVhFQSRpJNKBkFQVBUFQaBrEKgaDsSgqCrtJUNVA0elQ18qC2IqYZmpmaeFD4M//syxAQDx2A1Hg37bAErDiiBvTFIAhGGGWlQFhj26wWqxItDgYKiQABPMG1TI18RuTIq8/c6MeCy1ymrvPzKhgwE2C39H//r1hyV00tbkYMKGODxoaqbrGnAoYEaAqwY86RGjGSjwngjBAro1mr/pAYOjmB83KhMiWRNv5Sfm8zOMGDjaxwHxAXfg+D40HxAv9RyDZAgDn/SB/5f9P/7MsQFAAhcm1+NME2xCxkm9Z61ELXgSwmiDJqI4OchUcClS2nznz1t6bHQhDslCkRYjKi6OtZt87XtW9Y6MnAxpWNL5n1DGeJLfgrYLgAAAsR13EADes6krbgFeT+bYIY55lx0J3eJIGERA9mjrv5Gx7lxP7H6k0Aqw2Psl7+v0hBdf/9tEnAeZsv//9Z//1UAAEjS0QAN6u0EFqz/+zDEBgAIXPExTXmowRgTZrWetRiEvEyj0CiDVhjEsFLJqVxoJUiAeTxalB0vldTevU+o6DCj6HoN1+wuP//r86P3//+dV///nP/UAQABBLrqAAP7y/JnuC25o0m6QeNBl9XB8GHhEMocBbSIFgeHGsO3c56l6zYDMDWaL1toI+vWpIFGtWpup/bugG6c/5L/2A4QBcItKwABocP/+zLEBQBIIJtPoOijuQcRYkG/FVALvflL5kg8MN/kOumGQplEw8BCggHCl8smcmWwF6MkqB4WXGAYRKLHY3msYaHgCOVHLo//iQeWyvSeDmzo+l6gw4OfvjD4AZYzJ2Yw2hUzgVpTNJ4MUwswJgcDyPARpLohKqsiIn/b8Lf//1X14r99F7c/d/4x1fUikAAJAoBCjn7/4g6bAHTW//syxAeACDhTF09oTEECEWIBr1FAoYA4AZgUATGEmF6bJi3JlDhYnuWGnImMDFsEV2cO2X6e34N91O57bGgf/+5Vue6O5H+jn8/5O5qfRb0wA8EsBF7GBxjLX1KMQ0VIAzOBBMAKLCysHAA8Qop9Nde39ssn+vtb//ZZsUVq2sG9hLxurRMsSyr//vyl0lopDGCAZhZ10GEAGKaLbP/7MsQKAAc4wRIM+KqA5wpird0JiKZliA0mDaAgHAeoRrzZk4Lpd//vYLf/p2+3477/+tKfG//yH2ZNQAAABSRz/59SJvpE34QBmCQIGK43n/HUm0I1nAKGRAloFAF3v5Gy/dLPN8G912s2vdEf/92sU2de6t8eidZlqVIqAQMAWkIaBijs4GE2EwFgJSQARW912zPnIf/8nCzOUPv/+zDEFAPGpFUSAXilQNIYIkGOlVD/UsOp7KPllfv+Q/mE65391Yk+rlLDIKmkRhoLJyfjpskCYOFomA1k8BwZKZqnt0T8Tduyf99afDM/r//+J//oZN2wAAiCACID2ugcAHCNbLcGFxufe95n8cgIOJhsMfyH6S2vqvr+D8v9Onb8X//O9tv6nf9EAyAQCYJtXjTS1/WZDgAiMQD/+zLEIoAGdIsVQfBIwM8KYlwelKDJuRDIcJi7rpUI8VHl1+17r4W7X8W6tlX+z1KW+gUcW5H9KpEAABUw2G1BU3IxCsxZUps4pFYDNQ/cVUHNquv6HL01lf2/mvfbxT/00jAAAAB/NXQwU26AhATdocwgFcCN0go7a92a9fdAtumn676vrj9PsqdOtsxojT796LyIvkbLqjAAAAAB//syxDKABTwnG6DpiEDVmCGgPZUQIgMnTWrVRYHR0BzoJOjNAVcSqeHTrSIKkRN8qd/SJfLDn5YOkLQVkvU8RbPssQEaIA+ADA5YtFlFXG5REGEiQI8y+7FllB7//8CgyKC1QsKmauAhYV/itUxBTUUzLjEwMSAoYmV0YSAzKVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7MsRGgAZYIQlAowEApodYpDMYoFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  key_mech: 0.095,
  key_enter: 0.114,
  shutter_snap: 0.14,
  check_ok: 0.28,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'key_mech', frame: 8, vol: 0.3, rate: 0.95 }, // 地址栏关键词键入 #1
  { name: 'key_mech', frame: 14, vol: 0.3, rate: 1.02 }, // 地址栏关键词键入 #2
  { name: 'key_mech', frame: 20, vol: 0.3, rate: 0.98 }, // 地址栏关键词键入 #3
  { name: 'key_mech', frame: 26, vol: 0.3, rate: 1.05 }, // 地址栏关键词键入 #4
  { name: 'key_enter', frame: 30, vol: 0.48 }, // 按下回车刷新搜索结果列表
  { name: 'shutter_snap', frame: 58, vol: 0.5 }, // 镜头 1.9x 推近聚焦高毛利行
  { name: 'check_ok', frame: 78, vol: 0.56 }, // 高毛利目标行高亮锁定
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

export default function BrowserSearchZoom(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const results = (cfg.results.length >= 3 ? cfg.results : DEFAULT_RESULTS).slice(0, 4);

  const winPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 17, stiffness: 155 },
  });

  // Typing query f8..30
  const typedLen = Math.floor(
    interpolate(frame, [8, 30], [0, cfg.queryText.length], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }),
  );
  const shownQuery = cfg.queryText.slice(0, typedLen);

  // Results appear after enter at f32
  // Camera zoom into row 2 (index 1) from f58..88
  const zoomP = interpolate(frame, [58, 90], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const camScale = 1 + zoomP * 0.2;
  const camTy = zoomP * -26;

  const badgePop = spring({
    frame: Math.max(0, frame - 78),
    fps,
    config: { damping: 13, stiffness: 190 },
  });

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
          background:
            'radial-gradient(ellipse 85% 75% at 50% 40%, #16223A 0%, #0C1220 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        {/* Browser window container with smooth zoom */}
        <div
          style={{
            position: 'absolute',
            left: 160,
            top: 86,
            width: 1600,
            height: 910,
            borderRadius: 26,
            background: '#F8FAFC',
            border: '2px solid rgba(148,163,184,0.35)',
            boxShadow: '0 36px 90px rgba(0,0,0,0.6)',
            overflow: 'hidden',
            opacity: winPop,
            transform: `scale(${(0.92 + 0.08 * winPop) * camScale}) translateY(${camTy}px)`,
            transformOrigin: 'center 42%',
          }}
        >
          {/* Browser chrome bar */}
          <div
            style={{
              height: 76,
              background: '#E2E8F0',
              borderBottom: '1.5px solid #CBD5E1',
              padding: '0 28px',
              display: 'flex',
              alignItems: 'center',
              gap: 20,
            }}
          >
            <div style={{ display: 'flex', gap: 10 }}>
              <span style={{ width: 16, height: 16, borderRadius: '50%', background: '#EF4444' }} />
              <span style={{ width: 16, height: 16, borderRadius: '50%', background: '#F59E0B' }} />
              <span style={{ width: 16, height: 16, borderRadius: '50%', background: '#10B981' }} />
            </div>
            <div
              style={{
                flex: 1,
                height: 46,
                borderRadius: 12,
                background: '#FFFFFF',
                border: '1px solid #CBD5E1',
                padding: '0 20px',
                display: 'flex',
                alignItems: 'center',
                fontFamily: cfg.monoFontFamily,
                fontSize: 21,
                fontWeight: 700,
                color: '#475569',
              }}
            >
              {cfg.urlText}
            </div>
          </div>

          {/* Search bar inside page */}
          <div
            style={{
              padding: '32px 60px 24px',
              borderBottom: '1.5px solid #E2E8F0',
              background: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              gap: 18,
            }}
          >
            <div
              style={{
                flex: 1,
                height: 70,
                borderRadius: 16,
                border: '2.5px solid #2563EB',
                background: '#F8FAFC',
                padding: '0 26px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: 29,
                fontWeight: 800,
                color: '#0F172A',
              }}
            >
              <span>
                {shownQuery}
                {frame < 34 && (
                  <span
                    style={{
                      display: 'inline-block',
                      width: 3,
                      height: 30,
                      background: '#2563EB',
                      marginLeft: 4,
                      verticalAlign: 'middle',
                      opacity: Math.floor(frame / 8) % 2 === 0 ? 1 : 0,
                    }}
                  />
                )}
              </span>
              <span style={{ fontSize: 22, color: '#64748B', fontWeight: 700 }}>
                ↵ 搜索
              </span>
            </div>

            <div
              style={{
                height: 70,
                padding: '0 34px',
                borderRadius: 16,
                background: frame >= 30 && frame <= 36 ? '#1D4ED8' : '#2563EB',
                color: '#FFFFFF',
                fontSize: 26,
                fontWeight: 900,
                display: 'flex',
                alignItems: 'center',
              }}
            >
              立即查询
            </div>
          </div>

          {/* Results list */}
          <div
            style={{
              padding: '28px 60px',
              display: 'flex',
              flexDirection: 'column',
              gap: 18,
            }}
          >
            {results.map((row, idx) => {
              const rp = spring({
                frame: Math.max(0, frame - (32 + idx * 5)),
                fps,
                config: { damping: 16, stiffness: 175 },
              });
              const isTgt = Boolean(row.target);
              const dim = isTgt ? 1 : 1 - zoomP * 0.42;

              return (
                <div
                  key={`sr-${idx}`}
                  style={{
                    height: 132,
                    borderRadius: 18,
                    background: isTgt && zoomP > 0.2
                      ? 'linear-gradient(90deg, rgba(254,243,199,0.75) 0%, #FFFFFF 100%)'
                      : '#FFFFFF',
                    border: isTgt
                      ? `3px solid rgba(217, 72, 30, ${0.25 + zoomP * 0.75})`
                      : '1.5px solid #E2E8F0',
                    boxShadow: isTgt
                      ? `0 14px 36px rgba(217, 72, 30, ${0.08 + zoomP * 0.16})`
                      : '0 4px 12px rgba(15,23,42,0.03)',
                    padding: '0 32px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    opacity: rp * dim,
                    transform: `translateY(${(1 - rp) * 18}px)`,
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontFamily: cfg.monoFontFamily,
                        fontSize: 18,
                        fontWeight: 700,
                        color: isTgt ? '#D9481E' : '#64748B',
                      }}
                    >
                      {row.source}
                    </div>
                    <div
                      style={{
                        fontSize: 28,
                        fontWeight: 900,
                        color: '#0F172A',
                        marginTop: 6,
                      }}
                    >
                      {row.title}
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div
                      style={{
                        fontFamily: cfg.monoFontFamily,
                        fontSize: isTgt ? 46 : 36,
                        fontWeight: 900,
                        color: isTgt ? '#D9481E' : '#334155',
                        lineHeight: 1,
                      }}
                    >
                      {row.price}
                    </div>
                    <div
                      style={{
                        fontSize: 19,
                        fontWeight: 700,
                        color: isTgt ? '#059669' : '#94A3B8',
                        marginTop: 6,
                      }}
                    >
                      {row.volume}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Floating callout pill after zoom */}
        <div
          style={{
            position: 'absolute',
            right: 120,
            bottom: 84,
            padding: '16px 32px',
            borderRadius: 999,
            background: '#D9481E',
            color: '#FFFFFF',
            fontSize: 28,
            fontWeight: 900,
            boxShadow: '0 14px 36px rgba(217,72,30,0.45)',
            opacity: badgePop,
            transform: `scale(${badgePop})`,
          }}
        >
          {cfg.calloutBadge}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
