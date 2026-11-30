// The build mode (#779): `build` opens it. The player stands still and the mouse is free, so you pick a house with the
// crosshair (F) or by clicking, drag it, nudge it with the arrow keys or WASD, and paint it in the panel. Save writes the
// pending changes to src/world/edits.ts through the dev server. Dev mode only; a page module, so it uses the DOM.
import * as THREE from 'three';
import type { WorldData } from '../world/data';
import { type BuildingEdit, mergePendingEdit } from '../world/edits';
import { buildingOnRay, type NearestBuilding } from './builder';

export interface BuildModeDeps {
  base: WorldData; // the unedited data: keys come from it
  scene: THREE.Scene;
  camera: THREE.Camera;
  canvas: HTMLCanvasElement;
  panel: HTMLElement;
  /** the ground height under the player, to start the ray hit from */
  groundHere(): number;
  groundAt(x: number, z: number): number;
  save(edits: BuildingEdit[]): void;
  /** leaves the mouse lock, so the cursor is free in build mode */
  freeMouse(): void;
  /** the dev console takes the typed keys, so it closes when build mode opens */
  closeConsole(): void;
}

const STEP_M = 0.5; // one nudge, and the drag snaps to it
const BIG_STEP_M = 2; // with Shift
const DEFAULT_COLOUR = '#c8a060';

const snap = (v: number) => Math.round(v / STEP_M) * STEP_M;
const keyPoint = (key: string): [number, number] => key.split(',').map(Number) as [number, number];

export class BuildMode {
  active = false;
  /** the saved-to-be changes, merged per building */
  pending: BuildingEdit[] = [];
  private selected: NearestBuilding | null = null;
  private drag: { cx: number; cz: number; startX: number; startY: number; anchor: { x: number; y: number } } | null =
    null;
  private dragOffset = { dx: 0, dz: 0 };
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
  };

  constructor(private readonly d: BuildModeDeps) {
    const q = <T extends HTMLElement>(sel: string) => d.panel.querySelector(sel) as T;
    this.ui = {
      title: q('#bp-title'),
      colour: q('#bp-colour'),
      save: q('#bp-save'),
      discard: q('#bp-discard'),
      done: q('#bp-done'),
    };
    this.ui.colour.addEventListener('input', () => this.paint(this.ui.colour.value));
    this.ui.save.addEventListener('click', () => this.save());
    this.ui.discard.addEventListener('click', () => this.discard());
    this.ui.done.addEventListener('click', () => this.toggle(false));
    window.addEventListener('keydown', e => this.key(e));
    d.canvas.addEventListener('pointerdown', e => this.pointerDown(e));
    d.canvas.addEventListener('pointermove', e => this.pointerMove(e));
    d.canvas.addEventListener('pointerup', () => this.pointerUp());
    d.canvas.addEventListener('pointercancel', () => this.pointerUp());
  }

  /** `build` opens or closes it; `build on` / `build off` say which. Returns the line for the console. */
  toggle(on = !this.active): string {
    this.active = on;
    this.d.panel.hidden = !on;
    if (on) {
      this.d.freeMouse();
      this.d.closeConsole();
      this.refresh();
      return 'Build mode on. F picks the house under the crosshair, or click one. Arrows or WASD nudge it, drag moves it.';
    }
    this.select(null);
    return 'Build mode off. Unsaved changes stay until you save or discard them.';
  }

  /** The buildings, as the panel and the outline show them: the pending offset and paint folded in. */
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
      const p = sel.building.p;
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
    this.ui.save.disabled = unsaved === 0;
    this.ui.discard.disabled = unsaved === 0;
  }

  /** Where a ray meets the ground under it, iterated so a hill under the house doesn't shift the pick. */
  private groundHit(camRay: THREE.Ray): { x: number; z: number } | null {
    let y = this.d.groundHere();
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
    if (!this.active || e.button !== 0) return;
    this.aim(e.clientX, e.clientY);
    const hit = this.pickAimed();
    if (!hit) return;
    this.select(hit);
    // The drag is anchored at the house's ground centre, not the pointer: a pointer on a wall points above the ground,
    // so its ray would never meet the ground. The house moves by where the pointer moved on screen, from that centre.
    const [cx, cz] = keyPoint(hit.key);
    const cy = this.d.groundAt(cx, cz);
    this.drag = { cx, cz, startX: e.clientX, startY: e.clientY, anchor: this.clientOf(cx, cy, cz) };
  }

  private pointerMove(e: PointerEvent) {
    if (!this.active || !this.drag || !this.selected) return;
    const { cx, cz, startX, startY, anchor } = this.drag;
    this.aim(anchor.x + e.clientX - startX, anchor.y + e.clientY - startY);
    const ground = this.groundHit(this.ray.ray);
    if (!ground) return;
    this.dragOffset = { dx: snap(ground.x - cx), dz: snap(ground.z - cz) };
    this.refresh();
  }

  private pointerUp() {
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

  private discard() {
    this.pending = [];
    this.refresh();
  }
}
