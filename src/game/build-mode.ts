// The build mode (#779): `build` opens it. The world stops (no traffic, police or player), the camera becomes an editor
// camera you zoom and pan, and the mouse is free. Pick a house or a bench, lamp or bin with a click or F (the crosshair),
// drag it, nudge it with the arrow keys or WASD (Shift for 2 m), turn it with R (a quarter round) or , and . (45°), or
// with Ctrl or ⌘ held while dragging a house (a free turn). Drags snap to half a metre; Alt or Option drags place freely.
// Paint a house in the panel, or add one from the catalogue. The panel lists the unsaved changes. Save writes them to
// src/world/edits.ts and src/world/furniture/overrides.ts through the dev server; Copy and Download give the same lines to
// paste. Dev mode only; a page module, so it uses the DOM.
import * as THREE from 'three';
import type { Building } from '#world/data';
import {
  type AppliedBuildingEdits,
  type BuildingEdit,
  BuildingEditOp,
  buildingKey,
  centroid,
  editKey,
  footprintRect,
  mergePendingEdit,
  parseEditKey,
  wrapDegrees,
} from '#world/edits';
import type { FurnitureKind } from '#world/furniture/definitions';
import {
  CATALOGUE_KINDS,
  type CatalogueKind,
  FurnitureOp,
  type FurnitureOverride,
  isCatalogueKind,
  OVERRIDE_PREFIX,
} from '#world/furniture/overrides';
import type { FurniturePlacement } from '#world/furniture/placer';
import { buildingOnRay, type NearestBuilding } from './builder';
import { describeBuildingEdit, describeFurnitureEdit, editsSource } from './builder-changes';
import { PlacementGhost } from './render/placement-ghost';
import { SelectionGlow } from './render/selection-glow';

export interface BuildModeDeps {
  /**
   * the houses as the game draws them, with their keys by index: the saved edits and the unsaved ones applied, so what's
   * picked and outlined is what's seen
   */
  pickable(): Pick<AppliedBuildingEdits, 'buildings' | 'keys'>;
  /** redraws the houses and moves their collision to these unsaved edits on top of the saved ones */
  buildingsChanged(pending: BuildingEdit[]): void;
  /** the street furniture the game places, with the saved overrides applied */
  furniture(): readonly FurniturePlacement[];
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  canvas: HTMLCanvasElement;
  panel: HTMLElement;
  /** where the editor camera starts: the player, or the car they drive */
  focus(): { x: number; y: number; z: number };
  groundAt(x: number, z: number): number;
  /** the world stops while building: traffic, police and the player stand still; the camera is ours */
  setPaused(on: boolean): void;
  /** the paused game draws only when asked: a camera or edit change asks, or the view stays as it was */
  redraw(): void;
  /**
   * writes the edits to the source files, through the dev server. Absent where nothing can write them (a built page: a
   * preview, the live site): the panel then has no Save, Copy or Download, and the edits last only for the visit
   */
  save?: (edits: BuildingEdit[], furniture: FurnitureOverride[]) => Promise<void>;
  /** redraws the street furniture with these unsaved edits on top of the game's list as it was at load */
  furnitureChanged(pending: FurnitureOverride[]): void;
  /** build mode is a screen in the panels store: the cursor is free, and the console closes, while it's open */
  openScreen(): void;
  closeScreen(): void;
}

/** A piece of street furniture as build mode sees it: where it stands now, with its pending moves. */
interface FurnitureSpot {
  id: string; // the placement's id, or 'ovr:<key>' for one added this session
  kind: FurnitureKind;
  x: number;
  z: number;
  rotationY: number;
}

const STEP_M = 0.5; // one nudge, and the drag snaps to it
const BIG_STEP_M = 2; // with Shift
const TURN_RAD = Math.PI / 2; // one press of R
const FINE_TURN_RAD = Math.PI / 4; // one press of , or .
const toDegrees = (rad: number) => Math.round(((rad * 180) / Math.PI) * 100) / 100; // to 0.01°, as the edit is saved
const WHEEL_TURN_RAD_PER_PX = 0.0015; // a wheel notch (about 100 px) is about 0.15 rad, roughly 8°
const PICK_RANGE_M = 500; // the camera zooms out to 400 m, so a house in view can be picked
const FURNITURE_PICK_M = 2.5; // a click this close to a bench, lamp or bin picks it
const DEFAULT_COLOUR = '#c8a060';
// the houses the panel adds: footprint in metres and wall height. Shapes only; the walls, roof and windows are drawn by the game.
const KINDS: Record<string, { label: string; w: number; d: number; h: number }> = {
  house: { label: 'House', w: 8, d: 10, h: 6 },
  barn: { label: 'Barn', w: 12, d: 20, h: 7 },
  shop: { label: 'Shop', w: 6, d: 8, h: 5 },
};
// the add menu's names for the furniture in CATALOGUE_KINDS; the menu is built from KINDS and that list, so neither can drift from it
const FURNITURE_LABELS: Record<CatalogueKind, string> = {
  bench: 'Bench',
  'street-lamp': 'Street lamp',
  'waste-bin': 'Waste bin',
};
const DIST_MIN_M = 8; // the editor camera's distance from its target
const DIST_MAX_M = 400;
const DIST_START_M = 60;
const PITCH_START = 1; // radians below the horizon at the start: a view down on the village
const PITCH_MIN = 0.2;
const PITCH_MAX = 1.5;
const PAN_PER_PX = 0.0015; // a drag pixel is this fraction of the distance
const ORBIT_PER_PX = 0.005; // radians per drag pixel
const KEY_TURN_RAD = Math.PI / 12; // Q or E turns the view 15°
const KEY_ZOOM = 1.25; // + or - zooms by this factor
const KEY_PAN_SHARE = 0.1; // an arrow with nothing picked pans this share of the distance
const BIG_KEY_PAN_SHARE = 0.4; // with Shift
const TAP_SLOP_PX = 8; // a touch that moves less than this before it lifts is a tap, not a drag
const FURNITURE_GLOW_M = 1.5; // the height the selection glow takes for a bench, lamp or bin

interface EditorView {
  tx: number;
  ty: number;
  tz: number; // the point the camera looks at
  yaw: number; // around the vertical axis
  pitch: number;
  dist: number;
}

const snap = (v: number) => Math.round(v / STEP_M) * STEP_M;
/** A drag's position: on the half-metre grid, or (Alt or Option held) to the centimetre. */
const place = (v: number, free: boolean) => (free ? Math.round(v * 100) / 100 : snap(v));

/** What a drag does to the editor camera: pan it, or orbit it. */
const LookMode = { PAN: 'pan', ORBIT: 'orbit' } as const;
type LookMode = (typeof LookMode)[keyof typeof LookMode];

export class BuildMode {
  active = false;
  /** the saved-to-be changes to houses, merged per building */
  pending: BuildingEdit[] = [];
  /** the saved-to-be changes to street furniture: absolute moves, removals and additions */
  pendingFurniture: FurnitureOverride[] = [];
  /** a save is under way: edits wait for it, since Save empties the lists it sent when it's done */
  private saving = false;
  private selected: NearestBuilding | null = null;
  private selectedFurniture: FurnitureSpot | null = null;
  /** where a dragged bench, lamp or bin is right now, before the drop is recorded */
  private furnitureDraft: { x: number; z: number } | null = null;
  /** where a furniture drag began: the pointer's ground point and the piece's position, so the piece moves by how far the pointer moved, snapped */
  private furnitureGrab = { pointerX: 0, pointerZ: 0, pieceX: 0, pieceZ: 0 };
  private drag: { cx: number; cz: number; startX: number; startY: number; anchor: { x: number; y: number } } | null =
    null;
  /** a Ctrl or ⌘ drag on a house: it turns about its centre by the pointer's angle from where it began */
  private turning: { cx: number; cz: number; start: number } | null = null;
  private readonly ghost: PlacementGhost;
  private placing = false; // Add was pressed: the new house or piece follows the pointer until a click puts it down
  private ghostAt: { x: number; z: number; kind: string } | null = null; // where it would go now, on the grid, and what
  private look: { mode: LookMode; id: number; x: number; y: number } | null = null; // id: the pointer that drags
  private readonly touches = new Set<number>(); // the fingers down on the canvas, by pointer id
  private tap: { id: number; x: number; y: number } | null = null; // a touch that places on its way up, if it hardly moved
  private dragOffset = { dx: 0, dz: 0 };
  /** the free turn under way, in degrees, before the drop is recorded */
  private turnOffset = 0;
  private view: EditorView = { tx: 0, ty: 0, tz: 0, yaw: 0, pitch: PITCH_START, dist: DIST_START_M };
  private readonly glow: SelectionGlow;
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
    copy: HTMLButtonElement;
    download: HTMLButtonElement;
    changes: HTMLOListElement;
    help: HTMLElement;
  };
  private closeArmed = false; // the first Close with unsaved changes asks; the second leaves them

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
      copy: q('#bp-copy'),
      download: q('#bp-download'),
      changes: q('#bp-changes'),
      help: q('#bp-help'),
    };
    this.glow = new SelectionGlow(d.scene);
    this.ghost = new PlacementGhost(d.scene);
    // without a dev server there is no Save, Copy or Download, so the help and the prompts below don't offer them
    this.ui.help.textContent =
      'Drag empty ground to pan, Shift-drag to turn the view, scroll or pinch to zoom; Q and E turn it, + and - zoom, arrows pan when nothing is picked; with a bench, lamp or bin picked, scrolling turns it. ' +
      'F picks the house in the middle of the screen, or click one. Drag it, or nudge with the arrows or WASD (Shift for 2 m). Add shows the new one under the pointer: click to put it down, Esc to stop. ' +
      (d.save
        ? 'Save writes the changes to the source files; Copy or Download gives the same lines to paste by hand.'
        : 'Changes here last until the page reloads: saving them needs npm run dev.');
    this.ui.kind.replaceChildren(
      ...Object.entries(KINDS).map(([value, k]) => new Option(k.label, value)),
      ...CATALOGUE_KINDS.map(value => new Option(FURNITURE_LABELS[value], value)),
    );
    this.ui.copy.addEventListener('click', () => this.copyEdits());
    this.ui.download.addEventListener('click', () => this.downloadEdits());
    this.ui.colour.addEventListener('input', () => this.paint(this.ui.colour.value));
    this.ui.add.addEventListener('click', () => this.togglePlacing());
    this.ui.kind.addEventListener('change', () => {
      if (this.placing) this.moveGhost(); // the ghost takes the new kind's shape where it stands
    });
    this.ui.turn.addEventListener('click', () => this.turnBy(TURN_RAD));
    this.ui.save.addEventListener('click', () => this.save());
    // the edit lines are only of use to someone with the repo, who saves from npm run dev
    this.ui.save.hidden = !d.save;
    const copyRow = this.ui.copy.parentElement;
    if (copyRow) copyRow.hidden = !d.save; // Copy and Download, and the row's gap with them
    this.ui.discard.addEventListener('click', () => this.discard());
    this.ui.done.addEventListener('click', () => this.close());
    d.canvas.addEventListener('pointerdown', e => this.pointerDown(e));
    d.canvas.addEventListener('pointermove', e => this.pointerMove(e));
    d.canvas.addEventListener('pointerup', e => this.pointerUp(e));
    d.canvas.addEventListener('pointercancel', e => this.pointerUp(e));
    // the editor camera: a drag on empty ground or with the right button pans, and one with Shift or the middle button
    // turns. The wheel and a pinch zoom through the game's input (zoomBy)
    d.canvas.addEventListener('wheel', e => this.wheel(e), { passive: false });
    d.canvas.addEventListener('contextmenu', e => {
      if (this.active) e.preventDefault();
    });
  }

  /** `build` opens or closes it; `build on` / `build off` say which. Returns the line for the console. */
  toggle(on = !this.active): string {
    // asking for the state it's in changes nothing: `build off` must not unpause a game a pause menu holds
    if (on === this.active) return on ? 'Build mode is already on.' : 'Build mode is already off.';
    this.active = on;
    this.d.panel.hidden = !on;
    if (on) {
      this.startView();
      this.d.setPaused(true);
      this.d.openScreen();
      this.aimCamera();
      this.refresh();
      return 'Build mode on. Drag empty ground to pan, Shift-drag (or middle-drag) to turn the view, scroll or pinch to zoom; Q and E turn it, + and - zoom, arrows pan when nothing is picked. F or a click picks a house or a bench, lamp or bin. Drag moves it (Alt or Option drags without snapping), Ctrl or ⌘ drag turns a house, arrows or WASD nudge it, R turns it a quarter round, , and . turn 45°, Delete removes a bench, lamp or bin.';
    }
    this.d.setPaused(false);
    this.d.closeScreen();
    if (this.placing) this.togglePlacing(false);
    // a drag or turn still going has no pointer-up to record it: drop it, so the house isn't left drawn where it was dragged
    this.drag = null;
    this.turning = null;
    this.dragOffset = { dx: 0, dz: 0 };
    this.turnOffset = 0;
    this.housesDirty();
    this.clearSelection();
    return this.d.save
      ? 'Build mode off. Unsaved changes stay until you save or discard them.'
      : 'Build mode off. The changes stay until you discard them or the page reloads.';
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
    this.d.redraw();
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

  /**
   * The wheel turns a picked bench, lamp or bin, a notch about 8°. Otherwise it's left to the game's input (input.ts),
   * which makes one zoom of the wheel, a trackpad pinch and a two-finger touch pinch, and hands it to zoomBy.
   */
  private wheel(e: WheelEvent) {
    const s = this.selectedFurniture;
    if (!this.active || !s || e.ctrlKey) return; // ctrlKey: a trackpad pinch, which always zooms
    e.preventDefault();
    e.stopImmediatePropagation(); // registered before the game's input, so its zoom doesn't run as well
    this.moveFurniture(s, s.x, s.z, s.rotationY + e.deltaY * WHEEL_TURN_RAD_PER_PX);
  }

  /** The game's zoom (wheel or pinch) while build mode is open: toward the pointer it came from, when there is one. */
  zoomBy(factor: number, at?: { x: number; y: number }) {
    if (!this.active) return;
    this.zoomTo(this.view.dist * factor, at?.x, at?.y);
  }

  /**
   * Moves the camera to `dist` from its target. With a pointer, the ground under it stays under it, as in a map: the
   * target moves toward that point by the share the distance shrinks.
   */
  private zoomTo(dist: number, clientX?: number, clientY?: number) {
    const v = this.view;
    const to = Math.min(DIST_MAX_M, Math.max(DIST_MIN_M, dist));
    if (to === v.dist) return;
    if (clientX !== undefined && clientY !== undefined) {
      this.aim(clientX, clientY);
      const g = this.groundHit(this.ray.ray);
      if (g) {
        const k = 1 - to / v.dist;
        v.tx += (g.x - v.tx) * k;
        v.ty += (this.d.groundAt(g.x, g.z) - v.ty) * k;
        v.tz += (g.z - v.tz) * k;
      }
    }
    v.dist = to;
    this.aimCamera();
  }

  /** A drag of the view: the canvas keeps the pointer until it's let go, even over the panel or off the page. */
  private startLook(mode: LookMode, e: PointerEvent) {
    this.look = { mode, id: e.pointerId, x: e.clientX, y: e.clientY };
    try {
      this.d.canvas.setPointerCapture(e.pointerId);
    } catch {
      // a pointer the browser no longer knows (a synthetic one): the drag still works over the canvas
    }
  }

  /** The house with this key as the game draws it now, or undefined when there is none (a discarded add). */
  private shown(key: string): Building | undefined {
    const { buildings, keys } = this.d.pickable();
    return buildings[keys.indexOf(key)];
  }

  /** The pending edits with the drag or free turn under way as more edits, so the house follows the pointer before the drop. */
  private withDrag(): BuildingEdit[] {
    if (!this.selected) return this.pending;
    const at = parseEditKey(this.selected.key);
    let edits = this.pending;
    const { dx, dz } = this.dragOffset;
    if (dx || dz) edits = mergePendingEdit(edits, { op: BuildingEditOp.TRANSLATE, at, dx, dz, note: 'builder drag' });
    if (this.turnOffset)
      edits = mergePendingEdit(edits, {
        op: BuildingEditOp.ROTATE,
        at,
        degrees: this.turnOffset,
        note: 'builder turn',
      });
    return edits;
  }

  /** Shows the unsaved house edits in the game at once: the game redraws the houses and moves their walls. */
  private housesDirty(edits = this.pending) {
    this.d.buildingsChanged(edits);
  }

  /** Where a bench, lamp or bin stands once its pending moves are counted, or null when it's been removed. */
  private spotOf(p: FurniturePlacement): FurnitureSpot | null {
    let spot: FurnitureSpot = { id: p.id, kind: p.kind, x: p.x, z: p.z, rotationY: p.rotationY };
    for (const o of this.pendingFurniture) {
      if (o.op === FurnitureOp.REMOVE && o.id === p.id) return null;
      if (o.op === FurnitureOp.MOVE && o.id === p.id)
        spot = { ...spot, x: o.x, z: o.z, rotationY: o.rotationY ?? spot.rotationY };
    }
    return spot;
  }

  /** The bench, lamp or bin nearest the ground point, within reach. */
  private furnitureNear(g: { x: number; z: number }): FurnitureSpot | null {
    let best: FurnitureSpot | null = null;
    let bestD2 = FURNITURE_PICK_M * FURNITURE_PICK_M;
    for (const p of this.d.furniture()) {
      const spot = this.spotOf(p);
      if (!spot) continue;
      const d2 = (spot.x - g.x) ** 2 + (spot.z - g.z) ** 2;
      if (d2 <= bestD2) {
        bestD2 = d2;
        best = spot;
      }
    }
    return best;
  }

  /**
   * Add starts placing, and pressing it again (its label is then Cancel) stops: while placing, the new house or piece
   * follows the pointer as a ghost on the grid until a click or F puts it down there, or Esc stops.
   */
  private togglePlacing(on = !this.placing) {
    if (on && this.saving) return;
    this.placing = on;
    this.ui.add.textContent = on ? 'Cancel' : 'Add';
    if (on) {
      this.clearSelection(); // the arrows then pan, and a click can only place
      this.aim();
      this.moveGhost();
      return;
    }
    this.ghostAt = null;
    this.ghost.hide();
    this.d.redraw();
  }

  /**
   * Puts the ghost of what Add would add where the last aimed ray meets the ground, on the half-metre grid. False when
   * the ray misses the ground, which leaves the ghost where it was
   */
  private moveGhost(): boolean {
    const g = this.groundHit(this.ray.ray);
    if (!g) return false; // the ray misses the ground: above the horizon
    const x = snap(g.x);
    const z = snap(g.z);
    const choice = this.ui.kind.value;
    // most pointer moves stay in the same half-metre step: the ghost and its grid only change when the step or kind does
    const was = this.ghostAt;
    if (was && was.x === x && was.z === z && was.kind === choice) return true;
    this.ghostAt = { x, z, kind: choice };
    const kind = Object.hasOwn(KINDS, choice) ? KINDS[choice] : undefined;
    if (kind) this.ghost.show(footprintRect(x, z, kind.w, kind.d), kind.h, x, z, this.d.groundAt);
    else this.ghost.show(footprintRect(x, z, 1, 1), FURNITURE_GLOW_M, x, z, this.d.groundAt); // a bench, lamp or bin
    this.d.redraw();
    return true;
  }

  /** Puts down what is being placed, where its ghost stands, and stops placing. */
  private placeHere() {
    const at = this.ghostAt;
    this.togglePlacing(false);
    if (at) this.addAt(at.x, at.z);
  }

  /** Puts a new house or piece of furniture at (x, z), on the half-metre grid, and selects it to move or turn. */
  private addAt(x: number, z: number) {
    if (this.saving) return;
    const choice = this.ui.kind.value;
    if (isCatalogueKind(choice)) {
      this.addFurniture(choice, snap(x), snap(z));
      return;
    }
    const kind = Object.hasOwn(KINDS, choice) ? KINDS[choice] : undefined;
    if (!kind) {
      this.ui.title.textContent = `Can't add “${choice}”: it isn't a house or a piece of furniture the builder knows.`;
      return;
    }
    const at: [number, number] = [snap(x), snap(z)];
    const { buildings, keys } = this.d.pickable();
    const here = keys.indexOf(editKey(at));
    if (here >= 0) {
      const [cx, cz] = centroid(buildings[here].p);
      if (Math.hypot(cx - at[0], cz - at[1]) > STEP_M) {
        // the key is kept from where the house started, so a second house can't take it; the edit model holds one house per key
        this.ui.title.textContent = `A house that started here has been moved away and still uses this spot's key (${keys[here]}). Move it back, or add somewhere else.`;
        return;
      }
      // a house is already at this spot (a second Add without moving): select it, an add with the same key matches nothing
      this.select({ index: here, key: keys[here], building: buildings[here] });
      return;
    }
    const { w, d, h } = kind; // not its menu label, which is no part of the edit
    const edit: BuildingEdit = { op: BuildingEditOp.ADD, at, w, d, h, colour: undefined, note: 'builder add' };
    this.pending = mergePendingEdit(this.pending, edit);
    this.housesDirty();
    this.select({
      index: -1,
      key: editKey(at),
      building: { p: footprintRect(at[0], at[1], kind.w, kind.d), h: kind.h, k: 0 },
    });
  }

  private addFurniture(kind: FurnitureKind, x: number, z: number) {
    const key = `${kind}-${Date.now().toString(36)}`; // unique for each add, and a valid override key
    this.pendingFurniture = [
      ...this.pendingFurniture,
      { op: FurnitureOp.ADD, key, kind, x, z, rotationY: 0, note: 'builder add' },
    ];
    this.furnitureDirty();
    this.selectFurniture({ id: `${OVERRIDE_PREFIX}${key}`, kind, x, z, rotationY: 0 });
  }

  /** Shows the unsaved furniture edits in the game at once: the game redraws the furniture from them. */
  private furnitureDirty() {
    this.d.furnitureChanged(this.pendingFurniture);
  }

  /** Records a furniture move as an absolute spot, replacing the earlier move of the same piece. */
  private moveFurniture(spot: FurnitureSpot, x: number, z: number, rotationY: number) {
    if (this.saving) return;
    const rest = this.pendingFurniture.filter(o => !(o.op === FurnitureOp.MOVE && o.id === spot.id));
    this.pendingFurniture = [...rest, { op: FurnitureOp.MOVE, id: spot.id, x, z, rotationY, note: 'builder move' }];
    this.furnitureDirty();
    this.selectFurniture({ ...spot, x, z, rotationY });
  }

  /** Turns the selected house or piece of furniture by `rad` (R is a quarter round, , and . are 45°), as a pending edit. */
  private turnBy(rad: number) {
    if (this.saving) return;
    if (this.selectedFurniture) {
      const s = this.selectedFurniture;
      this.moveFurniture(s, s.x, s.z, s.rotationY - rad); // a piece's turn is counter-clockwise seen from above, a house's clockwise
      return;
    }
    if (!this.selected) return;
    const at = parseEditKey(this.selected.key);
    this.pending = mergePendingEdit(this.pending, {
      op: BuildingEditOp.ROTATE,
      at,
      degrees: toDegrees(rad),
      note: 'builder turn',
    });
    this.housesDirty();
    this.refresh();
  }

  /** Removes the selected bench, lamp or bin. One added and not yet saved is just taken back out; any other gets a remove. */
  private removeFurniture() {
    if (this.saving) return;
    const s = this.selectedFurniture;
    if (!s) return;
    const key = s.id.startsWith(OVERRIDE_PREFIX) ? s.id.slice(OVERRIDE_PREFIX.length) : null;
    // an id with the prefix is also a piece a saved edit added, so only a pending add counts as one to take back
    const addedNow = key !== null && this.pendingFurniture.some(o => o.op === FurnitureOp.ADD && o.key === key);
    if (addedNow) {
      this.pendingFurniture = this.pendingFurniture.filter(
        o => !(o.op === FurnitureOp.ADD && o.key === key) && !(o.op === FurnitureOp.MOVE && o.id === s.id),
      );
    } else {
      this.pendingFurniture = [
        ...this.pendingFurniture.filter(o => !(o.op === FurnitureOp.MOVE && o.id === s.id)),
        { op: FurnitureOp.REMOVE, id: s.id, note: 'builder remove' },
      ];
    }
    this.furnitureDirty();
    this.clearSelection();
  }

  private select(hit: NearestBuilding | null) {
    this.selected = hit;
    this.selectedFurniture = null;
    this.dragOffset = { dx: 0, dz: 0 };
    this.turnOffset = 0;
    this.turning = null;
    this.refresh();
  }

  private selectFurniture(spot: FurnitureSpot | null) {
    this.selectedFurniture = spot;
    this.selected = null;
    this.furnitureDraft = null;
    this.refresh();
  }

  private clearSelection() {
    this.selected = null;
    this.selectedFurniture = null;
    this.furnitureDraft = null;
    this.refresh();
  }

  private unsavedCount() {
    return this.pending.length + this.pendingFurniture.length;
  }

  /** Draws the outline of what's selected (a house, or a square on the spot of a bench, lamp or bin), and updates the panel. */
  private refresh() {
    this.d.redraw(); // the outline, the furniture and the houses it shows may have changed
    const sel = this.selected;
    const furn = this.selectedFurniture;
    // the house as drawn, which a drag under way has already moved
    const house = sel && this.shown(sel.key);
    if (house) {
      this.glow.show(house.p, house.h, this.d.groundAt);
    } else if (furn) {
      const at = this.furnitureDraft ?? furn;
      // a square a metre wide on the spot, turned as the piece is (0 faces +z, south)
      const c = Math.cos(furn.rotationY);
      const s = Math.sin(furn.rotationY);
      const corners = [
        [-0.5, -0.5],
        [0.5, -0.5],
        [0.5, 0.5],
        [-0.5, 0.5],
      ].flatMap(([lx, lz]) => [at.x + lx * c + lz * s, at.z - lx * s + lz * c]);
      this.glow.show(corners, FURNITURE_GLOW_M, this.d.groundAt);
    } else {
      this.glow.hide();
    }
    const unsaved = this.unsavedCount();
    const count = `${unsaved} ${this.d.save ? 'unsaved ' : ''}change${unsaved === 1 ? '' : 's'}`;
    this.ui.title.textContent =
      sel && house
        ? `House ${sel.key}${house.colour ? ' (painted)' : ''} · ${count}`
        : furn
          ? `${furn.kind} · ${count}`
          : `No house or piece picked · ${count}`;
    this.ui.colour.value = house?.colour || DEFAULT_COLOUR;
    this.ui.colour.disabled = !house;
    this.ui.turn.disabled = !house && !furn;
    this.ui.save.disabled = this.saving || unsaved === 0;
    this.ui.add.disabled = this.saving; // an add made during a save would be lost (addAt refuses it)
    this.ui.discard.disabled = this.saving || unsaved === 0;
    this.ui.copy.disabled = unsaved === 0;
    this.ui.download.disabled = unsaved === 0;
    this.ui.changes.replaceChildren(
      ...this.changeLines().map(text => {
        const item = this.d.panel.ownerDocument.createElement('li');
        item.textContent = text;
        return item;
      }),
    );
  }

  /** The unsaved changes as the panel lists them: the houses, then the street furniture, in the order they were made. */
  private changeLines(): string[] {
    const kinds = new Map<string, FurnitureKind>();
    if (this.pendingFurniture.length) {
      for (const p of this.d.furniture()) kinds.set(p.id, p.kind);
      for (const o of this.pendingFurniture)
        if (o.op === FurnitureOp.ADD) kinds.set(`${OVERRIDE_PREFIX}${o.key}`, o.kind);
    }
    return [
      ...this.pending.map(describeBuildingEdit),
      ...this.pendingFurniture.map(o => describeFurnitureEdit(o, id => kinds.get(id))),
    ];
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

  /** The house the aimed ray meets first, as drawn; its key is the one the edits name it by, from where it stood unedited. */
  private pickAimed(): NearestBuilding | null {
    const { origin, direction } = this.ray.ray;
    const { buildings, keys } = this.d.pickable();
    const hit = buildingOnRay(buildings, origin, direction, this.d.groundAt, PICK_RANGE_M);
    return hit && { ...hit, key: keys[hit.index] };
  }

  /**
   * Close leaves build mode; with unsaved changes it asks once, the second click leaves them behind. Where nothing can
   * save them it doesn't ask: closing loses nothing, the changes stay until the page reloads
   */
  private close() {
    if (this.d.save && this.unsavedCount() && !this.closeArmed) {
      this.closeArmed = true;
      this.ui.title.textContent = `${this.unsavedCount()} unsaved change(s). Save them, or click Close again to leave them.`;
      return;
    }
    this.closeArmed = false;
    this.toggle(false);
  }

  /** Where a ground point sits on screen, in client pixels. */
  private clientOf(x: number, y: number, z: number): { x: number; y: number } {
    const v = new THREE.Vector3(x, y, z).project(this.d.camera);
    const r = this.d.canvas.getBoundingClientRect();
    return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
  }

  private pointerDown(e: PointerEvent) {
    if (!this.active) return;
    if (e.pointerType === 'touch') {
      this.touches.add(e.pointerId);
      if (this.touches.size >= 2) {
        // a second finger pinches, which the game's input turns into a zoom (zoomBy): the first one's pan or tap stops
        this.look = null;
        this.tap = null;
        return;
      }
    }
    // Shift turns the view wherever the drag starts, on a house too: a trackpad has no middle button
    if (e.button === 1 || (e.button === 0 && e.shiftKey)) {
      this.startLook(LookMode.ORBIT, e);
      return;
    }
    if (e.button === 2) {
      this.startLook(LookMode.PAN, e);
      return;
    }
    if (this.placing && e.button === 0) {
      if (e.pointerType === 'touch') {
        // a finger has no pointer to follow before it lands: a drag pans to find the spot, a tap puts it down (pointerUp)
        this.tap = { id: e.pointerId, x: e.clientX, y: e.clientY };
        this.startLook(LookMode.PAN, e);
        return;
      }
      // a click puts the new one down where it was pressed
      this.aim(e.clientX, e.clientY);
      if (this.moveGhost()) this.placeHere(); // not above the horizon, where the ghost couldn't follow
      return;
    }
    if (e.button !== 0 || this.saving) return; // a pick could start a drag, an edit the save would then empty away
    this.aim(e.clientX, e.clientY);
    const ground = this.groundHit(this.ray.ray);
    const hit = this.pickAimed();
    // a click on a house picks the house: its ray meets the ground behind it, where furniture may stand
    const spot = !hit && ground ? this.furnitureNear(ground) : null;
    if (spot && ground) {
      // a bench, lamp or bin: it moves by how far the pointer's ground point moves, snapped, until the button comes up
      this.selectFurniture(spot);
      this.furnitureDraft = { x: spot.x, z: spot.z };
      this.furnitureGrab = { pointerX: ground.x, pointerZ: ground.z, pieceX: spot.x, pieceZ: spot.z };
      return;
    }
    if (!hit) {
      // empty ground: a left-drag pans the view, as a right-drag does
      this.startLook(LookMode.PAN, e);
      return;
    }
    this.select(hit);
    if ((e.ctrlKey || e.metaKey) && ground) {
      // Ctrl or ⌘ turns the house about its middle, freely: by the pointer's angle from there, from where it was pressed
      const [tx, tz] = centroid(hit.building.p);
      this.turning = { cx: tx, cz: tz, start: Math.atan2(ground.z - tz, ground.x - tx) };
      return;
    }
    // The drag is anchored at the house's ground centre, not the pointer: a pointer on a wall points above the ground,
    // so its ray would never meet the ground. The house moves by where the pointer moved on screen, from that centre.
    const [cx, cz] = parseEditKey(buildingKey(hit.building.p));
    const cy = this.d.groundAt(cx, cz);
    this.drag = { cx, cz, startX: e.clientX, startY: e.clientY, anchor: this.clientOf(cx, cy, cz) };
  }

  private pointerMove(e: PointerEvent) {
    if (!this.active || this.touches.size >= 2) return; // two fingers zoom, through the game's input
    if (this.look) {
      if (e.pointerId !== this.look.id) return;
      const dx = e.clientX - this.look.x;
      const dy = e.clientY - this.look.y;
      this.look.x = e.clientX;
      this.look.y = e.clientY;
      if (this.look.mode === LookMode.PAN) this.pan(dx, dy);
      else this.orbit(dx, dy);
      this.aimCamera();
      return;
    }
    if (this.placing) {
      this.aim(e.clientX, e.clientY);
      this.moveGhost();
      return;
    }
    if (this.furnitureDraft) {
      this.aim(e.clientX, e.clientY);
      const g = this.groundHit(this.ray.ray);
      if (!g) return;
      const grab = this.furnitureGrab;
      this.furnitureDraft = {
        x: grab.pieceX + place(g.x - grab.pointerX, e.altKey),
        z: grab.pieceZ + place(g.z - grab.pointerZ, e.altKey),
      };
      this.refresh();
      return;
    }
    if (this.turning) {
      this.aim(e.clientX, e.clientY);
      const g = this.groundHit(this.ray.ray);
      if (!g) return;
      const { cx, cz, start } = this.turning;
      const degrees = wrapDegrees(toDegrees(Math.atan2(g.z - cz, g.x - cx) - start));
      if (degrees === this.turnOffset) return;
      this.turnOffset = degrees;
      this.housesDirty(this.withDrag());
      this.refresh();
      return;
    }
    if (!this.drag || !this.selected) return;
    const { cx, cz, startX, startY, anchor } = this.drag;
    this.aim(anchor.x + e.clientX - startX, anchor.y + e.clientY - startY);
    const ground = this.groundHit(this.ray.ray);
    if (!ground) return;
    const dx = place(ground.x - cx, e.altKey);
    const dz = place(ground.z - cz, e.altKey);
    if (dx === this.dragOffset.dx && dz === this.dragOffset.dz) return; // a redraw only when the house moves a step
    this.dragOffset = { dx, dz };
    this.housesDirty(this.withDrag());
    this.refresh();
  }

  private pointerUp(e: PointerEvent) {
    this.touches.delete(e.pointerId);
    const tap = this.tap;
    if (tap && tap.id === e.pointerId) {
      this.tap = null;
      if (e.type === 'pointerup' && this.placing && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < TAP_SLOP_PX) {
        this.look = null;
        this.aim(e.clientX, e.clientY);
        if (this.moveGhost()) this.placeHere(); // not above the horizon, where the ghost couldn't follow
        return;
      }
    }
    this.look = null;
    if (this.furnitureDraft && this.selectedFurniture) {
      const s = this.selectedFurniture;
      const { x, z } = this.furnitureDraft;
      this.furnitureDraft = null;
      if (x !== s.x || z !== s.z) this.moveFurniture(s, x, z, s.rotationY);
      else this.refresh();
      return;
    }
    if (!this.selected || !(this.drag || this.turning)) return;
    this.drag = null;
    this.turning = null;
    this.pending = this.withDrag(); // the house is drawn there already, so this redraws nothing
    this.dragOffset = { dx: 0, dz: 0 };
    this.turnOffset = 0;
    this.housesDirty();
    this.refresh();
  }

  private nudge(dx: number, dz: number) {
    if (this.saving) return;
    if (this.selectedFurniture) {
      const s = this.selectedFurniture;
      this.moveFurniture(s, s.x + dx, s.z + dz, s.rotationY);
      return;
    }
    if (!this.selected) return;
    const at = parseEditKey(this.selected.key);
    this.pending = mergePendingEdit(this.pending, { op: BuildingEditOp.TRANSLATE, at, dx, dz, note: 'builder nudge' });
    this.housesDirty();
    this.refresh();
  }

  private paint(colour: string) {
    if (this.saving) return;
    if (!this.selected) return;
    const at = parseEditKey(this.selected.key);
    this.pending = mergePendingEdit(this.pending, { op: BuildingEditOp.RECOLOUR, at, colour, note: 'builder paint' });
    this.housesDirty();
    this.refresh();
  }

  /**
   * Sees each key before the game does, through the panels (src/game/panels.svelte.ts). True while build mode is open, so
   * no key reaches the game under it, whether or not the builder used it.
   */
  takeKey(e: KeyboardEvent): boolean {
    if (!this.active) return false;
    this.useKey(e);
    return true;
  }

  private useKey(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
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
    if (e.code === 'Escape') {
      e.preventDefault();
      if (this.placing)
        this.togglePlacing(false); // Esc stops placing first, and closes build mode only after
      else this.close();
      return;
    }
    const move = moves[e.code];
    if (move && !this.selected && !this.selectedFurniture) {
      // nothing to nudge: the arrows move the view, as keyboard-only builders need a way to pan
      e.preventDefault();
      const px = (e.shiftKey ? BIG_KEY_PAN_SHARE : KEY_PAN_SHARE) / PAN_PER_PX;
      this.pan(-Math.sign(move[0]) * px, -Math.sign(move[1]) * px);
      this.aimCamera();
    } else if (move) {
      e.preventDefault();
      this.nudge(move[0], move[1]);
    } else if (e.code === 'KeyQ' || e.code === 'KeyE') {
      e.preventDefault();
      this.view.yaw += e.code === 'KeyQ' ? KEY_TURN_RAD : -KEY_TURN_RAD;
      this.aimCamera();
    } else if (e.key === '+' || e.key === '-' || e.code === 'NumpadAdd' || e.code === 'NumpadSubtract') {
      // by the character, not the key's place: on a Swedish keyboard + is where a US one has -
      e.preventDefault();
      const closer = e.key === '+' || e.code === 'NumpadAdd';
      this.zoomTo(closer ? this.view.dist / KEY_ZOOM : this.view.dist * KEY_ZOOM);
    } else if (e.code === 'KeyR') {
      e.preventDefault();
      this.turnBy(TURN_RAD);
    } else if (e.code === 'Period' || e.code === 'Comma') {
      e.preventDefault();
      this.turnBy(e.code === 'Period' ? FINE_TURN_RAD : -FINE_TURN_RAD);
    } else if (e.code === 'Delete' || e.code === 'Backspace') {
      e.preventDefault();
      this.removeFurniture();
    } else if (e.code === 'KeyF' && this.placing) {
      // for the keyboard: puts it down at the crosshair, in the middle of the screen
      e.preventDefault();
      this.aim();
      if (this.moveGhost()) this.placeHere(); // not above the horizon, where the ghost couldn't follow
    } else if (e.code === 'KeyF') {
      e.preventDefault();
      this.aim();
      const ground = this.groundHit(this.ray.ray);
      const hit = this.pickAimed();
      const spot = !hit && ground ? this.furnitureNear(ground) : null;
      if (spot) this.selectFurniture(spot);
      else this.select(hit);
    }
  }

  /** The game already shows the pending edits, so nothing is redrawn: the game keeps them as saved, and the lists empty. */
  private async save() {
    if (!this.d.save || this.saving || !this.unsavedCount()) return;
    if (this.placing) this.togglePlacing(false); // a placement under way would be refused until the save ends
    // edits are held off until the request ends: one made meanwhile would be emptied from the lists without being written.
    // A drag or turn under way is dropped too (released over the panel, or Save pressed with Enter mid-drag): its house or
    // piece goes back to where the edits being saved put it
    this.drag = null;
    this.turning = null;
    this.dragOffset = { dx: 0, dz: 0 };
    this.turnOffset = 0;
    this.furnitureDraft = null;
    this.housesDirty();
    this.saving = true;
    this.refresh();
    try {
      await this.d.save(this.pending, this.pendingFurniture);
    } catch (err) {
      // nothing is lost: the changes stay pending, so Save can be tried again
      this.saving = false;
      this.refresh();
      this.ui.title.textContent = `Save failed: ${err instanceof Error ? err.message : String(err)}. Your changes are still here.`;
      return;
    }
    this.saving = false;
    this.pending = [];
    this.pendingFurniture = [];
    this.refresh();
  }

  /** The unsaved changes as the lines to paste into the two edit files, above their markers, as Save writes them. */
  private editsText(): string {
    return editsSource(this.pending, this.pendingFurniture);
  }

  /** Copies the unsaved changes to the clipboard, for pasting into the edit files by hand. */
  private async copyEdits() {
    try {
      await navigator.clipboard.writeText(this.editsText());
      this.ui.title.textContent = 'Copied. Paste each line above its file’s marker (edits.ts, overrides.ts).';
    } catch {
      this.ui.title.textContent = 'Could not copy here. Download edits gives the same lines in a file.';
    }
  }

  /** Downloads the unsaved changes as a text file, for pasting into the edit files by hand. */
  private downloadEdits() {
    const url = URL.createObjectURL(new Blob([this.editsText()], { type: 'text/plain' }));
    const link = this.d.panel.ownerDocument.createElement('a');
    link.href = url;
    link.download = 'builder-edits.txt';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url));
  }

  private discard() {
    if (this.saving) return;
    this.pending = [];
    this.pendingFurniture = [];
    this.housesDirty();
    this.furnitureDirty();
    this.clearSelection(); // what was picked may have been added this session, and is gone now
  }
}
