// The RC helicopter's mesh (#703): drawn from its build's parts (./toy-parts-mesh.ts), a coaxial toy about 0.4 m
// long, blue with yellow trim, its rotor's two blades turning opposite ways over the cabin and a small tail rotor at the
// end of the boom, spinning with the collective. Reads the helicopter's pose, never writes it; the flight is in
// sim/rc-heli.ts.
import * as THREE from 'three';
import type { ToyHeliMesh } from '#game/net/remote-toys';
import { DEFAULT_BUILDS, type ToyBuild } from '#game/sim/toy-parts';
import { INK_FLAG } from './ink-flag';
import { ToyParts } from './toy-parts-mesh';

/** m a broken helicopter is lifted, lying on its side, so its cabin rests on the ground rather than in it */
const BROKEN_LIFT_M = 0.07;

/** Where and how the helicopter is drawn: its skids' bottom at (x, y, z), heading h, pitch and roll as the sim has them. */
export interface HeliDrawn {
  x: number;
  y: number;
  z: number;
  h: number;
  pitch: number;
  roll: number;
}

export class RcHeliMesh implements ToyHeliMesh {
  private readonly root = new THREE.Group();
  private readonly parts: ToyParts;
  private readonly scene: THREE.Scene;

  /** Whether it is drawn: not while it waits at home with Lillebror, before you borrow the toys. */
  set shown(isShown: boolean) {
    this.root.visible = isShown;
  }

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.parts = new ToyParts(this.root);
    this.parts.build(DEFAULT_BUILDS.RC_HELI);
    this.root.userData[INK_FLAG] = true; // outlined in the toon style, as the cars are
    scene.add(this.root);
  }

  /** Draws the helicopter as `build` is built. */
  build(build: ToyBuild) {
    this.parts.build(build);
  }

  /**
   * Places the helicopter at `at`, its rotors turned on by `dt` s at `spin`, a share of their full turns (the collective).
   * A broken helicopter lies on its side where it fell, its rotors still, their blades along the body.
   */
  update(at: Readonly<HeliDrawn>, spin: number, broken: boolean, dt: number) {
    const r = this.root;
    r.visible = true;
    r.position.set(at.x, at.y + (broken ? BROKEN_LIFT_M : 0), at.z);
    // heading, then pitch, then roll, each about its own axes: right side down is a turn of −z here, as +x is right
    if (broken) r.rotation.set(0.2, -at.h, 1.45, 'YXZ');
    else r.rotation.set(at.pitch, -at.h, -at.roll, 'YXZ');
    // along the boom, so the blades don't reach into the ground it lies on
    if (broken) this.parts.rest(Math.PI / 2);
    else this.parts.update(spin, dt);
  }

  /** Leaves the helicopter out of the picture until the next update. */
  hide() {
    this.root.visible = false;
  }

  /**
   * Takes the helicopter out of the scene: another player's, who left (net/remote-toys.ts). Its geometry is shared, and
   * kept, so each object's own dispose event is what frees the renderer's objects for it.
   */
  remove() {
    this.scene.remove(this.root);
    this.root.traverse(o => o.dispose());
  }
}
