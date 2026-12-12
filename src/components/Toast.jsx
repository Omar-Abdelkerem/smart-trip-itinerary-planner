export default function Toast({ toasts, onDismiss }) {
  if (!toasts || toasts.length === 0) {
    return null;
  }

  const stylesByType = {
    success: 'bg-emerald-800 text-white border-emerald-900',
    error: 'bg-red-800 text-white border-red-900',
    warning: 'bg-amber-800 text-white border-amber-900',
    info: 'bg-slate-800 text-white border-slate-900',
  };

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role={toast.type === 'error' ? 'alert' : 'status'}
          className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm font-medium shadow-lg ${
            stylesByType[toast.type] || stylesByType.info
          }`}
        >
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            aria-label="Dismiss notification"
            className="rounded px-1.5 py-0.5 text-xs font-bold hover:bg-white/20"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}
