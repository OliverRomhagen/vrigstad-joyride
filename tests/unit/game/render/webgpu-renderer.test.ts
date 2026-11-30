import * as THREE from 'three';
import { NodeMaterial } from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { Sky } from '../../../../src/game/render/sky';
import { portScene } from '../../../../src/game/render/webgpu-renderer';
import { DEFAULT_CLOUDS } from '../../../../src/world/clouds';
import { WaterMaterial } from '../../../../src/world/mesh/water-material';
import { WaterNodeMaterial } from '../../../../src/world/mesh/water-node-material';
import { GAME_WATER } from '../../../../src/world/water-palette';

const sunDir = new THREE.Vector3(0, 1, 0);

function stage() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xd6e4e6, 0.0007);
  const sky = new Sky({ top: 0x5f97c9, horizon: 0xd6e4e6, sunColour: 0xfff1d0, sunDir, clouds: DEFAULT_CLOUDS });
  const lake = new WaterMaterial({
    colours: GAME_WATER,
    sunDir,
    horizon: new THREE.Color(),
    flowing: false,
    detail: 'full',
  });
  const box = new THREE.BoxGeometry();
  const water = new THREE.Mesh(box, lake.material);
  const plain = new THREE.Mesh(box, new THREE.MeshLambertMaterial());
  const custom = new THREE.Mesh(box, new THREE.ShaderMaterial());
  custom.name = 'streaks';
  scene.add(sky.mesh, water, plain, custom);
  return { scene, sky, lake, water, plain, custom };
}

describe('portScene (?lab=webgpu)', () => {
  it('swaps the sky and the water for their TSL ports, and leaves ordinary materials to the renderer', () => {
    const { scene, sky, lake, water, plain } = stage();
    const plainMaterial = plain.material;
    portScene(scene, sky, [lake]);
    expect(sky.mesh.material).toBeInstanceOf(NodeMaterial);
    expect(water.material).toBeInstanceOf(WaterNodeMaterial);
    expect(plain.material).toBe(plainMaterial);
  });

  it('hides a mesh whose hand-written shader has no port, and names it', () => {
    const { scene, sky, lake, custom } = stage();
    expect(portScene(scene, sky, [lake])).toEqual(['streaks']);
    expect(custom.visible).toBe(false);
  });

  it('gives the scene a fog node, so the fog colour written in sRGB is decoded on this renderer', () => {
    const { scene, sky, lake } = stage();
    portScene(scene, sky, [lake]);
    expect((scene as THREE.Scene & { fogNode?: unknown }).fogNode).toBeTruthy();
  });
});
