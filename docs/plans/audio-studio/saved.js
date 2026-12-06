// Sounds saved in this browser, in IndexedDB: one record per name, so saving under a name replaces it. Each record
// keeps the patch, the Simple synth's settings when it was a Simple sound, and the board it came from, for its Simple
// controls. A private window or blocked site data makes every call fail; the studio says so and carries on.
const DB_NAME = 'sound-studio';
const STORE = 'sounds';

function open() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'name' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run(mode, work) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = work(tx.objectStore(STORE));
    tx.oncomplete = () => {
      db.close();
      resolve(req.result);
    };
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

/** every saved sound, newest first */
export const listSounds = async () => (await run('readonly', s => s.getAll())).sort((a, b) => b.savedAt - a.savedAt);
export const saveSound = sound => run('readwrite', s => s.put(sound));
export const deleteSound = name => run('readwrite', s => s.delete(name));
