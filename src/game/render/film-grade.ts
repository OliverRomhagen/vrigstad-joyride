// Draws the photographic grade (#140; the looks are sim/film-grade.ts): the finished picture's colours looked up in a
// small 3D texture, as the last step of the pass over the screen. The HUD, the minimap and the film grain are page
// elements over the canvas, so no look touches them.
import * as THREE from 'three';
import { pass, texture3D, vec4 } from 'three/tsl';
import type { PassNode, RenderPipeline, WebGPURenderer } from 'three/webgpu';
import { bakeGrade, type GradedLook } from '#game/sim/film-grade';
import type { TslNode as N } from '#world/mesh/tsl';
import { type PassGpu, passSamples, RendererStateHold, writtenPipeline } from './ink-pass';

/** colours a side of the lookup table: 128 kB, and the graphics card blends between them */
const LUT_SIZE = 32;

function lutTexture(look: GradedLook): THREE.Data3DTexture {
  const lut = new THREE.Data3DTexture(bakeGrade(look, LUT_SIZE), LUT_SIZE, LUT_SIZE, LUT_SIZE);
  lut.minFilter = lut.magFilter = THREE.LinearFilter;
  lut.needsUpdate = true;
  return lut;
}

export class FilmGrade {
  private readonly lut: THREE.Data3DTexture;
  private pipeline: RenderPipeline | null = null;
  private scenePass: PassNode | null = null;
  private readonly held: RendererStateHold;
  private failed = false;

  constructor(
    private readonly renderer: WebGPURenderer,
    private readonly look: GradedLook,
    private readonly gpu: PassGpu,
  ) {
    this.lut = lutTexture(look);
    this.held = new RendererStateHold(renderer);
  }

  /** the look asked for; null once the grade's own pass has failed, though the ink pass, which gives up on its own, can still draw it */
  get drawn(): GradedLook | null {
    return this.failed ? null : this.look;
  }

  /** The grade as a step in a pass that already draws the picture: the ink pass's last one, so it costs no pass of its own. */
  readonly grade = (rgb: N): N =>
    // the first and last colours sit in the middle of the table's outer cells
    texture3D(this.lut).sample(
      rgb
        .clamp(0, 1)
        .mul((LUT_SIZE - 1) / LUT_SIZE)
        .add(0.5 / LUT_SIZE),
    ).rgb;

  /**
   * Draws the scene through a pass of the grade's own, for a frame without the ink pass, in place of the renderer's
   * render. The page draws one scene with one camera, so the first frame's are kept. If the pass throws, the picture is
   * drawn ungraded, once and for good.
   */
  render(scene: THREE.Scene, camera: THREE.Camera) {
    if (!this.failed) {
      this.held.hold();
      try {
        this.pipeline ??= this.makePipeline(scene, camera);
        this.pipeline.render();
        return;
      } catch (err) {
        this.held.restore();
        this.failed = true;
        console.warn('Film grade failed: the world is drawn without it', err);
        this.giveUpPass();
      }
    }
    this.renderer.render(scene, camera);
  }

  /** Frees the pass's full-size targets. The table stays: the ink pass may still read it. */
  private giveUpPass() {
    try {
      this.pipeline?.dispose();
      this.scenePass?.dispose();
    } catch (err) {
      console.warn('Film grade: could not free its pass', err);
    }
    this.pipeline = this.scenePass = null;
  }

  private makePipeline(scene: THREE.Scene, camera: THREE.Camera): RenderPipeline {
    this.scenePass = pass(scene, camera, { samples: passSamples(this.renderer, this.gpu) });
    const picture: N = this.scenePass.getTextureNode();
    return writtenPipeline(this.renderer, vec4(this.grade(picture.rgb), picture.a));
  }
}
