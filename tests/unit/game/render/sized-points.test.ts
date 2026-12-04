import * as THREE from 'three';
import { PointsNodeMaterial } from 'three/webgpu';
import { describe, expect, it, vi } from 'vitest';
import { drawPointsAtSize } from '#game/render/sized-points';

function glow(n: number) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  geometry.setDrawRange(0, 0);
  const points = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      size: 1.4,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    }),
  );
  points.name = 'glow';
  points.renderOrder = 10;
  return points;
}

/** what the renderer does before it draws the sprite */
const draw = (sprite: THREE.Sprite) =>
  sprite.onBeforeRender(
    null as unknown as THREE.WebGLRenderer,
    new THREE.Scene(),
    new THREE.Camera(),
    sprite.geometry,
    sprite.material,
    null as unknown as THREE.Group,
  );

describe('drawPointsAtSize (?lab=webgpu)', () => {
  it('hangs a sprite drawn like the points under them, and leaves the points drawing nothing', () => {
    const points = glow(8),
      old = points.material as THREE.PointsMaterial;
    const sprite = drawPointsAtSize(points);
    expect(sprite.parent).toBe(points);
    expect(sprite.material).toBeInstanceOf(PointsNodeMaterial);
    const m = sprite.material as PointsNodeMaterial;
    expect([m.size, m.blending, m.depthWrite, m.toneMapped, m.vertexColors]).toEqual([
      old.size,
      old.blending,
      old.depthWrite,
      old.toneMapped,
      false,
    ]);
    expect(sprite.renderOrder).toBe(10);
    expect((points.material as THREE.Material).visible).toBe(false);
  });

  it('draws as many as the points’ draw range, and uploads again only when the owner changed them', () => {
    const points = glow(8);
    const sprite = drawPointsAtSize(points);
    const colour = points.geometry.getAttribute('color') as THREE.BufferAttribute;
    points.geometry.setDrawRange(0, 3);
    draw(sprite);
    expect(sprite.count).toBe(3);
    expect((sprite.material as PointsNodeMaterial).colorNode).not.toBeNull(); // each point's own colour
    colour.addUpdateRange(0, 3);
    colour.needsUpdate = true;
    draw(sprite);
    expect(colour.updateRanges).toEqual([]); // never uploaded itself, so its ranges are cleared
    points.geometry.setDrawRange(0, 99);
    draw(sprite);
    expect(sprite.count).toBe(8); // no more than the points hold
  });

  it('takes over a points material that is a node material already, so a port of it is kept', () => {
    const points = glow(4);
    const ported = new PointsNodeMaterial();
    points.material = ported as unknown as THREE.PointsMaterial; // what a port of it puts there
    expect(drawPointsAtSize(points).material).toBe(ported);
  });

  it('refuses points with a material it would read wrong, and hangs nothing under them', () => {
    const points = glow(4);
    points.material = new THREE.ShaderMaterial() as unknown as THREE.PointsMaterial;
    expect(() => drawPointsAtSize(points)).toThrow(/ShaderMaterial/);
    expect(points.children).toHaveLength(0);
  });

  it('frees the sprite’s material when the owner frees the points’ material', () => {
    const points = glow(4);
    const sprite = drawPointsAtSize(points);
    const freed = vi.fn();
    (sprite.material as THREE.Material).addEventListener('dispose', freed);
    (points.material as THREE.Material).dispose();
    expect(freed).toHaveBeenCalledOnce();
  });

  it('draws from a quad of its own, freed when the owner frees the points’ geometry', () => {
    const points = glow(4);
    const shared = new THREE.Sprite().geometry;
    const sprite = drawPointsAtSize(points);
    expect(sprite.geometry).not.toBe(shared);
    expect(sprite.geometry.getAttribute('position')).toBeInstanceOf(THREE.InterleavedBufferAttribute);
    const freed = vi.fn();
    sprite.geometry.addEventListener('dispose', freed);
    points.geometry.dispose();
    expect(freed).toHaveBeenCalledOnce();
  });
});
