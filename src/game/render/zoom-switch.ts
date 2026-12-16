// Zooming into a close view and back out of it: first person on foot (first-person.ts) and the driver's seat in a car
// (cockpit.ts). Zoom in past the camera's closest and you enter the view; zoom out and you are back behind, the camera
// starting a little way out. Changes only the view's zoom, as it leaves.
import type { ViewState } from '#game/state';
import { ZOOM_MAX, ZOOM_MIN } from './camera-rig';

// zooming out leaves the view once it adds up past this (times the distance), and zooming in at the camera's closest
// enters it once it adds up past its inverse: a pinch's fingers jitter, so a single move a hair either side of 1
// mid-pinch would flick it off and on; one wheel notch is about 1.16
const SWITCH_ZOOM = 1.05;

/** Adds up the wheel and pinch zooms either side of a close view, and says when they reach far enough to switch. */
export class ZoomSwitch {
  private readonly view: Pick<ViewState, 'zoom'>;
  private zoomedOut = 1; // how far zooming out has added up since you came into the view, times the distance
  private zoomedIn = 1; // how far zooming in has added up at the camera's closest, times the distance

  constructor(view: Pick<ViewState, 'zoom'>) {
    this.view = view;
  }

  /** The camera is at its closest, where a zoom in would no longer move it. */
  get atClosest() {
    return this.view.zoom <= ZOOM_MIN + 1e-6;
  }

  /** Forgets what has added up: on entering or leaving the view, or when the camera isn't where a zoom could switch it. */
  reset() {
    this.zoomedOut = 1;
    this.zoomedIn = 1;
  }

  /** Forgets only what zooming out has added up: while the view is off, every frame, so a zoom in can still add up. */
  resetOut() {
    this.zoomedOut = 1;
  }

  /**
   * In the view, a zoom by `factor`: true once zooming out has added up to leave it. The camera then starts at least that
   * far out from its closest, within its own limit, so a jitter back in doesn't put you straight back in; a view entered
   * with a key from further out (V in a car) goes back to that distance.
   */
  leaves(factor: number): boolean {
    this.zoomedOut = Math.max(1, this.zoomedOut * factor); // zooming in again takes back what a jitter added
    if (this.zoomedOut <= SWITCH_ZOOM) return false;
    this.view.zoom = Math.min(Math.max(this.view.zoom, ZOOM_MIN * this.zoomedOut), ZOOM_MAX);
    this.reset();
    return true;
  }

  /** Behind, with the camera at its closest, a zoom by `factor`: true once zooming in has added up to enter the view. */
  enters(factor: number): boolean {
    this.zoomedIn = Math.min(1, this.zoomedIn * factor); // zooming out again takes back what a jitter took off
    if (this.zoomedIn * SWITCH_ZOOM >= 1) return false;
    this.reset();
    return true;
  }
}
