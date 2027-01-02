// Multiplayer prototype (lab: multiplayer, the design in #1457): joins the room the page's address names and connects
// the session to the game. ?net= picks the connector (tabs by default, webrtc or relay) and ?room= the room
// (torget for tabs; the relay makes a new one).
// Page code: it reads the address, and fills in the menu's Friends tab (./invite-panel.ts).
import type { Car } from '#game/cars';
import type { Commands } from '#game/commands';
import type { MenuTab } from '#game/menu-tab';
import { RemotePlayers, type RemotePlayersDeps } from '#game/render/remote-players';
import type { AmmoId } from '#game/sim/ammo';
import type { GameEvents } from '#game/sim/events';
import type { GunBuild } from '#game/sim/gun-builds';
import type { WeaponId } from '#game/sim/shots';
import type { GameState } from '#game/state';
import { JOIN_NOTICE_ID, joinLine, NetParam } from './connector-names';
import { type BeforeJoin, connect } from './connectors';
import { type Friends, NetPhase } from './friends.svelte';
import { friendsToasts, showInvitePanel } from './invite-panel';
import { RoomEvents } from './room-events';
import { FriendGunBuilds } from './room-guns';
import { registerRoomCommands, rulesFromUrl } from './room-rules';
import { type DrawFriendShot, FriendShots, ShotVolleys } from './room-shots';
import { Session, type ToyRoom } from './session';
import type { Pose } from './shared-cars';
import type { CarLook } from './snapshots';

const BACKUP_MS = 200; // with no frame for this long, the session runs on a timer instead (ms)
// with no frame for this long the game has stopped, paused or not (the GPU lost, say), so the player stands still (ms)
const STOPPED_MS = 1000;
// How many distinct paints the others may bring for cars made here; past this, a new paint is drawn as the first one
// brought. A paint a car here has already built that type's body in isn't counted, so the village's own colours never
// run out. It was set when each car type in each paint was a geometry kept for good; a colour mixed to order now gets a
// body of its own, freed when it is painted over (carGeo in render/models.ts), so memory no longer grows without it.
// Whether to keep it is #1848
const MAX_PAINTS = 32;
const START_POLL_MS = 100; // how often joining checks whether the player has pressed Start (ms)

/**
 * Shows what joining tells the relay on the title screen, above Start, and waits for Start: pressing it is the
 * player's choice to join, with the notice read. main.ts puts the line up before Start can be tapped, so a tap it kept
 * while the renderer started, which has started the game by the time this code loads, was made with the notice in view
 * too; this takes the line over. Only with no line shown, which the relay never has, is the notice a toast after.
 */
function noticeBeforeStart(g: MultiplayerDeps): BeforeJoin {
  return notice =>
    new Promise(resolve => {
      const shown = document.getElementById(JOIN_NOTICE_ID);
      if (g.game.started) {
        if (shown) shown.remove();
        else g.toast(notice, 8);
        return resolve();
      }
      const line = shown ?? document.createElement('p');
      line.id = JOIN_NOTICE_ID;
      line.className = 'fine';
      line.textContent = joinLine(notice);
      if (!shown) document.getElementById('go-box')?.before(line);
      const wait = setInterval(() => {
        if (!g.game.started) return;
        clearInterval(wait);
        line.remove();
        resolve();
      }, START_POLL_MS);
    });
}

/**
 * Says why the player gets no room. Before Start, as a broken link or one from another build fails before the notice is shown, the line above
 * Start, which says Start joins the room, would stay and a toast would be gone before they looked: the line says it
 * instead, and the toast follows once they have pressed Start.
 */
function sayNoRoom(g: MultiplayerDeps, tell: MultiplayerDeps['toast'], why: string) {
  const shown = document.getElementById(JOIN_NOTICE_ID);
  if (g.game.started || !shown) {
    shown?.remove();
    tell(why, 6);
    return;
  }
  shown.textContent = why;
  const wait = setInterval(() => {
    if (!g.game.started) return;
    clearInterval(wait);
    shown.remove();
    tell(why, 6);
  }, START_POLL_MS);
}

/** What multiplayer reads from the game, and the few things it does to it. */
export interface MultiplayerDeps {
  /** what the menu's Friends tab shows: made with the tab, before this code loaded */
  friends: Friends;
  game: Pick<GameState, 'inCar' | 'pcar' | 'paused' | 'started'>;
  player: { x: number; z: number; h: number; speed: number; y: number; floor: number; phase: number };
  /** the car that carries the player on foot: the one they stand on, or are in the air above */
  carriedBy: () => Car | null;
  /** writes where this frame draws the car `c`, between its last two steps */
  drawnAt: (c: Car, out: { x: number; z: number; h: number }) => void;
  /** whether the player is inside a safehouse */
  inside: () => boolean;
  cars: readonly Car[];
  /** the cars parked when the village was built, taken before anyone could drive one */
  seeded: readonly Car[];
  /** where each of `seeded` stood then */
  seededAt: readonly Pose[];
  /** the car the village parked in place of `c` when this player sold it, if any */
  replacementOf: (c: Car) => Car | null;
  /** whether a car standing at (x, z) is where it can be sold: at Skroten, whatever this player's clock says of its hours */
  canSell: (x: number, z: number) => boolean;
  remotes: RemotePlayersDeps;
  /** the RC toys, this player's and the others'; absent in a test's room without them */
  toys?: ToyRoom;
  /** the console's commands: the room's rules add `room` */
  commands: Pick<Commands, 'register'>;
  /** the vehicle id of a car's model, if it wears one */
  modelOf: (c: Car) => string | null;
  /** whether this window already keeps a geometry for a car of this type in this paint */
  knownPaint: (type: string, color: string) => boolean;
  /** whether selling `c`, or the far-car prune taking it, parks a new car in its place */
  replaces: (c: Car) => boolean;
  /** makes a car nobody drives, as another player's looks, and adds it to the village */
  addCar: (look: CarLook, x: number, z: number, h: number, replaceable: boolean) => Car;
  /** whether selling `c`, or the far-car prune taking it, parks a new car in its place from now on */
  setReplaceable: (c: Car, replaceable: boolean) => void;
  removeCar: (c: Car) => void;
  /** `made` stands in for `old`, the same shared car in another model: what the game holds of `old` moves to it */
  rebuilt: (old: Car, made: Car) => void;
  placeCar: (c: Car) => void;
  /** has the frame place `c`'s meshes after the steps: for the cars the others drive, which move on the steps */
  placeAfterSteps: (c: Car) => void;
  /** puts the player back on their feet */
  getOut: () => void;
  toast: (text: string, seconds: number) => void;
  /** forgets a toast the HUD still holds */
  dropToast: (text: string) => void;
  /** the tab the menu shows, null while it's closed: the room's toasts are dropped once it shows the Friends tab, which says the same (friendsToasts) */
  menuTab: () => MenuTab | null;
  /** the game's events (sim/events.ts): those that reach the room go to the others, and theirs come in (net/room-events.ts) */
  events: Pick<GameEvents, 'on' | 'receive' | 'pending' | 'emit'>;
  /** draws a pull of a friend's trigger, harming nothing (Pickadoll.fireFriends) */
  friendShot: DrawFriendShot;
  /** this player's own builds of a gun, refitted at the gun bench (Pickadoll.builds): the others draw their shots as them */
  gunBuilds(): ReadonlyMap<WeaponId, GunBuild>;
}

/** This player in a room, as the game's loop sees it. */
export interface Multiplayer {
  /** one frame */
  update(): void;
  /**
   * one fixed step, before the game's rules: moves the cars the others drive to where they were at `at`, the time the
   * step stands for (ms, on performance.now's clock, which the session runs on) (Session.stepCars)
   */
  stepCars(at: number): void;
  /** how many other players are shown */
  readonly peers: number;
  /** how many of them are drawn on foot now */
  readonly onFoot: number;
  /** whether `c` is one of the village's own cars, which the room shares */
  isVillageCar(c: Car): boolean;
  /**
   * a shot of this player's plane hit the plane of the player `to`, as drawn here; false when it doesn't count,
   * with this player's own plane shot down
   */
  toyHit(to: string, ammo: AmmoId): boolean;
  /** this player fired a pull of `weapon`'s trigger from (x, y, z) along yaw and pitch (rad): the others draw it (net/room-shots.ts) */
  shotFired(weapon: WeaponId, ammo: AmmoId, x: number, y: number, z: number, yaw: number, pitch: number): void;
}

/** Joins the room, and shows it in the menu's Friends tab. */
export async function startMultiplayer(g: MultiplayerDeps): Promise<Multiplayer> {
  const query = new URLSearchParams(location.search);
  const tell = friendsToasts({ toast: g.toast, drop: g.dropToast, menuTab: g.menuTab }),
    transport = await connect(g.friends.connector, query.get(NetParam.ROOM), noticeBeforeStart(g)).catch(
      (err: unknown) => {
        // the player asked for a room and gets none: say so, rather than leave them alone in the village, and in the tab
        const why = err instanceof Error ? err.message : String(err);
        sayNoRoom(g, tell, why);
        g.friends.stop(why);
        throw err;
      },
    ),
    driven = () => (g.game.inCar ? g.game.pcar : null);
  // while the game is paused the speed is 0, whatever it was when the game stopped, or the others would coast the player
  // on past where they stand, and pull them back at each snapshot. The pause, not a gap between frames: below five
  // frames a second the backup timer below runs between frames too, while the car still moves. A game whose frames
  // stopped without the pause (its GPU lost) stands still as well, once no frame has run for STOPPED_MS
  let lastFrame = performance.now(); // never set back, as the computer's own clock can be
  const still = () => g.game.paused || performance.now() - lastFrame > STOPPED_MS;
  const paints = new Set<string>();
  const paintOf = (type: string, color: string) => {
    if (paints.has(color) || g.knownPaint(type, color)) return color;
    if (paints.size >= MAX_PAINTS) return paints.values().next().value!;
    paints.add(color);
    return color;
  };
  const remotes = new RemotePlayers(g.remotes);
  const roomEvents = new RoomEvents(g.events, line => console.warn(line));
  const clock = () => performance.now(); // never set back or forward, as the computer's own clock can be
  const volleys = new ShotVolleys(g.events);
  const friendGuns = new FriendGunBuilds();
  const session = new Session({
    clock: () => performance.now(), // never set back or forward, as the computer's own clock can be
    transport,
    events: roomEvents,
    guns: { mine: g.gunBuilds, friends: friendGuns },
    remotes,
    toys: g.toys,
    rules: g.toys ? rulesFromUrl(query) : undefined, // the rules of a room this player hosts: `?toy-hits=paint`
    // every car is drawn between its last two steps: the one this player drives, and the others', which the session
    // moves on the steps (stepCars)
    drawnAt: g.drawnAt,
    carrier: () => {
      const c = driven() ? null : g.carriedBy();
      return c && { car: c, above: Math.max(0, g.player.y - g.player.floor) };
    },
    local: () => {
      const c = driven(),
        p = g.player;
      return c
        ? { x: c.x, z: c.z, h: c.h, vh: c.vh, v: still() ? 0 : c.v, y: 0, phase: 0, hidden: false }
        : // hidden before Start too: snapshots still go out, or the others would drop this player, but nobody stands
          // at Torget for them while the title screen is up (#1399)
          {
            x: p.x,
            z: p.z,
            h: p.h,
            vh: p.h,
            v: still() ? 0 : p.speed,
            y: p.y,
            phase: p.phase,
            hidden: g.inside() || !g.game.started,
          };
    },
    cars: {
      cars: g.cars,
      seeded: g.seeded,
      seededAt: g.seededAt,
      replacementOf: g.replacementOf,
      canSell: g.canSell,
      driven,
      look: c => ({ type: c.type, model: g.modelOf(c), color: c.color }),
      modelOf: g.modelOf,
      replaces: g.replaces,
      addCar: (look, x, z, h, replaceable) =>
        g.addCar({ ...look, color: paintOf(look.type, look.color) }, x, z, h, replaceable),
      setReplaceable: g.setReplaceable,
      removeCar: g.removeCar,
      rebuilt: g.rebuilt,
      placeCar: g.placeCar,
      placeAfterSteps: g.placeAfterSteps,
      lostCar: () => {
        // on foot already: they got out before this player's next snapshot told the host
        if (!driven()) return;
        g.getOut();
        g.toast('Someone else got in first.', 2);
      },
    },
  });
  const friendShots = new FriendShots({
    bus: g.events,
    draw: g.friendShot,
    weaponOf: (peer, weapon) => friendGuns.weaponOf(peer, weapon),
    clock,
    drawnPlayer: id => session.drawnPlayer(id),
    groundAt: g.remotes.groundAt,
    get paused() {
      return g.game.paused;
    },
  });
  if (g.toys) registerRoomCommands(g.commands, session); // the room's only rule so far is the rc toys'
  const closePanel = showInvitePanel(
    {
      friends: g.friends,
      peers: () => session.peers,
      hosting: () => session.hosting,
      tell,
      rules: g.toys ? session : undefined,
    },
    transport,
  );
  g.friends.phase = NetPhase.READY;

  let running = true,
    lastUpdate = performance.now(); // never set back, as the computer's own clock can be
  // The game's loop stops while the pause menu is open, and the pause menu opens whenever the tab is hidden (#1070),
  // which is every time a player goes to a chat app to send a code. A player not heard from for SILENT_MS drops out of
  // the room and loses their car, so the session also runs on a timer when no frame has run it lately. A hidden tab's
  // timers run about once a second, inside SILENT_MS; a phone that suspends the page altogether still drops out, and
  // comes back when it returns.
  const backup = setInterval(() => {
    if (performance.now() - lastUpdate > BACKUP_MS) step();
  }, BACKUP_MS);
  // run by each frame of the game
  function update() {
    lastFrame = performance.now();
    step(true);
    if (running) friendShots.step(lastFrame); // drawn with the frames: a hidden tab's timer fires none
  }
  // `isFrame`: run by a frame, not the backup timer
  function step(isFrame = false) {
    if (!running) return;
    lastUpdate = performance.now();
    try {
      // a stretch of shots that is due is raised, and goes with a snapshot once the bus delivers it. Only with the
      // frames: a hidden tab's timer would raise stretches the bus holds until the frames come back, and they would go
      // together in one snapshot
      if (isFrame) volleys.step(lastUpdate);
      session.update();
    } catch (err) {
      stop(err);
    }
  }
  function stepCars(at: number) {
    if (!running) return;
    try {
      session.stepCars(at);
    } catch (err) {
      stop(err);
    }
  }
  function stop(err: unknown) {
    running = false;
    clearInterval(backup);
    roomEvents.stop();
    friendShots.stop();
    console.warn('Lab: multiplayer stopped', err);
    try {
      session.leave();
    } catch (e) {
      console.warn('Lab: multiplayer could not leave', e);
    }
    // after the leave, so a panel that fails to stop can't keep the session in the room. Its tab says multiplayer
    // stopped, and the HUD too, for a player with the menu closed
    try {
      closePanel();
    } catch (e) {
      console.warn('Lab: multiplayer could not stop its invite panel', e);
    }
    g.friends.stop(); // here too, so the tab says it stopped even when the panel's stop threw
    tell('Multiplayer stopped.', 6);
  }
  return {
    // A throw turns multiplayer off with a warning: thrown every frame, it would stop each frame before the drawing.
    // Leaving lets go of the cars the others drove.
    update,
    stepCars,
    get peers() {
      return running ? session.peers : 0;
    },
    get onFoot() {
      return running ? remotes.onFoot : 0;
    },
    isVillageCar: c => running && session.isVillageCar(c),
    toyHit: (to, ammo) => running && session.toyHit(to, ammo),
    shotFired: (weapon, ammo, x, y, z, yaw, pitch) => {
      if (!running) return;
      // from where this player's snapshot puts them, as the others draw them: their car, or them on foot
      const o = driven() ?? g.player;
      volleys.fired(weapon, ammo, x - o.x, y - g.remotes.groundAt(o.x, o.z), z - o.z, yaw, pitch, clock());
    },
  };
}
