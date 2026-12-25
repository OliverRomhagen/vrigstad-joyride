import type * as THREE from 'three';

// Sending only part of a buffer to the GPU. With no range given, three uploads the whole buffer whenever needsUpdate is
// set; with ranges, only those numbers, and every renderer clears the ranges once it has sent them, so each frame
// starts with none.

/**
 * Sends the first `used` numbers of `a` to the GPU, and nothing when `used` is 0: an empty range would send the whole
 * buffer, as a length of 0 means "to the end".
 */
export function uploadFirst(a: THREE.BufferAttribute, used: number) {
  if (!used) return;
  a.clearUpdateRanges();
  a.addUpdateRange(0, used);
  a.needsUpdate = true;
}

/** Adds `count` numbers of `a` from `start` to what is sent to the GPU this frame, beside any range already added. */
export function uploadAlso(a: THREE.BufferAttribute, start: number, count: number) {
  if (!count) return;
  a.addUpdateRange(start, count);
  a.needsUpdate = true;
}
