// Who stands at a gateway in the village (#2211), such as Lillebror, who lends the RC toys, and Galne Gunnar, who lets you
// into the arena from the shooting range (#2677): made once, standing still. Gunnar walks home at night, so he is
// render/gunnar.ts's, not drawn here. Its ring is a mark (render/mark-meshes.ts); the gateways themselves are
// sim/gateways.ts.
import type * as THREE from 'three';
import { GatewayHost, type GatewaySite, hostSpot } from '#game/sim/gateways';
import { KID_SCALE } from '#game/sim/lillebror';
import { bakeInkEdges } from './ink-edges';
import { lillebrorParts } from './lillebror-body';
import { INK_CREASE_DEG } from './toon-style';

/** What the hosts need: the scene, the sites and the ground's height. */
export interface GatewayHostsDeps {
  scene: Pick<THREE.Object3D, 'add'>;
  sites: readonly GatewaySite[];
  groundAt(x: number, z: number): number;
}

/** Draws every gateway's host that stands still, once. */
export function placeGatewayHosts({ scene, sites, groundAt }: GatewayHostsDeps) {
  for (const s of sites) {
    if (s.gateway.host !== GatewayHost.LILLEBROR) continue;
    const { x, z, h } = hostSpot(s),
      body = lillebror();
    body.position.set(x, groundAt(x, z), z);
    body.rotation.y = -h; // a person's mesh faces −z at rest, as the player's does
    scene.add(body);
  }
}

/** Lillebror, at a child's size. */
function lillebror(): THREE.Object3D {
  const body = lillebrorParts(true);
  // baked now, as the kiosk keeper's are: the toon style would otherwise bake them the first frame he shows, and
  // rebuild the shared paint's shaders then, mid-game when outlines are switched on later
  for (const m of [body.body, body.legs[0], body.arms?.[0], body.forearms?.[0]])
    if (m) bakeInkEdges(m.geometry, INK_CREASE_DEG);
  body.scale.setScalar(KID_SCALE);
  return body;
}
