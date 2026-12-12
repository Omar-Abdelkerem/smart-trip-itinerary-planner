import { memo, useMemo, useState } from 'react';
import ActivityCard from './ActivityCard';
import InlineEditor from './InlineEditor';
import { calculateDayRollup, formatCurrency, formatDuration } from '../utils/helpers';
import { validateDayTitle } from '../utils/validators';

const VIRTUALIZE_THRESHOLD = 30;
const CARD_HEIGHT = 188;
const VIEWPORT_HEIGHT = 560;
const OVERSCAN = 4;

const DayColumn = memo(function DayColumn({
  day,
  activities,
  allActiveDays,
  currency,
  onRenameDay,
  onArchiveDay,
  onAddActivity,
  onEditActivity,
  onDeleteActivity,
  onMoveActivity,
}) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [scrollTop, setScrollTop] = useState(0);

  const rollup = useMemo(() => calculateDayRollup(activities), [activities]);
  const isVirtualized = activities.length > VIRTUALIZE_THRESHOLD;

  // Simple custom windowing for columns with more than 30 cards
  const visibleSlice = useMemo(() => {
    if (!isVirtualized) {
      return {
        items: activities,
        startIndex: 0,
        topSpacer: 0,
        bottomSpacer: 0,
      };
    }

    const startIndex = Math.max(0, Math.floor(scrollTop / CARD_HEIGHT) - OVERSCAN);
    const visibleCount = Math.ceil(VIEWPORT_HEIGHT / CARD_HEIGHT) + OVERSCAN * 2;
    const endIndex = Math.min(activities.length, startIndex + visibleCount);

    return {
      items: activities.slice(startIndex, endIndex),
      startIndex,
      topSpacer: startIndex * CARD_HEIGHT,
      bottomSpacer: Math.max(0, (activities.length - endIndex) * CARD_HEIGHT),
    };
  }, [activities, isVirtualized, scrollTop]);

  function handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (!isDragOver) {
      setIsDragOver(true);
    }
  }

  function handleDragLeave(e) {
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setIsDragOver(false);
    }
  }

  function handleDrop(e) {
    e.preventDefault();
    setIsDragOver(false);
    const activityId = e.dataTransfer.getData('text/plain');
    if (activityId) {
      onMoveActivity(activityId, day.id);
    }
  }

  function handleCardDrop(e, targetIndex) {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    const activityId = e.dataTransfer.getData('text/plain');
    if (activityId) {
      onMoveActivity(activityId, day.id, targetIndex);
    }
  }

  return (
    <section
      aria-label={`Day column: ${day.title}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`flex flex-col w-80 shrink-0 rounded-xl border transition-colors ${
        isDragOver
          ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 ring-2 ring-blue-500'
          : 'border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-900/80'
      }`}
    >
      {/* Column Header */}
      <div className="p-3 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
            <InlineEditor
              value={day.title}
              label={`Rename ${day.title}`}
              validate={validateDayTitle}
              onSave={(newTitle) => onRenameDay(day.id, newTitle)}
            />
          </h2>
          <button
            type="button"
            onClick={() => onArchiveDay(day)}
            aria-label={`Archive ${day.title}`}
            className="rounded px-2 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800"
          >
            Archive
          </button>
        </div>

        {/* Daily Rollups */}
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
          <span>
            <strong>{rollup.count}</strong> {rollup.count === 1 ? 'item' : 'items'}
          </span>
          <span>•</span>
          <span>{formatDuration(rollup.totalDuration)}</span>
          <span>•</span>
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {formatCurrency(rollup.totalCost, currency)}
          </span>
        </div>

        {rollup.isOverpacked && (
          <div
            role="alert"
            className="mt-2 rounded-md bg-amber-100 dark:bg-amber-900/50 border border-amber-400 dark:border-amber-700 px-2.5 py-1 text-xs font-bold text-amber-900 dark:text-amber-200"
          >
            ⚠ Overpacked Day (&gt; 12 hours scheduled)
          </div>
        )}

        {isVirtualized && (
          <p className="mt-1.5 text-[11px] font-medium text-blue-800 dark:text-blue-300">
            Virtualized list ({activities.length} cards)
          </p>
        )}
      </div>

      {/* Cards List */}
      <div
        onScroll={isVirtualized ? (e) => setScrollTop(e.currentTarget.scrollTop) : undefined}
        style={isVirtualized ? { height: `${VIEWPORT_HEIGHT}px`, overflowY: 'auto' } : undefined}
        className="p-3 flex-1"
      >
        {activities.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-xs text-slate-600 dark:text-slate-400">
            No activities yet. Drag a card here or click &ldquo;+ Add Activity&rdquo;.
          </div>
        ) : (
          <div
            style={
              isVirtualized
                ? {
                    paddingTop: `${visibleSlice.topSpacer}px`,
                    paddingBottom: `${visibleSlice.bottomSpacer}px`,
                  }
                : undefined
            }
            className="flex flex-col gap-2.5"
          >
            {visibleSlice.items.map((activity, idx) => {
              const realIndex = visibleSlice.startIndex + idx;
              return (
                <div
                  key={activity.id}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => handleCardDrop(e, realIndex)}
                  style={isVirtualized ? { minHeight: `${CARD_HEIGHT - 10}px` } : undefined}
                >
                  <ActivityCard
                    activity={activity}
                    index={realIndex}
                    totalInDay={activities.length}
                    days={allActiveDays}
                    currency={currency}
                    onEdit={onEditActivity}
                    onDelete={onDeleteActivity}
                    onMove={onMoveActivity}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Column Footer */}
      <div className="p-3 pt-0">
        <button
          type="button"
          onClick={() => onAddActivity(day.id)}
          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
        >
          + Add Activity
        </button>
      </div>
    </section>
  );
});

export default DayColumn;
