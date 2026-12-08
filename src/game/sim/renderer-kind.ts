// What draws the game's frames (#57): three's WebGPU renderer on one of its two backends, or a WebGLRenderer where it can't start.
// Named once here, in sim code, so a frame recording (frame-recording.ts) can say which it was and the render code's
// GpuBackend takes its two from the same list.

export const RendererKind = { WEBGL: 'webgl', WEBGPU: 'webgpu', WEBGL2: 'webgl2' } as const;
export type RendererKind = (typeof RendererKind)[keyof typeof RendererKind];
