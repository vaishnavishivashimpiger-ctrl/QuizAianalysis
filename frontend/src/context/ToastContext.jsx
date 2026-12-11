import { createContext, useCallback, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (message, type = 'info', duration = 4200) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      if (duration > 0) {
        setTimeout(() => removeToast(id), duration);
      }
    },
    [removeToast]
  );

  const toast = {
    success: (msg) => addToast(msg, 'success'),
    error: (msg) => addToast(msg, 'error', 5500),
    warning: (msg) => addToast(msg, 'warning'),
    info: (msg) => addToast(msg, 'info'),
  };

  const renderIcon = (type) => {
    if (type === 'success') return <CheckCircle2 size={18} color="#10b981" />;
    if (type === 'error' || type === 'warning') return <AlertCircle size={18} color={type === 'error' ? '#ef4444' : '#f59e0b'} />;
    return <Info size={18} color="#38bdf8" />;
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toast-stack" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.type}`}>
            <div className="flex-row" style={{ alignItems: 'flex-start' }}>
              <span style={{ marginTop: 2 }}>{renderIcon(t.type)}</span>
              <span className="text-sm">{t.message}</span>
            </div>
            <button
              type="button"
              className="btn-ghost"
              style={{ padding: 2, border: 'none', cursor: 'pointer' }}
              onClick={() => removeToast(t.id)}
              aria-label="Dismiss notification"
            >
              <X size={16} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
