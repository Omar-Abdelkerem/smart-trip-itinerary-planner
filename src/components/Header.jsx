import InlineEditor from './InlineEditor';
import { formatCurrency, formatDuration } from '../utils/helpers';
import { validateBudget } from '../utils/validators';

export default function Header({
  trip,
  tripRollup,
  currency,
  onCurrencyChange,
  theme,
  onThemeToggle,
  isOnline,
  isSyncing,
  pendingCount,
  onSyncNow,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onUpdateTripMeta,
}) {
  const isOverBudget = tripRollup.totalCost > trip.budget;

  return (
    <header className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
      <div className="max-w-7xl mx-auto px-4 py-4 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Trip title and live budget/activity rollups */}
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              <InlineEditor
                value={trip.title}
                label="Edit trip title"
                onSave={(newTitle) => onUpdateTripMeta({ title: newTitle })}
                validate={(val) => (!val.trim() ? 'Trip title cannot be empty.' : null)}
              />
            </h1>

            <span
              role="status"
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                isOnline
                  ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/50 dark:text-emerald-200'
                  : 'bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200'
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${isOnline ? 'bg-emerald-600' : 'bg-amber-600'}`}
              />
              {isSyncing ? 'Syncing...' : isOnline ? 'Online' : 'Offline'}
              {pendingCount > 0 && ` (${pendingCount} queued)`}
            </span>

            {pendingCount > 0 && isOnline && (
              <button
                type="button"
                onClick={onSyncNow}
                className="rounded-md bg-blue-700 px-2.5 py-1 text-xs font-medium text-white hover:bg-blue-800"
              >
                Sync Now
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-sm text-slate-700 dark:text-slate-300">
            <span>
              <strong>Activities:</strong> {tripRollup.totalActivities}
            </span>
            <span>
              <strong>Total Time:</strong> {formatDuration(tripRollup.totalDuration)}
            </span>
            <span className="inline-flex items-center gap-1">
              <strong>Spend:</strong>{' '}
              <span
                className={
                  isOverBudget
                    ? 'font-bold text-red-700 dark:text-red-400'
                    : 'font-semibold text-slate-900 dark:text-slate-100'
                }
              >
                {formatCurrency(tripRollup.totalCost, currency)}
              </span>{' '}
              /{' '}
              <InlineEditor
                type="number"
                value={trip.budget}
                displayValue={formatCurrency(trip.budget, currency)}
                label="Edit trip budget in L.E."
                validate={validateBudget}
                onSave={(newBudget) => onUpdateTripMeta({ budget: newBudget })}
                className="font-semibold underline decoration-dotted"
              />
            </span>

            {isOverBudget && (
              <span
                role="alert"
                className="rounded-md bg-red-100 dark:bg-red-900/50 px-2 py-0.5 text-xs font-bold text-red-800 dark:text-red-200"
              >
                Over Budget
              </span>
            )}
          </div>
        </div>

        {/* Right: Undo/Redo, Currency, Theme */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo (Ctrl+Z)"
            aria-label="Undo last action"
            className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Undo
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo (Ctrl+Y)"
            aria-label="Redo last undone action"
            className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Redo
          </button>

          <label className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-800 dark:text-slate-200">
            <span className="sr-only">Display currency</span>
            <select
              value={currency}
              onChange={(e) => onCurrencyChange(e.target.value)}
              aria-label="Display currency"
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="L.E.">L.E.</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
            </select>
          </label>

          <button
            type="button"
            onClick={onThemeToggle}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
          </button>
        </div>
      </div>
    </header>
  );
}
