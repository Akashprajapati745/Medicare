import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { FiCheckCircle, FiAlertCircle, FiInfo, FiX } from "react-icons/fi";

const ToastContext = createContext(null);
export const useToast = () => useContext(ToastContext);

const ICONS = { success: FiCheckCircle, error: FiAlertCircle, info: FiInfo };

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id) => {
    setToasts((t) => t.map((x) => (x.id === id ? { ...x, out: true } : x)));
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 250);
  }, []);

  const push = useCallback(
    (type, message, ms = 4500) => {
      if (!message) return;
      const id = nextId.current++;
      setToasts((t) => [...t.slice(-3), { id, type, message }]);
      setTimeout(() => dismiss(id), ms);
    },
    [dismiss]
  );

  const api = useMemo(
    () => ({
      success: (m, ms) => push("success", m, ms),
      error: (m, ms) => push("error", m, ms ?? 6000),
      info: (m, ms) => push("info", m, ms)
    }),
    [push]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toast-viewport" aria-live="polite">
        {toasts.map((t) => {
          const Icon = ICONS[t.type];
          return (
            <div key={t.id} className={`toast toast-${t.type} ${t.out ? "out" : ""}`} role="status">
              <Icon className="toast-ic" />
              <div className="toast-body">{t.message}</div>
              <button className="toast-x" onClick={() => dismiss(t.id)} aria-label="Dismiss">
                <FiX />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
