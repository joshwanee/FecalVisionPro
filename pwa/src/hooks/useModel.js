import { useCallback, useEffect, useState } from 'react';
import { loadModel } from '../lib/fecalvision';

/**
 * Loads the disease model and chooses its backend. The separate dropping
 * check is loaded on the first scan by checkDropping(), avoiding that work
 * during startup while still using the already-selected TensorFlow backend.
 *
 * stage: 'checking'    looking for a copy already saved on this phone
 *        'downloading' first launch: fetching the ~4.6 MB model (progress is real)
 *        'cached'      found on this phone, so no download is needed
 *        'testing'     measuring whether this device's WebGL can be trusted
 *                       (see src/lib/backend.js); skipped on later launches,
 *                       once the result is cached
 *        'warming'     one practice run so the first scan is fast
 * status: 'loading' | 'ready' | 'error'
 */
export function useModel() {
  const [state, setState] = useState({ status: 'loading', stage: 'checking', progress: 0, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        await loadModel({
          onProgress: (p) => !cancelled && setState((s) => ({ ...s, progress: p })),
          onStage: (stage) => !cancelled && setState((s) => ({ ...s, stage })),
        });
        if (cancelled) return;

        setState((s) => ({ ...s, status: 'ready', progress: 1 }));
      } catch (e) {
        if (!cancelled) setState((s) => ({ ...s, status: 'error', error: e.message }));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setState({ status: 'loading', stage: 'checking', progress: 0, error: null });
    setAttempt((n) => n + 1);
  }, []);

  return { ...state, retry };
}
