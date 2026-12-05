// The backends ?lab=webgpu's renderer draws on (#57). Apart from webgpu-renderer.ts, so the page can name them without
// three's WebGPU build, which that module brings and the page loads only behind the lab's import(). Their strings are
// RendererKind's, the list a frame recording names the renderer from.
import { RendererKind } from '#game/sim/renderer-kind';

export const GpuBackend = { WEBGPU: RendererKind.WEBGPU, WEBGL2: RendererKind.WEBGL2 } as const;
export type GpuBackend = (typeof GpuBackend)[keyof typeof GpuBackend];
