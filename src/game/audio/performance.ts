// One piece as it plays (#1749): its tracks' instrument voices, the beat clock, and the notes set ahead on the audio
// clock. It has no timer of its own: whoever holds it calls `fill` from theirs, a few times a tenth of a second. The
// music player (music.ts) holds one, for the game's music; placed music (placed-music.ts) one per box heard, each into
// its own place in the world.

import { noteShare } from '#game/sim/sounds/instruments';
import { GAME_INPUT } from '#game/sim/sounds/kinds';
import { notesBetween, type Piece, type PlayedNote, stingBeats, type Track } from '#game/sim/sounds/music';
import type { HeldInstrument, SoundPlayer } from './player';

/** how often whoever holds one fills it (ms): well inside the look-ahead, so a tick a few times late still isn't heard */
export const TICK_MS = 25;
/** how far ahead each fill sets the notes (s) */
const LOOKAHEAD_S = 0.1;
/** a piece starts this long after it is asked for (s), so its first notes are set before they are due */
const START_LEAD_S = 0.05;
/**
 * a gate opens and closes in a straight ramp this long (s), not a step, which clicks; a note shorter than two of them
 * gets half its length each way. The pitch moves only while the gate is shut
 */
const GATE_RAMP_S = 0.005;

export interface PerformanceDeps {
  /** the instruments' voices */
  sound: Pick<SoundPlayer, 'instrument'>;
  /** how many voices it may hold at once: a track each; tracks past it aren't played */
  maxVoices: number;
  /** where its voices play into; the instrument's own bus when left out */
  into?: AudioNode;
}

/** One track as it plays: its instrument's voice, and the note it holds, whose gate is still to close. */
interface Line {
  readonly patch: string;
  readonly gainDb: number;
  voice: HeldInstrument | null;
  holding: { endBeat: number; onS: number } | null;
}

export class Performance {
  private readonly lines: Line[];
  // the beat clock: `anchorBeat` falls at `anchorS` on the audio clock, at `bpm`; `change` is a tempo asked for at a bar
  private anchorBeat = 0;
  private anchorS = 0;
  private bpm: number;
  private change: { beat: number; bpm: number } | null = null;
  // what is set so far: the notes before `cursorBeat`, up to `untilS` on the audio clock; null before the piece starts
  private cursorBeat = 0;
  private untilS: number | null = null;
  // the audio clock's time its beat 0 falls on, for a piece that keeps time while nobody hears it (join)
  private joinS: number | null = null;
  private over = false;

  /**
   * `sting` names the piece's sting it plays once, in place of its loop (`tracks` are then the sting's); null for the
   * piece itself.
   */
  constructor(
    readonly piece: Piece,
    readonly sting: string | null,
    tracks: readonly Track[],
    bpm: number,
    private readonly deps: PerformanceDeps,
  ) {
    if (tracks.length > deps.maxVoices)
      console.warn(`Music: ${piece.id} has ${tracks.length} tracks; ${deps.maxVoices} are played`);
    this.lines = tracks.slice(0, deps.maxVoices).map(({ voice }) => ({
      patch: piece.voices[voice]?.patch ?? '',
      gainDb: piece.voices[voice]?.gainDb ?? 0,
      voice: null,
      holding: null,
    }));
    this.bpm = bpm;
  }

  /**
   * Its beat 0 falls at `startS` on the audio clock, whether or not it is heard then: its first fill joins the piece
   * where it has got to, as a radio does, rather than at its start.
   */
  joinAt(startS: number) {
    this.joinS = startS;
  }

  /** Whether a sting has played to its end, and its voices stopped: nothing more to fill. */
  get isOver(): boolean {
    return this.over;
  }

  /** The tempo it plays at now, or will from its next bar (beats a minute). */
  get tempo(): number {
    return this.change?.bpm ?? this.bpm;
  }

  /**
   * Changes the tempo (beats a minute) from its next bar, so the notes already set stay where they are: a round's last
   * seconds can speed up.
   */
  setTempo(bpm: number) {
    if (this.untilS === null) this.bpm = bpm;
    else {
      const { beatsPerBar } = this.piece;
      this.change = { beat: Math.ceil(this.cursorBeat / beatsPerBar) * beatsPerBar, bpm };
    }
  }

  /** The beat it is at, at `nowS` on the audio clock (null before it starts: the beat it will start from). */
  beat(nowS: number | null): number {
    return this.untilS === null || nowS === null ? this.cursorBeat : this.beatAt(nowS);
  }

  /** Sets every note due before now + LOOKAHEAD_S that isn't set yet. */
  fill(now: number) {
    if (this.over) return;
    if (this.untilS === null) {
      this.anchorBeat = 0;
      this.anchorS = this.joinS ?? now + START_LEAD_S;
      this.cursorBeat = this.joinS === null ? 0 : Math.max(0, this.beatAt(now + START_LEAD_S));
      this.untilS = now + START_LEAD_S;
    } else if (this.untilS < now) {
      // the timer stalled while the clock ran on (a hidden tab, an interruption): what fell due meanwhile is dropped,
      // the notes held are let go, and the piece goes on from now, where its beat has got to
      for (const line of this.lines) this.letGo(line, now);
      this.cursorBeat = this.beatAt(now + START_LEAD_S);
      this.untilS = now + START_LEAD_S;
    }
    for (const line of this.lines)
      if (!line.voice || line.voice.isEnding) {
        line.voice = this.deps.sound.instrument(line.patch, line.gainDb, this.deps.into);
        line.holding = null;
      }

    const endS = now + LOOKAHEAD_S;
    const toBeat = this.beatAt(endS);
    for (const note of notesBetween(this.piece, this.cursorBeat, toBeat, this.sting ?? undefined)) {
      const line = this.lines[note.track];
      if (line?.voice) this.strike(line, note);
    }
    for (const line of this.lines) this.release(line, endS);
    this.cursorBeat = toBeat;
    this.untilS = endS;
    if (this.change && this.cursorBeat >= this.change.beat) {
      this.anchorS = this.timeOf(this.change.beat);
      this.anchorBeat = this.change.beat;
      this.bpm = this.change.bpm;
      this.change = null;
    }
    if (this.sting !== null && this.cursorBeat >= stingBeats(this.piece, this.sting)) this.finishSting();
  }

  /**
   * Sound went off: its voices are let go, and it starts over from its start when it is filled again (a piece that
   * joins, where it has got to). A tempo change still waiting for its bar lands now.
   */
  reset() {
    this.stop();
    this.untilS = null;
    this.cursorBeat = 0;
    if (this.change) {
      this.bpm = this.change.bpm;
      this.change = null;
    }
  }

  /** Its voices fade out, at `at` on the audio clock or now, and the notes set ahead of them with them. */
  stop(at?: number) {
    for (const line of this.lines) line.voice?.stop(at);
    this.dropVoices();
  }

  private dropVoices() {
    for (const line of this.lines) {
      line.voice = null;
      line.holding = null;
    }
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

  // a sting set to its end: its voices stop once the last gate has shut, and it is over
  private finishSting() {
    if (this.sting === null || this.lines.some(line => line.holding)) return;
    this.stop(this.timeOf(stingBeats(this.piece, this.sting)) + GATE_RAMP_S);
    this.over = true;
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
