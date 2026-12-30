import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { MarkPurpose } from '#game/interactions';
import { HeistProps } from '#game/render/heist-props';
import { BANK_HEIST } from '#game/sim/bank-heist';
import { HeistPhase, newHeist } from '#game/sim/heist';

function setUp() {
  const marks = { add: vi.fn(), remove: vi.fn() },
    props = new HeistProps({
      scene: new THREE.Scene(),
      groundAt: () => 0,
      boxGeo: () => new THREE.BufferGeometry(),
      paintMat: new THREE.MeshLambertMaterial(),
      plan: BANK_HEIST,
      doc: { createElement: () => ({ width: 0, height: 0, getContext: () => null }) } as never,
      marks,
    });
  return { marks, props, state: newHeist(BANK_HEIST) };
}

describe('the night heist’s exit is an objective mark while you carry the loot', () => {
  it('marks the exit, as wide as it reaches, once you have the loot, and only once', () => {
    const t = setUp();
    t.props.update(t.state);
    expect(t.marks.add).not.toHaveBeenCalled();
    t.state.phase = HeistPhase.CARRYING;
    t.props.update(t.state);
    t.props.update(t.state);
    expect(t.marks.add).toHaveBeenCalledOnce();
    const { x, z, reachM } = BANK_HEIST.exit;
    expect(t.marks.add).toHaveBeenCalledWith(
      expect.objectContaining({ purpose: MarkPurpose.OBJECTIVE, x, z, radiusM: reachM }),
    );
  });

  it('takes the mark away when the heist ends', () => {
    const t = setUp();
    t.state.phase = HeistPhase.CARRYING;
    t.props.update(t.state);
    t.state.phase = HeistPhase.ESCAPED;
    t.props.update(t.state);
    expect(t.marks.remove).toHaveBeenCalledWith(t.marks.add.mock.calls[0]![0].id);
  });
});
