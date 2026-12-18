// A stand-in for Web Audio, which Node doesn't have: it makes no sound, and records what the player builds, connects
// and schedules, so a test can read the graph. Only what src/game/audio/ uses. Plain objects from functions, not
// classes: the player reaches them as Web Audio's own types, so nothing here calls most of them by name.
import { CONTEXT_STATE } from '#game/audio/player';

/** One call that schedules a parameter: its name, then its arguments. */
type Scheduled = [method: string, ...args: number[]];

export type FakeNode = ReturnType<typeof fakeNode>;
export type FakeContext = ReturnType<typeof fakeContext>;

function fakeParam() {
  const scheduled: Scheduled[] = [];
  const record =
    (method: string) =>
    (...args: number[]) => {
      scheduled.push([method, ...args]);
    };
  return {
    value: 0,
    scheduled,
    setValueAtTime: record('setValueAtTime'),
    linearRampToValueAtTime: record('linearRampToValueAtTime'),
    setTargetAtTime: record('setTargetAtTime'),
    cancelScheduledValues: record('cancelScheduledValues'),
    cancelAndHoldAtTime: record('cancelAndHoldAtTime'),
    /** the last value a call asked for, whichever method it was */
    get target(): number | undefined {
      return scheduled.filter(s => s[0].startsWith('set') || s[0].startsWith('linear')).at(-1)?.[1];
    },
  };
}

function fakeNode(kind: string, context: { currentTime: number }) {
  const to: unknown[] = [];
  const node = {
    kind,
    context,
    /** the nodes and parameters it plays into */
    to,
    isDisconnected: false,
    startedAt: null as number | null,
    offsetS: null as number | null,
    stopAt: null as number | null,
    onended: null as (() => void) | null,
    // the properties the player sets, whichever kind of node has them
    type: '',
    loop: false,
    oversample: '',
    buffer: null as unknown,
    curve: null as Float32Array | null,
    /** an oscillator's custom wave (setPeriodicWave) */
    periodicWave: null as unknown,
    setPeriodicWave(wave: unknown) {
      node.periodicWave = wave;
    },
    frequency: fakeParam(),
    detune: fakeParam(),
    gain: fakeParam(),
    Q: fakeParam(),
    offset: fakeParam(),
    delayTime: fakeParam(),
    pan: fakeParam(),
    // a sound's place (createPanner)
    panningModel: '',
    distanceModel: '',
    refDistance: 0,
    rolloffFactor: 0,
    positionX: fakeParam(),
    positionY: fakeParam(),
    positionZ: fakeParam(),
    connect<T>(target: T): T {
      to.push(target);
      return target;
    },
    disconnect() {
      to.length = 0;
      node.isDisconnected = true;
    },
    start(at: number, offsetS?: number) {
      if (node.startedAt !== null) throw new Error('a source starts once');
      node.startedAt = at;
      node.offsetS = offsetS ?? null;
    },
    stop(at: number) {
      node.stopAt = at;
    },
  };
  return node;
}

export function fakeContext() {
  const made: FakeNode[] = [];
  const make = (kind: string) => () => {
    const node = fakeNode(kind, ctx);
    made.push(node);
    return node;
  };
  const ctx = {
    currentTime: 0,
    /** low, so ten seconds of noise is a small buffer */
    sampleRate: 100,
    state: CONTEXT_STATE.RUNNING as string,
    /** every node made, in order */
    made,
    destination: null as unknown as FakeNode,
    createGain: make('gain'),
    createOscillator: make('oscillator'),
    createBufferSource: make('buffer-source'),
    createBiquadFilter: make('filter'),
    createConstantSource: make('constant'),
    createDelay: make('delay'),
    createWaveShaper: make('shaper'),
    createStereoPanner: make('panner'),
    createPanner: make('place'),
    createPeriodicWave: (real: Float32Array, imag: Float32Array) => ({ real, imag }),
    /** the ears */
    listener: {
      positionX: fakeParam(),
      positionY: fakeParam(),
      positionZ: fakeParam(),
      forwardX: fakeParam(),
      forwardY: fakeParam(),
      forwardZ: fakeParam(),
      upX: fakeParam(),
      upY: fakeParam(),
      upZ: fakeParam(),
    },
    createBuffer(_channels: number, length: number) {
      const data = new Float32Array(length);
      return { length, getChannelData: () => data };
    },
    suspend() {
      ctx.state = CONTEXT_STATE.SUSPENDED;
      return Promise.resolve();
    },
    resume() {
      ctx.state = CONTEXT_STATE.RUNNING;
      return Promise.resolve();
    },
    of: (kind: string) => made.filter(n => n.kind === kind),
    /** the clock reaches each source's stop: those that have one booked end, as a browser's would */
    endSources() {
      for (const node of made) if (node.stopAt !== null) node.onended?.();
    },
    /** as the player's code sees it */
    get asContext() {
      return ctx as unknown as AudioContext;
    },
  };
  ctx.destination = fakeNode('destination', ctx);
  return ctx;
}
