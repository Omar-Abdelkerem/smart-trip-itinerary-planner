import { useState, useEffect, useRef } from 'react';

export default function InlineEditor({
  value,
  onSave,
  type = 'text',
  label = 'Edit value',
  displayValue,
  validate,
  className = '',
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(String(value));
  const [error, setError] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  function handleSave() {
    if (validate) {
      const validationError = validate(draft);
      if (validationError) {
        setError(validationError);
        return;
      }
    }
    setError('');
    setIsEditing(false);
    if (String(draft).trim() !== String(value).trim()) {
      onSave(type === 'number' ? Number(draft) : draft.trim());
    }
  }

  function handleCancel() {
    setDraft(String(value));
    setError('');
    setIsEditing(false);
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSave();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      handleCancel();
    }
  }

  if (!isEditing) {
    return (
      <button
        type="button"
        onClick={() => setIsEditing(true)}
        aria-label={label}
        title="Click to edit"
        className={`text-left rounded px-1.5 py-0.5 hover:bg-slate-200/70 dark:hover:bg-slate-700/70 transition-colors ${className}`}
      >
        {displayValue ?? value}
      </button>
    );
  }

  return (
    <span className="inline-flex flex-col">
      <span className="inline-flex items-center gap-1">
        <input
          ref={inputRef}
          type={type}
          value={draft}
          aria-label={label}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={handleSave}
          onKeyDown={handleKeyDown}
          className="rounded border border-blue-600 bg-white dark:bg-slate-800 px-2 py-0.5 text-sm text-slate-900 dark:text-slate-100 w-44"
        />
      </span>
      {error && (
        <span role="alert" className="text-xs text-red-700 dark:text-red-400 mt-0.5">
          {error}
        </span>
      )}
    </span>
  );
}
