// The map over the game (#707), flat and top-down as GTA's is: ui/MapOverlay.svelte draws the ground the minimap is cut from,
// full screen. It reuses the page's canvas, so there is no second WebGL context, and the game pauses while it is open.
// shortcut: no touch button yet; upgrade with the #707 touch button.
import { mount, unmount } from 'svelte';
import type { MapPlace } from './places';
import MapOverlayView from './ui/MapOverlay.svelte';
import type { Waypoint } from './waypoint';

export interface MapOverlayDeps {
  doc: Document;
  ground: HTMLCanvasElement; // the painted ground the minimap is cut from
  Px(x: number): number; // world x and z to a pixel on `ground` (they have different origins)
  Pz(z: number): number;
  K: number; // pixels of `ground` per metre
  bounds: readonly [number, number, number, number]; // the world's [x0, z0, x1, z1] (m)
  paintOverWater(ctx: CanvasRenderingContext2D): void; // what `ground` leaves out over water: the roads under the bridges and the jetties, in world metres
  lockMouse(): void; // locks the mouse again when the map closes, if it was locked when it opened
  target(): { x: number; z: number; h: number }; // the player, or the car they drive
  places(): readonly MapPlace[];
  waypoint: Waypoint; // set on the map, read by the minimap
  onChange(open: boolean): void; // the game pauses while the map is open
}

export class MapOverlay {
  private view: ReturnType<typeof mount> | null = null;
  private relock = false; // the mouse was locked when the map opened
  private readonly g: MapOverlayDeps;

  constructor(g: MapOverlayDeps) {
    this.g = g;
  }

  get open(): boolean {
    return this.view !== null;
  }

  toggle(): void {
    if (this.view) this.close();
    else this.show();
  }

  private show(): void {
    // a locked pointer sends every mouse event to the game's canvas, so the map could never be clicked: let it go
    this.relock = !!this.g.doc.pointerLockElement;
    if (this.relock) this.g.doc.exitPointerLock();
    const { ground, Px, Pz, K, bounds, paintOverWater } = this.g;
    this.view = mount(MapOverlayView, {
      target: this.g.doc.body,
      props: {
        ground,
        Px,
        Pz,
        K,
        bounds,
        paintOverWater,
        player: this.g.target(),
        places: this.g.places(),
        waypoint: this.g.waypoint,
        onClose: () => this.close(),
      },
    });
    this.g.onChange(true);
  }

  private close(): void {
    if (!this.view) return;
    void unmount(this.view);
    this.view = null;
    this.g.onChange(false);
    if (this.relock) this.g.lockMouse(); // can be refused: a click on the game locks it then
  }
}
