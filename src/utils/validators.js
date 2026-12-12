export function validateActivity(fields) {
  const errors = {};

  if (!fields.title || fields.title.trim() === '') {
    errors.title = 'Activity title is required.';
  } else if (fields.title.trim().length > 120) {
    errors.title = 'Title must be 120 characters or less.';
  }

  const duration = Number(fields.duration);
  if (Number.isNaN(duration) || duration < 0) {
    errors.duration = 'Duration must be a valid non-negative number.';
  } else if (duration > 1440) {
    errors.duration = 'Duration cannot exceed 1440 minutes (24 hours).';
  }

  const cost = Number(fields.cost);
  if (Number.isNaN(cost) || cost < 0) {
    errors.cost = 'Estimated cost must be a valid non-negative number.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateDayTitle(title) {
  if (!title || title.trim() === '') {
    return 'Day title cannot be empty.';
  }
  if (title.trim().length > 80) {
    return 'Day title must be 80 characters or less.';
  }
  return null;
}

export function validateBudget(value) {
  const num = Number(value);
  if (Number.isNaN(num) || num < 0) {
    return 'Budget must be a non-negative number.';
  }
  return null;
}
