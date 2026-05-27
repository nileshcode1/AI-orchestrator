import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

const ToastContext = createContext({ add: () => {} });

export function useToast() {
  return useContext(ToastContext);
}

function ToastItem({ toast, onClose }) {
  useEffect(() => {
    const t = setTimeout(() => onClose(toast.id), toast.duration || 5000);
    return () => clearTimeout(t);
  }, [toast, onClose]);
  return (
    <div
      className={`toast ${toast.type === "error" ? "toast--error" : "toast--success"}`}
      role="status"
      aria-live="polite"
    >
      <div className="toast__title">
        {toast.title || (toast.type === "error" ? "Error" : "Success")}
      </div>
      {toast.message ? <div className="toast__msg">{toast.message}</div> : null}
      {toast.code ? (
        <div className="toast__code">{String(toast.code)}</div>
      ) : null}
      <button
        className="toast__close"
        onClick={() => onClose(toast.id)}
        aria-label="Dismiss"
      >
        ×
      </button>
    </div>
  );
}

export default function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(1);

  const add = useCallback((t) => {
    const id = idRef.current++;
    setToasts((arr) => [...arr, { id, type: "success", ...t }]);
  }, []);

  const remove = useCallback((id) => {
    setToasts((arr) => arr.filter((x) => x.id !== id));
  }, []);

  useEffect(() => {
    function onToast(e) {
      add(e.detail || {});
    }
    window.addEventListener("toast", onToast);
    return () => window.removeEventListener("toast", onToast);
  }, [add]);

  const value = useMemo(() => ({ add }), [add]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-container">
        {toasts.map((t) => (
          <ToastItem key={t.id} toast={t} onClose={remove} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}
