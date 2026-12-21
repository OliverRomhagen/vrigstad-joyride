// How a car's painted panels look for a paint and a finish (#461): the one place that decides a panel material's metalness, roughness,
// name and shader patch, for VehicleVisuals.paint (a respray) and the garage's finish drawer (a new finish), so either order of the
// two gives the same car. The look itself (matt, metallic, pearl, stock) is decided by sim/parts/finish.ts paintLook.
import type * as THREE from 'three';
import { PAINT_LOOKS, type PaintLook } from '#game/sim/parts/finish';
import { METALLIC_FINISH, setFlakes } from './paint-flakes';
import { setPearl } from './paint-pearl';

/**
 * A matt panel's material name. The cel-shaded style picks a material's light ramp from its name once, when it first draws it
 * (toon-style.ts finishOf), so going matt needs a new material, never a rename in place: ownedFor does that.
 */
export const MATT_PAINT_NAME = 'paint_matt';
/** Matt: no sheen. Roughness 1, as the scene has no environment to make a rough metal look like anything. */
const MATT_FINISH = { metalness: 0, roughness: 1 } as const;

type Base = { metalness: number; roughness: number; name: string };
const BASE_KEY = 'paintBase'; // on a material's userData: what the model made it, for any other look
const LOOK_KEY = 'paintLook';
const PAINT_KEY = 'paint'; // the car's paint, as given to VehicleVisuals.paint: the finish drawer needs it to tell a metallic paint

/** The paint the car's panel was last coloured with (an '#rrggbb'), or undefined before the first respray. */
export const paintOf = (m: THREE.Material): string | undefined => m.userData[PAINT_KEY];
export const setPaintOf = (m: THREE.Material, paint: string) => {
  m.userData[PAINT_KEY] = paint;
};
/** The look a panel material was last styled with. */
export const lookOf = (m: THREE.Material): PaintLook | undefined => m.userData[LOOK_KEY];

/** Styles a panel material to a look: its numbers, its name and its patch. A matt change also needs ownedFor's new material. */
export function restyle(m: THREE.MeshStandardMaterial, look: PaintLook) {
  m.userData[BASE_KEY] ??= { metalness: m.metalness, roughness: m.roughness, name: m.name };
  const base = m.userData[BASE_KEY] as Base,
    shiny = look === PAINT_LOOKS.METALLIC || look === PAINT_LOOKS.PEARL,
    matt = look === PAINT_LOOKS.MATT,
    finish = matt ? MATT_FINISH : shiny ? METALLIC_FINISH : base;
  m.metalness = finish.metalness;
  m.roughness = finish.roughness;
  m.name = matt ? MATT_PAINT_NAME : base.name;
  setFlakes(m, look === PAINT_LOOKS.METALLIC);
  setPearl(m, look === PAINT_LOOKS.PEARL);
  m.userData[LOOK_KEY] = look;
}

/**
 * The material to style for `look`: `m` itself when the car already owns it (it is in `owned`) and going to this look keeps its
 * ramp, else a clone of it, which the car now owns. A material the car replaces is disposed. Clone before changing a shared one.
 */
export function ownedFor(owned: Set<THREE.Material>, m: THREE.MeshStandardMaterial, look: PaintLook) {
  const isMatt = m.name === MATT_PAINT_NAME;
  if (owned.has(m) && isMatt === (look === PAINT_LOOKS.MATT)) return m;
  const next = m.clone();
  if (owned.delete(m)) m.dispose();
  owned.add(next);
  return next;
}
