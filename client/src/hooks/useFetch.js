import { useCallback, useEffect, useState } from 'react';
import api, { errorMessage } from '../services/api';

// GET a URL and track loading / error state. Re-fetches when url or params change.
export default function useFetch(url, params) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const [tick, setTick] = useState(0);
  const paramsKey = JSON.stringify(params ?? {});

  useEffect(() => {
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, error: null }));
    api
      .get(url, { params: JSON.parse(paramsKey) })
      .then((res) => !cancelled && setState({ data: res.data.data, loading: false, error: null }))
      .catch((err) => !cancelled && setState({ data: null, loading: false, error: errorMessage(err) }));
    return () => {
      cancelled = true; // ignore results from outdated requests
    };
  }, [url, paramsKey, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, reload };
}
