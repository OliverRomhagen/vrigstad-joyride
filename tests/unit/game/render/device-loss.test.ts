import { describe, expect, it } from 'vitest';
import { noteDeviceLost, REPEAT_LOSS_MS, searchAfterLoss } from '#game/render/device-loss';
import { forceWebGL2 } from '#game/render/gpu-backend';

function tabStore() {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  };
}

const blocked = {
  getItem: () => {
    throw new Error('blocked');
  },
  setItem: () => {
    throw new Error('blocked');
  },
};

describe('a lost WebGPU device', () => {
  it('leaves the next load on WebGPU after one loss', () => {
    const store = tabStore();
    noteDeviceLost(store, 1000);
    expect(searchAfterLoss('?dev', store)).toBe('?dev');
  });

  it('keeps the tab off WebGPU after a second loss soon after the first', () => {
    const store = tabStore();
    noteDeviceLost(store, 1000);
    noteDeviceLost(store, 1000 + REPEAT_LOSS_MS - 1);
    expect(searchAfterLoss('?dev', store)).toBe('?dev=&gpu=webgl2');
    expect(searchAfterLoss('', store)).toBe('?gpu=webgl2');
  });

  it('counts a loss long after the last as a first one, as when a phone leaves the game twice', () => {
    const store = tabStore();
    noteDeviceLost(store, 1000);
    noteDeviceLost(store, 1000 + REPEAT_LOSS_MS);
    expect(searchAfterLoss('', store)).toBe('');
    noteDeviceLost(store, 1000 + REPEAT_LOSS_MS + 5);
    expect(searchAfterLoss('', store)).toBe('?gpu=webgl2');
  });

  it('stays off WebGPU for the rest of the tab, whatever is lost later', () => {
    const store = tabStore();
    noteDeviceLost(store, 0);
    noteDeviceLost(store, 1);
    noteDeviceLost(store, 10 * REPEAT_LOSS_MS);
    expect(searchAfterLoss('', store)).toBe('?gpu=webgl2');
  });

  it('remembers nothing where storage is blocked or missing, and does not throw', () => {
    noteDeviceLost(blocked, 0);
    noteDeviceLost(blocked, 1);
    expect(searchAfterLoss('?dev', blocked)).toBe('?dev');
    noteDeviceLost(null, 0);
    expect(searchAfterLoss('?dev', null)).toBe('?dev');
  });
});

describe('forceWebGL2', () => {
  it('sets the gpu parameter and keeps the others', () => {
    expect(forceWebGL2('')).toBe('?gpu=webgl2');
    expect(forceWebGL2('?dev&gpu=webgpu')).toBe('?dev=&gpu=webgl2');
  });
});
