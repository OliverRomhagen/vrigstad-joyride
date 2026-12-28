import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { noteDeviceLost, REPEAT_LOSS_MS, reloadAfterLoss, searchAfterLoss } from '#game/render/device-loss';
import { GpuBackend } from '#game/render/gpu-backend';
import type { WebGPUStart } from '#game/render/webgpu-renderer';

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

describe('reloading after a lost WebGPU device', () => {
  const canvas = { addEventListener: () => {} } as unknown as HTMLCanvasElement;
  let visibilityState: DocumentVisibilityState;
  let shown: (() => void) | null;
  let reload: ReturnType<typeof vi.fn>;
  type LostHandler = Parameters<WebGPUStart['whenLost']>[0];
  const lostDevice: Parameters<LostHandler>[0] = { api: 'WebGPU', message: 'lost', reason: null, originalEvent: null };
  let lose: LostHandler | null;
  const gpu = (backend: GpuBackend): Pick<WebGPUStart, 'backend' | 'whenLost'> => ({
    backend,
    whenLost: lost => {
      lose = lost;
    },
  });

  beforeEach(() => {
    visibilityState = 'hidden';
    shown = null;
    lose = null;
    reload = vi.fn();
    vi.stubGlobal('document', {
      get visibilityState() {
        return visibilityState;
      },
      addEventListener: (type: string, listener: () => void) => {
        if (type === 'visibilitychange') shown = listener;
      },
    });
    vi.stubGlobal('location', { reload });
    vi.useFakeTimers();
    vi.setSystemTime(5000);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('says so, notes the loss and reloads once the page is in view', () => {
    const store = tabStore();
    const showLost = vi.fn();
    reloadAfterLoss(canvas, gpu(GpuBackend.WEBGPU), showLost, store);
    expect(showLost).not.toHaveBeenCalled();
    lose?.(lostDevice);
    expect(showLost).toHaveBeenCalledTimes(1);
    expect(store.getItem('joyride.device-lost')).toBe('5000');
    expect(reload).not.toHaveBeenCalled();
    visibilityState = 'visible';
    shown?.();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('reloads at once when the device is lost in view, and a second loss soon after keeps the tab off WebGPU', () => {
    const store = tabStore();
    visibilityState = 'visible';
    reloadAfterLoss(canvas, gpu(GpuBackend.WEBGPU), () => {}, store);
    lose?.(lostDevice);
    expect(reload).toHaveBeenCalledTimes(1);
    vi.setSystemTime(5000 + REPEAT_LOSS_MS - 1);
    reloadAfterLoss(canvas, gpu(GpuBackend.WEBGPU), () => {}, store);
    lose?.(lostDevice);
    expect(searchAfterLoss('', store)).toBe('?gpu=webgl2');
  });

  it('waits for the lost context on WebGL 2 instead of watching for a lost device', () => {
    reloadAfterLoss(canvas, gpu(GpuBackend.WEBGL2), () => {}, tabStore());
    expect(lose).toBeNull();
  });
});
