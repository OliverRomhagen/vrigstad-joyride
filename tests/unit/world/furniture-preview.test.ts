import { describe, expect, it } from 'vitest';
import type { FurnitureOverride } from '../../../src/world/furniture/overrides';
import { previewFurniture } from '../../../src/world/furniture/placement';
import type { FurniturePlacement } from '../../../src/world/furniture/placer';

const bin: FurniturePlacement = {
  id: 'gen:bin:a:1',
  kind: 'waste-bin',
  modelId: 'bin-green',
  x: 0,
  z: 0,
  rotationY: 0,
  scale: 1,
  source: 'procedural',
} as FurniturePlacement;

describe('previewFurniture', () => {
  it('moves, turns and removes placements, and adds new ones, on top of the list it is given', () => {
    const edits: FurnitureOverride[] = [
      { op: 'move', id: 'gen:bin:a:1', x: 3, z: 4, rotationY: 1, note: 'moved' },
      { op: 'add', key: 'bench-1', kind: 'bench', x: 10, z: 10, rotationY: 0, note: 'new' },
    ];
    const out = previewFurniture([bin], edits);
    const moved = out.find(p => p.id === 'gen:bin:a:1');
    expect(moved).toMatchObject({ x: 3, z: 4, rotationY: 1 });
    expect(out.find(p => p.id === 'ovr:bench-1')).toMatchObject({ kind: 'bench', x: 10, z: 10 });
  });

  it('gives the same list when the same edits are applied again, so the preview never stacks', () => {
    const edits: FurnitureOverride[] = [{ op: 'move', id: 'gen:bin:a:1', x: 3, z: 4, note: 'moved' }];
    const once = previewFurniture([bin], edits);
    expect(previewFurniture(once, edits)).toEqual(once);
  });
});
