import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame } from "remotion";
import { LOCS, SHOTS, Shot } from "./plan";
import { R, clamp } from "./kit";
import { Grass, Plate, World } from "./Scene";
import { Actor } from "./Actor";
import { FxBack, FxFront, FxWorld } from "./Fx";
import { Caption, FlashLayer, Grade, Label, TONES, useFont } from "./Overlay";

const ShotView: React.FC<{ shot: Shot }> = ({ shot }) => {
  const f = useCurrentFrame();
  const pre = shot.fade;
  const t = Math.max(0, f - pre);
  const len = Math.max(1, shot.b - shot.a);
  const loc = LOCS[shot.loc];
  const tone = TONES[loc.tone];
  const p = clamp(t / len);
  const opacity = pre ? clamp((f + 1) / pre) : 1;
  let sx = 0;
  let sy = 0;
  const sh = shot.shake;
  if (sh && t >= sh.at && t < sh.at + sh.len) {
    const q = (t - sh.at) / sh.len;
    const amp = sh.amp * (1 - q * 0.6);
    sx = (R(t * 1.3) - 0.5) * 2 * amp;
    sy = (R(t * 2.7) - 0.5) * 2 * amp;
  }
  const fx = shot.fx ?? [];
  const fxp = shot.fxp ?? {};
  const fxProps = { fx, fxp, t, p, tone: loc.tone, waterTop: loc.waterTop ?? 0.5 };
  return (
    <AbsoluteFill style={{ opacity }}>
      <AbsoluteFill style={{ filter: tone.filter, transform: `translate(${sx}px, ${sy}px) scale(1.02)` }}>
        <Plate loc={shot.loc} t={t} len={len} cam={shot.cam} />
        <World cam={shot.cam} t={t} len={len}><FxWorld {...fxProps} /></World>
        <FxBack {...fxProps} />
        {(shot.actors ?? []).map((a, i) => (
          <Actor key={i} spec={a} t={t} p={p} groundY={loc.ground} filter={tone.actor} tone={loc.tone} />
        ))}
        {loc.grass && <Grass t={t} tone={loc.tone} cam={shot.cam} len={len} />}
        <FxFront {...fxProps} />
      </AbsoluteFill>
      <Grade tone={loc.tone} t={f} />
      {(shot.labels ?? []).map((l, i) => (
        <Label key={i} spec={l} t={t} i={i} />
      ))}
    </AbsoluteFill>
  );
};

export const LakePainted: React.FC = () => {
  useFont();
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {SHOTS.map((s) => {
        const from = s.a - s.fade;
        return (
          <Sequence key={s.idx} from={from} durationInFrames={s.b - from}>
            <ShotView shot={s} />
          </Sequence>
        );
      })}
      <FlashLayer />
      <Caption />
    </AbsoluteFill>
  );
};

