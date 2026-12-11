// The sounds as they are while the game runs (#580): a copy of the library that the console's `sound` commands can
// change, one knob at a time, and put back. The player reads a sound here each time it plays, so a change is heard
// from the next play on. Plain data and functions.
import { checkPatch } from './check';
import { type Knob, MODULE_KINDS } from './kinds';
import type { Patch } from './patch';

// a patch is plain data, so this copies all of it; structuredClone isn't in the rules' library (tsconfig.sim.json)
const copyOf = (patch: Patch): Patch => JSON.parse(JSON.stringify(patch)) as Patch;

export class SoundBank {
  /** The sounds by id, as they are now. The object stays the same one; a changed sound is a new patch under its id. */
  readonly patches: Record<string, Patch> = {};

  constructor(private readonly library: Readonly<Record<string, Patch>>) {
    this.reset();
  }

  get ids(): string[] {
    return Object.keys(this.patches);
  }

  has(id: string): boolean {
    return Object.hasOwn(this.patches, id);
  }

  /** Whether the sound differs from the library's. */
  isChanged(id: string): boolean {
    return this.has(id) && JSON.stringify(this.patches[id]) !== JSON.stringify(this.library[id]);
  }

  /**
   * Sets one knob of one of the sound's modules. Returns why not, one line each, and leaves the sound as it was: no
   * such sound, module or knob, or a patch that checkPatch refuses with the new value (out of the knob's range, or
   * past what something wired into it allows). Empty when it is set.
   */
  set(id: string, module: string, knob: Knob, value: number): string[] {
    if (!this.has(id)) return [`no sound "${id}"`];
    const changed = copyOf(this.patches[id]);
    const mod = Object.hasOwn(changed.modules, module) ? changed.modules[module] : undefined;
    if (!mod) return [`${id} has no module "${module}"`];
    const spec = MODULE_KINDS[mod.kind].knobs[knob];
    if (!spec) return [`${module} (${mod.kind}) has no knob "${knob}"`];
    (mod as unknown as Record<string, number>)[spec.field] = value;
    const problems = checkPatch(changed);
    if (!problems.length) this.patches[id] = changed;
    return problems;
  }

  /** Puts one sound back as the library has it, or every sound when no id is given. */
  reset(id?: string) {
    for (const [name, patch] of Object.entries(this.library))
      if (id === undefined || id === name) this.patches[name] = copyOf(patch);
  }
}
