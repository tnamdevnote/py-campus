// runPython(code) -> { out, error }. Starts the Pyodide worker on first use.
// The server never runs code: each browser runs it here and shares the result.

const PYODIDE_URL = import.meta.env.VITE_PYODIDE_URL || 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/';
const TIME_LIMIT_MS = 10_000;

let worker = null;
let ready = null;
let queue = Promise.resolve(); // one run at a time

function startWorker() {
  worker = new Worker(new URL('./pyodide.worker.js', import.meta.url), { type: 'module' });
  ready = new Promise((resolve, reject) => {
    worker.onmessage = ({ data }) => {
      if (data.ready) resolve(worker);
      else if (data.failed) reject(new Error('Python failed to load: ' + data.failed));
    };
    worker.onerror = () => reject(new Error('Python failed to load. Check your connection.'));
  });
  worker.postMessage({ init: PYODIDE_URL });
  ready.catch(stopWorker);
  return ready;
}

function stopWorker() {
  worker?.terminate();
  worker = null;
  ready = null;
}

export const pythonLoaded = () => worker !== null;

async function runOnce(code) {
  try {
    const w = await (ready ?? startWorker());
    return await new Promise((resolve) => {
      const timer = setTimeout(() => {
        stopWorker(); // the only way to stop an endless loop; the next run starts a fresh worker
        resolve({ out: `Stopped: the code ran longer than ${TIME_LIMIT_MS / 1000} seconds.`, error: true });
      }, TIME_LIMIT_MS);
      w.onmessage = ({ data }) => { clearTimeout(timer); resolve(data); };
      w.postMessage({ code });
    });
  } catch (err) {
    return { out: String(err.message || err), error: true };
  }
}

export function runPython(code) {
  const job = queue.then(() => runOnce(code));
  queue = job.catch(() => {});
  return job;
}
