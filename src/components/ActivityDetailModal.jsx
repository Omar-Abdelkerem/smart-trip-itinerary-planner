import { useState, useEffect, useRef } from 'react';
import { CATEGORY_TAGS } from '../utils/helpers';
import { validateActivity } from '../utils/validators';

export default function ActivityDetailModal({
  isOpen,
  activity,
  defaultDayId,
  days,
  onSave,
  onDelete,
  onClose,
}) {
  const isEditMode = Boolean(activity);
  const modalRef = useRef(null);

  const [title, setTitle] = useState(activity?.title || '');
  const [notes, setNotes] = useState(activity?.notes || '');
  const [duration, setDuration] = useState(String(activity?.duration ?? 60));
  const [cost, setCost] = useState(String(activity?.cost ?? 0));
  const [dayId, setDayId] = useState(activity?.dayId || defaultDayId || days[0]?.id || '');
  const [tags, setTags] = useState(activity?.tags || []);
  const [errors, setErrors] = useState({});

  // Trap focus inside modal and support ESC dismissal
  useEffect(() => {
    if (!isOpen) return;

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
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  function handleToggleTag(tag) {
    setTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  }

  function handleSubmit(e) {
    e.preventDefault();
    const fields = {
      title,
      notes,
      duration: Number(duration),
      cost: Number(cost),
      dayId,
      tags,
    };

    const result = validateActivity(fields);
    if (!result.isValid) {
      setErrors(result.errors);
      return;
    }

    setErrors({});
    onSave(fields, activity?.id || null);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="presentation"
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="activity-modal-title"
        className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 shadow-xl max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between">
          <h2
            id="activity-modal-title"
            className="text-lg font-bold text-slate-900 dark:text-slate-100"
          >
            {isEditMode ? 'Edit Activity' : 'Add New Activity'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg px-2 py-1 text-sm font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Title */}
          <div>
            <label
              htmlFor="act-title"
              className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
            >
              Title *
            </label>
            <input
              id="act-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Visit Egyptian Museum"
              className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
            {errors.title && (
              <p role="alert" className="mt-1 text-xs font-medium text-red-700 dark:text-red-400">
                {errors.title}
              </p>
            )}
          </div>

          {/* Day Assignment */}
          <div>
            <label
              htmlFor="act-day"
              className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
            >
              Day Column
            </label>
            <select
              id="act-day"
              value={dayId}
              onChange={(e) => setDayId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            >
              {days.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.title}
                </option>
              ))}
            </select>
          </div>

          {/* Duration & Cost */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="act-duration"
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
              >
                Duration (minutes)
              </label>
              <input
                id="act-duration"
                type="number"
                min="0"
                step="15"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
              {errors.duration && (
                <p role="alert" className="mt-1 text-xs font-medium text-red-700 dark:text-red-400">
                  {errors.duration}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="act-cost"
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
              >
                Estimated Cost (L.E.)
              </label>
              <input
                id="act-cost"
                type="number"
                min="0"
                step="10"
                value={cost}
                onChange={(e) => setCost(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
              {errors.cost && (
                <p role="alert" className="mt-1 text-xs font-medium text-red-700 dark:text-red-400">
                  {errors.cost}
                </p>
              )}
            </div>
          </div>

          {/* Notes */}
          <div>
            <label
              htmlFor="act-notes"
              className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
            >
              Notes / Description
            </label>
            <textarea
              id="act-notes"
              rows="3"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Booking tips, address, reminders..."
              className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          {/* Category Tags */}
          <fieldset>
            <legend className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Category Tags
            </legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {CATEGORY_TAGS.map((tag) => {
                const selected = tags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => handleToggleTag(tag)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                      selected
                        ? 'bg-blue-700 text-white'
                        : 'border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Actions */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
            {isEditMode ? (
              <button
                type="button"
                onClick={() => onDelete(activity)}
                className="rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800"
              >
                Delete
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-300 dark:border-slate-600 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
              >
                {isEditMode ? 'Save Changes' : 'Create Activity'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
