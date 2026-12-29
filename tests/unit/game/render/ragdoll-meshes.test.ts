import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { SKIN } from '#game/appearance-colours';
import type { BoxPart } from '#game/box-part';
import type { Npc } from '#game/pedestrians';
import type { KnockedDown } from '#game/ragdolls';
import { RagdollMeshes } from '#game/render/ragdoll-meshes';

// the boxes each knocked-over person is drawn with, by part: what boxGeo was asked for, in the order dress builds them
function dressed(look: Npc['look'], swimwear?: boolean) {
  const asked: BoxPart[][] = [];
  const body = {
    npc: { look, swimwear } as Npc,
    r: { scale: 1 },
    shown: new Array(60).fill(0),
  } as unknown as KnockedDown;
  new RagdollMeshes({
    scene: new THREE.Scene(),
    groundAt: () => 0,
    geoCache: {},
    boxGeo: parts => {
      asked.push(parts);
      return new THREE.BufferGeometry();
    },
    paintMat: new THREE.MeshBasicMaterial(),
    blob: parent => parent,
    ragdolls: { bodies: [body] },
    meshOf: () => undefined,
  }).update();
  const [torso, head, arm, leg] = asked; // the second arm and leg share the first's geometry
  return { torso, head, arm, leg };
}
const colours = (parts: BoxPart[]) => parts.map(p => p[6]);

describe('RagdollMeshes', () => {
  it('dresses someone knocked over as they stood: sleeves and trousers in their colours', () => {
    const { torso, arm, leg } = dressed({ shirt: '#123456', pants: '#654321', hair: '#000000' });
    expect(colours(torso)).toEqual(['#123456']);
    expect(colours(arm)).toEqual(['#123456']);
    expect(colours(leg)).toEqual(['#654321']);
  });

  it('keeps a bather in their swimwear: bare arms, and bare legs under the trunks at the hips (#2602)', () => {
    const { torso, arm, leg } = dressed({ shirt: '#1f4fa3', pants: '#1f4fa3', hair: '#000000' }, true); // a swimsuit
    expect(colours(torso)).toEqual(['#1f4fa3']);
    expect(colours(arm)).toEqual([SKIN]);
    expect(colours(leg)).toEqual(['#1f4fa3', SKIN]);
    const [trunks, bare] = leg;
    expect(trunks[4]).toBeGreaterThan(bare[4]); // up at the hip end (+y, the limb's way from the foot to the hip)
    expect(trunks[4] + trunks[1] / 2).toBeCloseTo(0.4); // flush with the top of the 0.8 m leg
  });
});
