// The stage a small 3D scene stands on, beside the game's own: the wiki's scenes (site/src/lib/game-look.ts) and the
// arena setup screen's gun (gun-preview.ts). A renderer of its own, set up as the game's, in a box on the page.
// Browser only: it makes its renderer and reads the page's media queries when it is made.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { pixelRatio, setUpRenderer } from './stage';

/**
 * What every 3D scene of the wiki's shares: a renderer set up as the game's, drawing into `host`, a camera you turn by
 * dragging, the size following `host`, and one loop that stops when the scene is disposed. A scene adds its meshes and lights
 * to `scene` and sets `frame` and `resized` for what is its own, and `draw` and `changed` if it draws its own way or seldom.
 */
export class Stage {
  /** a touch screen: no antialiasing, and the scenes cast fewer shadows, as in the game */
  readonly coarse = matchMedia('(pointer: coarse)').matches;
  /** the visitor asked for less motion: nothing turns or drives by itself */
  readonly still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly controls: OrbitControls;
  /** you are dragging the scene round just now */
  dragging = false;
  /** you have dragged the scene round: what turned by itself stays still from then on, until a scene sets this back */
  hasDragged = false;
  /** Called every frame before it is drawn, with the seconds since the last one. */
  frame: (dt: number) => void = () => {};
  /** Called when `host` changes size, after the renderer and the camera's aspect have followed it. */
  resized: (width: number, height: number) => void = () => {};
  /** Draws the scene: plainly, unless a scene draws it its own way (the gun preview, through the toon style). */
  draw: () => void = () => this.renderer.render(this.scene, this.camera);
  /**
   * Called after `frame`: whether the scene changed and is drawn though the camera didn't move. Always, unless a scene
   * that stands still most of the time says otherwise, to draw only when it moves.
   */
  changed: () => boolean = () => true;

  private readonly timer = new THREE.Timer();
  private readonly fit: ResizeObserver;
  private readonly seen: IntersectionObserver;
  private onScreen = true;
  private request = 0;

  constructor(
    private readonly host: HTMLElement,
    view: { fov: number; near: number; far: number },
  ) {
    this.renderer = new THREE.WebGLRenderer({ antialias: !this.coarse, alpha: true });
    setUpRenderer(this.renderer, pixelRatio(this.coarse, devicePixelRatio));
    host.append(this.renderer.domElement);
    this.camera = new THREE.PerspectiveCamera(view.fov, 1, view.near, view.far);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.enablePan = false;
    // `start` comes with a finger or the pointer going down, before it has moved: a tap, or a finger that goes on to scroll
    // the page, isn't a drag. The camera moving while it is down is.
    this.controls.addEventListener('start', () => {
      this.dragging = true;
    });
    this.controls.addEventListener('change', () => {
      if (this.dragging) this.hasDragged = true;
    });
    this.controls.addEventListener('end', () => {
      this.dragging = false;
    });
    this.fit = new ResizeObserver(() => this.resize());
    this.fit.observe(host);
    // draw only while the scene is on screen
    this.seen = new IntersectionObserver(([entry]) => {
      this.onScreen = entry.isIntersecting;
    });
    this.seen.observe(host);
  }

  /** Starts drawing: call it once the scene is built. */
  start() {
    const loop = () => {
      this.request = requestAnimationFrame(loop);
      this.timer.update();
      if (!this.onScreen) return;
      this.frame(Math.min(this.timer.getDelta(), 0.1));
      const changed = this.changed();
      // update() says whether the camera moved: dragged, or easing out of a drag
      if (this.controls.update() || changed) this.draw();
    };
    loop();
  }

  private resize() {
    const { clientWidth: width, clientHeight: height } = this.host;
    if (!width || !height) return; // hidden: a size of 0 would make the camera's aspect NaN
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.resized(width, height);
    this.camera.updateProjectionMatrix();
    this.controls.update();
    // setSize clears the canvas: draw again now, before the browser paints, or the page's background flashes through
    this.draw();
  }

  dispose() {
    cancelAnimationFrame(this.request);
    this.fit.disconnect();
    this.seen.disconnect();
    this.controls.dispose();
    this.timer.dispose();
    this.renderer.dispose();
    // dispose() keeps the WebGL context, and browsers allow only a few: going back and forth between pages would use them up
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}
