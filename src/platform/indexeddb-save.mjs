import {encodeCheckpoint,decodeCheckpoint} from './checkpoint-codec.mjs';
// Browser-only adapter. The simulation never needs to know about IndexedDB.
const DB_NAME = 'asteroid-frontier';
const STORE = 'checkpoints';

export function openSaveStore() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Save database blocked by another tab'));
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
  });
}

export function readCheckpoint(db, key = 'current') {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const request = tx.objectStore(STORE).get(key);
    tx.oncomplete = () => decodeCheckpoint(request.result ?? null).then(resolve,reject);
    tx.onabort = () => reject(tx.error ?? new Error('Read aborted'));
  });
}

// Copy the stored checkpoint to a named slot exactly once; an existing copy is never replaced.
export function preserveCheckpoint(db, key) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite'), store = tx.objectStore(STORE), existing = store.get(key), current = store.get('current');
    let copied = false;
    current.onsuccess = () => {if(existing.result === undefined && current.result !== undefined){store.put(current.result, key);copied = true}};
    tx.oncomplete = () => resolve(copied);
    tx.onabort = () => reject(tx.error ?? new Error('Backup aborted'));
  });
}

// Compare revision inside a write transaction; stale tabs cannot overwrite progress.
export async function writeCheckpoint(db, snapshot, expectedRevision, onBytes=()=>{}) {
  const encoded=await encodeCheckpoint(snapshot);
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    const store = tx.objectStore(STORE);
    const request = store.get('current');
    let conflict = false;
    tx.onabort = () => reject(conflict ? new Error('Save conflict: another tab changed this world') : tx.error ?? new Error('Save aborted'));
    tx.oncomplete = () => {resolve(expectedRevision + 1);onBytes(encoded.bytes)};
    request.onsuccess = () => {
      const current = request.result;
      if ((current?.revision ?? 0) !== expectedRevision) {
        conflict = true;
        tx.abort();
        return;
      }
      if (current) store.put(current, 'previous');
      store.put({revision: expectedRevision + 1, ...encoded}, 'current');
    };
  });
}

