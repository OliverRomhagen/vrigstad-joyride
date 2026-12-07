// What draws the game's frames (#57): today's WebGLRenderer, or ?lab=webgpu's renderer on one of its two backends.
// Named once here, in sim code, so a frame recording (frame-recording.ts) can say which it was and the render code's
// GpuBackend takes its two from the same list.

export const RendererKind = { WEBGL: 'webgl', WEBGPU: 'webgpu', WEBGL2: 'webgl2' } as const;
export type RendererKind = (typeof RendererKind)[keyof typeof RendererKind];
