// The music player (#1749): one slot for the game's music, which a mode or a minigame asks for and gives back. It
// schedules a piece's notes (src/game/sim/sounds/music.ts) a moment ahead on the audio clock, from a timer, as the
// browser's own clock can't be trusted to the millisecond and the frame loop not at all: each tick sets the notes due in
// the next tenth of a second, so a late tick is never heard. Each track holds one instrument voice for as long as the
// piece plays, outside the sounds' budget, and a note is two of its inputs set ahead: the pitch, then the gate.

import { noteShare } from '#game/sim/sounds/instruments';
import { GAME_INPUT } from '#game/sim/sounds/kinds';
import { notesBetween, type Piece, type PlayedNote, stingBeats, type Track } from '#game/sim/sounds/music';
import { BUS } from '#game/sim/sounds/patch';
import type { Mixer } from './mixer.svelte';
import type { HeldInstrument, SoundPlayer } from './player';

/** how often the scheduler runs (ms): well inside the look-ahead, so a tick a few times late still isn't heard */
const TICK_MS = 25;
/** how far ahead each tick sets the notes (s) */
const LOOKAHEAD_S = 0.1;
/** a piece starts this long after it is asked for (s), so its first notes are set before they are due */
const START_LEAD_S = 0.05;
/**
 * a gate opens and closes in a straight ramp this long (s), not a step, which clicks; a note shorter than two of them
 * gets half its length each way. The pitch moves only while the gate is shut
 */
const GATE_RAMP_S = 0.005;

export interface MusicDeps {
  /** the pieces by id (src/game/sim/sounds/music.ts) */
  pieces: Readonly<Record<string, Piece>>;
  /** the sound player: whether sound is on, its clock, and the instruments' voices */
  sound: Pick<SoundPlayer, 'enabled' | 'clockS' | 'instrument'>;
  /** whose music bus the Music setting turns up and down */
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

/** One track as it plays: its instrument's voice, and the note it holds, whose gate is still to close. */
interface Line {
  readonly patch: string;
  readonly gainDb: number;
  voice: HeldInstrument | null;
  holding: { endBeat: number; onS: number } | null;
}

interface Slot {
  readonly piece: Piece;
  /** who asked for it; null for a sting, which nobody stops but a new piece */
  owner: string | null;
  readonly sting: string | null;
  readonly lines: Line[];
}

export class MusicPlayer {
  private slot: Slot | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  // the beat clock: `anchorBeat` falls at `anchorS` on the audio clock, at `bpm`; `change` is a tempo asked for at a bar
  private anchorBeat = 0;
  private anchorS = 0;
  private bpm = 120;
  private change: { beat: number; bpm: number } | null = null;
  // what is set so far: the notes before `cursorBeat`, up to `untilS` on the audio clock; null before the piece starts
  private cursorBeat = 0;
  private untilS: number | null = null;

  constructor(private readonly deps: MusicDeps) {}

  /**
   * Plays a piece in the slot for `owner`, from its start: whatever played stops, as the last to ask wins. The piece
   * already playing only changes owner, and plays on. False when there is no such piece.
   */
  play(pieceId: string, owner: string): boolean {
    const piece = this.piece(pieceId);
    if (!piece) return false;
    if (this.slot && this.slot.piece === piece && this.slot.sting === null) {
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
    const bpm = this.slot?.piece === piece ? (this.change?.bpm ?? this.bpm) : piece.bpm;
    this.begin(piece, null, name, piece.stings[name], bpm);
    return true;
  }

  /**
   * Changes the tempo of what plays (beats a minute) from its next bar, so the notes already set stay where they are:
   * a round's last seconds can speed up. False with nothing playing.
   */
  setTempo(bpm: number): boolean {
    if (!this.slot || !(bpm > 0)) return false;
    if (this.untilS === null) this.bpm = bpm;
    else {
      const { beatsPerBar } = this.slot.piece;
      this.change = { beat: Math.ceil(this.cursorBeat / beatsPerBar) * beatsPerBar, bpm };
    }
    return true;
  }

  /** How loud the music is, 0 to 1: the music bus's fader, which the Music setting moves. */
  get volume(): number {
    return this.deps.mixer.buses[BUS.MUSIC].volume;
  }
  set volume(share: number) {
    this.deps.mixer.buses[BUS.MUSIC].volume = share;
  }

  /** Sound was switched on: a piece that waits in the slot starts again. */
  wake() {
    if (this.slot && this.timer === null && this.deps.sound.enabled) this.tick();
  }

  /** For the test hook: what plays, or null with the slot empty. */
  get state(): MusicState | null {
    if (!this.slot) return null;
    const now = this.deps.sound.clockS;
    const beat = this.untilS === null || now === null ? this.cursorBeat : this.beatAt(now);
    return {
      piece: this.slot.piece.id,
      sting: this.slot.sting,
      bar: Math.max(0, Math.floor(beat / this.slot.piece.beatsPerBar)),
    };
  }

  private piece(id: string): Piece | null {
    if (Object.hasOwn(this.deps.pieces, id)) return this.deps.pieces[id];
    console.warn(`Music: no piece "${id}"`);
    return null;
  }

  private begin(piece: Piece, owner: string | null, sting: string | null, tracks: readonly Track[], bpm: number) {
    this.end();
    if (tracks.length > this.deps.maxVoices)
      console.warn(`Music: ${piece.id} has ${tracks.length} tracks; ${this.deps.maxVoices} are played`);
    const lines = tracks.slice(0, this.deps.maxVoices).map(({ voice }) => ({
      patch: piece.voices[voice]?.patch ?? '',
      gainDb: piece.voices[voice]?.gainDb ?? 0,
      voice: null,
      holding: null,
    }));
    this.slot = { piece, owner, sting, lines };
    this.bpm = bpm;
    this.change = null;
    this.cursorBeat = 0;
    this.untilS = null;
    if (this.deps.sound.enabled) this.tick();
  }

  // empties the slot: its voices fade out, and the notes set ahead of them with them
  private end() {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
    this.releaseVoices();
    this.slot = null;
  }

  private releaseVoices(at?: number) {
    for (const line of this.slot?.lines ?? []) {
      line.voice?.stop(at);
      line.voice = null;
      line.holding = null;
    }
  }

  private tick = () => {
    this.timer = null;
    if (!this.slot) return;
    if (!this.deps.sound.enabled) {
      // switched off: the player has cut the voices, and the piece waits for wake to start over, with no timer
      this.releaseVoices();
      this.untilS = null;
      this.cursorBeat = 0;
      // a tempo change still waiting for its bar lands now: its beat counted from before, and the piece starts over
      if (this.change) {
        this.bpm = this.change.bpm;
        this.change = null;
      }
      return;
    }
    this.timer = setTimeout(this.tick, TICK_MS);
    const now = this.deps.sound.clockS;
    if (now !== null) this.fill(now);
  };

  // sets every note due before now + LOOKAHEAD_S that isn't set yet
  private fill(now: number) {
    const slot = this.slot;
    if (!slot) return;
    if (this.untilS === null) {
      this.anchorBeat = 0;
      this.anchorS = now + START_LEAD_S;
      this.cursorBeat = 0;
      this.untilS = this.anchorS;
    } else if (this.untilS < now) {
      // the timer stalled while the clock ran on (a hidden tab, an interruption): what fell due meanwhile is dropped,
      // the notes held are let go, and the piece goes on from now, where its beat has got to
      for (const line of slot.lines) this.letGo(line, now);
      this.cursorBeat = this.beatAt(now + START_LEAD_S);
      this.untilS = now + START_LEAD_S;
    }
    for (const line of slot.lines)
      if (!line.voice || line.voice.isEnding) {
        line.voice = this.deps.sound.instrument(line.patch, line.gainDb);
        line.holding = null;
      }

    const endS = now + LOOKAHEAD_S;
    const toBeat = this.beatAt(endS);
    for (const note of notesBetween(slot.piece, this.cursorBeat, toBeat, slot.sting ?? undefined)) {
      const line = slot.lines[note.track];
      if (line?.voice) this.strike(line, note);
    }
    for (const line of slot.lines) this.release(line, endS);
    this.cursorBeat = toBeat;
    this.untilS = endS;
    if (this.change && this.cursorBeat >= this.change.beat) {
      this.anchorS = this.timeOf(this.change.beat);
      this.anchorBeat = this.change.beat;
      this.bpm = this.change.bpm;
      this.change = null;
    }
    if (slot.sting !== null && this.cursorBeat >= stingBeats(slot.piece, slot.sting)) this.finishSting(slot);
  }

  // one note on its line: the last note's gate shuts, the pitch steps while it is shut, and the gate opens
  private strike(line: Line, note: PlayedNote) {
    const voice = line.voice;
    if (!voice) return;
    this.release(line, Number.POSITIVE_INFINITY);
    const onS = this.timeOf(note.startBeat);
    const rampS = Math.min(GATE_RAMP_S, (this.timeOf(note.endBeat) - onS) / 2);
    voice.setInputAt(GAME_INPUT.NOTE, noteShare(note.midi), onS);
    voice.setInputAt(GAME_INPUT.GATE, note.velocity, onS, rampS);
    line.holding = { endBeat: note.endBeat, onS };
  }

  // shuts the gate of the note the line holds, if it is due to have shut before `beforeS`: it ends shut at its end
  private release(line: Line, beforeS: number) {
    if (!line.holding || !line.voice) return;
    const endS = this.timeOf(line.holding.endBeat);
    const rampS = Math.min(GATE_RAMP_S, (endS - line.holding.onS) / 2);
    if (endS - rampS >= beforeS) return;
    line.voice.setInputAt(GAME_INPUT.GATE, 0, endS - rampS, rampS);
    line.holding = null;
  }

  // shuts a held gate now, its note's end missed
  private letGo(line: Line, now: number) {
    if (line.holding) line.voice?.setInputAt(GAME_INPUT.GATE, 0, now, GATE_RAMP_S);
    line.holding = null;
  }

  // a sting set to its end: its voices stop once the last gate has shut, and the slot is empty
  private finishSting(slot: Slot) {
    if (slot.sting === null || slot.lines.some(line => line.holding)) return;
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
    this.releaseVoices(this.timeOf(stingBeats(slot.piece, slot.sting)) + GATE_RAMP_S);
    this.slot = null;
  }

  // where a beat falls on the audio clock, and the beat at a time: at `bpm`, then `change.bpm` past its bar
  private timeOf(beat: number): number {
    const at = (b: number) => this.anchorS + ((b - this.anchorBeat) * 60) / this.bpm;
    const { change } = this;
    return change && beat > change.beat ? at(change.beat) + ((beat - change.beat) * 60) / change.bpm : at(beat);
  }

  private beatAt(s: number): number {
    const { change } = this;
    if (change) {
      const changeS = this.timeOf(change.beat);
      if (s > changeS) return change.beat + ((s - changeS) * change.bpm) / 60;
    }
    return this.anchorBeat + ((s - this.anchorS) * this.bpm) / 60;
  }
}
