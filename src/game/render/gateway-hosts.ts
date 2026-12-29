// Who stands at a gateway in the village (#2211), such as Lillebror, who lends the RC toys: made once, standing still. Its ring is
// a mark (render/mark-meshes.ts); the gateways themselves are sim/gateways.ts.
import type * as THREE from 'three';
import { GatewayHost, type GatewaySite } from '#game/sim/gateways';
import { KID_SCALE } from '#game/sim/lillebror';
import { bakeInkEdges } from './ink-edges';
import { lillebrorParts } from './lillebror-body';
import { personParts } from './models';
import { INK_CREASE_DEG } from './toon-style';

/** how far behind the mark's centre its host stands (m): a step back, inside the ring, so you walk up to them */
const HOST_BACK_M = 0.4;

/** What the hosts need: the scene, the sites and the ground's height. */
export interface GatewayHostsDeps {
  scene: Pick<THREE.Object3D, 'add'>;
  sites: readonly GatewaySite[];
  groundAt(x: number, z: number): number;
}

/** Draws every gateway's host, once. */
export function placeGatewayHosts({ scene, sites, groundAt }: GatewayHostsDeps) {
  for (const s of sites) {
    if (!s.gateway.host) continue;
    const isKid = s.gateway.host === GatewayHost.LILLEBROR,
      body = isKid ? lillebrorParts(true) : personParts('#17171a', '#2b3f63', '#1d130c', false, true),
      x = s.x - Math.sin(s.h) * HOST_BACK_M,
      z = s.z + Math.cos(s.h) * HOST_BACK_M;
    // baked now, as the kiosk keeper's are: the toon style would otherwise bake them the first frame he shows, and
    // rebuild the shared paint's shaders then, mid-game when outlines are switched on later
    for (const m of [body.body, body.legs[0], body.arms?.[0], body.forearms?.[0]])
      if (m) bakeInkEdges(m.geometry, INK_CREASE_DEG);
    if (isKid) body.scale.setScalar(KID_SCALE);
    body.position.set(x, groundAt(x, z), z);
    body.rotation.y = -s.h; // a person faces −z at rest, as the player's mesh does
    scene.add(body);
  }
}
