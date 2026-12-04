// The backends ?lab=webgpu's renderer draws on (#57). Apart from webgpu-renderer.ts, so the page can name them without
// three's WebGPU build, which that module brings and the page loads only behind the lab's import().

export const GpuBackend = { WEBGPU: 'webgpu', WEBGL2: 'webgl2' } as const;
export type GpuBackend = (typeof GpuBackend)[keyof typeof GpuBackend];
