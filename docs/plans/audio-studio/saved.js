// What the studio keeps in this browser, in IndexedDB: sounds and sequences, one record per name in each, so saving
// under a name replaces it. A sound keeps its patch (its Simple controls are in it), the Simple synth's settings when it
// was a Simple sound, the board it came from and its board layout; a sequence its step length, steps and lanes. A private
// window or blocked site data makes every call fail; the studio says so and carries on.
const DB_NAME = 'sound-studio';
/** version 2 added the sequences; a browser with version 1 keeps its sounds and gains the new store */
const DB_VERSION = 2;
const STORE = { SOUNDS: 'sounds', SEQUENCES: 'sequences' };

function open() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      for (const store of Object.values(STORE))
        if (!req.result.objectStoreNames.contains(store)) req.result.createObjectStore(store, { keyPath: 'name' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run(store, mode, work) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode);
    const req = work(tx.objectStore(store));
    tx.oncomplete = () => {
      db.close();
      resolve(req.result);
    };
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

import { PRIORITY } from './kinds.js';

const newestFirst = list => list.sort((a, b) => b.savedAt - a.savedAt);

/** the studio's five steps before the tiers (#1378), each the tier it named */
const TIER_OF_STEP = {
  9: PRIORITY.WARNING,
  7: PRIORITY.REWARD,
  5: PRIORITY.OWN_ACTION,
  3: PRIORITY.WORLD,
  1: PRIORITY.AMBIENT,
};
/** a sound saved with a step for its priority gets that step's tier; any other number the lowest */
function withTier(sound) {
  const mix = sound.patch?.mix;
  if (mix && typeof mix.priority === 'number') mix.priority = TIER_OF_STEP[mix.priority] ?? PRIORITY.AMBIENT;
  return sound;
}

/** every saved sound, newest first */
export const listSounds = async () => newestFirst((await run(STORE.SOUNDS, 'readonly', s => s.getAll())).map(withTier));
export const saveSound = sound => run(STORE.SOUNDS, 'readwrite', s => s.put(sound));
export const deleteSound = name => run(STORE.SOUNDS, 'readwrite', s => s.delete(name));

/** every saved sequence, newest first */
export const listSequences = async () => newestFirst(await run(STORE.SEQUENCES, 'readonly', s => s.getAll()));
export const saveSequence = sequence => run(STORE.SEQUENCES, 'readwrite', s => s.put(sequence));
export const deleteSequence = name => run(STORE.SEQUENCES, 'readwrite', s => s.delete(name));
