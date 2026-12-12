const TRIP_STORAGE_KEY = 'smart_trip_planner_data_v1';
const QUEUE_STORAGE_KEY = 'smart_trip_planner_queue_v1';
const PREFS_STORAGE_KEY = 'smart_trip_planner_prefs_v1';

export function loadTripData() {
  try {
    const raw = localStorage.getItem(TRIP_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveTripData(data) {
  try {
    localStorage.setItem(TRIP_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export function loadPendingQueue() {
  try {
    const raw = localStorage.getItem(QUEUE_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function savePendingQueue(queue) {
  try {
    localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(queue));
  } catch {
    // Ignore storage errors
  }
}

export function loadPreferences() {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : { theme: 'light', currency: 'L.E.' };
  } catch {
    return { theme: 'light', currency: 'L.E.' };
  }
}

export function savePreferences(prefs) {
  try {
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}
