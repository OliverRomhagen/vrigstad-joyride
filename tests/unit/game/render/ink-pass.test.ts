import * as THREE from 'three';
import { expect, test } from 'vitest';
import { RendererStateHold } from '#game/render/ink-pass';

// three's scene pass switches the renderer to its own target and puts it back only when nothing throws
test('a pass that throws halfway has the renderer put back, so the plain draw reaches the screen', () => {
  const contextNode = {},
    lighting = {},
    renderer = {
      target: null as THREE.RenderTarget | null,
      mrt: null as unknown,
      getRenderTarget() {
        return this.target;
      },
      setRenderTarget(t: THREE.RenderTarget | null) {
        this.target = t;
      },
      getMRT() {
        return this.mrt;
      },
      setMRT(m: unknown) {
        this.mrt = m;
      },
      autoClear: true,
      autoClearColor: true,
      autoClearDepth: true,
      autoClearStencil: true,
      opaque: true,
      transparent: true,
      contextNode,
      lighting,
    };
  // biome-ignore lint/suspicious/noExplicitAny: a stub of the few renderer members the pass changes
  const held = new RendererStateHold(renderer as any);
  held.hold();
  renderer.setRenderTarget(new THREE.RenderTarget(4, 4));
  renderer.setMRT({});
  Object.assign(renderer, { autoClear: false, opaque: false, transparent: false, contextNode: {}, lighting: {} });
  held.restore();
  expect(renderer.getRenderTarget()).toBeNull();
  expect(renderer.getMRT()).toBeNull();
  expect([renderer.autoClear, renderer.opaque, renderer.transparent]).toEqual([true, true, true]);
  expect(renderer.contextNode).toBe(contextNode);
  expect(renderer.lighting).toBe(lighting);
});

test('the hold is made once and holds the renderer as it is before each draw', () => {
  const renderer = {
    target: null as THREE.RenderTarget | null,
    getRenderTarget() {
      return this.target;
    },
    setRenderTarget(t: THREE.RenderTarget | null) {
      this.target = t;
    },
    getMRT: () => null,
    setMRT: () => {},
    autoClear: true,
  };
  // biome-ignore lint/suspicious/noExplicitAny: a stub of the few renderer members the pass changes
  const held = new RendererStateHold(renderer as any);
  const later = new THREE.RenderTarget(4, 4);
  renderer.setRenderTarget(later);
  renderer.autoClear = false;
  held.hold();
  renderer.setRenderTarget(new THREE.RenderTarget(2, 2));
  renderer.autoClear = true;
  held.restore();
  expect(renderer.getRenderTarget()).toBe(later);
  expect(renderer.autoClear).toBe(false);
});
