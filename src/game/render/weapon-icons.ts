// The weapons' pictures in the HUD (the weapon plate and the wheel): each gun drawn from its side in its own paint,
// cel-shaded and inked as the game draws it, cut out with a cream sticker edge and laid on its maker's tile
// (sim/weapon-tile.ts). Drawn once per gun and build, a gun at a time in an idle moment, on a renderer of its own that
// is never in the page: a classic WebGL one, as the game's WebGPU renderer draws no ink for an orthographic camera. Its
// context is given up a few seconds after the last picture. Each picture is handed to the HUD as a blob URL; without
// WebGL, or once its context is lost twice, there are none, and the HUD keeps its icons. Browser only.
import * as THREE from 'three';
import type { GunBuild } from '#game/sim/gun-builds';
import type { WeaponId } from '#game/sim/weapon-id';
import {
  tileOf,
  WEAPON_OUTLINE_COLOUR,
  WEAPON_OUTLINE_PX,
  WEAPON_STRIPE_PX,
  WEAPON_TILE_PX,
} from '#game/sim/weapon-tile';
import { isDefault, modelKey } from './gun-models';
import { INK_FLAG } from './ink-flag';
import { type LyingGun, lyingGun, lyingHeld } from './lying-gun';
import { gameLights, SUN_DIR, setUpRenderer } from './stage';
import { INK_PULL, ToonStyle } from './toon-style';

/** The most pixels a picture is drawn across, whatever the screen's pixel ratio. */
export const ICON_MAX_PX = 128;
/** The gun's outline fills at most this share of the tile's side, along it or across it. */
const FILL_SIDE = 0.9;
/** and its diagonal at most this share of the tile's diagonal, so a long gun lying corner to corner has room at its ends */
const FILL_DIAGONAL = 0.85;
const PITCH_RAD = THREE.MathUtils.degToRad(15); // the camera looks down on the gun a little, so its top shows
const ROLL_RAD = THREE.MathUtils.degToRad(20); // and the muzzle tilts up, as a gun on a sticker is drawn
// how far the camera stands from the gun while its outline is measured (m). Orthographic, so the distance changes only
// the ink: its lines are pulled this share of the distance towards the camera (INK_PULL), which has to beat about half
// a pixel, so the camera then stands back as far as makes the pull a pixel, at least this far
const CAMERA_M = 3;
const INK_PULL_PX = 1; // the pull, in the picture's pixels
const MAX_BACK_M = 40; // and no further back than this, well inside the ink's reach (INK_NEAR_M, 60 m)
const DEPTH_ROOM_M = 0.1; // room before and behind the gun's nearest and farthest point
const OUTLINE_STEPS = 16; // the gun's cut-out, drawn this many times round a circle, makes the sticker edge
const FREE_AFTER_MS = 4000; // the renderer is given up this long after the last picture
const IMAGE_TYPE = 'image/png';
const LOSSES_ALLOWED = 1; // contexts lost before the pictures are given up for the visit: a phone takes one back now and then

// the one answer while there are no pictures: the same promise each time, so a caller that waits on each new one
// (pickadoll.ts, lookOf) sees it has waited already and doesn't ask again without end
const NO_PICTURE: Promise<string | null> = Promise.resolve(null);

const _v = new THREE.Vector3();
const _m = new THREE.Matrix4();

/**
 * The side of the square (m) a gun whose outline is `widthM` by `heightM` on screen fits in, with room round it: its
 * width and its height at most FILL_SIDE of the side, and its diagonal at most FILL_DIAGONAL of the square's.
 */
export function iconSideM(widthM: number, heightM: number): number {
  return Math.max(Math.hypot(widthM, heightM) / (FILL_DIAGONAL * Math.SQRT2), widthM / FILL_SIDE, heightM / FILL_SIDE);
}

/** How many pixels a picture is drawn across for a screen of `ratio` device pixels per CSS pixel. */
export function iconPx(ratio: number): number {
  return Math.min(ICON_MAX_PX, Math.round(WEAPON_TILE_PX * (ratio || 1)));
}

/** What a picture is of: the item and its build, as its model is keyed (gun-models.ts), without its size. */
export const iconModelKey = (item: string, build: GunBuild | undefined) =>
  build ? modelKey(item as WeaponId, build) : item;

/** A picture's key: its model's (iconModelKey) and its size in pixels. */
export const iconKey = (item: string, build: GunBuild | undefined, px: number) => `${iconModelKey(item, build)}@${px}`;

interface CachedIcon {
  readonly item: string;
  readonly modelKey: string;
  readonly isOwnBuild: boolean;
  readonly picture: Promise<string | null>;
  url: string | null; // once drawn
  isSettled: boolean;
}

/**
 * The pictures by key. A gun's default build keeps its pictures for the page's life; of a player's own builds only the
 * last of each gun keeps them, as a refit replaces the one before and its model goes too (gunModel): putting a picture
 * of a new own build drops the old build's, and hands their URLs to `revoke`.
 */
export class IconCache {
  private readonly byKey = new Map<string, CachedIcon>();
  constructor(private readonly revoke: (url: string) => void) {}

  get(key: string): Promise<string | null> | undefined {
    return this.byKey.get(key)?.picture;
  }

  /** Whether the picture under `key` was drawn and came out as none: an item with no model, or a drawing that failed. */
  isNone(key: string): boolean {
    const icon = this.byKey.get(key);
    return !!icon && icon.isSettled && icon.url === null;
  }

  /** The URL of the picture under `key` once it is drawn, else null. */
  now(key: string): string | null {
    return this.byKey.get(key)?.url ?? null;
  }

  put(key: string, item: string, modelKey: string, isOwnBuild: boolean, picture: Promise<string | null>) {
    if (isOwnBuild)
      for (const [k, icon] of this.byKey)
        if (icon.item === item && icon.isOwnBuild && icon.modelKey !== modelKey) this.drop(k);
    this.byKey.set(key, { item, modelKey, isOwnBuild, picture, url: null, isSettled: false });
  }

  /**
   * The `picture` under `key` is drawn: false when it was dropped meanwhile, or a newer ask under the same key holds it
   * now, and its URL is for the caller to revoke.
   */
  settle(key: string, picture: Promise<string | null>, url: string | null): boolean {
    const icon = this.byKey.get(key);
    if (icon?.picture !== picture) return false;
    icon.url = url;
    icon.isSettled = true;
    return true;
  }

  /** Forgets the picture under `key` before it is drawn, so the next ask draws it again. */
  forget(key: string) {
    this.drop(key);
  }

  private drop(key: string) {
    const url = this.byKey.get(key)?.url;
    this.byKey.delete(key);
    if (url) this.revoke(url);
  }
}

/** A picture waiting to be drawn. */
interface IconJob {
  readonly key: string;
  readonly item: string;
  readonly build: GunBuild | undefined;
  readonly px: number;
  readonly resolve: (url: string | null) => void;
  readonly picture: Promise<string | null>; // what the cache holds for it while it is still wanted
}

/** What the pictures are drawn with, made for a batch and given up after it. */
interface IconKit {
  readonly renderer: THREE.WebGLRenderer;
  readonly toon: ToonStyle;
  readonly scene: THREE.Scene;
  readonly camera: THREE.OrthographicCamera;
  readonly holder: THREE.Group;
  readonly eye: THREE.Vector3; // the camera's way from the gun, a unit long
  readonly lose: () => void;
}

/** The HUD's weapon pictures: ask for one, and it is drawn in an idle moment. */
export class WeaponIcons {
  private readonly cache = new IconCache(url => URL.revokeObjectURL(url));
  private readonly queue: IconJob[] = [];
  private kit: IconKit | null = null;
  private isBroken = false; // no WebGL, or its context was lost too often: no pictures from now on
  private losses = 0;
  private isWaiting = false; // an idle callback is asked for
  private freeTimer: ReturnType<typeof setTimeout> | undefined;

  private readonly warned = new Set<string>(); // the items a missing picture was warned of, once each

  /**
   * `later` calls back in an idle moment (requestIdleCallback, or a timer where there is none); with `warns` (dev mode),
   * each item that gets no picture is warned of in the browser's console, once.
   */
  constructor(
    private readonly later: (next: () => void) => void,
    private readonly warns = false,
  ) {}

  /** Whether `item` as `build` has no picture to come: none to draw, the drawing failed, or there is no WebGL. */
  missing(item: string, build: GunBuild | undefined): boolean {
    return this.isBroken || this.cache.isNone(iconKey(item, build, iconPx(devicePixelRatio)));
  }

  /** The picture of `item` as `build` at this screen's size, once drawn; null until then, and for one there is none of. */
  now(item: string, build: GunBuild | undefined): string | null {
    return this.cache.now(iconKey(item, build, iconPx(devicePixelRatio)));
  }

  /** The picture of `item` as `build`, drawn in an idle moment if it isn't yet: null for one with no model, or without WebGL. */
  want(item: string, build: GunBuild | undefined): Promise<string | null> {
    const px = iconPx(devicePixelRatio),
      key = iconKey(item, build, px),
      cached = this.cache.get(key);
    if (cached) return cached;
    if (this.isBroken) {
      this.warn(item, 'no WebGL');
      return NO_PICTURE;
    }
    let resolve: (url: string | null) => void = () => {};
    const picture = new Promise<string | null>(r => {
      resolve = r;
    });
    this.queue.push({ key, item, build, px, resolve, picture });
    // a build of its own: one that isn't a weapon's default (fit), whose pictures go with its next refit
    this.cache.put(key, item, iconModelKey(item, build), !!build && !isDefault(item as WeaponId, build), picture);
    this.schedule();
    return picture;
  }

  private warn(item: string, why: string) {
    if (!this.warns || this.warned.has(item)) return;
    this.warned.add(item);
    console.warn(`Weapon pictures: none for ${item} (${why}); its tile shows a placeholder`);
  }

  private schedule() {
    if (this.isWaiting || !this.queue.length) return;
    clearTimeout(this.freeTimer);
    this.isWaiting = true;
    this.later(() => {
      this.isWaiting = false;
      this.drawNext();
      if (this.queue.length) this.schedule();
      else this.freeTimer = setTimeout(() => this.free(), FREE_AFTER_MS);
    });
  }

  private drawNext() {
    const job = this.queue.shift();
    if (!job) return;
    // a refit dropped it while it waited: drawing it would fit the old build again (gunModel), under the held gun. A
    // refit back puts a new ask under the same key, which draws it, so this one is skipped too, and leaves the cache
    // alone: the entry under its key, if any, is that newer ask's, still waiting
    if (this.cache.get(job.key) !== job.picture) {
      job.resolve(null);
      return;
    }
    const canvas = this.isBroken ? null : this.draw(job);
    if (!canvas) {
      this.finish(job, null);
      return;
    }
    canvas.toBlob(blob => this.finish(job, blob ? URL.createObjectURL(blob) : null), IMAGE_TYPE);
  }

  private finish(job: IconJob, url: string | null) {
    if (this.cache.settle(job.key, job.picture, url)) {
      if (url === null) this.warn(job.item, 'no model, or drawing it failed');
      job.resolve(url);
    } else {
      if (url) URL.revokeObjectURL(url); // a refit dropped it while it was drawn
      job.resolve(null);
    }
  }

  // the picture on a canvas of its own, or null for an item with no model or when WebGL fails
  private draw(job: IconJob): HTMLCanvasElement | null {
    const gun = lyingGun(job.item, job.build) ?? lyingHeld(job.item);
    if (!gun) return null;
    const kit = this.kit ?? this.makeKit();
    if (!kit) return null;
    try {
      return this.drawWith(kit, gun, job);
    } catch (err) {
      console.warn('Weapon pictures: drawing failed', err);
      // lost while it drew: not kept as none, so the next context draws it. Any other failure stays none, or it would
      // be tried again in every idle moment
      if (kit.renderer.getContext().isContextLost()) this.cache.forget(job.key);
      return null;
    } finally {
      kit.holder.remove(gun.model);
    }
  }

  private drawWith(kit: IconKit, gun: LyingGun, { item, build, px }: IconJob): HTMLCanvasElement {
    const { renderer, toon, scene, camera, holder } = kit;
    holder.add(gun.model);
    holder.updateMatrixWorld(true);
    // measured from CAMERA_M, wherever the last gun's picture left the camera standing
    camera.position.copy(kit.eye).multiplyScalar(CAMERA_M);
    camera.updateMatrixWorld();
    // the gun's outline as the camera sees it, from every point of its paint and glass, so the tile fits the gun itself
    // rather than its bounding sphere, which leaves a long gun small
    const box = new THREE.Box3();
    gun.model.traverse(o => {
      if (!(o instanceof THREE.Mesh)) return;
      const position = o.geometry.getAttribute('position');
      _m.multiplyMatrices(camera.matrixWorldInverse, o.matrixWorld);
      for (let i = 0; i < position.count; i++) box.expandByPoint(_v.fromBufferAttribute(position, i).applyMatrix4(_m));
    });
    const outlinePx = (WEAPON_OUTLINE_PX * px) / WEAPON_TILE_PX,
      sideM = iconSideM(box.max.x - box.min.x, box.max.y - box.min.y),
      half = ((sideM / 2) * px) / (px - 2 * outlinePx), // the sticker edge's room on each side
      cx = (box.min.x + box.max.x) / 2,
      cy = (box.min.y + box.max.y) / 2,
      // stood back along its view so the ink's pull is a pixel: what it sees across stays the same, and every point is
      // that much further off
      backM = THREE.MathUtils.clamp((INK_PULL_PX * 2 * half) / px / INK_PULL - CAMERA_M, 0, MAX_BACK_M);
    camera.position.copy(kit.eye).multiplyScalar(CAMERA_M + backM);
    camera.updateMatrixWorld();
    Object.assign(camera, {
      left: cx - half,
      right: cx + half,
      top: cy + half,
      bottom: cy - half,
      near: backM - box.max.z - DEPTH_ROOM_M,
      far: backM - box.min.z + DEPTH_ROOM_M,
    });
    camera.updateProjectionMatrix();
    const size = renderer.getSize(new THREE.Vector2());
    if (size.x !== px) renderer.setSize(px, px, false);
    toon.render(scene, camera);
    // copied in the same task as it is drawn, before the browser clears the drawing buffer
    const gl = renderer.domElement,
      cut = canvas2d(px),
      out = canvas2d(px);
    const c = cut.getContext('2d'),
      o = out.getContext('2d');
    if (!c || !o) throw new Error('no 2D canvas');
    // the sticker edge: the gun's cut-out drawn round a circle, then filled cream
    for (let i = 0; i < OUTLINE_STEPS; i++) {
      const a = (i / OUTLINE_STEPS) * 2 * Math.PI;
      c.drawImage(gl, Math.cos(a) * outlinePx, Math.sin(a) * outlinePx);
    }
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = WEAPON_OUTLINE_COLOUR;
    c.fillRect(0, 0, px, px);
    // the tile, the edge, then the gun on top
    const tile = tileOf(item, build),
      fade = o.createLinearGradient(0, 0, 0, px);
    fade.addColorStop(0, tile.top);
    fade.addColorStop(1, tile.bottom);
    o.fillStyle = fade;
    o.fillRect(0, 0, px, px);
    if (tile.stripe) {
      const stripePx = (WEAPON_STRIPE_PX * px) / WEAPON_TILE_PX;
      o.fillStyle = tile.stripe;
      o.fillRect(0, px - stripePx, px, stripePx);
    }
    o.drawImage(cut, 0, 0);
    o.drawImage(gl, 0, 0);
    // lost while it drew (the event comes in a later task): the picture has no gun, so none is kept
    if (renderer.getContext().isContextLost()) throw new Error('context lost');
    return out;
  }

  private makeKit(): IconKit | null {
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: document.createElement('canvas'), antialias: true, alpha: true });
    } catch {
      this.isBroken = true; // no WebGL: the HUD keeps its icons
      return null;
    }
    setUpRenderer(renderer, 1);
    renderer.shadowMap.enabled = false; // nothing for a shadow to fall on
    renderer.setClearColor(0x000000, 0);
    const scene = new THREE.Scene(),
      camera = new THREE.OrthographicCamera(),
      toon = new ToonStyle(renderer), // its ink as lines on each mesh, as the preview draws it (gun-preview.ts)
      { hemi, sun } = gameLights(1),
      holder = new THREE.Group();
    sun.castShadow = false;
    sun.position.copy(SUN_DIR); // up and to the left, in front of the gun, as the setup screen lights it
    holder.userData[INK_FLAG] = true;
    scene.add(hemi, sun, sun.target, holder);
    // from the side the setup screen shows (barrel right), looking down a little, then rolled so the muzzle tilts up
    const eye = new THREE.Vector3(0, Math.sin(PITCH_RAD), Math.cos(PITCH_RAD));
    camera.position.copy(eye).multiplyScalar(CAMERA_M);
    camera.lookAt(0, 0, 0);
    camera.rotateZ(-ROLL_RAD);
    camera.updateMatrixWorld();
    const lose = () => this.lose();
    renderer.domElement.addEventListener('webglcontextlost', lose);
    this.kit = { renderer, toon, scene, camera, holder, eye, lose };
    return this.kit;
  }

  // the context went (the browser took it back): the next picture makes a new one, those waiting now get none, and
  // after another loss there are none for the visit
  private lose() {
    if (++this.losses > LOSSES_ALLOWED) this.isBroken = true;
    this.free();
    for (const job of this.queue.splice(0)) {
      this.cache.forget(job.key); // asked for again, it is drawn on the next context
      job.resolve(null);
    }
  }

  // gives up the renderer and its WebGL context, as the preview stage does: browsers allow only a few
  private free() {
    const kit = this.kit;
    if (!kit) return;
    this.kit = null;
    kit.renderer.domElement.removeEventListener('webglcontextlost', kit.lose);
    kit.toon.dispose(); // first: its listeners on the shared gun materials and geometry would keep it alive
    kit.renderer.dispose();
    if (!kit.renderer.getContext().isContextLost()) kit.renderer.forceContextLoss(); // a lost one can't be lost again
  }
}

const canvas2d = (px: number) => Object.assign(document.createElement('canvas'), { width: px, height: px });
