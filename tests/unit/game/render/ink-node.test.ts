import * as THREE from 'three';
import { LineBasicNodeMaterial, type NodeBuilder } from 'three/webgpu';
import { expect, test } from 'vitest';
import { inkNodeMaterial } from '#game/render/ink-node';
import { INK_PULL } from '#game/render/toon-style';

const glsl = () =>
  new THREE.LineBasicMaterial({ name: 'ink', color: 0x112233, transparent: true, opacity: 0.67, depthWrite: false });

test("the ink's port is a line node material with the GLSL material's look", () => {
  const source = glsl();
  source.visible = false; // the Outlines setting, off before the port is made
  const ink = inkNodeMaterial(source) as LineBasicNodeMaterial;
  expect(ink).toBeInstanceOf(LineBasicNodeMaterial);
  expect(ink.color.getHex()).toBe(0x112233);
  expect([ink.name, ink.opacity, ink.transparent, ink.depthWrite, ink.visible]).toEqual([
    'ink',
    0.67,
    true,
    false,
    false,
  ]);
});

test('pulls the view-space position, which the projection and the fog read, INK_PULL of the way to the camera', () => {
  const ink = inkNodeMaterial(glsl()) as LineBasicNodeMaterial;
  // three r187's OperatorNode: the plain view position times a constant; reads three's internals, so re-check on a bump
  const pulled = ink.setupPositionView({} as NodeBuilder) as unknown as { op: string; bNode: { value: number } };
  expect(pulled.op).toBe('*');
  expect(pulled.bNode.value).toBeCloseTo(1 - INK_PULL, 9);
});
