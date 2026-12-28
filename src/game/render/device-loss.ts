// A lost WebGPU device never comes back, so the page reloads to get a new one (#876). A device that is lost again
// soon after such a reload, as on a bad driver or a GPU short of memory, would reload the page for ever: the tab then
// keeps off WebGPU and draws on WebGL 2, where a lost context waits to be restored instead.
import { forceWebGL2, GpuBackend } from './gpu-backend';
import type { WebGPUStart } from './webgpu-renderer';

/**
 * How soon after one lost device a second counts as the same fault (ms). Longer than a slow phone takes to load the
 * page and lose its device again; shorter than a player takes to leave the game for another app twice.
 */
export const REPEAT_LOSS_MS = 60_000;

/**
 * where the tab remembers a lost device: the time of the last one (ms), or OFF_WEBGPU once two came close together.
 * The map's page (src/map/main.ts) passes the same sessionStorage, so the two pages share this key: a lost device in
 * either, then another in either within REPEAT_LOSS_MS in the same tab, keeps both pages off WebGPU for the tab's life.
 */
const LOSS_KEY = 'joyride.device-lost';
const OFF_WEBGPU = 'off';

/** The tab's own storage, gone when the tab closes; null where site data is blocked, and nothing is remembered. */
type TabStore = Pick<Storage, 'getItem' | 'setItem'> | null;

// storage throws where site data is blocked or full: the loss is then not remembered, and the page still reloads
function read(store: TabStore): string | null {
  try {
    return store?.getItem(LOSS_KEY) ?? null;
  } catch {
    return null;
  }
}

/** Remembers a lost device, before the reload. A second within REPEAT_LOSS_MS keeps the tab off WebGPU. */
export function noteDeviceLost(store: TabStore, nowMs: number) {
  const last = read(store);
  if (last === OFF_WEBGPU) return;
  const repeated = last !== null && nowMs - Number(last) < REPEAT_LOSS_MS;
  try {
    store?.setItem(LOSS_KEY, repeated ? OFF_WEBGPU : String(nowMs));
  } catch {}
}

/** The address's parameters for the renderer's start: with `gpu=webgl2` once the tab keeps off WebGPU. */
export function searchAfterLoss(search: string, store: TabStore): string {
  if (read(store) !== OFF_WEBGPU) return search;
  return forceWebGL2(search);
}

/**
 * Watches for lost graphics, on the game's page and the map's alike: `showLost` says so, and the page reloads to draw
 * again. On WebGL 2 the canvas's lost context waits for its restore. On WebGPU three reports the lost device instead
 * (whenLost, which also reports one lost while the page was setting up), and a lost device never comes back: the page
 * reloads once it's in view, after noting the loss, so a second loss soon after keeps the tab on WebGL 2.
 */
export function reloadAfterLoss(
  canvas: HTMLCanvasElement,
  gpu: Pick<WebGPUStart, 'backend' | 'whenLost'>,
  showLost: () => void,
  store: TabStore,
) {
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    showLost();
  });
  canvas.addEventListener('webglcontextrestored', () => location.reload());
  if (gpu.backend !== GpuBackend.WEBGPU) return;
  const reloadInView = () => {
    if (document.visibilityState === 'visible') location.reload();
  };
  gpu.whenLost(() => {
    showLost();
    noteDeviceLost(store, Date.now());
    document.addEventListener('visibilitychange', reloadInView);
    reloadInView();
  });
}
