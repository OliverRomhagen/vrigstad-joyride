// The RC helicopter's delivery round in the world (lab rc): the parcel, a taped cardboard box, waiting on the ground
// by Lillebror or hanging under the helicopter on a short line while it is carried; and the mark on the drop it goes
// to, a flat gold ring on the table, the counter or the roof. The mark is a signal, so it is unlit (MeshBasicMaterial)
// and reads at any hour, as the course's rings do. Reads the round, never writes it; the rules are in sim/delivery.ts.
import * as THREE from 'three';
import { type DeliveryRound, type DeliveryState, type DeliveryWorld, dropSurfaceY, HANG_M, PARCEL_M } from '#game/sim/delivery';
import { col } from '#world/three-legacy';

const CARDBOARD = col('#b0895a'),
  TAPE = col('#e8dcc0'),
  LINE = col('#2b2b2b'),
  MARK = col('#f2c230'); // the course's next-ring gold
/** m wide the tape round the parcel, and m thick its mark's ring, which sits this far over its surface */
const TAPE_M = 0.06,
  MARK_RING_M = 0.12,
  MARK_UP_M = 0.02;

/** Where the helicopter is drawn this frame, heights above sea level. */
interface HeliAt {
  x: number;
  y: number;
  z: number;
  h: number;
}

export class DeliveryMeshes {
  private readonly parcel = new THREE.Group();
  private readonly line: THREE.Mesh;
  private readonly mark: THREE.Mesh;
  private readonly owned: (THREE.BufferGeometry | THREE.Material)[] = [];

  constructor(
    scene: THREE.Scene,
    private readonly round: DeliveryRound,
    private readonly world: DeliveryWorld,
  ) {
    const box = this.keep(new THREE.BoxGeometry(PARCEL_M, PARCEL_M, PARCEL_M)),
      tape = this.keep(new THREE.BoxGeometry(PARCEL_M + 0.004, PARCEL_M + 0.004, TAPE_M)),
      card = this.keep(new THREE.MeshLambertMaterial({ color: CARDBOARD })),
      tapeMat = this.keep(new THREE.MeshLambertMaterial({ color: TAPE })),
      body = new THREE.Mesh(box, card),
      band = new THREE.Mesh(tape, tapeMat);
    body.position.y = band.position.y = PARCEL_M / 2; // the group's origin at the parcel's bottom
    this.parcel.add(body, band);
    // the line from the hook to the parcel's top
    this.line = new THREE.Mesh(
      this.keep(new THREE.CylinderGeometry(0.006, 0.006, HANG_M - PARCEL_M, 4).translate(0, (HANG_M - PARCEL_M) / 2, 0)),
      this.keep(new THREE.MeshBasicMaterial({ color: LINE })),
    );
    this.line.position.y = PARCEL_M;
    this.parcel.add(this.line);
    for (const m of [body, band]) m.castShadow = true;
    this.parcel.visible = false;
    const ring = this.keep(new THREE.RingGeometry(1 - MARK_RING_M, 1, 32).rotateX(-Math.PI / 2));
    this.mark = new THREE.Mesh(ring, this.keep(new THREE.MeshBasicMaterial({ color: MARK, side: THREE.DoubleSide })));
    this.mark.visible = false;
    scene.add(this.parcel, this.mark);
  }

  /** Each frame: the parcel where it is, and the mark on the next drop while one is carried, while the round is on. */
  draw(s: Readonly<DeliveryState>, on: boolean, heli: Readonly<HeliAt>) {
    const drop = this.round.drops[s.next],
      shown = on && !!drop;
    this.parcel.visible = shown;
    this.mark.visible = shown && s.carrying;
    if (!shown || !drop) return;
    if (s.carrying) {
      this.parcel.position.set(heli.x, heli.y - HANG_M, heli.z);
      this.parcel.rotation.y = -heli.h;
      this.line.visible = true;
      const k = drop.radiusM;
      this.mark.position.set(drop.x, dropSurfaceY(drop, this.world) + MARK_UP_M, drop.z);
      this.mark.scale.set(k, 1, k);
    } else {
      const p = this.round.pickup;
      this.parcel.position.set(p.x, this.world.groundAt(p.x, p.z), p.z);
      this.parcel.rotation.y = 0;
      this.line.visible = false;
    }
  }

  /** Takes them out of the scene and frees what they own. */
  dispose() {
    this.parcel.removeFromParent();
    this.mark.removeFromParent();
    for (const o of this.owned) o.dispose();
  }

  private keep<T extends THREE.BufferGeometry | THREE.Material>(o: T): T {
    this.owned.push(o);
    return o;
  }
}
