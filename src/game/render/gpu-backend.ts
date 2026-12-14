// The backends the WebGPU renderer draws on (#57). Apart from webgpu-renderer.ts, so code that names them, such as the
// dev console, needs no three's WebGPU build, which that module brings. Their strings are RendererKind's, the list a
// frame recording names the renderer from.
import { RendererKind } from '#game/sim/renderer-kind';

export const GpuBackend = { WEBGPU: RendererKind.WEBGPU, WEBGL2: RendererKind.WEBGL2 } as const;
export type GpuBackend = (typeof GpuBackend)[keyof typeof GpuBackend];

/** The URL parameter that picks a backend: `?gpu=webgl2` forces the fallback. One name for the code that reads it, the code that sets it and the console's `url`. */
export const GPU_PARAM = 'gpu';

/** The address's parameters with `gpu=webgl2` set: the renderer's start then skips WebGPU, as the player's Force WebGL 2 setting asks. */
export function forceWebGL2(search: string): string {
  const params = new URLSearchParams(search);
  params.set(GPU_PARAM, GpuBackend.WEBGL2);
  return `?${params}`;
}
