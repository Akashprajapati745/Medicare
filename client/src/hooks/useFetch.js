import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useToast } from "../context/ToastContext";

/**
 * Loads data and exposes { data, loading, error, reload }.
 * If the server answers with a `redirect` (login required, wrong role,
 * shop not approved yet, ...) the user is sent there with the original
 * message - the same behaviour the old flash + redirect gave.
 */
export default function useFetch(fetcher, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const navigate = useNavigate();
  const toast = useToast();
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setState((s) => ({ ...s, loading: true, error: null }));
      try {
        const data = await fetcherRef.current();
        setState({ data, loading: false, error: null });
        return data;
      } catch (error) {
        if (error.redirect && error.status !== 404) {
          if (error.message) toast.error(error.message);
          navigate(error.redirect, { replace: true });
          return null;
        }
        if (error.redirect && error.status === 404) {
          toast.error(error.message);
          navigate(error.redirect, { replace: true });
          return null;
        }
        setState({ data: null, loading: false, error });
        return null;
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { ...state, reload: () => load(), reloadSilent: () => load(true), setData: (data) => setState((s) => ({ ...s, data })) };
}
