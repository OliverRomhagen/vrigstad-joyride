// The build mode (#779): `build` opens it. The world stops (no traffic, police or player), the camera becomes an editor
// camera you zoom and pan, and the mouse is free. Pick a house with a click or F (the crosshair), drag it, nudge it with
// the arrow keys or WASD (Shift for 2 m), and paint it in the panel. Save writes the pending changes to
// src/world/edits.ts through the dev server. Dev mode only; a page module, so it uses the DOM.
import * as THREE from 'three';
import type { WorldData } from '../world/data';
import { type BuildingEdit, footprintRect, mergePendingEdit, rotateFootprint } from '../world/edits';
import { buildingOnRay, type NearestBuilding } from './builder';

export interface BuildModeDeps {
  base: WorldData; // the unedited data: keys come from it
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  canvas: HTMLCanvasElement;
  panel: HTMLElement;
  /** where the editor camera starts: the player, or the car they drive */
  focus(): { x: number; y: number; z: number };
  groundAt(x: number, z: number): number;
  /** the world stops while building: traffic, police and the player stand still; the camera is ours */
  setPaused(on: boolean): void;
  save(edits: BuildingEdit[]): void;
  /** opens a draft PR with the saved edits, as the developer's own GitHub account; resolves with a line to show */
  publish(): Promise<string>;
  /** leaves the mouse lock, so the cursor is free in build mode */
  freeMouse(): void;
  /** the dev console takes the typed keys, so it closes when build mode opens */
  closeConsole(): void;
}

const STEP_M = 0.5; // one nudge, and the drag snaps to it
const BIG_STEP_M = 2; // with Shift
const DEFAULT_COLOUR = '#c8a060';
// the houses the panel adds: footprint in metres and wall height. Shapes only; the walls, roof and windows are drawn by the game.
const KINDS: Record<string, { w: number; d: number; h: number }> = {
  house: { w: 8, d: 10, h: 6 },
  barn: { w: 12, d: 20, h: 7 },
  shop: { w: 6, d: 8, h: 5 },
};
const DIST_MIN_M = 8; // the editor camera's distance from its target
const DIST_MAX_M = 400;
const DIST_START_M = 60;
const PITCH_START = 1; // radians below the horizon at the start: a view down on the village
const PITCH_MIN = 0.2;
const PITCH_MAX = 1.5;
const ZOOM_PER_PX = 0.0015; // wheel pixels to a distance factor
const PAN_PER_PX = 0.0015; // a drag pixel is this fraction of the distance
const ORBIT_PER_PX = 0.005; // radians per drag pixel

interface EditorView {
  tx: number;
  ty: number;
  tz: number; // the point the camera looks at
  yaw: number; // around the vertical axis
  pitch: number;
  dist: number;
}

const snap = (v: number) => Math.round(v / STEP_M) * STEP_M;
const keyPoint = (key: string): [number, number] => key.split(',').map(Number) as [number, number];

export class BuildMode {
  active = false;
  /** the saved-to-be changes, merged per building */
  pending: BuildingEdit[] = [];
  private selected: NearestBuilding | null = null;
  private drag: { cx: number; cz: number; startX: number; startY: number; anchor: { x: number; y: number } } | null =
    null;
  private look: { mode: 'pan' | 'orbit'; x: number; y: number } | null = null;
  private dragOffset = { dx: 0, dz: 0 };
  private view: EditorView = { tx: 0, ty: 0, tz: 0, yaw: 0, pitch: PITCH_START, dist: DIST_START_M };
  private ghost: THREE.LineLoop | null = null;
  private readonly ghostMat = new THREE.LineBasicMaterial({ color: 0xffd34d, depthTest: false, transparent: true });
  private readonly ray = new THREE.Raycaster();
  private readonly ndc = new THREE.Vector2();
  private readonly plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private readonly hit = new THREE.Vector3();
  private readonly ui: {
    title: HTMLElement;
    colour: HTMLInputElement;
    save: HTMLButtonElement;
    discard: HTMLButtonElement;
    done: HTMLButtonElement;
    kind: HTMLSelectElement;
    add: HTMLButtonElement;
    turn: HTMLButtonElement;
    publish: HTMLButtonElement;
  };
  private publishArmed = false; // the first click asks, the second opens the PR

  constructor(private readonly d: BuildModeDeps) {
    const q = <T extends HTMLElement>(sel: string) => d.panel.querySelector(sel) as T;
    this.ui = {
      title: q('#bp-title'),
      colour: q('#bp-colour'),
      save: q('#bp-save'),
      discard: q('#bp-discard'),
      done: q('#bp-done'),
      kind: q('#bp-kind'),
      add: q('#bp-add'),
      turn: q('#bp-turn'),
      publish: q('#bp-publish'),
    };
    this.ui.publish.addEventListener('click', () => this.publish());
    this.ui.colour.addEventListener('input', () => this.paint(this.ui.colour.value));
    this.ui.add.addEventListener('click', () => this.addHere());
    this.ui.turn.addEventListener('click', () => this.turn());
    this.ui.save.addEventListener('click', () => this.save());
    this.ui.discard.addEventListener('click', () => this.discard());
    this.ui.done.addEventListener('click', () => this.toggle(false));
    window.addEventListener('keydown', e => this.key(e));
    d.canvas.addEventListener('pointerdown', e => this.pointerDown(e));
    d.canvas.addEventListener('pointermove', e => this.pointerMove(e));
    d.canvas.addEventListener('pointerup', () => this.pointerUp());
    d.canvas.addEventListener('pointercancel', () => this.pointerUp());
    // the editor camera: the wheel zooms, the right button pans and the middle button turns
    d.canvas.addEventListener('wheel', e => this.wheel(e), { passive: false });
    d.canvas.addEventListener('contextmenu', e => {
      if (this.active) e.preventDefault();
    });
  }

  /** `build` opens or closes it; `build on` / `build off` say which. Returns the line for the console. */
  toggle(on = !this.active): string {
    this.active = on;
    this.d.panel.hidden = !on;
    if (on) {
      this.startView();
      this.d.setPaused(true);
      this.d.freeMouse();
      this.d.closeConsole();
      this.aimCamera();
      this.refresh();
      return 'Build mode on. Wheel zooms, right-drag pans, middle-drag turns. F picks the house under the crosshair, or click one. Drag moves it, arrows or WASD nudge it.';
    }
    this.d.setPaused(false);
    this.select(null);
    return 'Build mode off. Unsaved changes stay until you save or discard them.';
  }

  /** The editor view starts above the player, looking the way the camera already looked. */
  private startView() {
    const f = this.d.camera.getWorldDirection(new THREE.Vector3());
    const at = this.d.focus();
    this.view = { tx: at.x, ty: at.y, tz: at.z, yaw: Math.atan2(-f.x, -f.z), pitch: PITCH_START, dist: DIST_START_M };
  }

  /** Places the camera on its orbit around the target and points it there. */
  private aimCamera() {
    const v = this.view;
    const cp = Math.cos(v.pitch);
    const cam = this.d.camera;
    cam.position.set(
      v.tx + Math.sin(v.yaw) * cp * v.dist,
      v.ty + Math.sin(v.pitch) * v.dist,
      v.tz + Math.cos(v.yaw) * cp * v.dist,
    );
    cam.lookAt(v.tx, v.ty, v.tz);
    cam.updateMatrixWorld();
  }

  private pan(dx: number, dy: number) {
    const v = this.view;
    const k = v.dist * PAN_PER_PX;
    const rx = Math.cos(v.yaw); // the camera's right, on the ground
    const rz = -Math.sin(v.yaw);
    const fx = -Math.sin(v.yaw); // away from the camera, on the ground
    const fz = -Math.cos(v.yaw);
    v.tx += (-dx * rx + dy * fx) * k;
    v.tz += (-dx * rz + dy * fz) * k;
  }

  private orbit(dx: number, dy: number) {
    const v = this.view;
    v.yaw -= dx * ORBIT_PER_PX;
    v.pitch = Math.min(PITCH_MAX, Math.max(PITCH_MIN, v.pitch + dy * ORBIT_PER_PX));
  }

  private wheel(e: WheelEvent) {
    if (!this.active) return;
    e.preventDefault();
    const v = this.view;
    v.dist = Math.min(DIST_MAX_M, Math.max(DIST_MIN_M, v.dist * Math.exp(e.deltaY * ZOOM_PER_PX)));
    this.aimCamera();
  }

  /** The offset the house is drawn at: its pending moves, plus the drag under way. */
  private offsetFor(key: string): [number, number] {
    let dx = 0;
    let dz = 0;
    for (const e of this.pending) {
      if (e.op === 'translate' && `${e.at[0]},${e.at[1]}` === key) {
        dx += e.dx;
        dz += e.dz;
      }
    }
    return [dx + this.dragOffset.dx, dz + this.dragOffset.dz];
  }

  /** The quarter turns pending for a house, mod 4. */
  private turnsFor(key: string): number {
    let turns = 0;
    for (const e of this.pending) if (e.op === 'rotate' && `${e.at[0]},${e.at[1]}` === key) turns += e.turns;
    return turns % 4;
  }

  /** Puts a new house of the chosen kind at the crosshair, on the half-metre grid, and selects it to move or turn. */
  private addHere() {
    this.aim();
    const g = this.groundHit(this.ray.ray);
    if (!g) return;
    const kind = KINDS[this.ui.kind.value] ?? KINDS.house;
    const at: [number, number] = [snap(g.x), snap(g.z)];
    const edit: BuildingEdit = { op: 'add', at, ...kind, colour: undefined, note: 'builder add' };
    this.pending = mergePendingEdit(this.pending, edit);
    const key = `${at[0]},${at[1]}`;
    this.select({ index: -1, key, building: { p: footprintRect(at[0], at[1], kind.w, kind.d), h: kind.h, k: 0 } });
  }

  /** Turns the selected house a quarter round, as a pending edit. */
  private turn() {
    if (!this.selected) return;
    const at = keyPoint(this.selected.key);
    this.pending = mergePendingEdit(this.pending, { op: 'rotate', at, turns: 1, note: 'builder turn' });
    this.refresh();
  }

  private colourFor(key: string): string | undefined {
    const e = this.pending.find(p => p.op === 'recolour' && `${p.at[0]},${p.at[1]}` === key);
    return e && e.op === 'recolour' ? e.colour : undefined;
  }

  private select(hit: NearestBuilding | null) {
    this.selected = hit;
    this.dragOffset = { dx: 0, dz: 0 };
    this.refresh();
  }

  /** Draws the outline of the selected house at its current offset, and updates the panel. */
  private refresh() {
    if (this.ghost) {
      this.d.scene.remove(this.ghost);
      this.ghost.geometry.dispose();
      this.ghost = null;
    }
    const sel = this.selected;
    if (sel) {
      const [dx, dz] = this.offsetFor(sel.key);
      const p = rotateFootprint(sel.building.p, this.turnsFor(sel.key));
      const points: THREE.Vector3[] = [];
      for (let i = 0; i < p.length; i += 2) {
        const x = p[i] + dx;
        const z = p[i + 1] + dz;
        points.push(new THREE.Vector3(x, this.d.groundAt(x, z) + 0.3, z));
      }
      this.ghost = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points), this.ghostMat);
      this.ghost.renderOrder = 10;
      this.d.scene.add(this.ghost);
    }
    const unsaved = this.pending.length;
    this.ui.title.textContent = sel
      ? `House ${sel.key}${this.colourFor(sel.key) ? ' (painted)' : ''} · ${unsaved} unsaved change${unsaved === 1 ? '' : 's'}`
      : `No house picked · ${unsaved} unsaved change${unsaved === 1 ? '' : 's'}`;
    this.ui.colour.value = (sel && this.colourFor(sel.key)) || DEFAULT_COLOUR;
    this.ui.colour.disabled = !sel;
    this.ui.turn.disabled = !sel;
    this.ui.save.disabled = unsaved === 0;
    this.ui.discard.disabled = unsaved === 0;
  }

  /** Where a ray meets the ground under it, iterated so a hill under the house doesn't shift the pick. */
  private groundHit(camRay: THREE.Ray): { x: number; z: number } | null {
    let y = this.d.groundAt(this.view.tx, this.view.tz);
    for (let i = 0; i < 3; i++) {
      this.plane.set(new THREE.Vector3(0, 1, 0), -y);
      if (!camRay.intersectPlane(this.plane, this.hit)) return null;
      y = this.d.groundAt(this.hit.x, this.hit.z);
    }
    return { x: this.hit.x, z: this.hit.z };
  }

  /** Aims the ray through a screen point, or through the crosshair (the centre) when none is given. */
  private aim(clientX?: number, clientY?: number) {
    if (clientX === undefined || clientY === undefined) {
      this.ndc.set(0, 0);
    } else {
      const r = this.d.canvas.getBoundingClientRect();
      this.ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    }
    this.ray.setFromCamera(this.ndc, this.d.camera);
  }

  /** The house the aimed ray meets first; keys come from the unedited data. */
  private pickAimed(): NearestBuilding | null {
    const { origin, direction } = this.ray.ray;
    return buildingOnRay(this.d.base.b, origin, direction, this.d.groundAt);
  }

  /** Where a ground point sits on screen, in client pixels. */
  private clientOf(x: number, y: number, z: number): { x: number; y: number } {
    const v = new THREE.Vector3(x, y, z).project(this.d.camera);
    const r = this.d.canvas.getBoundingClientRect();
    return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
  }

  private pointerDown(e: PointerEvent) {
    if (!this.active) return;
    if (e.button === 2) {
      this.look = { mode: 'pan', x: e.clientX, y: e.clientY };
      return;
    }
    if (e.button === 1) {
      this.look = { mode: 'orbit', x: e.clientX, y: e.clientY };
      return;
    }
    if (e.button !== 0) return;
    this.aim(e.clientX, e.clientY);
    const hit = this.pickAimed();
    if (!hit) {
      // empty ground: a left-drag pans the view, as a right-drag does
      this.look = { mode: 'pan', x: e.clientX, y: e.clientY };
      return;
    }
    this.select(hit);
    // The drag is anchored at the house's ground centre, not the pointer: a pointer on a wall points above the ground,
    // so its ray would never meet the ground. The house moves by where the pointer moved on screen, from that centre.
    const [cx, cz] = keyPoint(hit.key);
    const cy = this.d.groundAt(cx, cz);
    this.drag = { cx, cz, startX: e.clientX, startY: e.clientY, anchor: this.clientOf(cx, cy, cz) };
  }

  private pointerMove(e: PointerEvent) {
    if (!this.active) return;
    if (this.look) {
      const dx = e.clientX - this.look.x;
      const dy = e.clientY - this.look.y;
      this.look.x = e.clientX;
      this.look.y = e.clientY;
      if (this.look.mode === 'pan') this.pan(dx, dy);
      else this.orbit(dx, dy);
      this.aimCamera();
      return;
    }
    if (!this.drag || !this.selected) return;
    const { cx, cz, startX, startY, anchor } = this.drag;
    this.aim(anchor.x + e.clientX - startX, anchor.y + e.clientY - startY);
    const ground = this.groundHit(this.ray.ray);
    if (!ground) return;
    this.dragOffset = { dx: snap(ground.x - cx), dz: snap(ground.z - cz) };
    this.refresh();
  }

  private pointerUp() {
    this.look = null;
    if (!this.drag || !this.selected) return;
    this.drag = null;
    const { dx, dz } = this.dragOffset;
    if (dx || dz) {
      const at = keyPoint(this.selected.key);
      this.pending = mergePendingEdit(this.pending, { op: 'translate', at, dx, dz, note: 'builder drag' });
    }
    this.dragOffset = { dx: 0, dz: 0 };
    this.refresh();
  }

  private nudge(dx: number, dz: number) {
    if (!this.selected) return;
    const at = keyPoint(this.selected.key);
    this.pending = mergePendingEdit(this.pending, { op: 'translate', at, dx, dz, note: 'builder nudge' });
    this.refresh();
  }

  private paint(colour: string) {
    if (!this.selected) return;
    const at = keyPoint(this.selected.key);
    this.pending = mergePendingEdit(this.pending, { op: 'recolour', at, colour, note: 'builder paint' });
    this.refresh();
  }

  private key(e: KeyboardEvent) {
    if (!this.active || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target instanceof HTMLInputElement && e.target.type !== 'color') return; // the console keeps its own keys
    const step = e.shiftKey ? BIG_STEP_M : STEP_M;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      KeyA: [-step, 0],
      ArrowRight: [step, 0],
      KeyD: [step, 0],
      ArrowUp: [0, -step],
      KeyW: [0, -step],
      ArrowDown: [0, step],
      KeyS: [0, step],
    };
    const move = moves[e.code];
    if (move) {
      e.preventDefault();
      this.nudge(move[0], move[1]);
    } else if (e.code === 'KeyR') {
      e.preventDefault();
      this.turn();
    } else if (e.code === 'KeyF') {
      e.preventDefault();
      this.aim();
      this.select(this.pickAimed());
    }
  }

  private save() {
    if (!this.pending.length) return;
    this.d.save(this.pending);
    this.pending = [];
    this.refresh();
  }

  /** Two clicks: the first asks, the second opens a draft PR with the saved edits (not the unsaved ones). */
  private async publish() {
    if (!this.publishArmed) {
      this.publishArmed = true;
      this.ui.publish.textContent = 'Click again to open the PR';
      return;
    }
    this.publishArmed = false;
    this.ui.publish.disabled = true;
    this.ui.publish.textContent = 'Opening the PR…';
    try {
      this.ui.title.textContent = await this.d.publish();
    } catch (err) {
      this.ui.title.textContent = `Publish failed: ${err instanceof Error ? err.message : String(err)}`;
    } finally {
      this.ui.publish.disabled = false;
      this.ui.publish.textContent = 'Publish PR';
    }
  }

  private discard() {
    this.pending = [];
    this.refresh();
  }
}
