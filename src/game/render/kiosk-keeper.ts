// The kiosk keeper behind the open hatch on Torget (#1521): her day look and her night look (#game/cast/kiosk-keeper.ts),
// one shown at a time by the clock. Behind ?lab=kiosk-keeper while the cast is judged in the game (#1024).
import type * as THREE from 'three';
import { KIOSK_KEEPER_NIGHT, KioskKeeperId, keeperLookAt, kioskKeeper } from '#game/cast/kiosk-keeper';
import { KIOSK } from '#game/places';
import { castMesh } from './cast-mesh';
import { bakeInkEdges } from './ink-edges';
import { KIOSK_HATCH } from './places';
import { INK_CREASE_DEG } from './toon-style';

/** Where she stands in the kiosk, from its middle (m): her front at the counter's, her forearms lying on its top. */
const AT_Z_M = KIOSK_HATCH.counterFrontZ - 0.72, // the drafts' stand-in counter's front is 0.72 m in front of her
  LIFT_M = KIOSK_HATCH.counterTopM - 1.05; // and its top 1.05 m up, where her forearms lie

/** Both of her looks, built once at the kiosk; `update` shows the one for the hour. */
export class KioskKeeperMeshes {
  private readonly looks: Record<KioskKeeperId, THREE.Mesh>;
  private shown: KioskKeeperId | null = null;

  constructor(scene: THREE.Scene, heightAt: (x: number, z: number) => number) {
    this.looks = { [KioskKeeperId.DAY]: castMesh(kioskKeeper()), [KioskKeeperId.NIGHT]: castMesh(KIOSK_KEEPER_NIGHT) };
    const y = heightAt(KIOSK.x, KIOSK.z) + LIFT_M;
    for (const m of Object.values(this.looks)) {
      // the toon style bakes a mesh's ink the first frame it shows, and rebuilds the shared paint's shaders to read it:
      // baked now, the look that starts hidden switches in at dusk with its ink, and without a hitch
      bakeInkEdges(m.geometry, INK_CREASE_DEG);
      m.position.set(KIOSK.x, y, KIOSK.z + AT_Z_M); // the kiosk isn't turned: she faces +z, as its hatch does
      m.visible = false;
      scene.add(m);
    }
  }

  /** Which look is shown, null before the first update. */
  get look() {
    return this.shown;
  }

  /** Shows her look for `hour` on the game's clock. */
  update(hour: number) {
    const look = keeperLookAt(hour);
    if (look === this.shown) return;
    if (this.shown) this.looks[this.shown].visible = false;
    this.looks[look].visible = true;
    this.shown = look;
  }
}
