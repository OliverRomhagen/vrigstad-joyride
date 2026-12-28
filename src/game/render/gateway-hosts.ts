// Who stands at a gateway in the village (#2211), such as Lillebror, who lends the RC toys, and Galne Gunnar, who lets you
// into the arena from the shooting range (#2677): made once, standing still. Its ring is
// a mark (render/mark-meshes.ts); the gateways themselves are sim/gateways.ts.
import type * as THREE from 'three';
import { gunnar } from '#game/cast/gunnar';
import { GatewayHost, type GatewaySite } from '#game/sim/gateways';
import { KID_SCALE } from '#game/sim/lillebror';
import { castMesh } from './cast-mesh';
import { bakeInkEdges } from './ink-edges';
import { lillebrorParts } from './lillebror-body';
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
    const x = s.x - Math.sin(s.h) * HOST_BACK_M,
      z = s.z + Math.cos(s.h) * HOST_BACK_M,
      body =
        s.gateway.host === GatewayHost.LILLEBROR
          ? lillebror()
          : s.gateway.host === GatewayHost.GUNNAR
            ? galneGunnar()
            : null;
    if (!body) continue;
    body.position.set(x, groundAt(x, z), z);
    // a person's mesh faces −z at rest, as the player's does, and a drafted one +z, as the drafts draw them
    body.rotation.y = s.gateway.host === GatewayHost.LILLEBROR ? -s.h : Math.PI - s.h;
    scene.add(body);
  }
}

/** Lillebror, at a child's size. */
function lillebror(): THREE.Object3D {
  const body = lillebrorParts(true);
  // baked now, as the kiosk keeper's are: the toon style would otherwise bake them the first frame he shows, and
  // rebuild the shared paint's shaders then, mid-game when outlines are switched on later
  for (const m of [body.body, body.legs[0], body.arms?.[0]]) if (m) bakeInkEdges(m.geometry, INK_CREASE_DEG);
  body.scale.setScalar(KID_SCALE);
  return body;
}

/** Galne Gunnar, at the arena's gateway on the range. */
function galneGunnar(): THREE.Object3D {
  const body = castMesh(gunnar());
  bakeInkEdges(body.geometry, INK_CREASE_DEG); // now, as Lillebror's are
  return body;
}
