// The lamps' halos and the cars' glow at their size for the WebGPU lab (?lab=webgpu, #870). Both are THREE.Points, and
// WebGPU draws a point one pixel wide whatever its size (three r187's PointsNodeMaterial says so; its WebGL 2 fallback
// keeps the size). three's way to a sized point there is a Sprite drawn once per point, instanced, with a
// PointsNodeMaterial reading each point's position from an instanced attribute, which this sets up.
//
// The shape: the owner keeps its THREE.Points and goes on writing to it as it does for WebGLRenderer, and a Sprite hung
// under it draws what it holds. The sprite reads the points' own arrays through instanced attributes of its own (three
// r187 instances only an InstancedBufferAttribute), and just before each draw takes the points' draw range as its count
// and uploads the arrays again when the owner has changed them. The points themselves draw nothing; hiding them hides
// the sprite with them.
//
// portScene hangs a sprite under every THREE.Points in the scene once, before the first frame: the halos and the cars'
// glow, made before it runs. A Points made later is drawn one pixel wide, as without this.
import * as THREE from 'three';
import { instancedBufferAttribute, materialColor, vec4 } from 'three/tsl';
import { PointsNodeMaterial } from 'three/webgpu';
import type { TslNode as N } from '#world/mesh/tsl';

/** one of the points' attributes, with the sprite's instanced copy over the same array */
interface Mirror {
  source: THREE.BufferAttribute;
  instanced: THREE.InstancedBufferAttribute;
  /** the source's version when the copy was last uploaded */
  version: number;
}

function mirror(source: THREE.BufferAttribute): Mirror {
  const instanced = new THREE.InstancedBufferAttribute(source.array, source.itemSize).setUsage(source.usage);
  return { source, instanced, version: source.version };
}

/** the sprite's material: the points' own when it's a node material already (a port of it), else one made like it */
function spriteMaterial(source: THREE.Material): PointsNodeMaterial {
  if (source instanceof PointsNodeMaterial) return source;
  // any other material (a ShaderMaterial, say) would be read wrong as a PointsMaterial: the caller warns and leaves it
  if (!(source instanceof THREE.PointsMaterial)) throw new Error(`a ${source.type} can't be drawn at size`);
  const points = source;
  return new PointsNodeMaterial({
    size: points.size,
    sizeAttenuation: points.sizeAttenuation,
    map: points.map,
    color: points.color,
    opacity: points.opacity,
    transparent: points.transparent,
    depthTest: points.depthTest,
    depthWrite: points.depthWrite,
    blending: points.blending,
    toneMapped: points.toneMapped,
    fog: points.fog,
  });
}

/**
 * Draws `points` at their size with WebGPURenderer, from a Sprite under them. Call it once the scene is built, before
 * the first render; it changes nothing the owner reads or writes. The points get a material that draws nothing, which
 * frees the sprite's when the owner frees it.
 */
export function drawPointsAtSize(points: THREE.Points): THREE.Sprite {
  const geometry = points.geometry;
  const position = mirror(geometry.getAttribute('position') as THREE.BufferAttribute);
  const colour = geometry.hasAttribute('color')
    ? mirror(geometry.getAttribute('color') as THREE.BufferAttribute)
    : null;
  const material = spriteMaterial(points.material as THREE.Material);
  material.positionNode = instancedBufferAttribute(position.instanced, 'vec3');
  // the colour and texture as the points had them, times each point's own colour
  if (colour) material.colorNode = materialColor.mul(vec4(instancedBufferAttribute(colour.instanced, 'vec3') as N, 1));
  material.vertexColors = false; // the sprite's quad has no colours of its own

  const sprite = new THREE.Sprite(material);
  // a quad of its own, freed with the points: three frees the instanced copies only through the geometry's dispose (#973)
  sprite.geometry = sprite.geometry.clone();
  geometry.addEventListener('dispose', () => sprite.geometry.dispose());
  sprite.name = `${points.name || 'points'}:sized`;
  sprite.frustumCulled = false; // its points are anywhere; the quad's own bounds say nothing about them
  sprite.renderOrder = points.renderOrder;
  sprite.count = 0;
  const mirrors = colour ? [position, colour] : [position];
  sprite.onBeforeRender = () => {
    // the halos and the glow always draw from their first point, so the range's count is how many to draw
    sprite.count = Math.min(geometry.drawRange.count, position.source.count);
    for (const m of mirrors)
      if (m.source.version !== m.version) {
        m.version = m.source.version;
        m.instanced.needsUpdate = true;
        m.source.clearUpdateRanges(); // never uploaded itself now, so its ranges would only pile up
      }
  };

  const nothing = new THREE.PointsMaterial({ visible: false });
  nothing.addEventListener('dispose', () => material.dispose());
  points.material = nothing;
  points.add(sprite);
  return sprite;
}
