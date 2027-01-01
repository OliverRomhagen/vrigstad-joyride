// The gun bench, drawn (#511): a workbench against the range pavilion's back wall, a vise on it, and while the bench is
// open the gun in the vise, standing on its grip with its muzzle along the bench. Each slot's part is a mesh of its own
// (gunSlotModels): one that comes off slides out from the body's middle and waits there, so a gun taken apart is an
// exploded view of itself, and one that goes on slides in and settles with a small overshoot, the parts of a ready-made
// build a beat apart. The close-up camera looks at it from in front. A lamp over the bench lights the gun while it's open,
// so it reads the same at noon and at night (#1878 is the garage's same problem). Rendering only: reads the bench's build.
import * as THREE from 'three';
import { partIn, type ViseBuild, wholeBuild } from '#game/gun-bench';
import { buildKey, GUN_BUILDS, type GunBuild, GunSlot } from '#game/sim/gun-builds';
import { GUN_BENCH } from '#game/sim/shooting-range';
import type { WeaponId } from '#game/sim/shots';
import { wrap } from '#world/math';
import { col, LEGACY_LIGHT } from '#world/three-legacy';
import { glassMat, gunSlotModels, type SlotModel } from './gun-models';
import { box, IRON, STEEL_LIGHT, WOOD } from './gun-parts';
import { INK_FLAG } from './ink-flag';
import { mergeGeo, paintMat } from './models';

/** how far a part off the gun waits from where it goes, out from the body's middle (m) */
const EXPLODE_M = 0.22;
/** how many builds' parts the bench keeps made: a few back and forth without building them again */
const MODELS_KEPT = 6;
/** a part going on takes this long to slide in (s), and one coming off this long to slide out: an exit is quicker */
const IN_S = 0.2,
  OUT_S = 0.12;
/** between the parts of one change going on, a ready-made build's (s) */
const STEP_S = 0.09;
/** how far past its place a part going on overshoots before it settles (easeOutBack's constant) */
const OVERSHOOT = 1.4;
/** a drag across a 700 px wide middle turns the gun a full round, as the garage's car (garage.ts) */
const SPIN_RAD_PER_PX = 0.009;
/** an up or down drag tips the gun towards or away from you this much a pixel, up to this far either way (rad) */
const TILT_RAD_PER_PX = 0.006,
  TILT_MAX_RAD = 0.6;
/** the gun's middle above the bench's top, standing in the vise (m) */
const GUN_ABOVE_M = 0.26;
/**
 * the close-up camera: the half of the bench it keeps in view across and up (m), a little more round it, how far it
 * looks down (rad), and how far along the bench from the gun it looks (m), so the gun sits left of the screen's plates
 * on the right
 */
const VIEW_HALF_W_M = 1.2,
  VIEW_HALF_H_M = 0.55,
  VIEW_MARGIN = 1.1,
  VIEW_PITCH_RAD = 0.15,
  VIEW_ALONG_M = 0.3,
  // on a screen taller than wide the screen's plates take its lower half: the gun is drawn this share of the screen's
  // height above its middle, in the band between the tabs and the parts
  VIEW_UP_SHARE_PORTRAIT = 0.17,
  // and the half of it kept in view across there (m): the gun with its parts out, the bench cut off at the sides
  VIEW_HALF_W_PORTRAIT_M = 0.6;

/**
 * the bench's lamp: a point light over the gun and towards you (m from the gun's middle: up, and out from the bench),
 * its intensity at night (candela: about the sun's light on the gun from this near), the share of that it keeps by
 * day, when the sun lights the gun too but the pavilion's roof and wall shade it, and how far it reaches (m): the gun
 * and the parts off it, not you where the bench stands you, about 1.9 m off
 */
const LAMP_UP_M = 0.5,
  LAMP_FORWARD_M = 0.6,
  LAMP_CD = 0.7 * LEGACY_LIGHT,
  LAMP_DAY_SHARE = 0.35,
  LAMP_REACH_M = 2;
/**
 * the lamp is in the scene while you are this near the vise (m), dark while the bench is closed, and leaves it once you
 * are this far off (m), so the edge doesn't add and remove it each frame. A light coming or going rebuilds every
 * material in the scene (lighting is part of each render object's cache key), so it comes as you walk up, not as the
 * bench opens, and every lit pixel pays for it only near the bench. In: past where E offers the bench (gun-bench-stand.ts's
 * BENCH_REACH_M round the vise and round where it stands you, about 3.1 m from the vise at most)
 */
const LAMP_IN_M = 3.5,
  LAMP_OUT_M = 4.5;

/** the slots in the order their parts go on, which is the order a change's parts step in */
const ORDER: readonly GunSlot[] = [
  GunSlot.BODY,
  GunSlot.BARREL,
  GunSlot.FEED,
  GunSlot.POWER,
  GunSlot.SIGHT,
  GunSlot.UNDER,
  GunSlot.MUZZLE,
  GunSlot.CHARM,
];

/** A slot's part as drawn: its meshes, the part it is, and where its slide is. */
interface Drawn {
  readonly group: THREE.Group;
  part: string | null; // the part on the gun, null while off it
  on: boolean;
  shareFrom: number; // 0 off (out at its explode spot) … 1 on, where the slide started
  shareTo: number;
  startS: number; // when the slide starts (the page's clock, s)
  lengthS: number;
  drawnShare: number; // where it was last drawn, eased (0 off … 1 on), for a slide turned back halfway
  readonly out: THREE.Vector3; // its explode spot's offset, from where it goes
}

const easeOutBack = (t: number) => 1 + (OVERSHOOT + 1) * (t - 1) ** 3 + OVERSHOOT * (t - 1) ** 2;
const easeIn = (t: number) => t * t;

export class GunBenchView {
  private readonly site = new THREE.Group(); // the bench where it stands, turned with the range: its +x along it, +z out
  private readonly pivot = new THREE.Group(); // where the gun stands over the vise: a drag tips it about the bench's line
  private readonly gun = new THREE.Group(); // the gun in the vise, in the workshop's frame turned onto the bench
  private turnRad = 0; // how far a drag has turned the gun round from facing along the bench
  private tiltRad = 0;
  private readonly drawn = new Map<GunSlot, Drawn>();
  private readonly modelsByBuild = new Map<string, Partial<Record<GunSlot, SlotModel>>>(); // by weapon and build, oldest first
  private shown: ViseBuild | null = null; // the build drawn, compared by object
  private last: GunBuild | null = null; // the last whole build in the vise: what a part off the gun is drawn as
  private readonly lamp = new THREE.PointLight(col(0xfff1d6), 0, LAMP_REACH_M); // over the bench, in the scene while you're near it

  constructor(
    private readonly scene: THREE.Scene,
    groundY: number,
    private readonly calm: () => boolean, // reduced motion asked for: a part is on or off at once
    private readonly dark: () => number, // how dark it is, 0 by day … 1 at night (lightLevel's)
  ) {
    this.site.position.set(GUN_BENCH.x, groundY, GUN_BENCH.z);
    this.site.rotation.y = GUN_BENCH.yaw;
    scene.add(this.site);
    const bench = new THREE.Mesh(mergeGeo(benchParts()), paintMat);
    bench.userData[INK_FLAG] = true;
    this.site.add(bench);
    // muzzle (the workshop's -z) along the bench (its +x), its top up, its right side (+x) out of it, towards you
    this.gun.rotation.y = -Math.PI / 2;
    this.pivot.position.set(0, GUN_BENCH.topM + GUN_ABOVE_M, 0);
    this.gun.userData[INK_FLAG] = true;
    this.pivot.visible = false;
    this.pivot.add(this.gun);
    this.site.add(this.pivot);
    this.site.updateMatrixWorld(true);
    this.lamp.name = 'gun-bench-lamp';
    this.site.localToWorld(this.lamp.position.set(0, this.pivot.position.y + LAMP_UP_M, LAMP_FORWARD_M));
    for (const slot of ORDER) {
      const group = new THREE.Group();
      this.gun.add(group);
      this.drawn.set(slot, {
        group,
        part: null,
        on: false,
        shareFrom: 0,
        shareTo: 0,
        startS: 0,
        lengthS: 0,
        drawnShare: 0,
        out: new THREE.Vector3(),
      });
    }
  }

  /** Draws `vise`, the build in the bench's vise for `weapon`, at game time `nowS`; nothing while it's null. */
  draw(vise: ViseBuild | null, weapon: WeaponId | null, nowS: number) {
    this.pivot.visible = !!vise && !!weapon;
    if (!vise || !weapon) {
      this.shown = null;
      this.last = null;
      this.lamp.intensity = 0;
      // the next time the bench opens, the gun faces along it again
      if (this.turnRad || this.tiltRad) {
        this.turnRad = this.tiltRad = 0;
        this.turnGun();
      }
      return;
    }
    if (vise !== this.shown) this.rebuild(vise, weapon, nowS);
    this.lamp.intensity = LAMP_CD * (LAMP_DAY_SHARE + (1 - LAMP_DAY_SHARE) * this.dark());
    for (const slot of ORDER) {
      const d = this.drawn.get(slot) as Drawn, // ORDER, not the map's values(): no iterator made every frame
        t = d.lengthS > 0 ? Math.min(1, Math.max(0, (nowS - d.startS) / d.lengthS)) : 1,
        eased = d.shareTo > d.shareFrom ? easeOutBack(t) : easeIn(t),
        share = d.shareFrom + (d.shareTo - d.shareFrom) * eased;
      d.drawnShare = share;
      d.group.position.copy(d.out).multiplyScalar(1 - share);
    }
  }

  /**
   * Dragging across the screen turns the gun round, all the way, about its upright: `dx` pixels, right turns it clockwise
   * seen from above; `dy` tips it towards you or away, a little, so its top or underside shows.
   */
  spin(dx: number, dy: number) {
    this.turnRad = wrap(this.turnRad + dx * SPIN_RAD_PER_PX);
    this.tiltRad = THREE.MathUtils.clamp(this.tiltRad + dy * TILT_RAD_PER_PX, -TILT_MAX_RAD, TILT_MAX_RAD);
    this.turnGun();
  }

  /**
   * Each frame, with you `distM` from the vise: the lamp goes into the scene as you come near the bench and out once
   * you're well away, the same light each time, so opening and closing the bench adds and removes none.
   */
  near(distM: number) {
    const inScene = this.lamp.parent !== null;
    // adding or removing a light rebuilds the scene's materials once, as the headlights do at dusk: here as you walk
    // into the pavilion and out of it. compileAsync can't warm it up ahead: the cel shading swaps its own materials in
    // only as it draws
    if (!inScene && distM < LAMP_IN_M) this.scene.add(this.lamp);
    else if (inScene && distM > LAMP_OUT_M) this.scene.remove(this.lamp);
  }

  private turnGun() {
    this.gun.rotation.y = -Math.PI / 2 - this.turnRad;
    this.pivot.rotation.x = this.tiltRad;
  }

  /** Puts `camera` before the bench, near enough that the gun and its parts off it fill the view whatever its shape. */
  placeCamera(camera: THREE.PerspectiveCamera) {
    const halfV = THREE.MathUtils.degToRad(camera.fov) / 2,
      halfH = Math.atan(Math.tan(halfV) * camera.aspect),
      portrait = camera.aspect < 1,
      // upright, the screen's plates are under the gun, not beside it: fit the gun with its parts out, not the bench
      halfW = portrait ? VIEW_HALF_W_PORTRAIT_M : VIEW_HALF_W_M,
      d = Math.max(halfW / Math.tan(halfH), VIEW_HALF_H_M / Math.tan(halfV)) * VIEW_MARGIN,
      y = this.pivot.position.y; // the gun's middle, in the bench's frame
    // out from it, away from the pavilion's back wall, a little above, looking a little down: in the bench's frame, then
    // turned with it into the world
    const up = portrait ? 2 * VIEW_UP_SHARE_PORTRAIT * d * Math.tan(halfV) : 0;
    _look.set(portrait ? 0 : VIEW_ALONG_M, y - up, 0);
    camera.position.set(_look.x, _look.y + Math.sin(VIEW_PITCH_RAD) * d, Math.cos(VIEW_PITCH_RAD) * d);
    this.site.localToWorld(_look);
    this.site.localToWorld(camera.position);
    camera.lookAt(_look);
  }

  // a build's parts, made once for the last few builds seen here: going back and forth between two parts builds neither
  // again, and a build that falls out of the cache gives its geometry back
  private slotModels(weapon: WeaponId, build: GunBuild): Partial<Record<GunSlot, SlotModel>> {
    const key = `${weapon}:${buildKey(build)}`,
      seen = this.modelsByBuild.get(key);
    if (seen) {
      this.modelsByBuild.delete(key); // to the back: the latest
      this.modelsByBuild.set(key, seen);
      return seen;
    }
    const made = gunSlotModels(weapon, build);
    this.modelsByBuild.set(key, made);
    for (const [old, models] of this.modelsByBuild) {
      if (this.modelsByBuild.size <= MODELS_KEPT) break;
      this.modelsByBuild.delete(old);
      for (const m of Object.values(models)) {
        m.paint.dispose();
        m.glass?.dispose();
      }
    }
    return made;
  }

  // the build changed: every slot's part is made again from it, and each whose part came on, went off or changed slides
  private rebuild(vise: ViseBuild, weapon: WeaponId, nowS: number) {
    const whole = wholeBuild(vise);
    if (whole) this.last = whole;
    const fill = this.last ?? GUN_BUILDS[weapon] ?? null;
    if (!fill) return;
    // a part off the gun is drawn as the one that was on it last, so a gun taken apart lies about itself as it was
    const full: GunBuild = {
      ...vise,
      barrel: vise.barrel ?? fill.barrel,
      feed: vise.feed ?? fill.feed,
      power: vise.power ?? fill.power,
      sight: partIn(vise, GunSlot.SIGHT) ? vise.sight : fill.sight,
      under: partIn(vise, GunSlot.UNDER) ? vise.under : fill.under,
      charm: partIn(vise, GunSlot.CHARM) ? vise.charm : fill.charm,
      muzzle: partIn(vise, GunSlot.MUZZLE) ? vise.muzzle : fill.muzzle,
    };
    const models = this.slotModels(weapon, full),
      bodyModel = models[GunSlot.BODY],
      bodyAt = bodyModel ? middleOf(bodyModel) : new THREE.Vector3(),
      calm = this.calm();
    let stepping = 0;
    for (const slot of ORDER) {
      const d = this.drawn.get(slot) as Drawn,
        model = models[slot],
        part = slot === GunSlot.BODY ? vise.body : partIn(vise, slot),
        on = part !== null;
      d.group.clear(); // the geometry stays with the cache (slotModels), which disposes it
      if (model) {
        d.group.add(new THREE.Mesh(model.paint, paintMat));
        if (model.glass) d.group.add(new THREE.Mesh(model.glass, glassMat));
        // out from the body's middle, the way the part sits from it; the body itself doesn't move
        const dir = middleOf(model).sub(bodyAt);
        d.out
          .copy(slot === GunSlot.BODY || dir.lengthSq() < 1e-8 ? dir.set(0, 0, 0) : dir.normalize())
          .multiplyScalar(slot === GunSlot.BODY ? 0 : EXPLODE_M);
      }
      const changed = on && d.on && d.part !== part,
        goesOn = on && (!d.on || changed),
        goesOff = !on && d.on;
      if (!this.shown) {
        // the bench has just opened: the gun is there as it came, nothing slides
        d.shareFrom = d.shareTo = d.drawnShare = on ? 1 : 0;
        d.lengthS = 0;
      } else if (goesOn || goesOff) {
        // from where it was last drawn, so one turned back mid-slide doesn't jump; a new part comes from off the gun
        d.shareFrom = changed ? 0 : d.drawnShare;
        d.shareTo = on ? 1 : 0;
        d.startS = nowS + (goesOn ? stepping++ * STEP_S : 0);
        d.lengthS = calm ? 0 : goesOn ? IN_S : OUT_S;
      }
      d.on = on;
      d.part = part;
    }
    this.shown = vise;
  }
}

const _box = new THREE.Box3(),
  _look = new THREE.Vector3();
/** the middle of a slot's part, in the workshop's frame */
function middleOf(model: SlotModel): THREE.Vector3 {
  model.paint.computeBoundingBox();
  return (model.paint.boundingBox ?? _box.makeEmpty()).getCenter(new THREE.Vector3());
}

// the workbench about the middle of its front at ground level: a top on two legs, and an iron vise in the middle whose
// jaws close round the gun's grip
function benchParts() {
  const { widthM: w, depthM: d, topM: h } = GUN_BENCH,
    legH = h - 0.05;
  return [
    [box(w, 0.05, d, 0, h - 0.025, 0), WOOD],
    [box(0.07, legH, d - 0.06, -w / 2 + 0.1, legH / 2, 0), WOOD],
    [box(0.07, legH, d - 0.06, w / 2 - 0.1, legH / 2, 0), WOOD],
    [box(w - 0.3, 0.06, 0.05, 0, 0.2, -d / 2 + 0.06), WOOD], // a stretcher between the legs, at the back
    // the vise: its base, and two jaws either side of where the grip stands
    [box(0.16, 0.05, 0.14, 0, h + 0.025, 0), IRON],
    [box(0.12, 0.08, 0.025, 0, h + 0.09, 0.035), IRON],
    [box(0.12, 0.08, 0.025, 0, h + 0.09, -0.035), IRON],
    [box(0.012, 0.012, 0.2, 0.07, h + 0.07, 0.08), STEEL_LIGHT], // its handle
  ] as [THREE.BufferGeometry, string][];
}
