import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BassBoxBeat, BEAT_SEEN_M, pump, settledness } from '#game/render/bass-box-beat';
import { BASS_BOX_DRAWER, bassBoxCones, bassBoxTurret } from '#game/render/car-parts/bass-box';
import type { PartTarget } from '#game/render/car-parts/index';
import { BODY_NODE } from '#game/render/vehicle-registry';
import { BASS_BOX_OPTIONS } from '#game/sim/parts/bass-box';
import { SOUND } from '#game/sim/sounds/library';
import { definePiece } from '#game/sim/sounds/music';

const KICK = 'kick';
// two bars of 4/4 at 150 bpm, 0.4 s a beat: a kick on every beat but the second bar's last two, the breath
const piece = definePiece({
  id: 'dunk',
  bpm: 150,
  swing: 0,
  beatsPerBar: 4,
  loopBars: 2,
  voices: { kick: { patch: SOUND.INSTRUMENT_REED, gainDb: 0 }, lead: { patch: SOUND.INSTRUMENT_REED, gainDb: 0 } },
  tracks: [
    { voice: KICK, notes: [0, 1, 2, 3, 4, 5].map(b => [b, 33, 0.25] as const) },
    { voice: 'lead', notes: [[0.5, 69, 0.25]] },
  ],
  stings: {},
});

// a model with a body, and the box built on it by its drawer
// the car's group, which holds the model, as the game's does (vehicle-visuals.ts)
function withBox() {
  const car = new THREE.Group();
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.name = BODY_NODE;
  root.add(body);
  car.add(root);
  BASS_BOX_DRAWER.apply({ root, materials: new Set() } as unknown as PartTarget, BASS_BOX_OPTIONS.GANG);
  return car;
}

function setup({ calm = false, atM = 10 } = {}) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera();
  const box = withBox();
  const cones = bassBoxCones(box) as THREE.Object3D;
  box.position.set(0, 0, -atM);
  scene.add(box);
  scene.updateMatrixWorld();
  const beat = new BassBoxBeat({ scene, camera, calmMotion: { matches: calm }, coarse: false, piece, kickVoice: KICK });
  // what can be seen: on its first frame each ring is shown at no opacity, so its shader is built before a kick
  const rings = () =>
    scene.children.filter(
      (c): c is THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> =>
        c instanceof THREE.Mesh && c.visible && (c.material as THREE.MeshBasicMaterial).opacity > 0,
    );
  // the beat moves from `from` to `to` in one frame of `dt`
  const frame = (beatNow: number, dt = 0.016, yaw = 0, armed = false) =>
    beat.update([{ mesh: box, beat: beatNow, yaw, armed }], dt);
  return { beat, box, cones, rings, frame };
}

describe('BassBoxBeat', () => {
  it('fires a ring from the speakers on each kick, on the kick’s time, and none between', () => {
    const { rings, frame } = setup();
    frame(0.9);
    expect(rings()).toHaveLength(0);
    frame(1.1); // the kick at beat 1 is 0.1 beat (0.04 s) old
    expect(rings()).toHaveLength(1);
    frame(1.5, 0.16);
    frame(1.95, 0.18);
    expect(rings()).toHaveLength(0);
  });

  it('leaves the breath empty, and marks the loop coming back with a bigger ring', () => {
    const { rings, frame } = setup();
    frame(5.5);
    for (let b = 5.7; b < 7.95; b += 0.2) {
      frame(b, 0.08);
      expect(rings()).toHaveLength(0);
    }
    frame(8.02, 0.008); // the loop's first kick again
    const big = rings()[0].scale.x;
    frame(8.98, 0.38);
    frame(9.02, 0.016);
    expect(rings()[0].scale.x).toBeLessThan(big);
  });

  it("turns the box's turret as the car's turretYaw says, the rays out of its speakers with it", () => {
    const { frame, box } = setup();
    frame(0.9, 0.016, 1.2);
    expect(bassBoxTurret(box)?.rotation.y).toBeCloseTo(1.2);
  });

  it('fires bigger rings from a box manned as the cannon', () => {
    const music = setup();
    music.frame(0.9);
    music.frame(1.05);
    const cannon = setup();
    cannon.frame(0.9, 0.016, 0, true);
    cannon.frame(1.05, 0.016, 0, true);
    expect(cannon.rings()[0].scale.x).toBeCloseTo(music.rings()[0].scale.x * 1.5);
  });

  it('settles as you listen: past the first minute, fewer rings, fainter and smaller, a bar’s first still shown', () => {
    const fresh = setup();
    fresh.frame(3.9);
    fresh.frame(4.05);
    const [first] = fresh.rings();
    const listened = (armed: boolean) => {
      const s = setup();
      let beat = 0;
      // 50 s near it at 0.4 s a beat, then up to just before the next loop's third kick, a mid-bar one
      while (beat < 129.9) {
        beat += 0.25;
        s.frame(beat, 0.1, 0, armed);
      }
      return s;
    };
    const settled = listened(false);
    settled.frame(130.05, 0.06);
    expect(settled.rings()).toHaveLength(0);
    settled.frame(130.5, 0.18);
    settled.frame(131, 0.2);
    settled.frame(131.5, 0.2);
    settled.frame(131.9, 0.16);
    settled.frame(132.05); // the second bar's first kick, as old as the fresh one
    const [late] = settled.rings();
    expect(late.material.opacity).toBeCloseTo(first.material.opacity * 0.5);
    expect(late.scale.x).toBeCloseTo(first.scale.x * 0.75);
    // a cannon firing at you never settles: its rings warn of the blast
    const cannon = listened(true);
    cannon.frame(130.05, 0.06, 0, true);
    expect(cannon.rings()).toHaveLength(1);
    // away from it for a while, it is fresh again
    settled.beat.update([{ mesh: settled.box, beat: null, yaw: 0, armed: false }], 20);
    settled.frame(137.9);
    settled.frame(138.05); // the next loop's third kick, which a settled box leaves out
    expect(settled.rings()).toHaveLength(1);
  });

  it('starts settling ten seconds in and is settled at forty-five', () => {
    expect(settledness(0)).toBe(0);
    expect(settledness(10)).toBe(0);
    expect(settledness(27.5)).toBeCloseTo(0.5);
    expect(settledness(45)).toBe(1);
    expect(settledness(300)).toBe(1);
  });

  it('shows no kicks it missed: a box coming near, or a stall of more than a beat', () => {
    const { rings, frame } = setup();
    frame(0.5);
    frame(3.5);
    expect(rings()).toHaveLength(0);
  });

  it('shows nothing for a box out of sight range', () => {
    const { rings, frame, cones } = setup({ atM: BEAT_SEEN_M + 10 });
    frame(0.9);
    frame(1.05);
    expect(rings()).toHaveLength(0);
    expect(cones.scale.z).toBe(1);
  });

  it('pumps the cones on a kick, and keeps them still with less motion asked for', () => {
    const moving = setup();
    moving.frame(0.95);
    moving.frame(1.04);
    expect(moving.cones.scale.z).toBeGreaterThan(1.1);
    const calm = setup({ calm: true });
    calm.frame(0.95);
    calm.frame(1.04);
    expect(calm.cones.scale.z).toBe(1);
    expect(calm.rings()).toHaveLength(0); // a ring once a bar only, not on every kick
    calm.frame(3.95, 0.4);
    calm.frame(4.04);
    expect(calm.rings()).toHaveLength(1); // the second bar's first kick
  });

  it('never fires more than three rings a second, whatever the tempo', () => {
    // at 600 bpm, a kick every 0.1 s
    const fast = { ...piece, bpm: 600 };
    const scene = new THREE.Scene();
    const box = withBox();
    box.position.set(0, 0, -10);
    scene.add(box);
    scene.updateMatrixWorld();
    const camera = new THREE.PerspectiveCamera();
    const beat = new BassBoxBeat({
      scene,
      camera,
      calmMotion: { matches: false },
      coarse: false,
      piece: fast,
      kickVoice: KICK,
    });
    const rings = scene.children.filter((c): c is THREE.Mesh => c instanceof THREE.Mesh);
    let fired = 0;
    const before = rings.map(() => Infinity);
    beat.update([{ mesh: box, beat: 0.5, yaw: 0, armed: false }], 0.016);
    // a second of frames: 10 kicks. A ring is new when it shows where it was hidden, or smaller than the frame before
    for (let t = 0.016; t <= 1; t += 0.016) {
      beat.update([{ mesh: box, beat: 0.5 + t * 10, yaw: 0, armed: false }], 0.016);
      rings.forEach((r, i) => {
        const size = r.visible ? r.scale.x : Infinity;
        if (r.visible && size < before[i]) fired++;
        before[i] = size;
      });
    }
    expect(fired).toBeLessThanOrEqual(3);
    expect(fired).toBeGreaterThan(0);
  });
});

describe('pump', () => {
  it('pushes out fast and eases back, done within a quarter second', () => {
    expect(pump(0)).toBe(0);
    expect(pump(0.03)).toBeCloseTo(1);
    expect(pump(0.1)).toBeGreaterThan(0);
    expect(pump(0.1)).toBeLessThan(1);
    expect(pump(0.25)).toBe(0);
  });
});

describe('bassBoxCones', () => {
  it('finds the box built now, not one built before the car’s parts changed', () => {
    const car = withBox();
    const root = car.children[0];
    const first = bassBoxCones(car);
    expect(first).not.toBeNull();
    BASS_BOX_DRAWER.apply({ root, materials: new Set() } as unknown as PartTarget, BASS_BOX_OPTIONS.GANG);
    expect(bassBoxCones(car)).not.toBe(first);
    expect(bassBoxCones(car)?.parent).not.toBeNull();
    BASS_BOX_DRAWER.apply({ root, materials: new Set() } as unknown as PartTarget, null);
    expect(bassBoxCones(car)).toBeNull();
  });
});

describe('the rays', () => {
  const seen = (all: THREE.InstancedMesh[]) =>
    all.filter(f => f.visible && (f.material as THREE.MeshBasicMaterial).opacity > 0);
  const fans = (scene: THREE.Object3D) =>
    (scene.getObjectByName('bassbox_rays') as THREE.Group).children as THREE.InstancedMesh[];

  it('fly with the ring, out the way the box faces, and are gone with it', () => {
    const { beat, box, frame } = setup();
    const scene = box.parent as THREE.Scene;
    box.rotation.y = Math.PI / 2; // the car faces west (-x), so its back faces east (+x)
    scene.updateMatrixWorld();
    frame(0.9);
    expect(seen(fans(scene))).toHaveLength(0);
    frame(1.1);
    const fan = seen(fans(scene))[0];
    expect(fan).toBeDefined();
    const at = new THREE.Vector3();
    const cones = new THREE.Vector3();
    (bassBoxCones(box) as THREE.Object3D).getWorldPosition(cones);
    const m = new THREE.Matrix4();
    for (let i = 0; i < fan.count; i++) {
      fan.getMatrixAt(i, m);
      at.setFromMatrixPosition(m);
      expect(at.x - cones.x).toBeGreaterThan(0.2); // out behind the car, every one
    }
    frame(1.5, 0.16);
    frame(1.95, 0.18);
    expect(seen(fans(scene))).toHaveLength(0);
    expect(beat).toBeDefined();
  });

  it('don’t fly with less motion asked for', () => {
    const { box, frame } = setup({ calm: true });
    const scene = box.parent as THREE.Scene;
    frame(3.95);
    frame(4.04);
    expect(seen(fans(scene))).toHaveLength(0);
  });
});

describe('freeing the beat (dispose)', () => {
  it('takes every ring and ray out of the scene', () => {
    const { beat, box } = setup();
    const scene = box.parent as THREE.Scene;
    expect(scene.children.length).toBeGreaterThan(1);
    beat.dispose();
    expect(scene.children).toEqual([box]);
  });
});
