// The map over the game (#707): M opens map.html centred on the player, in a frame laid over the page (ui/MapOverlay.svelte).
// The frame is mounted when the map opens and unmounted when it closes, so the map's WebGL context and textures exist only
// while it is shown.
// shortcut: the game does not pause while the map is open, so a car coasts on with no steering; upgrade with a pause in loop.ts.
// shortcut: no touch button yet; upgrade with the #707 touch button.
import { mount, unmount } from 'svelte';
import MapOverlayView from './ui/MapOverlay.svelte';

export interface MapOverlayDeps {
  doc: Document;
  focus(): readonly [x: number, z: number]; // the player, in metres from Torget (the map's ?focus takes the same)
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
    const [x, z] = this.g.focus();
    this.view = mount(MapOverlayView, { target: this.g.doc.body, props: { x, z, onClose: () => this.close() } });
  }

  private close(): void {
    if (!this.view) return;
    void unmount(this.view);
    this.view = null;
  }
}
