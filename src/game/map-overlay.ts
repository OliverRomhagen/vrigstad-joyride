// The map over the game (#707), flat and top-down as GTA's is: ui/MapOverlay.svelte draws the ground the minimap is cut from,
// full screen. It reuses the page's canvas, so there is no second WebGL context, and the game pauses while it is open.
// shortcut: no touch button yet; upgrade with the #707 touch button.
import { mount, unmount } from 'svelte';
import type { Place } from './places';
import MapOverlayView from './ui/MapOverlay.svelte';
import type { Waypoint } from './waypoint';

export interface MapOverlayDeps {
  doc: Document;
  ground: HTMLCanvasElement; // the painted ground the minimap is cut from
  Px(x: number): number; // world x and z to a pixel on `ground` (they have different origins)
  Pz(z: number): number;
  K: number; // pixels of `ground` per metre
  target(): { x: number; z: number; h: number }; // the player, or the car they drive
  places(): readonly Place[];
  waypoint: Waypoint; // set on the map, read by the minimap
  onChange(open: boolean): void; // the game pauses while the map is open
}

export class MapOverlay {
  private view: ReturnType<typeof mount> | null = null;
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
    if (this.g.doc.pointerLockElement) this.g.doc.exitPointerLock();
    const { ground, Px, Pz, K } = this.g;
    this.view = mount(MapOverlayView, {
      target: this.g.doc.body,
      props: {
        ground,
        Px,
        Pz,
        K,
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
  }
}
