// The kiosk keeper behind the open hatch on Torget (#1521): her day look and her night look (#game/cast/kiosk-keeper.ts),
// and the roller shutter she pulls down when the kiosk shuts and rolls up slowly on her night side. Behind
// ?lab=kiosk-keeper while the cast is judged in the game (#1024).
import * as THREE from 'three';
import type { BoxPart } from '#game/box-part';
import { KIOSK_KEEPER_NIGHT, KioskKeeperId, keeperLookAt, kioskKeeper } from '#game/cast/kiosk-keeper';
import { KIOSK } from '#game/places';
import { castMesh } from './cast-mesh';
import { bakeInkEdges } from './ink-edges';
import { INK_FLAG } from './ink-flag';
import { boxGeo, paintMat } from './models';
import { KIOSK_HATCH } from './places';
import { INK_CREASE_DEG } from './toon-style';

/** Where she stands in the kiosk, from its middle (m): her front at the counter's, her forearms lying on its top. */
const AT_Z_M = KIOSK_HATCH.counterFrontZ - 0.72, // the drafts' stand-in counter's front is 0.72 m in front of her
  LIFT_M = KIOSK_HATCH.counterTopM - 1.05; // and its top 1.05 m up, where her forearms lie

// The shutter: steel slats on the front of the hatch, rolled up into a box over it. Outside the front, past her cap's
// brim, and quick to come down, slow to go up: shutting is plain, opening on her night side is the show.
const SHUTTER_Z_M = KIOSK.d / 2 + 0.08, // in front of the kiosk's face, clear of her brim
  SHUTTER_DEPTH_M = 0.03,
  SHUTTER_DOWN_S = 1.2, // s of game time
  SHUTTER_UP_S = 5,
  // she shows once the shutter's edge is above her shoulders: below it only her forearms on the counter would be
  // left, reaching through the slats
  SHOWS_ABOVE_M = 1.45;
const SLAT = '#9da3a8',
  SLAT_SEAM = '#7f868c',
  BOX = '#8a9096';
const SLAT_M = 0.075, // one slat's height, and its pitch: the hatch is twelve of them
  SEAM_M = 0.008,
  SLAT_BOXES = 2, // a slat and the seam over it
  VERTICES_PER_BOX = 36; // boxGeo's boxes aren't indexed
const SHUTTER_H_M = KIOSK_HATCH.topM - KIOSK_HATCH.counterTopM;
const LOOK_IDS = Object.values(KioskKeeperId);

/** Both of her looks and the shutter, built once at the kiosk; `update` follows the clock. */
export class KioskKeeperMeshes {
  private readonly looks: Record<KioskKeeperId, THREE.Mesh>;
  private readonly shutter: THREE.Mesh;
  private behind: KioskKeeperId | null = null; // who is behind the hatch; null shut, or before the first update
  private down = 1; // how far down the shutter is: 0 rolled up, 1 down on the counter
  private started = false;
  private readonly ground: number;

  constructor(scene: THREE.Scene, heightAt: (x: number, z: number) => number) {
    const ground = heightAt(KIOSK.x, KIOSK.z);
    this.ground = ground;
    this.looks = { [KioskKeeperId.DAY]: castMesh(kioskKeeper()), [KioskKeeperId.NIGHT]: castMesh(KIOSK_KEEPER_NIGHT) };
    for (const [id, m] of Object.entries(this.looks)) {
      m.name = id;
      m.position.set(KIOSK.x, ground + LIFT_M, KIOSK.z + AT_Z_M); // the kiosk isn't turned: she faces +z, as its hatch does
      m.castShadow = false; // it would fall inside the kiosk, which takes no shadows: a draw in the shadow pass for nothing
      m.visible = false;
    }
    this.shutter = new THREE.Mesh(shutterGeo(), paintMat);
    this.shutter.position.set(KIOSK.x, ground + KIOSK_HATCH.topM, KIOSK.z + SHUTTER_Z_M);
    const housing = new THREE.Mesh(
      boxGeo([[KIOSK_HATCH.w + 0.12, 0.16, 0.14, 0, KIOSK_HATCH.topM + 0.06, SHUTTER_Z_M - 0.02, BOX]]),
      paintMat,
    );
    housing.position.set(KIOSK.x, ground, KIOSK.z);
    for (const m of [...Object.values(this.looks), this.shutter, housing]) {
      // the toon style bakes a mesh's ink the first frame it shows, and rebuilds the shared paint's shaders to read it:
      // baked now, what starts hidden comes in with its ink, and without a hitch
      bakeInkEdges(m.geometry, INK_CREASE_DEG);
      m.userData[INK_FLAG] = true;
      scene.add(m);
    }
  }

  /** Who is behind the hatch: one of her looks, or null while it's shut. */
  get look() {
    return this.behind;
  }

  /** How far down the shutter is: 0 rolled up, 1 down. */
  get shutterDown() {
    return this.down;
  }

  /** Follows the clock's `hour`, `dt` s of game time on: the shutter comes down before she changes, and goes up after. */
  update(hour: number, dt: number) {
    const want = keeperLookAt(hour);
    if (!this.started) {
      // a page that opens mid-day or mid-night finds the kiosk as it is, not rolling
      this.started = true;
      this.behind = want;
      this.down = want ? 0 : 1;
    } else if (want !== this.behind) {
      this.down = Math.min(1, this.down + dt / SHUTTER_DOWN_S);
      if (this.down === 1) this.behind = want;
    } else if (want) this.down = Math.max(0, this.down - dt / SHUTTER_UP_S);
    this.draw();
  }

  // The shutter rolls as a real one does: it rises into its box whole, its slats the size they are, and only the slats
  // still below the box are drawn. One left partway in hides in the box's front.
  private draw() {
    const shownM = this.down * SHUTTER_H_M, // how much of it hangs below the hatch's top
      slats = Math.ceil(shownM / SLAT_M - 1e-6),
      edgeM = KIOSK_HATCH.topM - shownM;
    this.shutter.position.y = this.ground + KIOSK_HATCH.topM + SHUTTER_H_M - shownM;
    this.shutter.geometry.setDrawRange(0, slats * SLAT_BOXES * VERTICES_PER_BOX);
    this.shutter.visible = slats > 0;
    for (const id of LOOK_IDS) this.looks[id].visible = this.behind === id && edgeM > SHOWS_ABOVE_M;
  }
}

// the shutter down, hanging from the hatch's top (its origin): its slats from the bottom one up, each with the seam over
// it, so a draw range of the first few is the bottom of the shutter. The seams stand a little proud of the slats, and
// past their ends, so no face of one lies in a slat's.
function shutterGeo() {
  const w = KIOSK_HATCH.w,
    parts: BoxPart[] = [];
  for (let i = 0; i * SLAT_M < SHUTTER_H_M - 1e-6; i++) {
    const bottom = -SHUTTER_H_M + i * SLAT_M;
    parts.push(
      [w, SLAT_M - SEAM_M, SHUTTER_DEPTH_M, 0, bottom + (SLAT_M - SEAM_M) / 2, 0, SLAT],
      [w + 0.004, SEAM_M, SHUTTER_DEPTH_M + 0.01, 0, bottom + SLAT_M - SEAM_M / 2, 0, SLAT_SEAM],
    );
  }
  return boxGeo(parts);
}
