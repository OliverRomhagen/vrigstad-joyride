// The way to the waypoint along the roads (#1232): planned from where the player is, drawn on the minimap, and planned
// again when the waypoint or the way of travelling changes, when the player strays off the route, or every few seconds while they move, so it
// stays the closest way from where they are. The graphs are built the first time each mode is needed. Plain data, no DOM.
// shortcut: the first leg runs straight from the player to an end of the nearest road piece, through any houses in between.
import type { Point, RoadLine } from '#world/roads';
import { buildRoadGraph, planRoute, type RoadGraph, RouteMode } from '#world/route';
import type { WaypointSpot } from './waypoint';

const REPLAN_S = 10; // plan again this often while moving, so a shorter way found on the way is taken
const MOVED_M = 1; // moving means being this far from where the route was planned
const OFF_ROUTE_M = 15; // or at once when the player is this far from the route

/** Distance (m) from `p` to the polyline `pts`, and the index of the point its nearest segment ends at. */
function nearestOnLine(p: Point, pts: readonly Point[]): { dist: number; end: number } {
  let best = Infinity,
    end = 1;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1],
      [bx, bz] = pts[i],
      dx = bx - ax,
      dz = bz - az,
      len2 = dx * dx + dz * dz,
      t = len2 > 0 ? Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - az) * dz) / len2)) : 0;
    const d = Math.hypot(p[0] - (ax + t * dx), p[1] - (az + t * dz));
    if (d < best) {
      best = d;
      end = i;
    }
  }
  return { dist: best, end };
}

export class RouteGuide {
  private readonly lines: readonly RoadLine[];
  private readonly graphs = new Map<RouteMode, RoadGraph>();
  private line: Point[] = []; // from the player to the waypoint, along the roads; empty when there is no route
  private version = -1; // the waypoint's version the route was planned for
  private mode: RouteMode | null = null;
  private plannedAtS = -Infinity;
  private plannedFrom: Point = [0, 0];
  private readonly head: Point = [0, 0]; // the shown line's first point, where the player is
  private readonly shown: Point[] = []; // what `update` returns: refilled each call, so the minimap allocates nothing per frame

  constructor(lines: readonly RoadLine[]) {
    this.lines = lines;
  }

  /**
   * The route as points from `from` to the waypoint, planned again if it is stale. `nowS` is the game's clock in seconds.
   * The legs already passed are cut off, so the line starts at `from` (#1264). With no waypoint it is empty.
   * The array is reused by the next call: draw it, don't keep it.
   */
  update(
    from: Point,
    nowS: number,
    inCar: boolean,
    spot: Readonly<WaypointSpot> | null,
    version: number,
  ): readonly Point[] {
    this.shown.length = 0;
    if (!spot) {
      this.line = [];
      this.version = -1;
      return this.shown;
    }
    const mode: RouteMode = inCar ? RouteMode.DRIVE : RouteMode.WALK;
    let near = this.line.length > 1 ? nearestOnLine(from, this.line) : null;
    const stale =
      version !== this.version ||
      mode !== this.mode ||
      (nowS - this.plannedAtS >= REPLAN_S &&
        Math.hypot(from[0] - this.plannedFrom[0], from[1] - this.plannedFrom[1]) >= MOVED_M) ||
      (near !== null && near.dist > OFF_ROUTE_M);
    if (stale) {
      this.plan(from, spot, mode, version, nowS);
      near = this.line.length > 1 ? nearestOnLine(from, this.line) : null;
    }
    if (!near) return this.shown;
    this.head[0] = from[0]; // a copy of `from`: the caller reuses it
    this.head[1] = from[1];
    this.shown.push(this.head);
    for (let i = near.end; i < this.line.length; i++) this.shown.push(this.line[i]);
    return this.shown;
  }

  private plan(from: Point, spot: Readonly<WaypointSpot>, mode: RouteMode, version: number, nowS: number): void {
    let g = this.graphs.get(mode);
    if (!g) {
      g = buildRoadGraph(this.lines, mode);
      this.graphs.set(mode, g);
    }
    const to: Point = [spot.x, spot.z];
    const roads = planRoute(g, from, to);
    this.plannedFrom = [from[0], from[1]]; // a copy: the caller may reuse `from`
    this.line = roads ? [this.plannedFrom, ...roads, to] : [];
    this.version = version;
    this.mode = mode;
    this.plannedAtS = nowS;
  }
}
