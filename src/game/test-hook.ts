// The test hook: read-only state for the smoke tests (tests/e2e), so they do not have to read pixels. Keep it read-only.
// Moved from src/game/main.ts (#177).

import type { BridgeIndex } from '#world/bridges';
import { FURNITURE } from '#world/furniture/definitions';
import type { FurnitureLayout } from '#world/furniture/placement';
import type { GardenLayout } from '#world/gardens';
import type { GardenMeshes } from '#world/mesh/garden-meshes';
import type { VegetationRenderer } from '#world/mesh/vegetation-renderer';
import { BoundaryKind, type BoundaryRun } from '#world/plot-boundaries';
import { DrivewaySource, type Plot } from '#world/plots';
import type { ShoreLayout } from '#world/shore';
import type { StreetscapeLayout } from '#world/streetscape';
import { VegetationContext, VegetationKind, type VegetationLayout } from '#world/vegetation';
import type { WaterBodies } from '#world/water-shapes';
import { type Car, CarMode } from './cars';
import type { KioskKeeperId } from './cast/kiosk-keeper';
import type { PetMove } from './cat-petting';
import { treatsOf } from './cats';
import type { CrewsReport } from './crews-lab';
import type { Emoting } from './emotes';
import type { Health } from './health';
import type { KnallenReport } from './knallen-lab';
import type { MenuTab } from './menu-tab';
import type { MooseState } from './moose';
import type { NetPhase } from './net/friends.svelte';
import type { PlayerState } from './player';
import type { RapierLabState } from './rapier-lab';
import type { BikeRider } from './render/bike-rider';
import type { CarEntry } from './render/car-entry';
import type { FilmGrade } from './render/film-grade';
import type { GpuBackend } from './render/gpu-backend';
import type { Sky } from './render/sky';
import type { SunStreaks } from './render/sun-streaks';
import type { GatewayId } from './sim/gateways';
import type { Loader } from './sim/loader';
import type { MeleeMove } from './sim/melee';
import type { NoteId } from './sim/notes';
import type { Perf } from './sim/perf';
import type { Speech } from './sim/speech';
import type { SniperReport } from './sniper';
import type { GameState, ViewState } from './state';
import type { StreetLamps } from './street-lamps';
import type { SlotMachine } from './ui/slot-machine.svelte';
import type { Owner } from './yard-owner';

/** What the smoke tests can read. The getters are read when a test asks. */
export interface TestHookDeps {
  game: GameState;
  view: ViewState;
  player: PlayerState & Emoting;
  health: Health;
  cars: readonly Car[];
  labs: readonly string[]; // the lab experiments switched on
  readonly mapOpen: boolean; // the map over the game is shown (#707)
  readonly inventoryOpen: boolean; // the inventory screen is shown (#713)
  readonly minimapLayers: readonly string[]; // the ids of the minimap's layers that are on (minimap-layers.ts)
  readonly menuTab: MenuTab | null; // the menu's open tab, null while it's closed (#1471)
  readonly waypoint: { x: number; z: number } | null; // the spot set on the map, or none
  readonly cockpit: boolean; // the camera is in the driver's seat (#473)
  readonly rider: BikeRider['state']; // you on the motocross bike: getting on, riding, off, and how high it flies (#299)
  readonly carEntry: CarEntry['state']; // climbing into a car or out of it, and how far its door is open; null while nothing climbs (#548)
  readonly dive: {
    readonly active: boolean;
    readonly fromM: number;
    readonly last: { readonly kind: string; readonly score: number } | null;
    readonly backS: number;
  }; // a dive off the tower under way (#2603) and from how high (m), the last one's kind and score, and the s until it puts you back on the ladder
  readonly climb: { readonly ladder: number; readonly t: number } | null; // the ladder you're on (0 the diving tower's, then the jetty's bathing ladders) and how high up it your feet are (m); null off every ladder (#2603)
  readonly firstPerson: boolean; // the camera is at your eyes on foot
  readonly swing: MeleeMove | null; // the melee move under way (a shove, a kick, the shovel's swing), or null (#2185)
  readonly glassBroken: number; // how many of the bus shelters' panes are broken now (sim/breakables.ts, #3057)
  readonly styled: boolean; // frames are drawn through the cel-shaded style (#206): on unless the player turned it off in Graphics
  readonly remotePlayers: number | null; // other players shown (lab: multiplayer); null until its code has loaded
  readonly remoteOnFoot: number | null; // of them, the ones drawn on foot now: not in a car, a safehouse or on the title screen
  readonly multiplayer: NetPhase | null; // where multiplayer is, as the menu's Friends tab says it: connecting, ready or stopped; null without its lab, or until its code has loaded
  readonly ragdolls: number; // people knocked over right now
  readonly drops: { readonly lying: readonly string[]; readonly placed: number }; // what lies dropped, by kind, oldest first, and the ostkaka still set out in the village (src/game/drops.ts)
  readonly thrownOff: boolean; // you thrown off the bike as a ragdoll, until you are up (thrown-rider.ts)
  readonly pedestrians: number; // people in the crowd around the player, as many as the area and the hour want (#1779)
  readonly bathers: number; // of them, the bathers at Slättsjöbadet (#2602)
  readonly speech: Pick<Speech, 'now'>; // what is being said just now (#213): the hook's `sayings`
  readonly rapier: RapierLabState | null; // Rapier's world, once it has loaded (#54)
  readonly loader: Pick<Loader, 'parts' | 'isStartReady' | 'startProgress'>; // what the game is loading (#542)
  readonly webgpu: GpuBackend; // the WebGPU renderer's backend: 'webgpu' or 'webgl2'
  readonly pixelRatio: number; // what the canvas is drawn at (sim/pixel-ratio.ts)
  readonly pickadoll: object | null; // the weapons: shots fired, hits, hits that got a mark, splats, the weapon and its ammo
  readonly gallery: object | null; // a round at the range, whether it runs, its score, the time left, the lit boards (#545), its program and its gun's best (#2303)
  // prickskytt (src/game/sniper.ts): how the exercise stands (calm, alarm, won, failed), the verdict once won, how many are painted and how many funktionärer are suspicious; null while it is off
  readonly sniper: SniperReport | null;
  // the arena (src/game/arena.ts): whether it is on, how many cars drive in traffic and how many people walk, how many Halmgubbar and obstacles are spawned, the challenge round's state (running, won, lost), how many Halmgubbar are up and how many aim, and the first Halmgubbe's fighter
  readonly arena: {
    readonly on: boolean;
    readonly traffic: number;
    readonly people: number;
    readonly bots: number;
    readonly obstacles: number;
    readonly challenge: string | null;
    readonly up: number;
    readonly aiming: number;
    readonly fighter: object | null;
  };
  readonly gunBench: object | null; // the range's gun bench (#511): whether it's open, on which gun, how many needed parts are off, and builds tried
  readonly rc: object | null; // once the RC toys' code runs: the toy you steer, the remote's signal, how often a toy broke, where the RC car, plane and helicopter are, and how the plane and the helicopter last came down; with ?lab=multiplayer, its stand and the others' toys as drawn here
  readonly pastorn: { x: number; z: number; node: string | null }; // where Pastorn strolls, and the node of her conversation you're at, null when you aren't talking (#719)
  readonly gateway: { near: GatewayId | null; on: GatewayId | null; reading: NoteId | null }; // the gateway in reach and the one whose mode you're in, by id (#2211), and the note open to read (#2677)
  readonly rings: object | null; // once the ring course's code runs (#2068): whether you fly it, the next ring (0-based), the run's clock and penalties (s), the best total kept, and the last finished run
  readonly trial: object | null; // once the challenges' code runs: the RC car's time trial, as `rings` is, with each lap's time
  readonly delivery: object | null; // once the challenges' code runs: the RC helicopter's delivery round: whether it is on, carrying, the next drop (0-based), the clock (s), parcels broken, the best kept and the last finished round
  readonly donuts: object | null; // ?lab=donuts once its code runs: whether a run is on, its score, multiplier and turns
  readonly driftFx: { blades: number; burning: boolean }; // the drift's drawn effects: the spark blades out of the rear tyres, and whether the boost's fire burns (#2788)
  readonly heist: object | null; // ?lab=heist once its code runs: the heist's phase, whether you carry the loot, how lit you stand, and each patrol's mode
  readonly witnesses: object | null; // the witnesses: deeds done, people witnessing and calling now, calls through, and who saw and heard the last deed
  readonly bassBoxSeat: { near: boolean; on: boolean; fired: number; mode: string; shots: number } | null; // ?lab=crews once its code runs: a box you could climb onto, whether you man one, what it fires (music or fire) and its blasts and paint shots (#2140)
  readonly crews: CrewsReport | null; // ?lab=crews once its code runs: each crew's mode (HANG, BOARD, CRUISE, STRANDED), laps left and its car
  readonly knallen: KnallenReport | null; // ?lab=knallen once its code runs: what Knallen is doing and where, the day's stops, and what Draugr is doing
  readonly character: string | null; // who you play as with ?lab=characters (#1872): you, conny, lillebror or kaparen; null without the lab
  readonly conny: object | null; // ?character=conny once its code runs: the gas meter, hovering, slamming, and the boosts and slams so far
  readonly lillebror: object | null; // ?character=lillebror once its code runs: his charges, whether he's bursting, and the bursts so far
  readonly cloak: object | null; // ?lab=characters&wear= with the bracelet at tier 2 or more, once its code runs: whether you're unseen, the next vanish's charge, and the vanishes so far
  readonly worn: object; // each item's tier, 0 when not worn: ?character=conny wears the rocket, ?character=lillebror the sneakers, ?wear= any
  readonly standIn: string | null; // who stands in your place while the character builder shows them (#1875): you, conny, lillebror or kaparen; null for your own body
  readonly kaparen: boolean | null; // ?character=kaparen once his body is built: whether it is the player's model (#1717); null when you play someone else
  readonly sound: {
    readonly context: string;
    readonly voices: number;
    readonly started: number;
    readonly walls: { readonly leftM: number; readonly rightM: number };
    readonly ambience: {
      readonly around: { readonly water: number; readonly trees: number; readonly built: number };
      readonly playing: readonly string[];
    };
    readonly steps: number;
    readonly otherCars: { readonly heard: number; readonly started: number };
    /** how many police sirens sound now, one a police car in the chase within earshot, and how many yelp (siren-sound.ts) */
    readonly sirens: { readonly wailing: number; readonly yelping: number };
    /** whether the horn of the car you drive sounds now (horn-sound.ts) */
    readonly honking: boolean;
    /** the horn that last began to sound, a garage try-on's included, or null before any (horn-sound.ts, #465) */
    readonly horn: string | null;
    readonly ownEngine: boolean;
    readonly music: { readonly piece: string; readonly sting: string | null; readonly bar: number } | null;
    readonly placedMusic: { readonly heard: string | null; readonly sources: number };
    readonly bassBoxes: number;
  }; // the audio context's state ('none' until Start makes it), the voices playing, the sounds started so far (src/game/audio/player.ts), the nearest house on each side that sound comes back off (Infinity with none in range), what is around the camera with the ambient beds playing there (src/game/audio/ambience-sound.ts), the footsteps and landings that started a sound (src/game/audio/step-sound.ts), how many other cars are heard with the sounds they started (src/game/audio/other-cars.ts), whether the engine of the car you drive plays (src/game/audio/engine-sound.ts), and the piece in the music slot with its sting and the bar it is in, null when none plays (src/game/audio/music.ts), and the piece heard from a place in the village with how many such sources there are (src/game/audio/placed-music.ts), and how many cars play a bass box (src/game/bass-boxes.ts)
  readonly stars: number;
  readonly roadblocks: readonly { readonly x: number; readonly z: number; readonly passed: boolean }[]; // the police's roadblocks ahead of you at three stars (#2764), where each stands and whether you're past it
  readonly track: { onTrack(x: number, z: number): boolean }; // Hagabanan's dirt (#117), read by the smoke tests
  readonly cats: number;
  readonly ownCat: boolean;
  /** playing with your cat with the wand (#1892): its catches so far, whether a pounce is under way, and how far your cat
   * is from you (m), running after the feather as you walk or run (#1906); null when not */
  readonly catWand: { catches: number; pouncing: boolean; catM: number } | null;
  /** petting a cat (#2670): how (cat-petting.ts's PetMove), and whether your hand has got there yet; null when not */
  readonly catPet: { move: PetMove; landed: boolean } | null;
  readonly displayCar: Car | null; // the car parked by Torget at the start, ?vehicle= picks it
  lift: { readonly x: number; readonly z: number; readonly inX: number; readonly inZ: number } | null; // the middle of the lift's bay in Skroten's workshop, and the way in from its door
  // what the car's model and springs are doing
  vehicleVisuals: { state(car: Car): unknown };
  crackShown(car: Car): number; // the crack level its glass shows
  bodyMotion: { state(car: Car): unknown };
  skyDome: Pick<Sky, 'state'>;
  street: { layout: StreetscapeLayout; meshes: readonly unknown[]; tris: number; ms: number };
  debugStreetscape: boolean;
  bridges: {
    index: Pick<BridgeIndex, 'bridges' | 'deckAt'>;
    draw: { meshes: readonly unknown[]; triangles: number; ms: number };
    groundAt(x: number, z: number): number;
  };
  furniture: { layout: FurnitureLayout; draw: { meshes: readonly unknown[]; triangles: number }; ms: number };
  debugFurniture: boolean;
  plots: {
    layout: readonly Pick<Plot, 'driveway'>[];
    runs: readonly Pick<BoundaryRun, 'kind' | 'p'>[];
    draw: { meshes: readonly unknown[]; triangles: number };
    drives: { meshes: readonly unknown[]; triangles: number };
    /** the boundaries and the paving are built after the first frame, or by Start before it: until then they are empty */
    ready: boolean;
    ms: number;
  };
  debugPlots: boolean;
  vegetation: {
    layout: VegetationLayout;
    draw: Pick<VegetationRenderer, 'kept' | 'triangles' | 'visible' | 'chunkCount'>;
    quality: string;
    ms: number;
  };
  /** null until they are built after the first frame, or by Start before it, and with ?gardens=off */
  gardens: { layout: GardenLayout | null; draw: Pick<GardenMeshes, 'meshes' | 'triangles'> | null; ms: number };
  water: {
    bodies: Pick<WaterBodies, 'lakes' | 'courses' | 'levelAt'>;
    surface: { meshes: readonly unknown[]; triangles: number };
    props: { meshes: readonly unknown[]; triangles: number };
    shore: ShoreLayout;
    terrainTriangles: number;
    refinedCells: number;
    buildMs: number;
    inWater(x: number, z: number): boolean;
    hAt(x: number, z: number): number;
  };
  nearestCar(): Car | null;
  readonly kr: number; // in your wallet
  readonly banknotes: number; // in the air or on the ground
  readonly confetti: number; // confetti pieces still falling
  readonly devcon: boolean; // the dev console is open
  build: string; // the commit the page was built from (tools/game-vite.ts)
  readonly fps: boolean; // the console's frame times show
  readonly perf: Pick<Perf, 'sections' | 'stepsPerFrame'>; // where the frames' time went over the last second, costliest first, and the fixed steps a frame ran (src/game/sim/perf.ts): empty outside dev mode and in the first second
  readonly day: { readonly hour: number; readonly night: number; readonly sunLight: number }; // the clock (src/game/day-cycle.ts), its hour through the night skip too (hourOf), and the sun's share of its light
  // its hours, how far its gate has slid across (0 open, 1 shut), and Plåt-Pelle as his rules move him (yard-owner.ts)
  readonly skroten: { readonly open: boolean; readonly gateClosedShare: number; readonly owner: Readonly<Owner> };
  // the empty cans (src/game/sim/cans.ts): how many lie about the village now, how many are in your bag, and Hemköp's
  // pantmaskin (pant.ts): open by the shop's hours, still taking cans in, and the receipt waiting on it (riksdaler)
  // a Janne Vegas machine open on screen (ui/slot-machine.svelte.ts), or null: its screen (MachineView), the game
  // playing (SlotGame), the credit and stake (riksdaler), rounds played since it opened, and the last round's win
  readonly slotMachine: SlotMachine['state'] | null;
  readonly pant: {
    readonly cansLying: number;
    readonly cansCarried: number;
    readonly open: boolean;
    readonly feeding: boolean;
    readonly owedKr: number;
  };
  readonly kioskKeeper: {
    readonly look: KioskKeeperId | null;
    readonly shutterDown: number;
    readonly backHatch: number;
  }; // who is behind the kiosk's front hatch (KioskKeeperId, null while shut), how far down its shutter is and how far up the secret back hatch is, 0 to 1
  readonly moose: readonly { readonly x: number; readonly z: number; readonly state: MooseState }[]; // the moose around the player (src/game/moose.ts)
  readonly dog: { readonly mode: number; readonly x: number; readonly z: number }; // Bulten, Skroten's yard dog: his DogMode (src/game/yard-dog.ts) and where he is
  readonly lights: {
    readonly mode: string;
    readonly dark: number;
    readonly glow: number;
    readonly windows: number; // windows with a light on at night (render/lit-windows.ts)
    readonly windowsShown: boolean; // their panes are being drawn: false by day
    readonly signsLit: boolean; // the shop signs are lit (render/signs.ts): false by day
    readonly stationsLit: boolean; // the petrol stations' canopies are lit (render/petrol-stations.ts): false by day
    readonly windowCones: number; // and the cones of light they throw on the ground outside (render/window-spill.ts)
    readonly beams: { readonly front: number; readonly rear: number }; // the beams and pools on the road (render/car-beams.ts)
    readonly headlight: boolean; // the real light on the player's car is on (render/car-headlight.ts)
    readonly street: Pick<StreetLamps, 'lit' | 'warmCount' | 'warmingSteps' | 'total' | 'cycling' | 'dead'>;
  }; // car lights (car-lamps.ts): ?lights=, lightLevel's dark, glowing lamps; the street lamps' rules (street-lamps.ts)
  sunStreaks: Pick<SunStreaks, 'state'> | null; // null with ?sunrays=off
  filmGrade: Pick<FilmGrade, 'drawn'> | null; // null without ?grade=
}

/** Puts the hook on `window.__joyride`. */
export function installTestHook(g: TestHookDeps) {
  const { game, view, player, health, cars, vehicleVisuals, bodyMotion, skyDome, street, track } = g;
  // installed before the first frame, while every car still stands where it was placed: the smallest gap between two (#409). Skroten's
  // lot is left out of it: its cars stand side by side on purpose, FRESH_GAP_M apart (src/game/skroten-yard.ts)
  let startGapM = Infinity;
  for (let i = 0; i < cars.length; i++)
    for (let j = i + 1; j < cars.length; j++)
      if (!(cars[i].saleKr && cars[j].saleKr))
        startGapM = Math.min(startGapM, Math.hypot(cars[i].x - cars[j].x, cars[i].z - cars[j].z));
  function furnitureState() {
    const { layout, draw, ms } = g.furniture;
    const count = (key: 'kind' | 'source', value: string) => layout.placements.filter(p => p[key] === value).length;
    return {
      total: layout.placements.length,
      byKind: Object.fromEntries(Object.keys(FURNITURE).map(k => [k, count('kind', k)])),
      bySource: {
        osm: count('source', 'osm'),
        override: count('source', 'override'),
        procedural: count('source', 'procedural'),
      },
      meshes: draw.meshes.length,
      triangles: draw.triangles,
      buildMs: Math.round(ms),
      debug: g.debugFurniture,
    };
  }
  function plotsState() {
    const { layout, runs, draw, drives, ready, ms } = g.plots;
    const boundaryM = [0, 0, 0, 0, 0, 0, 0];
    for (const r of runs)
      for (let i = 2; i < r.p.length; i += 2)
        boundaryM[r.kind] += Math.hypot(r.p[i] - r.p[i - 2], r.p[i + 1] - r.p[i - 1]);
    const metres = (k: BoundaryKind) => Math.round(boundaryM[k]);
    return {
      plots: layout.length,
      driveways: {
        mapped: layout.filter(p => p.driveway?.source === DrivewaySource.MAPPED).length,
        generated: layout.filter(p => p.driveway?.source === DrivewaySource.INFERRED).length,
      },
      boundaryM: {
        hedge: metres(BoundaryKind.HEDGE),
        picket: metres(BoundaryKind.PICKET),
        board: metres(BoundaryKind.BOARD),
        wall: metres(BoundaryKind.WALL),
        mesh: metres(BoundaryKind.MESH),
        fieldWall: metres(BoundaryKind.FIELD_WALL),
        roundpole: metres(BoundaryKind.ROUNDPOLE),
      },
      meshes: draw.meshes.length,
      drivewayMeshes: drives.meshes.length,
      drivewayTriangles: drives.triangles,
      triangles: draw.triangles,
      buildMs: Math.round(ms),
      ready,
      debug: g.debugPlots,
    };
  }
  function vegetationState() {
    const { layout, draw, quality, ms } = g.vegetation;
    const trees = (context: string) =>
      layout.placements.filter(p => p.context === context && p.kind === VegetationKind.TREE).length;
    const [near, medium, far] = draw.triangles;
    return {
      inferred: {
        townGreen: trees(VegetationContext.TOWN_GREEN),
        riverside: trees(VegetationContext.RIVERSIDE),
        openGrass: trees(VegetationContext.OPEN_GRASS),
      },
      shrubs: layout.placements.filter(p => p.kind === VegetationKind.SHRUBS).length,
      drawn: draw.kept.length, // after the quality's thinning
      quality,
      chunks: draw.chunkCount,
      visible: draw.visible, // chunks at each level
      triangles: { near, medium, far }, // in every chunk, were all at that level
      buildMs: Math.round(ms),
    };
  }
  function gardensState() {
    const { layout, draw, ms } = g.gardens;
    return {
      gardens: layout?.gardens ?? null, // how many of each style
      shrubs: layout?.shrubs.length ?? 0,
      beds: layout?.beds.length ?? 0,
      meshes: draw?.meshes.length ?? 0,
      visible: draw?.meshes.filter(m => m.visible).length ?? 0, // chunks near the camera
      triangles: draw?.triangles ?? 0,
      buildMs: Math.round(ms),
    };
  }
  function streetscapeState() {
    const L = street.layout,
      m = L.sidewalkM,
      r = (v: number) => Math.round(v);
    return {
      sidewalkM: { mapped: r(m.mapped), derived: r(m.derived), inferred: r(m.inferred) },
      parkingAreas: L.lots.length,
      crossings: L.crossings,
      streetTrees: {
        mapped: L.trees.filter(t => t.source === 'mapped').length,
        inferred: L.trees.filter(t => t.source === 'inferred').length,
      },
      meshes: street.meshes.length,
      triangles: street.tris,
      buildMs: Math.round(street.ms),
      debug: g.debugStreetscape,
    };
  }
  function waterState() {
    const w = g.water,
      level = w.bodies.levelAt(player.x, player.z),
      count = (type: string) => w.shore.stretches.filter(s => s.type === type).length;
    return {
      lakes: w.bodies.lakes.length,
      courses: w.bodies.courses.length,
      meshes: w.surface.meshes.length + w.props.meshes.length,
      triangles: w.surface.triangles,
      propTriangles: w.props.triangles,
      terrainTriangles: w.terrainTriangles,
      refinedCells: w.refinedCells,
      reeds: w.shore.reeds.length / 4,
      stones: w.shore.stones.length / 4,
      shore: { stony: count('stony'), reedy: count('reedy'), sandy: count('sandy'), grassy: count('grassy') },
      buildMs: Math.round(w.buildMs),
      // at the player: the water's level there (null on dry land), the ground, and whether the game calls it wet
      level: Number.isNaN(level) ? null : level,
      ground: w.hAt(player.x, player.z),
      wet: w.inWater(player.x, player.z),
    };
  }
  function bridgeState() {
    const { index, draw, groundAt } = g.bridges;
    const byArchetype: Record<string, number> = { 'road-slab': 0, 'path-steel': 0, 'path-timber': 0 };
    for (const b of index.bridges) byArchetype[b.archetype]++;
    const deck = index.deckAt(player.x, player.z);
    return {
      count: index.bridges.length,
      byArchetype,
      list: index.bridges.map(b => ({
        key: b.key,
        archetype: b.archetype,
        spanM: Math.round(b.spanM * 10) / 10,
        widthM: Math.round(b.halfWidthM * 20) / 10,
        riseM: Math.round(b.riseM * 100) / 100,
        source: b.source,
      })),
      onDeck: deck !== null,
      deckY: deck,
      groundY: groundAt(player.x, player.z),
      meshes: draw.meshes.length,
      triangles: draw.triangles,
      buildMs: Math.round(draw.ms),
    };
  }
  (window as unknown as { __joyride: unknown }).__joyride = {
    state: () => {
      const n = g.nearestCar(),
        displayCar = g.displayCar;
      return {
        hagabanan: { onTrack: track.onTrack(player.x, player.z) },
        started: game.started,
        mapOpen: g.mapOpen,
        inventoryOpen: g.inventoryOpen,
        minimapLayers: [...g.minimapLayers],
        menuTab: g.menuTab,
        waypoint: g.waypoint && { x: g.waypoint.x, z: g.waypoint.z },
        paused: game.paused,
        lab: g.labs,
        cockpit: g.cockpit,
        rider: g.rider,
        carEntry: g.carEntry,
        climb: g.climb && { ladder: g.climb.ladder, t: g.climb.t },
        dive: g.dive,
        firstPerson: g.firstPerson,
        styled: g.styled,
        remotePlayers: g.remotePlayers,
        remoteOnFoot: g.remoteOnFoot,
        multiplayer: g.multiplayer,
        sound: g.sound,
        ragdolls: g.ragdolls,
        drops: g.drops,
        thrownOff: g.thrownOff,
        pedestrians: g.pedestrians,
        bathers: g.bathers,
        // who says which line now, oldest first: a speaker's kind and id, and the line's id
        sayings: g.speech.now.map(s => ({ kind: s.speaker.kind, id: s.speaker.id, line: s.line.id })),
        loading: {
          ready: g.loader.isStartReady,
          progress: g.loader.startProgress,
          parts: g.loader.parts.map(p => ({
            id: p.id,
            status: p.status,
            count: p.count && { ...p.count },
            ms: p.ms === null ? null : Math.round(p.ms),
          })),
        },
        rapier: g.rapier && {
          loadMs: Math.round(g.rapier.loadMs),
          buildMs: Math.round(g.rapier.buildMs),
          props: g.rapier.props,
          joined: g.rapier.joined,
          loose: g.rapier.loose,
          awake: g.rapier.awake,
          stepMs: g.rapier.stepMs,
          frameMs: g.rapier.frameMs,
          steps: g.rapier.steps,
          people: g.rapier.people,
          targets: g.rapier.targets,
          targetsDown: g.rapier.targetsDown,
          movers: g.rapier.movers,
        },
        pickadoll: g.pickadoll,
        gallery: g.gallery,
        sniper: g.sniper,
        arena: g.arena,
        gunBench: g.gunBench,
        rc: g.rc,
        gateway: g.gateway,
        pastorn: g.pastorn,
        rings: g.rings,
        trial: g.trial,
        delivery: g.delivery,
        donuts: g.donuts,
        heist: g.heist,
        driftFx: g.driftFx,
        witnesses: g.witnesses,
        knallen: g.knallen,
        crews: g.crews,
        bassBoxSeat: g.bassBoxSeat,
        character: g.character,
        conny: g.conny,
        lillebror: g.lillebror,
        cloak: g.cloak,
        worn: g.worn,
        standIn: g.standIn,
        kaparen: g.kaparen,
        webgpu: g.webgpu,
        pixelRatio: g.pixelRatio,
        x: player.x,
        z: player.z,
        y: player.y,
        crouched: !!player.crouched, // ducked down on foot (Z, or Option on a Mac, held, player.ts)
        swimming: !!player.swimming, // afloat in deep water (#92, player.ts)
        emote: player.emote ? player.emote.id : null,
        floor: player.floor, // how high what you stand on is: a car's top on a car (#451)
        yaw: view.camYaw,
        zoom: view.zoom,
        inCar: game.inCar,
        car: game.pcar ? game.pcar.type : null,
        near: n ? n.mode : null,
        speed: game.pcar ? game.pcar.v : 0,
        drift: game.pcar ? game.pcar.drift : 0,
        boost: game.pcar ? game.pcar.boost : 0,
        charge: game.pcar ? game.pcar.charge : 0,
        loose: game.pcar ? game.pcar.loose : 0,
        flickDir: game.pcar ? game.pcar.flickDir : 0,
        flickHeld: game.pcar ? game.pcar.flickHeld : 0,
        stars: g.stars,
        roadblocks: g.roadblocks.map(b => ({ x: b.x, z: b.z, passed: b.passed })),
        cats: g.cats,
        treats: treatsOf(game.inventory),
        held: game.inventory.held, // the item in your hands, by id (sim/inventory.ts), or null
        swing: g.swing,
        glassBroken: g.glassBroken,
        owned: { ...game.inventory.counts }, // how many of each item you own, by id
        kr: g.kr,
        banknotes: g.banknotes,
        confetti: g.confetti,
        devcon: g.devcon,
        build: g.build,
        fps: g.fps,
        perf: { sections: g.perf.sections, stepsPerFrame: g.perf.stepsPerFrame },
        hp: health.hp,
        carDmg: game.pcar ? game.pcar.dmg : null,
        carCrack: game.pcar ? g.crackShown(game.pcar) : null,
        carAt: game.pcar ? { x: game.pcar.x, z: game.pcar.z, h: game.pcar.h } : null, // where the car you drive stands, and its heading
        carMods: game.pcar ? { ...game.pcar.mods } : null, // Plåt-Pelle's upgrades on the car you drive
        carColor: game.pcar ? game.pcar.color : null,
        carDecal: game.pcar ? game.pcar.decal : null,
        carParts: game.pcar ? game.pcar.parts : null,
        ownCat: g.ownCat,
        catWand: g.catWand,
        catPet: g.catPet,
        vehicle: displayCar ? vehicleVisuals.state(displayCar) : null,
        nearSelectedVehicle: n === displayCar,
        activeVehicle: game.pcar ? vehicleVisuals.state(game.pcar) : null,
        body: game.pcar ? bodyMotion.state(game.pcar) : null,
        wheelbase: (game.pcar || displayCar)?.T.handling.wheelbaseM ?? 0,
        carCount: cars.filter(c => !c.T.toy).length, // the RC toys left out: they arrive with their download, and show under `rc`
        remoteCars: cars.filter(c => c.mode === CarMode.REMOTE && !c.T.toy).map(c => ({ x: c.x, z: c.z })),
        startGapM,
        lift: g.lift && { x: g.lift.x, z: g.lift.z, inX: g.lift.inX, inZ: g.lift.inZ },
        bike: (b => (b ? { x: b.x, z: b.z } : null))(cars.find(c => c.T.twoWheel && c.mode === CarMode.PARKED)), // the motocross bike parked by Torget (#299), null once ridden off
        forSale: cars.filter(c => c.saleKr).map(c => ({ x: c.x, z: c.z, h: c.h, kr: c.saleKr })), // Skroten's lot
        traffic: cars.filter(c => c.mode === CarMode.AI).map(c => ({ type: c.type, vehicle: vehicleVisuals.state(c) })),
        clouds: skyDome.state(),
        hour: g.day.hour,
        night: g.day.night,
        sunLight: g.day.sunLight,
        skroten: {
          open: g.skroten.open,
          gateClosedShare: g.skroten.gateClosedShare,
          owner: { ...g.skroten.owner },
        },
        slotMachine: g.slotMachine && { ...g.slotMachine },
        pant: { ...g.pant },
        kioskKeeper: {
          look: g.kioskKeeper.look,
          shutterDown: g.kioskKeeper.shutterDown,
          backHatch: g.kioskKeeper.backHatch,
        },
        moose: g.moose.map(m => ({ x: m.x, z: m.z, state: m.state })),
        dog: { mode: g.dog.mode, x: g.dog.x, z: g.dog.z },
        lights: {
          mode: g.lights.mode,
          dark: g.lights.dark,
          glow: g.lights.glow,
          windows: g.lights.windows,
          windowsShown: g.lights.windowsShown,
          signsLit: g.lights.signsLit,
          stationsLit: g.lights.stationsLit,
          windowCones: g.lights.windowCones,
          beams: { front: g.lights.beams.front, rear: g.lights.beams.rear },
          headlight: g.lights.headlight,
          street: {
            lit: g.lights.street.lit,
            warmCount: g.lights.street.warmCount,
            warmingSteps: g.lights.street.warmingSteps,
            total: g.lights.street.total,
            cycling: g.lights.street.cycling,
            dead: g.lights.street.dead,
          },
        },
        sunStreaks: g.sunStreaks?.state() ?? null,
        grade: g.filmGrade?.drawn ?? null, // the ?grade= look; null too once the grade's own pass has failed
        streetscape: streetscapeState(),
        furniture: furnitureState(),
        plots: plotsState(),
        vegetation: vegetationState(),
        gardens: gardensState(),
        water: waterState(),
        bridges: bridgeState(),
      };
    },
  };
}
