// The music player (#1749): one slot for the game's music, which a mode or a minigame asks for and gives back. It
// schedules a piece's notes (src/game/sim/sounds/music.ts) a moment ahead on the audio clock, from a timer, as the
// browser's own clock can't be trusted to the millisecond and the frame loop not at all: each tick sets the notes due in
// the next tenth of a second, so a late tick is never heard. Each track holds one instrument voice for as long as the
// piece plays, outside the sounds' budget, and a note is two of its inputs set ahead: the pitch, then the gate. The
// notes are set by a Performance (performance.ts), which placed music (placed-music.ts) uses as well.

import type { Piece, Track } from '#game/sim/sounds/music';
import { BUS } from '#game/sim/sounds/patch';
import type { Mixer } from './mixer.svelte';
import { Performance, TICK_MS } from './performance';
import type { SoundPlayer } from './player';

export interface MusicDeps {
  /** the pieces by id (src/game/sim/sounds/music.ts) */
  pieces: Readonly<Record<string, Piece>>;
  /** the sound player: whether sound is on, its clock, and the instruments' voices */
  sound: Pick<SoundPlayer, 'enabled' | 'clockS' | 'instrument'>;
  /** whose music buses the Music setting turns up and down */
  mixer: Pick<Mixer, 'buses'>;
  /** how many voices the music may hold at once (MUSIC_VOICES): a track each; tracks past it aren't played */
  maxVoices: number;
}

/** What plays, for the test hook: the piece, the sting it plays instead of its loop, and the bar it is in. */
export interface MusicState {
  readonly piece: string;
  readonly sting: string | null;
  /** counted from 0 where the piece (or the sting) started, across its loops */
  readonly bar: number;
}

interface Slot {
  readonly performance: Performance;
  /** who asked for it; null for a sting, which nobody stops but a new piece */
  owner: string | null;
}

export class MusicPlayer {
  private slot: Slot | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(private readonly deps: MusicDeps) {}

  /**
   * Plays a piece in the slot for `owner`, from its start: whatever played stops, as the last to ask wins. The piece
   * already playing only changes owner, and plays on. False when there is no such piece.
   */
  play(pieceId: string, owner: string): boolean {
    const piece = this.piece(pieceId);
    if (!piece) return false;
    if (this.slot && this.slot.performance.piece === piece && this.slot.performance.sting === null) {
      this.slot.owner = owner;
      return true;
    }
    this.begin(piece, owner, null, piece.tracks, piece.bpm);
    return true;
  }

  /** Stops the music if `owner` is who asked for what plays; a sting plays out. True when it stopped. */
  stop(owner: string): boolean {
    if (!this.slot || this.slot.owner !== owner) return false;
    this.end();
    return true;
  }

  /**
   * Plays one of a piece's stings once, in place of what plays, at the tempo the piece has reached when it is the one
   * playing. The slot is empty after it. False when there is no such piece or sting.
   */
  sting(pieceId: string, name: string): boolean {
    const piece = this.piece(pieceId);
    if (!piece) return false;
    if (!Object.hasOwn(piece.stings, name)) {
      console.warn(`Music: ${pieceId} has no sting "${name}"`);
      return false;
    }
    const playing = this.slot?.performance;
    const bpm = playing?.piece === piece ? playing.tempo : piece.bpm;
    this.begin(piece, null, name, piece.stings[name], bpm);
    return true;
  }

  /**
   * Changes the tempo of what plays (beats a minute) from its next bar, so the notes already set stay where they are:
   * a round's last seconds can speed up. False with nothing playing.
   */
  setTempo(bpm: number): boolean {
    if (!this.slot || !(bpm > 0)) return false;
    this.slot.performance.setTempo(bpm);
    return true;
  }

  /**
   * How loud the music is, 0 to 1: the music bus's fader, which the Music setting moves. The world's music (a box in
   * the village, placed-music.ts) follows it, on a bus of its own.
   */
  get volume(): number {
    return this.deps.mixer.buses[BUS.MUSIC].volume;
  }
  set volume(share: number) {
    this.deps.mixer.buses[BUS.MUSIC].volume = share;
    this.deps.mixer.buses[BUS.WORLD_MUSIC].volume = share;
  }

  /** Whether a piece holds the slot: the world's music stands back under it. */
  get isPlaying(): boolean {
    return this.slot !== null;
  }

  /** Sound was switched on: a piece that waits in the slot starts again. */
  wake() {
    if (this.slot && this.timer === null && this.deps.sound.enabled) this.tick();
  }

  /** For the test hook: what plays, or null with the slot empty. */
  get state(): MusicState | null {
    if (!this.slot) return null;
    const playing = this.slot.performance;
    return {
      piece: playing.piece.id,
      sting: playing.sting,
      bar: Math.max(0, Math.floor(playing.beat(this.deps.sound.clockS) / playing.piece.beatsPerBar)),
    };
  }

  private piece(id: string): Piece | null {
    if (Object.hasOwn(this.deps.pieces, id)) return this.deps.pieces[id];
    console.warn(`Music: no piece "${id}"`);
    return null;
  }

  private begin(piece: Piece, owner: string | null, sting: string | null, tracks: readonly Track[], bpm: number) {
    this.end();
    const performance = new Performance(piece, sting, tracks, bpm, {
      sound: this.deps.sound,
      maxVoices: this.deps.maxVoices,
    });
    this.slot = { performance, owner };
    if (this.deps.sound.enabled) this.tick();
  }

  // empties the slot: its voices fade out, and the notes set ahead of them with them
  private end() {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
    this.slot?.performance.stop();
    this.slot = null;
  }

  private tick = () => {
    this.timer = null;
    const slot = this.slot;
    if (!slot) return;
    if (!this.deps.sound.enabled) {
      // switched off: the player has cut the voices, and the piece waits for wake to start over, with no timer
      slot.performance.reset();
      return;
    }
    this.timer = setTimeout(this.tick, TICK_MS);
    const now = this.deps.sound.clockS;
    if (now === null) return;
    slot.performance.fill(now);
    if (slot.performance.isOver) {
      // a sting set to its end: its voices stop once the last gate has shut, and the slot is empty
      clearTimeout(this.timer);
      this.timer = null;
      this.slot = null;
    }
  };
}
