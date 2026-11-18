import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
  title?: string;
}

interface ToastContextType {
  showToast: (message: string, type?: ToastType, title?: string) => void;
  success: (message: string, title?: string) => void;
  error: (message: string, title?: string) => void;
  info: (message: string, title?: string) => void;
  removeToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [exitingIds, setExitingIds] = useState<Record<string, boolean>>({});

  const removeToast = useCallback((id: string) => {
    setExitingIds((prev) => {
      if (prev[id]) return prev;
      return { ...prev, [id]: true };
    });

    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
      setExitingIds((prev) => {
        if (!prev[id]) return prev;
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }, 200);
  }, []);

  const showToast = useCallback((message: string, type: ToastType = 'success', title?: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const newToast: ToastItem = { id, message, type, title };

    setToasts((prev) => [...prev, newToast]);

    // Auto dismiss after 3.5 seconds
    setTimeout(() => {
      removeToast(id);
    }, 3500);
  }, [removeToast]);

  const success = useCallback((message: string, title?: string) => {
    showToast(message, 'success', title);
  }, [showToast]);

  const error = useCallback((message: string, title?: string) => {
    showToast(message, 'error', title);
  }, [showToast]);

  const info = useCallback((message: string, title?: string) => {
    showToast(message, 'info', title);
  }, [showToast]);

  return (
    <ToastContext.Provider value={{ showToast, success, error, info, removeToast }}>
      {children}
      {/* Toast Notification Container (Fixed floating at bottom-right or top-right) */}
      <aside 
        aria-label="Notifikasi Sistem" 
        className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((toast) => {
          const isSuccess = toast.type === 'success';
          const isError = toast.type === 'error';
          const isExiting = !!exitingIds[toast.id];

          return (
            <div
              key={toast.id}
              role="alert"
              className={`pointer-events-auto p-4 rounded-2xl shadow-xl border flex items-start gap-3 wp-theme-surface ${
                isExiting ? 'wp-toast-exit' : 'wp-toast-enter'
              } ${
                isSuccess
                  ? 'bg-emerald-900/95 dark:bg-[#122820]/95 text-white border-emerald-700/80'
                  : isError
                  ? 'bg-red-900/95 dark:bg-[#2d1212]/95 text-white border-red-700/80'
                  : 'bg-stone-900/95 dark:bg-stone-800/95 text-white border-stone-700/80'
              } backdrop-blur-md`}
            >
              <div className="shrink-0 mt-0.5">
                {isSuccess ? (
                  <div className="w-6 h-6 rounded-full bg-emerald-700 text-white flex items-center justify-center">
                    <CheckCircle2 className="w-4 h-4 text-emerald-100" />
                  </div>
                ) : isError ? (
                  <div className="w-6 h-6 rounded-full bg-red-700 text-white flex items-center justify-center">
                    <AlertCircle className="w-4 h-4 text-red-100" />
                  </div>
                ) : (
                  <div className="w-6 h-6 rounded-full bg-stone-700 text-white flex items-center justify-center">
                    <Info className="w-4 h-4 text-stone-100" />
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0 pr-1">
                {toast.title && (
                  <h5 className="font-extrabold text-xs tracking-tight mb-0.5">
                    {toast.title}
                  </h5>
                )}
                <p className="text-xs leading-relaxed text-stone-100">
                  {toast.message}
                </p>
              </div>

              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                className="text-stone-300 hover:text-white wp-btn p-1 rounded-lg shrink-0 -mr-1 -mt-1"
                aria-label="Tutup notifikasi"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </aside>
    </ToastContext.Provider>
  );
};

export const useToast = (): ToastContextType => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};
