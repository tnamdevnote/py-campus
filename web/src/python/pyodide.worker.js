// Runs Python with Pyodide in a Web Worker: a separate thread, so a slow or
// endless program can't freeze the page, and the page can stop it (terminate).
let py = null;

const stopsAtUserCode = (message) => {
  const lines = String(message).trim().split('\n');
  const at = lines.findIndex((l) => l.includes('File "<exec>"')); // skip Pyodide's own frames
  return (at >= 0 ? lines.slice(at) : lines.slice(-4)).join('\n');
};

onmessage = async ({ data }) => {
  if (data.init) {
    try {
      const { loadPyodide } = await import(/* @vite-ignore */ `${data.init}pyodide.mjs`);
      py = await loadPyodide({ indexURL: data.init });
      postMessage({ ready: true });
    } catch (err) {
      postMessage({ failed: String(err?.message || err) });
    }
    return;
  }
  let out = '', error = false;
  py.setStdout({ batched: (s) => { out += s + '\n'; } });
  py.setStderr({ batched: (s) => { out += s + '\n'; } });
  try {
    await py.runPythonAsync(data.code);
  } catch (err) {
    error = true;
    out += stopsAtUserCode(err?.message || err);
  }
  postMessage({ out: out.slice(0, 4000), error });
};
