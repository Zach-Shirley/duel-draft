// Splits a job over a few low-priority processes and merges what they return.
import { Worker } from 'node:worker_threads';
import os from 'node:os';
try { os.setPriority(0, os.constants.priority.PRIORITY_BELOW_NORMAL); } catch {}
export function pool(job, total, data = {}, workers = +process.env.WORKERS || 2) {
  const size = Math.ceil(total / (workers * 6)); let next = 0; const out = [];
  return new Promise((res, rej) => {
    let live = 0;
    for (let w = 0; w < workers; w++) {
      const k = new Worker(new URL('./worker.mjs', import.meta.url)); live++;
      const feed = () => { if (next >= total) { k.terminate(); if (--live === 0) res(out); return; } const a = next; next = Math.min(total, next + size); k.postMessage({ job, from: a, to: next, data }); };
      k.on('message', m => { out.push(...m); feed(); }); k.on('error', rej); feed();
    }
  });
}
