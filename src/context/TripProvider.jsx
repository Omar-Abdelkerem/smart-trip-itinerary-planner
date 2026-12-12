import { createContext, useContext, useReducer, useEffect, useState, useCallback, useRef } from 'react';
import { tripReducer, initialTripState } from './tripReducer';
import {
  loadTripData,
  saveTripData,
  loadPendingQueue,
  savePendingQueue,
} from '../services/storage';
import { syncMutation } from '../services/api';
import { createDefaultTripData, createSeedDataset, generateId } from '../utils/helpers';

const TripContext = createContext(null);

export function TripProvider({ children }) {
  const [state, dispatch] = useReducer(tripReducer, initialTripState);
  const [toasts, setToasts] = useState([]);
  const [conflict, setConflict] = useState(null);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [isSyncing, setIsSyncing] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');

  // Keep a ref to latest state so callbacks stay stable without re-creating
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const announce = useCallback((message) => {
    setLiveAnnouncement('');
    setTimeout(() => setLiveAnnouncement(message), 20);
  }, []);

  const addToast = useCallback((message, type = 'info') => {
    const id = generateId();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // 1. Initial hydration from localStorage with cleanup
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      if (cancelled) return;
      const saved = loadTripData();
      const savedQueue = loadPendingQueue();
      const data = saved && saved.days && saved.activities ? saved : createDefaultTripData();

      dispatch({
        type: 'HYDRATE',
        payload: {
          trip: data.trip,
          days: data.days,
          activities: data.activities,
          pendingQueue: savedQueue,
        },
      });
    }, 150);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  // 2. Persist state to localStorage whenever trip data changes
  useEffect(() => {
    if (!state.hydrated) return;
    saveTripData({
      trip: state.trip,
      days: state.days,
      activities: state.activities,
    });
  }, [state.hydrated, state.trip, state.days, state.activities]);

  // 3. Persist pending offline queue to localStorage
  useEffect(() => {
    if (!state.hydrated) return;
    savePendingQueue(state.pendingQueue);
  }, [state.hydrated, state.pendingQueue]);

  // Flush queued offline mutations to the server
  const flushPendingQueue = useCallback(async () => {
    const queue = stateRef.current.pendingQueue;
    if (!queue || queue.length === 0) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;

    setIsSyncing(true);
    let syncedCount = 0;

    for (const queued of queue) {
      const result = await syncMutation({
        entityType: queued.entityType,
        item: queued.item,
      });

      if (result.ok) {
        dispatch({ type: 'REMOVE_QUEUED_MUTATION', payload: queued.mutationId });
        syncedCount += 1;
      } else if (result.status === 409 && result.data?.serverVersion) {
        dispatch({ type: 'REMOVE_QUEUED_MUTATION', payload: queued.mutationId });
        setConflict({
          entityType: queued.entityType,
          localDraft: queued.item,
          serverVersion: result.data.serverVersion,
        });
        break;
      }
    }

    setIsSyncing(false);
    if (syncedCount > 0) {
      addToast(`Synced ${syncedCount} queued offline change(s).`, 'success');
      announce(`Synced ${syncedCount} offline updates.`);
    }
  }, [addToast, announce]);

  // 4. Background sync triggers: online listener + 30s periodic timer (with cleanup)
  useEffect(() => {
    function handleOnline() {
      setIsOnline(true);
      addToast('Back online. Syncing pending changes...', 'info');
      flushPendingQueue();
    }

    function handleOffline() {
      setIsOnline(false);
      addToast('You are offline. Changes will be queued locally.', 'warning');
    }

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const intervalId = setInterval(() => {
      flushPendingQueue();
    }, 30000);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(intervalId);
    };
  }, [flushPendingQueue, addToast]);

  // Core optimistic UI runner: updates immediately, syncs via MSW, rolls back on 500
  const runOptimistic = useCallback(
    async (action, entityType, item) => {
      const previousSnapshot = {
        trip: stateRef.current.trip,
        days: stateRef.current.days,
        activities: stateRef.current.activities,
      };

      // Step 1: Optimistic local update
      dispatch(action);

      // Step 2: Background sync with MSW
      setIsSyncing(true);
      const result = await syncMutation({ entityType, item });
      setIsSyncing(false);

      if (result.ok) {
        return true;
      }

      if (result.offline) {
        dispatch({
          type: 'ENQUEUE_MUTATION',
          payload: {
            mutationId: generateId(),
            entityType,
            item,
            queuedAt: new Date().toISOString(),
          },
        });
        addToast('Offline: saved locally and queued for sync.', 'warning');
        return true;
      }

      if (result.status === 500) {
        // Revert optimistic update cleanly
        dispatch({ type: 'ROLLBACK_SNAPSHOT', payload: previousSnapshot });
        addToast(
          result.data?.message || 'Server error (500): change reverted.',
          'error'
        );
        announce('Server error. Your last change was reverted.');
        return false;
      }

      if (result.status === 409 && result.data?.serverVersion) {
        setConflict({
          entityType,
          localDraft: item,
          serverVersion: result.data.serverVersion,
        });
        addToast('Version conflict detected. Please choose a version.', 'warning');
        return false;
      }

      return false;
    },
    [addToast, announce]
  );

  // Action creators
  const updateTripMeta = useCallback(
    (updates) => {
      const nextTrip = { ...stateRef.current.trip, ...updates };
      runOptimistic(
        { type: 'UPDATE_TRIP_META', payload: updates },
        'trip',
        { id: 'trip-meta', ...nextTrip, lastModifiedAt: new Date().toISOString() }
      );
    },
    [runOptimistic]
  );

  const addDay = useCallback(
    (title) => {
      const id = generateId();
      const newDay = {
        id,
        title: title.trim(),
        archived: false,
        version: 1,
        lastModifiedAt: new Date().toISOString(),
      };
      runOptimistic({ type: 'ADD_DAY', payload: { id, title } }, 'day', newDay);
      announce(`Added day column ${title}`);
    },
    [runOptimistic, announce]
  );

  const renameDay = useCallback(
    (id, title) => {
      const existing = stateRef.current.days.find((d) => d.id === id);
      if (!existing) return;
      const updated = {
        ...existing,
        title: title.trim(),
        version: (existing.version || 1) + 1,
        lastModifiedAt: new Date().toISOString(),
      };
      runOptimistic({ type: 'RENAME_DAY', payload: { id, title } }, 'day', updated);
      announce(`Renamed day column to ${title}`);
    },
    [runOptimistic, announce]
  );

  const archiveDay = useCallback(
    (id) => {
      const existing = stateRef.current.days.find((d) => d.id === id);
      if (!existing) return;
      const updated = {
        ...existing,
        archived: true,
        version: (existing.version || 1) + 1,
        lastModifiedAt: new Date().toISOString(),
      };
      runOptimistic({ type: 'ARCHIVE_DAY', payload: { id } }, 'day', updated);
      announce(`Archived day column ${existing.title}`);
    },
    [runOptimistic, announce]
  );

  const restoreDay = useCallback(
    (id) => {
      const existing = stateRef.current.days.find((d) => d.id === id);
      if (!existing) return;
      const updated = {
        ...existing,
        archived: false,
        version: (existing.version || 1) + 1,
        lastModifiedAt: new Date().toISOString(),
      };
      runOptimistic({ type: 'RESTORE_DAY', payload: { id } }, 'day', updated);
      announce(`Restored day column ${existing.title}`);
    },
    [runOptimistic, announce]
  );

  const addActivity = useCallback(
    (fields) => {
      const id = generateId();
      const dayCount = stateRef.current.activities.filter(
        (a) => a.dayId === fields.dayId
      ).length;
      const newActivity = {
        id,
        dayId: fields.dayId,
        order: dayCount,
        title: fields.title.trim(),
        notes: (fields.notes || '').trim(),
        duration: Number(fields.duration) || 0,
        cost: Number(fields.cost) || 0,
        tags: fields.tags || [],
        version: 1,
        lastModifiedAt: new Date().toISOString(),
      };
      runOptimistic(
        { type: 'ADD_ACTIVITY', payload: { ...fields, id } },
        'activity',
        newActivity
      );
      announce(`Added activity ${fields.title}`);
    },
    [runOptimistic, announce]
  );

  const updateActivity = useCallback(
    (id, updates) => {
      const existing = stateRef.current.activities.find((a) => a.id === id);
      if (!existing) return;
      const updated = {
        ...existing,
        ...updates,
        version: (existing.version || 1) + 1,
        lastModifiedAt: new Date().toISOString(),
      };
      runOptimistic(
        { type: 'UPDATE_ACTIVITY', payload: { id, updates } },
        'activity',
        updated
      );
      announce(`Updated activity ${updated.title}`);
    },
    [runOptimistic, announce]
  );

  const deleteActivity = useCallback(
    (id) => {
      const existing = stateRef.current.activities.find((a) => a.id === id);
      if (!existing) return;
      runOptimistic({ type: 'DELETE_ACTIVITY', payload: { id } }, 'activity', existing);
      announce(`Deleted activity ${existing.title}`);
    },
    [runOptimistic, announce]
  );

  const moveActivity = useCallback(
    (activityId, targetDayId, targetIndex) => {
      const existing = stateRef.current.activities.find((a) => a.id === activityId);
      const targetDay = stateRef.current.days.find((d) => d.id === targetDayId);
      if (!existing || !targetDay) return;

      const updated = {
        ...existing,
        dayId: targetDayId,
        version: (existing.version || 1) + 1,
        lastModifiedAt: new Date().toISOString(),
      };
      runOptimistic(
        { type: 'MOVE_ACTIVITY', payload: { activityId, targetDayId, targetIndex } },
        'activity',
        updated
      );
      announce(`Moved ${existing.title} to ${targetDay.title}`);
    },
    [runOptimistic, announce]
  );

  const undo = useCallback(() => {
    if (stateRef.current.past.length === 0) return;
    dispatch({ type: 'UNDO' });
    addToast('Undid last change.', 'info');
    announce('Undid last change.');
  }, [addToast, announce]);

  const redo = useCallback(() => {
    if (stateRef.current.future.length === 0) return;
    dispatch({ type: 'REDO' });
    addToast('Redid change.', 'info');
    announce('Redid change.');
  }, [addToast, announce]);

  const seedLargeDataset = useCallback(() => {
    const dataset = createSeedDataset(520);
    dispatch({ type: 'SEED_DATA', payload: dataset });
    addToast('Loaded 520 realistic activities across 5 day columns.', 'success');
    announce('Loaded 520 activities.');
  }, [addToast, announce]);

  const resetToDefault = useCallback(() => {
    const dataset = createDefaultTripData();
    dispatch({ type: 'SEED_DATA', payload: dataset });
    addToast('Reset trip to starter sample data.', 'info');
  }, [addToast]);

  const resolveConflictKeepLocal = useCallback(async () => {
    if (!conflict) return;
    await syncMutation({
      entityType: conflict.entityType,
      item: conflict.localDraft,
      force: true,
    });
    setConflict(null);
    addToast('Kept your local version.', 'success');
    announce('Conflict resolved: kept local version.');
  }, [conflict, addToast, announce]);

  const resolveConflictUseServer = useCallback(() => {
    if (!conflict) return;
    dispatch({
      type: 'APPLY_SERVER_VERSION',
      payload: {
        entityType: conflict.entityType,
        item: conflict.serverVersion,
      },
    });
    setConflict(null);
    addToast('Applied server version.', 'info');
    announce('Conflict resolved: applied server version.');
  }, [conflict, addToast, announce]);

  const value = {
    state,
    isOnline,
    isSyncing,
    toasts,
    conflict,
    liveAnnouncement,
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
    updateTripMeta,
    addDay,
    renameDay,
    archiveDay,
    restoreDay,
    addActivity,
    updateActivity,
    deleteActivity,
    moveActivity,
    undo,
    redo,
    seedLargeDataset,
    resetToDefault,
    flushPendingQueue,
    addToast,
    dismissToast,
    announce,
    resolveConflictKeepLocal,
    resolveConflictUseServer,
    dismissConflict: () => setConflict(null),
  };

  return <TripContext.Provider value={value}>{children}</TripContext.Provider>;
}

export function useTrip() {
  const ctx = useContext(TripContext);
  if (!ctx) {
    throw new Error('useTrip must be used inside TripProvider');
  }
  return ctx;
}
