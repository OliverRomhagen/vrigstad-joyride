// The minimap's zoom, as its + and − on the ring (./MinimapZoomButtons.svelte) and its keys (main.ts) step it: the
// `minimap-zoom` setting, which the menu's Minimap settings also show as a slider and the HUD reads every frame. Each
// step, one at the end of the range too, shows the zoom beside them for a moment.
import { stepZoom } from '#game/minimap-zoom';
import { SETTINGS, type Settings } from '#game/settings.svelte';

const ZOOM = SETTINGS.MINIMAP_ZOOM;
const READOUT_MS = 1200; // how long the zoom shows beside the buttons after a step

export class MinimapZoom {
  /** the zoom shows beside the buttons: for a moment after each step */
  readoutShown = $state(false);
  /** the steps taken: the readout is written again at each, so a screen reader says it even when the zoom stayed */
  steps = $state(0);
  private readonly settings: Pick<Settings, 'get' | 'set'>;
  private hideAt: ReturnType<typeof setTimeout> | undefined;

  constructor(settings: Pick<Settings, 'get' | 'set'>) {
    this.settings = settings;
  }

  get zoom() {
    return this.settings.get(ZOOM);
  }

  get atMax() {
    return this.zoom >= ZOOM.max;
  }

  get atMin() {
    return this.zoom <= ZOOM.min;
  }

  /** A step in (`by` +1) or out (−1); at the end of the range it only shows the zoom, which says so. */
  step = (by: number) => {
    this.settings.set(ZOOM, stepZoom(this.zoom, by, ZOOM));
    this.readoutShown = true;
    this.steps++;
    clearTimeout(this.hideAt);
    this.hideAt = setTimeout(() => {
      this.readoutShown = false;
    }, READOUT_MS);
  };
}
