'use client';

/*
 * Runs Python (Pyodide) inside a sandboxed iframe with an opaque origin.
 * Code in a document can come from a shared chat or from a model, so it must
 * not run with this site's origin: there it could read the page, call our
 * APIs as the viewer, or reach their chats. In the sandbox it can't see the
 * parent page, its cookies or its storage, and the iframe is removed after
 * each run, which also stops runaway loops.
 */

const PYODIDE_VERSION = '0.23.4';
const PYODIDE_BASE = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;
const RUN_TIMEOUT_MS = 120_000;

export type SandboxEvent =
  | { type: 'stdout'; value: string }
  | { type: 'loading'; value: string };

// Runs inside the iframe. Kept free of any value from the parent page.
const SANDBOX_HTML = `<!doctype html>
<html><head><meta charset="utf-8">
<script src="${PYODIDE_BASE}pyodide.js"></script>
</head><body><script>
window.addEventListener('message', async (event) => {
  if (event.source !== window.parent) return;
  const { code, setup } = event.data || {};
  const post = (data) => window.parent.postMessage(data, '*');
  try {
    const pyodide = await loadPyodide({ indexURL: '${PYODIDE_BASE}' });
    pyodide.setStdout({ batched: (value) => post({ type: 'stdout', value: String(value) }) });
    await pyodide.loadPackagesFromImports(code, {
      messageCallback: (value) => post({ type: 'loading', value: String(value) }),
    });
    for (const snippet of setup) await pyodide.runPythonAsync(snippet);
    await pyodide.runPythonAsync(code);
    post({ type: 'done' });
  } catch (error) {
    post({ type: 'error', message: String((error && error.message) || error) });
  }
});
window.parent.postMessage({ type: 'ready' }, '*');
</script></body></html>`;

export function runPythonInSandbox({
  code,
  setup,
  onEvent,
}: {
  code: string;
  setup: string[];
  onEvent: (event: SandboxEvent) => void;
}) {
  return new Promise<void>((resolve, reject) => {
    const iframe = document.createElement('iframe');
    // allow-scripts without allow-same-origin gives the frame an opaque origin
    iframe.setAttribute('sandbox', 'allow-scripts');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.style.display = 'none';
    iframe.srcdoc = SANDBOX_HTML;

    let settled = false;
    const finish = (error?: Error) => {
      if (settled) return;
      settled = true;
      window.removeEventListener('message', onMessage);
      clearTimeout(timer);
      iframe.remove();
      if (error) reject(error);
      else resolve();
    };

    const timer = setTimeout(
      () => finish(new Error('Execution timed out')),
      RUN_TIMEOUT_MS,
    );

    function onMessage(event: MessageEvent) {
      // Only listen to our own frame; anything else may post messages too
      if (event.source !== iframe.contentWindow) return;
      const data = event.data as
        | { type: 'ready' }
        | { type: 'done' }
        | { type: 'error'; message: unknown }
        | { type: 'stdout' | 'loading'; value: unknown };

      if (!data || typeof data !== 'object') return;

      switch (data.type) {
        case 'ready':
          iframe.contentWindow?.postMessage({ code, setup }, '*');
          break;
        case 'stdout':
        case 'loading':
          onEvent({ type: data.type, value: String(data.value) });
          break;
        case 'done':
          finish();
          break;
        case 'error':
          finish(new Error(String(data.message)));
          break;
      }
    }

    window.addEventListener('message', onMessage);
    document.body.appendChild(iframe);
  });
}
