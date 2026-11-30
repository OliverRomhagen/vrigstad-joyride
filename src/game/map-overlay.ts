// The map over the game (#707): M opens map.html centred on the player, in a frame laid over the page. The frame is made when the
// map opens and removed when it closes, so the map's WebGL context and textures exist only while it is shown.
// shortcut: the game does not pause while the map is open, so a car coasts on with no steering; upgrade with a pause in loop.ts.
// shortcut: no touch button yet, and no places marked on the map beyond its own labels; upgrade with the #707 touch button and #74's places.

export interface MapOverlayDeps {
  doc: Document;
  win: Window;
  focus(): readonly [x: number, z: number]; // the player, in metres from Torget (the map's ?focus takes the same)
}

export class MapOverlay {
  private frame: HTMLIFrameElement | null = null;
  private readonly g: MapOverlayDeps;

  constructor(g: MapOverlayDeps) {
    this.g = g;
    // the map page posts this when M or Esc is pressed in it, or its close button is tapped
    g.win.addEventListener('message', e => {
      const m = e as MessageEvent;
      if (m.source === this.frame?.contentWindow && m.data === 'joyride-map-close') this.close();
    });
  }

  get open(): boolean {
    return this.frame !== null;
  }

  toggle(): void {
    if (this.frame) this.close();
    else this.show();
  }

  private show(): void {
    const [x, z] = this.g.focus(),
      frame = this.g.doc.createElement('iframe');
    frame.src = `map.html?embed=1&focus=${x.toFixed(1)},${z.toFixed(1)}`;
    frame.title = 'Map of Vrigstad';
    frame.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;z-index:50;background:#dfe9ea';
    this.g.doc.body.appendChild(frame);
    this.frame = frame;
  }

  private close(): void {
    this.frame?.remove();
    this.frame = null;
  }
}
