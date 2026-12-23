// Music from a place in the village (#704): a box on a car, a radio in a window. Each source is a piece and a point
// that may move; only the nearest is heard, as each track is a whole instrument voice outside the sounds' budget. It
// keeps its own beat on the game's clock from the moment it was added, so walking up to it joins the song where it has
// got to, as a real box would, rather than starting it over for you, and what draws the beat keeps time with sound off. Heard in the world: on its own bus through the car's cabin and off
// the houses, its bass kept, darker the farther off it is, and standing back under the game's own music. Past its
// range its voices stop; a silent voice still costs.
import { FILTER } from '#game/sim/sounds/kinds';
import type { Piece } from '#game/sim/sounds/music';
import { BUS } from '#game/sim/sounds/patch';
import { Performance, TICK_MS } from './performance';
import { Placement, PlaceSetting, type WorldPoint } from './place';
import type { SoundPlayer } from './player';

/** a source starts to be heard within this distance of the ears (m), silent there: see EDGE_FADE_M */
export const MUSIC_HEARD_FROM_M = 120;
/** over this many metres inside MUSIC_HEARD_FROM_M a source rises from silence to its own level: a loud one (a bass
 * box turned up) neither pops in at the edge nor cuts out past MUSIC_LET_GO_M */
const EDGE_FADE_M = 30;
/** and is let go past this one, so a source at the edge isn't started and stopped as it wavers */
export const MUSIC_LET_GO_M = 150;
/** full volume inside this distance (m), quieter beyond, halving with each doubling, unless the source says */
const REFERENCE_M = 8;
/** the source heard counts as this much nearer than it is, against another: it keeps its place until passed */
const KEEP_SHARE = 0.75;
/**
 * the farther off, the darker: the low-pass is open to TONE_NEAR_HZ inside TONE_NEAR_M and closes to TONE_FAR_HZ at
 * TONE_FAR_M, evenly in pitch between them, so from down the street only the kick and the bass get through
 */
const TONE_NEAR_HZ = 6000;
const TONE_FAR_HZ = 800;
const TONE_NEAR_M = 10;
const TONE_FAR_M = 100;
/** under the game's own music (a minigame's score) the world's stands back by this much, × its level (−12 dB) */
const UNDER_SCORE = 0.25;
/** it fades in as it starts to be heard, and out as it is let go, with this time constant (s) */
const FADE_S = 0.15;
/** a piece let go has faded out by now (s), and its voices stop */
const FADE_OUT_S = 0.8;
/** its nodes leave the graph this long after it is let go (ms): once its voices' release has run out */
const RELEASE_AFTER_MS = 1500;
/** the tone and level follow the distance with this time constant (s): written once a frame */
const FOLLOW_S = 0.05;
/** the music heard drifting this far off its beat on the game's clock (s) puts it back on it: a stall, a hidden tab, a
 * pause, or frames below 15 fps, where the game's clock runs slower than the audio clock */
const RESYNC_S = 0.25;
/** and no sooner than this after the last time (s, audio clock), so a phone that stays slow isn't rebuilt every frame */
const RESYNC_EVERY_S = 3;

/** Music from a place: the piece, and where it plays from now. */
export interface MusicSource {
  /** the piece's id (src/game/sim/sounds/music.ts) */
  readonly piece: string;
  /** full volume inside this distance (m); REFERENCE_M when left out */
  readonly referenceM?: number;
  /** Writes where it plays from now into `out`; false while it is silent (its box switched off). */
  at(out: WorldPoint): boolean;
  /** how loud it plays now, as a share of the piece as mixed (its box's volume knob); 1 when left out */
  gain?(): number;
}

export interface PlacedMusicDeps {
  /** the pieces by id */
  pieces: Readonly<Record<string, Piece>>;
  /** the sound player: its clock, the instruments' voices, the nodes around them, and the ears */
  sound: Pick<SoundPlayer, 'enabled' | 'clockS' | 'instrument' | 'context' | 'busInput' | 'ears' | 'placing'>;
  /** how many voices one piece may hold (MUSIC_VOICES): a track each */
  maxVoices: number;
  /** whether the game's own music plays: the world's stands back under it */
  scoreOn: () => boolean;
  /**
   * a phone: there the world's music stops while the game's own plays, rather than standing back under it, as the two
   * together would hold twice the music's voices (MUSIC_VOICES)
   */
  yieldsToScore: boolean;
  /**
   * the game's clock (s), which runs with sound off too: a source's beat is counted on it, so what shows the beat (a
   * box's rings) and what fires on it (the crews' cannon) keep the game's time, sound or none, and the music joins it
   * when heard. When the two clocks drift apart (a pause, a stall, a hidden tab, below 15 fps), the music heard joins
   * the beat again once it is RESYNC_S off, at most every RESYNC_EVERY_S: on a phone that stays slow it runs a little
   * ahead of the beat in between
   */
  now: () => number;
}

/** What is heard, for the test hook: the piece of the source heard (null for none), and how many sources there are. */
export interface PlacedMusicState {
  readonly heard: string | null;
  readonly sources: number;
}

/** One source as it is heard: its piece playing through its tone, its fade and its place. */
interface Hearing {
  readonly source: Entry;
  readonly performance: Performance;
  readonly tone: BiquadFilterNode;
  readonly fade: GainNode;
  /** null with `?place=off`: played flat, quieter with distance all the same */
  readonly placement: Placement | null;
  /** the audio clock less the game's when it was joined (s): how far it has drifted is how far this has moved */
  readonly offsetS: number;
}

interface Entry {
  readonly source: MusicSource;
  readonly piece: Piece;
  /** where its beat 0 falls on the game's clock */
  readonly startS: number;
}

export class PlacedMusic {
  private readonly entries: Entry[] = [];
  private heard: Hearing | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private readonly at: WorldPoint = { x: 0, y: 0, z: 0 };
  private readonly heardAt: WorldPoint = { x: 0, y: 0, z: 0 };
  // when the music heard was last put back on its beat (s, audio clock)
  private resyncedS = -Infinity;

  constructor(private readonly deps: PlacedMusicDeps) {}

  /** Adds a source; returns what removes it again. A source whose piece there is no such piece is warned of and never heard. */
  add(source: MusicSource): () => void {
    const piece = Object.hasOwn(this.deps.pieces, source.piece) ? this.deps.pieces[source.piece] : null;
    if (!piece) {
      console.warn(`Music: no piece "${source.piece}"`);
      return () => {};
    }
    const entry: Entry = { source, piece, startS: this.deps.now() };
    this.entries.push(entry);
    return () => {
      const i = this.entries.indexOf(entry);
      if (i >= 0) this.entries.splice(i, 1);
      if (this.heard?.source === entry) this.letGo();
    };
  }

  /**
   * The beat a source has got to (beats since it was added), heard or not, sound on or off: what draws the beat reads
   * it. Null for a source not added, or whose piece doesn't exist.
   */
  beatOf(source: MusicSource): number | null {
    const entry = this.entries.find(e => e.source === source);
    return entry ? ((this.deps.now() - entry.startS) * entry.piece.bpm) / 60 : null;
  }

  /** For the test hook. */
  get state(): PlacedMusicState {
    return { heard: this.heard?.source.piece.id ?? null, sources: this.entries.length };
  }

  /**
   * Once a frame: picks the source to hear, and moves it to where it is now. Under the pause menu what is heard stays as
   * it is, as nothing moves.
   */
  update(paused: boolean) {
    const { sound } = this.deps;
    const now = sound.clockS;
    if (now === null) {
      // sound off: the player has cut the voices, and the nodes around them go; hidden, the piece waits as it is
      if (!sound.enabled && this.heard) this.drop(this.heard);
      return;
    }
    // under the pause menu the game's clock stands while the audio clock runs: it joins the beat again once unpaused
    if (paused) return;
    // the piece heard has drifted off its beat (iOS's interruption, a stall, slow frames): it joins it again
    if (
      this.heard &&
      Math.abs(now - this.deps.now() - this.heard.offsetS) > RESYNC_S &&
      now - this.resyncedS >= RESYNC_EVERY_S
    ) {
      const { source } = this.heard;
      this.resyncedS = now;
      this.letGo();
      this.hear(source);
    }
    const pick = this.deps.yieldsToScore && this.deps.scoreOn() ? null : this.pick();
    if (pick !== this.heard?.source) {
      if (this.heard) this.letGo();
      if (pick) this.hear(pick);
    }
    if (this.heard) this.follow(this.heard, this.heardAt);
  }

  // the nearest source playing, the one heard counted nearer by KEEP_SHARE and kept until MUSIC_LET_GO_M; leaves the chosen
  // one's place in `heardAt`
  private pick(): Entry | null {
    const { ears } = this.deps.sound;
    let best: Entry | null = null;
    let bestM = Infinity;
    for (const entry of this.entries) {
      if (!entry.source.at(this.at)) continue;
      const m = ears.distanceTo(this.at);
      const isHeard = this.heard?.source === entry;
      if (m > (isHeard ? MUSIC_LET_GO_M : MUSIC_HEARD_FROM_M)) continue;
      const counts = isHeard ? m * KEEP_SHARE : m;
      if (counts >= bestM) continue;
      bestM = counts;
      best = entry;
      this.heardAt.x = this.at.x;
      this.heardAt.y = this.at.y;
      this.heardAt.z = this.at.z;
    }
    return best;
  }

  private hear(entry: Entry) {
    const { sound } = this.deps;
    const ctx = sound.context;
    if (!ctx) return;
    const referenceM = entry.source.referenceM ?? REFERENCE_M;
    const bus = sound.busInput(BUS.WORLD_MUSIC);
    const placement =
      sound.placing === PlaceSetting.OFF ? null : new Placement(ctx, bus, { referenceM }, this.heardAt, sound.placing);
    const fade = ctx.createGain();
    fade.gain.value = 0;
    fade.connect(placement?.input ?? bus);
    const tone = ctx.createBiquadFilter();
    tone.type = FILTER.LOWPASS;
    tone.frequency.value = toneHz(sound.ears.distanceTo(this.heardAt));
    tone.connect(fade);
    const performance = new Performance(entry.piece, null, entry.piece.tracks, entry.piece.bpm, {
      sound,
      maxVoices: this.deps.maxVoices,
      into: tone,
    });
    const offsetS = ctx.currentTime - this.deps.now();
    performance.joinAt(offsetS + entry.startS - outputLatencyS(ctx));
    this.heard = { source: entry, performance, tone, fade, placement, offsetS };
    if (this.timer === null) this.tick();
  }

  // once a frame: where it is, how dark, how loud
  private follow(hearing: Hearing, at: WorldPoint) {
    const { sound } = this.deps;
    const ctx = hearing.fade.context;
    const now = ctx.currentTime;
    const m = sound.ears.distanceTo(at);
    hearing.placement?.moveTo(at);
    hearing.tone.frequency.setTargetAtTime(toneHz(m), now, FOLLOW_S);
    // flat, nothing makes it quieter with distance but this, as the panner would
    const referenceM = hearing.source.source.referenceM ?? REFERENCE_M;
    const distance = hearing.placement ? 1 : Math.min(1, referenceM / Math.max(m, 1e-3));
    const own = hearing.source.source.gain?.() ?? 1;
    const edge = Math.min(1, Math.max(0, (MUSIC_HEARD_FROM_M - m) / EDGE_FADE_M));
    const level = distance * own * edge * (this.deps.scoreOn() ? UNDER_SCORE : 1);
    hearing.fade.gain.setTargetAtTime(level, now, FADE_S);
  }

  // the source heard fades out and its voices stop; its nodes leave once they have
  private letGo() {
    const hearing = this.heard;
    if (!hearing) return;
    this.heard = null;
    const now = hearing.fade.context.currentTime;
    hearing.fade.gain.cancelScheduledValues(now);
    hearing.fade.gain.setTargetAtTime(0, now, FADE_S);
    hearing.performance.stop(now + FADE_OUT_S);
    setTimeout(() => this.disconnect(hearing), RELEASE_AFTER_MS);
  }

  // sound went off: its voices are cut already, and its nodes leave once their cut has faded
  private drop(hearing: Hearing) {
    this.heard = null;
    hearing.performance.stop();
    setTimeout(() => this.disconnect(hearing), RELEASE_AFTER_MS);
  }

  private disconnect(hearing: Hearing) {
    hearing.tone.disconnect();
    hearing.fade.disconnect();
    hearing.placement?.release();
  }

  // the scheduler: one timer while a source is heard, as the music player's (music.ts)
  private tick = () => {
    this.timer = null;
    const hearing = this.heard;
    if (!hearing || !this.deps.sound.enabled) return;
    this.timer = setTimeout(this.tick, TICK_MS);
    const now = this.deps.sound.clockS;
    if (now !== null) hearing.performance.fill(now);
  };
}

/**
 * How long after the audio clock a sound reaches the speakers (s), where the browser says: the music is set that much
 * earlier, so it is heard on the beat the rings show, a Bluetooth speaker's fifth of a second included.
 */
function outputLatencyS(ctx: BaseAudioContext): number {
  const { outputLatency } = ctx as Partial<AudioContext>;
  return typeof outputLatency === 'number' && Number.isFinite(outputLatency) ? outputLatency : 0;
}

/** The low-pass's corner for a source `m` metres off (Hz): open near, closed far, even in pitch between. */
export function toneHz(m: number): number {
  const t = Math.min(1, Math.max(0, (m - TONE_NEAR_M) / (TONE_FAR_M - TONE_NEAR_M)));
  return TONE_NEAR_HZ * (TONE_FAR_HZ / TONE_NEAR_HZ) ** t;
}
