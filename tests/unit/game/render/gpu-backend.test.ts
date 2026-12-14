import { describe, expect, it } from 'vitest';
import { forceWebGL2 } from '#game/render/gpu-backend';

describe('forceWebGL2', () => {
  it('sets the gpu parameter and keeps the others', () => {
    expect(forceWebGL2('')).toBe('?gpu=webgl2');
    expect(forceWebGL2('?dev&gpu=webgpu')).toBe('?dev=&gpu=webgl2');
  });
});
