// The kiosk keeper on Torget (#1521): her day look behind the open hatch at the front, and the roller shutter she pulls
// down when the kiosk shuts, which stays down all night; her night look round the back, behind the secret hatch that
// slides up when you knock (#game/kiosk-back-hatch.ts).
import * as THREE from 'three';
import type { BoxPart } from '#game/box-part';
import { KIOSK_KEEPER_IN_GAME, KIOSK_KEEPER_NIGHT, KioskKeeperId } from '#game/cast/kiosk-keeper';
import { type KioskShutter, SHUTTER_OUT_M } from '#game/kiosk-shutter';
import { KIOSK } from '#game/places';
import { castMesh } from './cast-mesh';
import { bakeInkEdges } from './ink-edges';
import { INK_FLAG } from './ink-flag';
import { boxGeo, paintMat } from './models';
import { KIOSK_BACK_HATCH, KIOSK_HATCH } from './places';
import { INK_CREASE_DEG } from './toon-style';
import { easeHeading, watchTarget } from './watch';

/** Where she stands in the kiosk, from its middle (m): her front at the counter's, her forearms lying on its top. */
const AT_Z_M = KIOSK_HATCH.counterFrontZ - 0.72, // the drafts' stand-in counter's front is 0.72 m in front of her
  LIFT_M = KIOSK_HATCH.counterTopM - 1.05; // and its top 1.05 m up, where her forearms lie

// By day she watches you go by, as Plåt-Pelle does at Skroten (render/skroten.ts), but from behind her counter, and
// only towards someone in front of the hatch. Her whole mesh turns; it reads as her head and shoulders, as her legs
// are hidden in the block under the counter.
const KEEPER_SEES_M = 20, // she turns to look at you inside this distance
  KEEPER_TURN_K = 3, // how quickly she turns, per second
  KEEPER_LOOK_MAX_RAD = (35 * Math.PI) / 180; // how far she turns either way from facing straight out of the hatch
const KEEPER_REST_RAD = 0; // her rest facing: the mesh's own front, +z, out of the hatch

// The shutter: steel slats on the front of the hatch, rolled up into a box over it, outside the front, past her cap's
// brim. How far down it is comes from kiosk-shutter.ts.
const SHUTTER_DEPTH_M = 0.03,
  // she shows once the shutter's edge is above her shoulders: below it only her forearms on the counter would be
  // left, reaching through the slats
  SHOWS_ABOVE_M = 1.45;
const SLAT = '#9da3a8',
  SLAT_SEAM = '#7f868c',
  BOX = '#8a9096';
const SLAT_M = 0.075, // one slat's height, and its pitch: the hatch is twelve of them
  SEAM_M = 0.008,
  SLAT_BOXES = 2, // a slat and the seam over it
  VERTICES_PER_BOX = 36, // boxGeo's boxes aren't indexed
  INK_VERTICES_PER_BOX = 24; // a box's 12 edges as line ends, in the boxes' order (ink-edges.ts): no two of these share a corner
const SHUTTER_H_M = KIOSK_HATCH.topM - KIOSK_HATCH.counterTopM;

// Round the back she stands in the niche behind the secret hatch, turned to face it: her front, the coat's flap and
// what hangs in it, 0.3 m in front of her, just inside the back wall; her back clear of the niche's.
const BACK_AT_Z_M = -KIOSK.d / 2 + 0.38,
  BACK_PANEL = '#ddd6c6', // the kiosk's white, a shade off: a hatch you see once you look for it
  BACK_PANEL_IN_M = 0.04; // set in from the back wall's face
const BACK_PANEL_H_M = KIOSK_BACK_HATCH.topM - KIOSK_BACK_HATCH.bottomM;

/** Both of her looks, the shutter and the back hatch, built once at the kiosk; `update` follows the clock. */
export class KioskKeeperMeshes {
  private readonly looks: Record<KioskKeeperId, THREE.Mesh>;
  private readonly shutter: THREE.Mesh;
  private readonly backPanel: THREE.Mesh;
  private down = 1; // how far down the shutter is: 0 rolled up, 1 down on the counter (KioskShutter's)
  private slats = 0; // how many of the shutter's slats are below the box, and drawn
  private backOpenShare = 0; // how far up the back hatch is, 0 to 1 (kiosk-back-hatch.ts)
  private readonly ground: number;
  private keeperH = KEEPER_REST_RAD; // which way her day look faces, as rotation.y: 0 straight out of the hatch

  constructor(scene: THREE.Scene, heightAt: (x: number, z: number) => number) {
    const ground = heightAt(KIOSK.x, KIOSK.z);
    this.ground = ground;
    // no shadow: it would fall inside the kiosk, which takes no shadows, a draw in the shadow pass for nothing
    const unshadowed = { castShadow: false };
    this.looks = {
      [KioskKeeperId.DAY]: castMesh(KIOSK_KEEPER_IN_GAME, unshadowed),
      [KioskKeeperId.NIGHT]: castMesh(KIOSK_KEEPER_NIGHT, unshadowed),
    };
    for (const [id, m] of Object.entries(this.looks)) {
      m.name = id;
      m.visible = false;
    }
    // the kiosk isn't turned: by day she faces +z, as its hatch does, and at night she faces the back
    this.looks[KioskKeeperId.DAY].position.set(KIOSK.x, ground + LIFT_M, KIOSK.z + AT_Z_M);
    this.looks[KioskKeeperId.NIGHT].position.set(KIOSK.x, ground + LIFT_M, KIOSK.z + BACK_AT_Z_M);
    this.looks[KioskKeeperId.NIGHT].rotation.y = Math.PI;
    this.backPanel = new THREE.Mesh(
      boxGeo([[KIOSK_BACK_HATCH.w + 0.04, BACK_PANEL_H_M, 0.03, 0, 0, 0, BACK_PANEL]]),
      paintMat,
    );
    this.backPanel.position.set(KIOSK.x, 0, KIOSK.z - KIOSK.d / 2 + BACK_PANEL_IN_M);
    this.shutter = new THREE.Mesh(shutterGeo(), paintMat);
    this.shutter.position.set(KIOSK.x, ground + KIOSK_HATCH.topM, KIOSK.z + SHUTTER_OUT_M);
    // the WebGL 2 toon style draws ink as a line child built from the whole shutter (toon-style.ts addInk), which the
    // draw range below doesn't reach: it gets the shown slats' share here. Before the shutter draws, not in draw(), as
    // the child is added during the first frame it shows; it draws after the shutter (its renderOrder). WebGPU bakes
    // the ink into the shutter itself, so there's no child there
    this.shutter.onBeforeRender = () => {
      for (const child of this.shutter.children)
        if (child instanceof THREE.LineSegments)
          child.geometry.setDrawRange(0, this.slats * SLAT_BOXES * INK_VERTICES_PER_BOX);
    };
    const housing = new THREE.Mesh(
      boxGeo([[KIOSK_HATCH.w + 0.12, 0.16, 0.14, 0, KIOSK_HATCH.topM + 0.06, SHUTTER_OUT_M - 0.02, BOX]]),
      paintMat,
    );
    housing.position.set(KIOSK.x, ground, KIOSK.z);
    for (const m of [...Object.values(this.looks), this.shutter, housing, this.backPanel]) {
      // the toon style bakes a mesh's ink the first frame it shows, and rebuilds the shared paint's shaders to read it:
      // baked now, what starts hidden comes in with its ink, and without a hitch
      bakeInkEdges(m.geometry, INK_CREASE_DEG);
      m.userData[INK_FLAG] = true;
      scene.add(m);
    }
  }

  /** Draws the front `shutter` as it stands, and the back hatch, `backOpenShare` up (0 to 1). */
  update(shutter: Pick<KioskShutter, 'downShare'>, backOpenShare: number) {
    this.down = shutter.downShare;
    this.backOpenShare = backOpenShare;
    this.draw();
  }

  /** Turns her day look towards `you` while you're in front of the hatch and near, and back to rest when you go. */
  watch(you: { x: number; z: number }, dt: number) {
    const day = this.looks[KioskKeeperId.DAY];
    if (!day.visible) {
      // behind the shutter, or the kiosk round on her night side: she comes back at dawn facing straight out
      this.keeperH = day.rotation.y = KEEPER_REST_RAD;
      return;
    }
    const dx = you.x - day.position.x,
      dz = you.z - day.position.z,
      // the mesh faces +z at 0, so facing (dx, dz) is atan2(dx, dz)
      target = watchTarget(Math.atan2(dx, dz), Math.hypot(dx, dz), KEEPER_SEES_M, KEEPER_REST_RAD, KEEPER_LOOK_MAX_RAD);
    this.keeperH = easeHeading(this.keeperH, target, dt, KEEPER_TURN_K);
    day.rotation.y = this.keeperH;
  }

  // The shutter rolls as a real one does: it rises into its box whole, its slats the size they are, and only the slats
  // still below the box are drawn. One left partway in hides in the box's front.
  private draw() {
    const shownM = this.down * SHUTTER_H_M, // how much of it hangs below the hatch's top
      slats = Math.ceil(shownM / SLAT_M - 1e-6),
      edgeM = KIOSK_HATCH.topM - shownM;
    this.shutter.position.y = this.ground + KIOSK_HATCH.topM + SHUTTER_H_M - shownM;
    this.slats = slats;
    this.shutter.geometry.setDrawRange(0, slats * SLAT_BOXES * VERTICES_PER_BOX);
    this.shutter.visible = slats > 0;
    this.looks[KioskKeeperId.DAY].visible = edgeM > SHOWS_ABOVE_M;
    // the back hatch slides up into the wall over it
    this.backPanel.position.y = this.ground + KIOSK_BACK_HATCH.bottomM + BACK_PANEL_H_M * (0.5 + this.backOpenShare);
    this.backPanel.visible = this.backOpenShare < 1; // all the way up, it's inside the wall: a draw for nothing
    // the panel slides up, so the gap opens from the sill at her chest: she is there from the first crack, and nothing
    // clips her
    this.looks[KioskKeeperId.NIGHT].visible = this.backOpenShare > 0;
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
