import { useState } from 'react';
import { CATEGORY_TAGS } from '../utils/helpers';
import { validateDayTitle } from '../utils/validators';

export default function Toolbar({
  searchQuery,
  onSearchChange,
  selectedTags,
  onToggleTag,
  onClearFilters,
  onAddDay,
  onQuickAddActivity,
  mockMode,
  onMockModeChange,
  onSeedData,
  onResetData,
  archivedCount,
  showArchived,
  onToggleShowArchived,
}) {
  const [newDayTitle, setNewDayTitle] = useState('');
  const [dayError, setDayError] = useState('');

  const hasFilters = searchQuery.trim() !== '' || selectedTags.length > 0;

  function handleAddDaySubmit(e) {
    e.preventDefault();
    const err = validateDayTitle(newDayTitle);
    if (err) {
      setDayError(err);
      return;
    }
    setDayError('');
    onAddDay(newDayTitle);
    setNewDayTitle('');
  }

  return (
    <section
      aria-label="Itinerary controls and filters"
      className="border-b border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-900/60"
    >
      <div className="max-w-7xl mx-auto px-4 py-3 flex flex-col gap-3">
        {/* Row 1: Search, Category Filters, Clear */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex-1 min-w-[220px] max-w-sm">
            <label htmlFor="activity-search" className="sr-only">
              Search activities
            </label>
            <input
              id="activity-search"
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search activities by title or notes..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400"
            />
          </div>

          <div role="group" aria-label="Filter by category tag" className="flex flex-wrap gap-1.5">
            {CATEGORY_TAGS.map((tag) => {
              const active = selectedTags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onToggleTag(tag)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-blue-700 text-white'
                      : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="rounded-lg border border-slate-300 dark:border-slate-600 px-2.5 py-1 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
            >
              Clear Filters
            </button>
          )}
        </div>

        {/* Row 2: Add Day, Quick Add Activity, Mock Sync Mode, Seed 500+, Archived */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <form onSubmit={handleAddDaySubmit} className="flex items-center gap-2">
              <label htmlFor="new-day-input" className="sr-only">
                New day column title
              </label>
              <input
                id="new-day-input"
                type="text"
                value={newDayTitle}
                onChange={(e) => {
                  setNewDayTitle(e.target.value);
                  if (dayError) setDayError('');
                }}
                placeholder="e.g. Day 3: Luxor"
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100 w-44"
              />
              <button
                type="submit"
                className="rounded-lg bg-slate-900 dark:bg-slate-200 px-3 py-1.5 text-sm font-medium text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white"
              >
                + Add Day
              </button>
            </form>

            {dayError && (
              <span role="alert" className="text-xs font-medium text-red-700 dark:text-red-400">
                {dayError}
              </span>
            )}

            <button
              type="button"
              onClick={onQuickAddActivity}
              title="Quick Add Activity (Ctrl+N)"
              className="rounded-lg bg-blue-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-800"
            >
              + New Activity
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>API Mode:</span>
              <select
                value={mockMode}
                onChange={(e) => onMockModeChange(e.target.value)}
                aria-label="Simulated MSW network response mode"
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 text-xs text-slate-900 dark:text-slate-100"
              >
                <option value="normal">Normal (200 OK)</option>
                <option value="error500">Simulate 500 Error</option>
                <option value="conflict409">Simulate 409 Conflict</option>
              </select>
            </label>

            <button
              type="button"
              onClick={onSeedData}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
            >
              Seed 500+ Cards
            </button>

            <button
              type="button"
              onClick={onResetData}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
            >
              Reset Demo
            </button>

            {archivedCount > 0 && (
              <button
                type="button"
                onClick={onToggleShowArchived}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
              >
                {showArchived ? 'Hide Archived' : `Archived (${archivedCount})`}
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
