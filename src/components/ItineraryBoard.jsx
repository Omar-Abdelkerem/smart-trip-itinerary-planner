import { useMemo } from 'react';
import DayColumn from './DayColumn';

export default function ItineraryBoard({
  hydrated,
  activeDays,
  archivedDays,
  showArchived,
  filteredActivities,
  hasActiveFilters,
  currency,
  onClearFilters,
  onRenameDay,
  onArchiveDay,
  onRestoreDay,
  onAddActivity,
  onEditActivity,
  onDeleteActivity,
  onMoveActivity,
}) {
  // Group filtered activities by dayId and sort by order
  const activitiesByDay = useMemo(() => {
    const map = {};
    for (const day of activeDays) {
      map[day.id] = [];
    }
    for (const act of filteredActivities) {
      if (map[act.dayId]) {
        map[act.dayId].push(act);
      }
    }
    for (const dayId of Object.keys(map)) {
      map[dayId].sort((a, b) => a.order - b.order);
    }
    return map;
  }, [activeDays, filteredActivities]);

  // Loading skeletons during initial hydration
  if (!hydrated) {
    return (
      <main className="max-w-7xl mx-auto px-4 py-6" aria-busy="true" aria-label="Loading itinerary">
        <div className="flex gap-4 overflow-x-auto pb-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="w-80 shrink-0 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 p-4 animate-pulse"
            >
              <div className="h-5 w-40 rounded bg-slate-300 dark:bg-slate-700" />
              <div className="mt-3 h-3 w-28 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="mt-4 space-y-3">
                <div className="h-24 rounded-lg bg-slate-200 dark:bg-slate-800" />
                <div className="h-24 rounded-lg bg-slate-200 dark:bg-slate-800" />
              </div>
            </div>
          ))}
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 py-6">
      {/* Empty state when filters match nothing */}
      {hasActiveFilters && filteredActivities.length === 0 && (
        <div
          role="status"
          className="mb-6 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 text-center"
        >
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            No activities match your current search or tag filters.
          </p>
          <button
            type="button"
            onClick={onClearFilters}
            className="mt-3 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
          >
            Clear All Filters
          </button>
        </div>
      )}

      {/* Empty state when no active day columns exist */}
      {activeDays.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center">
          <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
            No active day columns yet
          </p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Use the &ldquo;+ Add Day&rdquo; form above to start building your trip itinerary.
          </p>
        </div>
      ) : (
        <div className="flex items-start gap-4 overflow-x-auto pb-4">
          {activeDays.map((day) => (
            <DayColumn
              key={day.id}
              day={day}
              activities={activitiesByDay[day.id] || []}
              allActiveDays={activeDays}
              currency={currency}
              onRenameDay={onRenameDay}
              onArchiveDay={onArchiveDay}
              onAddActivity={onAddActivity}
              onEditActivity={onEditActivity}
              onDeleteActivity={onDeleteActivity}
              onMoveActivity={onMoveActivity}
            />
          ))}
        </div>
      )}

      {/* Archived Columns Drawer */}
      {showArchived && archivedDays.length > 0 && (
        <section
          aria-label="Archived day columns"
          className="mt-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4"
        >
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Archived Days ({archivedDays.length})
          </h2>
          <ul className="mt-3 space-y-2">
            {archivedDays.map((day) => (
              <li
                key={day.id}
                className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm"
              >
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  {day.title}
                </span>
                <button
                  type="button"
                  onClick={() => onRestoreDay(day.id)}
                  className="rounded-md bg-blue-700 px-3 py-1 text-xs font-medium text-white hover:bg-blue-800"
                >
                  Restore
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
