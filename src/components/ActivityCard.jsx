import { memo } from 'react';
import { formatCurrency, formatDuration } from '../utils/helpers';

const ActivityCard = memo(function ActivityCard({
  activity,
  index,
  totalInDay,
  days,
  currency,
  onEdit,
  onDelete,
  onMove,
}) {
  function handleDragStart(e) {
    e.dataTransfer.setData('text/plain', activity.id);
    e.dataTransfer.effectAllowed = 'move';
  }

  function handleMoveDayChange(e) {
    const newDayId = e.target.value;
    if (newDayId && newDayId !== activity.dayId) {
      onMove(activity.id, newDayId);
    }
  }

  return (
    <article
      draggable
      onDragStart={handleDragStart}
      aria-label={`Activity: ${activity.title}`}
      className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-3 shadow-sm hover:border-blue-500 transition-colors cursor-grab active:cursor-grabbing"
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
          {activity.title}
        </h3>
        <span className="shrink-0 text-xs font-medium text-slate-600 dark:text-slate-400">
          v{activity.version || 1}
        </span>
      </div>

      {activity.notes && (
        <p className="mt-1 text-xs text-slate-700 dark:text-slate-300 line-clamp-2">
          {activity.notes}
        </p>
      )}

      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-medium text-slate-800 dark:text-slate-200">
        <span className="rounded bg-slate-100 dark:bg-slate-700 px-2 py-0.5">
          {formatDuration(activity.duration)}
        </span>
        <span className="rounded bg-slate-100 dark:bg-slate-700 px-2 py-0.5">
          {formatCurrency(activity.cost, currency)}
        </span>
      </div>

      {activity.tags && activity.tags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {activity.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-blue-100 dark:bg-blue-900/60 px-2 py-0.5 text-[11px] font-semibold text-blue-900 dark:text-blue-200"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      {/* Keyboard-accessible actions for editing, reordering, moving, and deleting */}
      <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-700 flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onEdit(activity)}
            aria-label={`Edit ${activity.title}`}
            className="rounded px-2 py-1 text-xs font-medium text-blue-800 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-900/40"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={() => onDelete(activity)}
            aria-label={`Delete ${activity.title}`}
            className="rounded px-2 py-1 text-xs font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/40"
          >
            Delete
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => onMove(activity.id, activity.dayId, index - 1)}
            aria-label={`Move ${activity.title} up`}
            className="rounded border border-slate-300 dark:border-slate-600 px-1.5 py-0.5 text-xs text-slate-800 dark:text-slate-200 disabled:opacity-35"
          >
            ↑
          </button>
          <button
            type="button"
            disabled={index >= totalInDay - 1}
            onClick={() => onMove(activity.id, activity.dayId, index + 1)}
            aria-label={`Move ${activity.title} down`}
            className="rounded border border-slate-300 dark:border-slate-600 px-1.5 py-0.5 text-xs text-slate-800 dark:text-slate-200 disabled:opacity-35"
          >
            ↓
          </button>
          <select
            value={activity.dayId}
            onChange={handleMoveDayChange}
            aria-label={`Move ${activity.title} to another day`}
            className="rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-1.5 py-0.5 text-xs text-slate-900 dark:text-slate-100 max-w-[100px]"
          >
            {days.map((d) => (
              <option key={d.id} value={d.id}>
                {d.title}
              </option>
            ))}
          </select>
        </div>
      </div>
    </article>
  );
});

export default ActivityCard;
