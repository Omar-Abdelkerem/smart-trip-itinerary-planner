import { useEffect, useRef } from 'react';
import { formatCurrency, formatDuration } from '../utils/helpers';

export default function ConflictModal({
  conflict,
  days,
  currency,
  onKeepLocal,
  onUseServer,
  onClose,
}) {
  const modalRef = useRef(null);

  useEffect(() => {
    if (!conflict) return;

    const previousFocus = document.activeElement;
    const container = modalRef.current;
    const focusables = container
      ? container.querySelectorAll(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        )
      : [];

    if (focusables.length > 0) {
      focusables[0].focus();
    }

    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab' && focusables.length > 0) {
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (previousFocus && typeof previousFocus.focus === 'function') {
        previousFocus.focus();
      }
    };
  }, [conflict, onClose]);

  if (!conflict) {
    return null;
  }

  const { entityType, localDraft, serverVersion } = conflict;

  function getDayName(dayId) {
    const found = days.find((d) => d.id === dayId);
    return found ? found.title : dayId || '-';
  }

  const rows =
    entityType === 'activity'
      ? [
          {
            label: 'Title',
            local: localDraft.title,
            server: serverVersion.title,
          },
          {
            label: 'Duration',
            local: formatDuration(localDraft.duration),
            server: formatDuration(serverVersion.duration),
          },
          {
            label: 'Estimated Cost',
            local: formatCurrency(localDraft.cost, currency),
            server: formatCurrency(serverVersion.cost, currency),
          },
          {
            label: 'Day Column',
            local: getDayName(localDraft.dayId),
            server: getDayName(serverVersion.dayId),
          },
          {
            label: 'Notes',
            local: localDraft.notes || '(none)',
            server: serverVersion.notes || '(none)',
          },
          {
            label: 'Version',
            local: `v${localDraft.version || 1}`,
            server: `v${serverVersion.version || 1}`,
          },
        ]
      : [
          {
            label: 'Title',
            local: localDraft.title,
            server: serverVersion.title,
          },
          {
            label: 'Version',
            local: `v${localDraft.version || 1}`,
            server: `v${serverVersion.version || 1}`,
          },
        ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="presentation"
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="conflict-modal-title"
        className="w-full max-w-2xl rounded-xl border border-amber-400 dark:border-amber-700 bg-white dark:bg-slate-900 p-6 shadow-xl"
      >
        <h2
          id="conflict-modal-title"
          className="text-lg font-bold text-amber-900 dark:text-amber-300"
        >
          Sync Conflict Detected (HTTP 409)
        </h2>
        <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
          Another version exists on the server. Highlighted rows show the differences. Choose which
          version to keep:
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700 text-left">
                <th className="py-2 pr-3 font-semibold text-slate-700 dark:text-slate-300">
                  Field
                </th>
                <th className="py-2 px-3 font-semibold text-blue-900 dark:text-blue-300">
                  Your Local Draft
                </th>
                <th className="py-2 pl-3 font-semibold text-emerald-900 dark:text-emerald-300">
                  Server Version
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const isDiff = String(row.local) !== String(row.server);
                return (
                  <tr
                    key={row.label}
                    className={`border-b border-slate-100 dark:border-slate-800 ${
                      isDiff ? 'bg-amber-50 dark:bg-amber-950/40 font-semibold' : ''
                    }`}
                  >
                    <td className="py-2 pr-3 text-slate-700 dark:text-slate-300">
                      {row.label}
                      {isDiff && (
                        <span className="ml-1.5 rounded bg-amber-200 dark:bg-amber-800 px-1.5 py-0.5 text-[10px] font-bold text-amber-950 dark:text-amber-100">
                          Changed
                        </span>
                      )}
                    </td>
                    <td className="py-2 px-3 text-slate-900 dark:text-slate-100">{row.local}</td>
                    <td className="py-2 pl-3 text-slate-900 dark:text-slate-100">{row.server}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={onUseServer}
            className="rounded-lg border border-emerald-700 bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800"
          >
            Use Server Version
          </button>
          <button
            type="button"
            onClick={onKeepLocal}
            className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
          >
            Keep My Version
          </button>
        </div>
      </div>
    </div>
  );
}
