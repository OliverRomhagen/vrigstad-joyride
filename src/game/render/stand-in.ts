// Whom the character builder's mirror shows (#1875): while you pick, the character you look at stands in your place, as
// a pick in the garage shows on the car on the lift, so you see them before the page loads again to play them. Each body
// is made the first time it's shown and kept for the visit. It stands still: the builder holds you still too.
import type * as THREE from 'three';
import type { Appearance } from '#game/sim/appearance';
import { KID_SCALE } from '#game/sim/lillebror';
import { Playable } from '#game/sim/playable';
import { connyParts } from './conny-body';
import { kaparenParts } from './kaparen-body';
import { lillebrorParts } from './lillebror-body';
import { dressPerson, type Person, playerPerson } from './models';

/** Where your feet are drawn this frame and the way you face (radians, as an Object3D's rotation.y), before an emote's pose. */
export interface StandSpot {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

/** What a stand-in needs: the scene, your own body to leave out, and which bodies to make. */
export interface StandInDeps {
  scene: Pick<THREE.Object3D, 'add' | 'remove'>;
  /** your own body: left out of the picture while another stands in */
  own: THREE.Object3D;
  /** ?wear= (with ?lab=characters): Conny and lillebror are the box person then, as when you play them (main.ts); a stand-in wears no items */
  boxBodies: boolean;
}

/** Stands one character in your place, or nobody. */
export class StandIn {
  private readonly g: StandInDeps;
  private readonly bodies = new Map<Playable, THREE.Object3D>();
  private shownBody: THREE.Object3D | null = null;
  /** who stands in for you now, or null when your own body shows */
  standingIn: Playable | null = null;

  constructor(g: StandInDeps) {
    this.g = g;
  }

  /** Stands `who` in your place, in `look` if it's you; null puts your own body back. */
  show(who: Playable | null, look: Appearance) {
    const body = who ? this.bodyOf(who) : null;
    if (who === Playable.YOU) dressPerson(body as Person, look, true); // made by personParts, below; the stand-in is ?lab=characters, the face's lab
    this.standingIn = who;
    if (body === this.shownBody) return;
    const { scene } = this.g;
    if (this.shownBody) scene.remove(this.shownBody);
    this.shownBody = body;
    if (!body) return;
    scene.add(body); // placed by the next draw, before anything is drawn
  }

  /**
   * Runs `draw` with your own body left out while someone stands in, at `spot`. Only for the draw: outside it your body's
   * `visible` stays what the cloak, a house or a scope last set, so whatever changes it while the builder is open still
   * holds when it closes.
   */
  drawWithoutOwn(draw: () => void, spot: Readonly<StandSpot>) {
    const { own } = this.g,
      body = this.shownBody;
    if (body) {
      // each draw: Gripen! or a knock-out can move you while the builder is open. From your feet and heading, not your
      // posed body: an emote that loops (a sit, a dance) keeps playing while the builder holds you still, and would sink
      // or bob them
      body.position.set(spot.x, spot.y, spot.z);
      body.rotation.set(0, spot.yaw, 0);
    }
    const visible = own.visible;
    if (!body || !visible) {
      draw();
      return;
    }
    own.visible = false;
    try {
      draw();
    } finally {
      own.visible = visible;
    }
  }

  private bodyOf(who: Playable): THREE.Object3D {
    let body = this.bodies.get(who);
    if (!body) {
      const { boxBodies } = this.g;
      body =
        who === Playable.CONNY && !boxBodies
          ? connyParts(true)
          : who === Playable.LILLEBROR && !boxBodies
            ? lillebrorParts(true)
            : who === Playable.KAPAREN
              ? kaparenParts(true)
              : playerPerson();
      if (who === Playable.LILLEBROR && !boxBodies) body.scale.setScalar(KID_SCALE); // the lab shrinks him on foot
      this.bodies.set(who, body);
    }
    return body;
  }
}
