import { generateId } from '../utils/helpers';

const MAX_HISTORY = 30;

export const initialTripState = {
  trip: {
    title: 'Smart Trip Planner',
    budget: 10000,
  },
  days: [],
  activities: [],
  past: [],
  future: [],
  pendingQueue: [],
  hydrated: false,
};

function takeSnapshot(state) {
  return {
    trip: state.trip,
    days: state.days,
    activities: state.activities,
  };
}

function pushHistory(state) {
  const nextPast = [...state.past, takeSnapshot(state)];
  if (nextPast.length > MAX_HISTORY) {
    nextPast.shift();
  }
  return nextPast;
}

function normalizeDayOrder(activities, dayId) {
  const inDay = activities
    .filter((a) => a.dayId === dayId)
    .sort((a, b) => a.order - b.order)
    .map((a, index) => ({ ...a, order: index }));

  const others = activities.filter((a) => a.dayId !== dayId);
  return [...others, ...inDay];
}

export function tripReducer(state, action) {
  const now = new Date().toISOString();

  switch (action.type) {
    case 'HYDRATE': {
      return {
        ...state,
        trip: action.payload.trip,
        days: action.payload.days,
        activities: action.payload.activities,
        pendingQueue: action.payload.pendingQueue || [],
        past: [],
        future: [],
        hydrated: true,
      };
    }

    case 'UPDATE_TRIP_META': {
      return {
        ...state,
        past: pushHistory(state),
        future: [],
        trip: {
          ...state.trip,
          ...action.payload,
        },
      };
    }

    case 'ADD_DAY': {
      const newDay = {
        id: action.payload.id || generateId(),
        title: action.payload.title.trim(),
        archived: false,
        version: 1,
        lastModifiedAt: now,
      };

      return {
        ...state,
        past: pushHistory(state),
        future: [],
        days: [...state.days, newDay],
      };
    }

    case 'RENAME_DAY': {
      const { id, title } = action.payload;
      return {
        ...state,
        past: pushHistory(state),
        future: [],
        days: state.days.map((day) =>
          day.id === id
            ? {
                ...day,
                title: title.trim(),
                version: (day.version || 1) + 1,
                lastModifiedAt: now,
              }
            : day
        ),
      };
    }

    case 'ARCHIVE_DAY': {
      const { id } = action.payload;
      return {
        ...state,
        past: pushHistory(state),
        future: [],
        days: state.days.map((day) =>
          day.id === id
            ? {
                ...day,
                archived: true,
                version: (day.version || 1) + 1,
                lastModifiedAt: now,
              }
            : day
        ),
      };
    }

    case 'RESTORE_DAY': {
      const { id } = action.payload;
      return {
        ...state,
        past: pushHistory(state),
        future: [],
        days: state.days.map((day) =>
          day.id === id
            ? {
                ...day,
                archived: false,
                version: (day.version || 1) + 1,
                lastModifiedAt: now,
              }
            : day
        ),
      };
    }

    case 'ADD_ACTIVITY': {
      const { dayId, title, notes, duration, cost, tags, id } = action.payload;
      const dayCount = state.activities.filter((a) => a.dayId === dayId).length;
      const newActivity = {
        id: id || generateId(),
        dayId,
        order: dayCount,
        title: title.trim(),
        notes: (notes || '').trim(),
        duration: Number(duration) || 0,
        cost: Number(cost) || 0,
        tags: tags || [],
        version: 1,
        lastModifiedAt: now,
      };

      return {
        ...state,
        past: pushHistory(state),
        future: [],
        activities: [...state.activities, newActivity],
      };
    }

    case 'UPDATE_ACTIVITY': {
      const { id, updates } = action.payload;
      return {
        ...state,
        past: pushHistory(state),
        future: [],
        activities: state.activities.map((act) =>
          act.id === id
            ? {
                ...act,
                ...updates,
                version: (act.version || 1) + 1,
                lastModifiedAt: now,
              }
            : act
        ),
      };
    }

    case 'DELETE_ACTIVITY': {
      const target = state.activities.find((a) => a.id === action.payload.id);
      if (!target) {
        return state;
      }
      const remaining = state.activities.filter((a) => a.id !== action.payload.id);
      return {
        ...state,
        past: pushHistory(state),
        future: [],
        activities: normalizeDayOrder(remaining, target.dayId),
      };
    }

    case 'MOVE_ACTIVITY': {
      const { activityId, targetDayId, targetIndex } = action.payload;
      const moving = state.activities.find((a) => a.id === activityId);
      if (!moving) {
        return state;
      }

      const sourceDayId = moving.dayId;
      const withoutMoving = state.activities.filter((a) => a.id !== activityId);

      // Build ordered list for target day
      const targetList = withoutMoving
        .filter((a) => a.dayId === targetDayId)
        .sort((a, b) => a.order - b.order);

      const safeIndex =
        typeof targetIndex === 'number'
          ? Math.max(0, Math.min(targetIndex, targetList.length))
          : targetList.length;

      const updatedMoving = {
        ...moving,
        dayId: targetDayId,
        version: (moving.version || 1) + 1,
        lastModifiedAt: now,
      };

      targetList.splice(safeIndex, 0, updatedMoving);
      const reindexedTarget = targetList.map((item, idx) => ({ ...item, order: idx }));

      // Re-index source day if moved across columns
      let rest = withoutMoving.filter((a) => a.dayId !== targetDayId);
      if (sourceDayId !== targetDayId) {
        rest = normalizeDayOrder(rest, sourceDayId);
      }

      return {
        ...state,
        past: pushHistory(state),
        future: [],
        activities: [...rest, ...reindexedTarget],
      };
    }

    case 'APPLY_SERVER_VERSION': {
      const { entityType, item } = action.payload;
      if (entityType === 'day') {
        return {
          ...state,
          days: state.days.map((d) => (d.id === item.id ? { ...d, ...item } : d)),
        };
      }
      return {
        ...state,
        activities: state.activities.map((a) => (a.id === item.id ? { ...a, ...item } : a)),
      };
    }

    case 'ROLLBACK_SNAPSHOT': {
      return {
        ...state,
        trip: action.payload.trip,
        days: action.payload.days,
        activities: action.payload.activities,
      };
    }

    case 'SEED_DATA': {
      return {
        ...state,
        past: pushHistory(state),
        future: [],
        trip: action.payload.trip,
        days: action.payload.days,
        activities: action.payload.activities,
      };
    }

    case 'UNDO': {
      if (state.past.length === 0) {
        return state;
      }
      const previous = state.past[state.past.length - 1];
      const nextPast = state.past.slice(0, -1);
      return {
        ...state,
        trip: previous.trip,
        days: previous.days,
        activities: previous.activities,
        past: nextPast,
        future: [takeSnapshot(state), ...state.future],
      };
    }

    case 'REDO': {
      if (state.future.length === 0) {
        return state;
      }
      const next = state.future[0];
      const nextFuture = state.future.slice(1);
      return {
        ...state,
        trip: next.trip,
        days: next.days,
        activities: next.activities,
        past: [...state.past, takeSnapshot(state)],
        future: nextFuture,
      };
    }

    case 'ENQUEUE_MUTATION': {
      return {
        ...state,
        pendingQueue: [...state.pendingQueue, action.payload],
      };
    }

    case 'REMOVE_QUEUED_MUTATION': {
      return {
        ...state,
        pendingQueue: state.pendingQueue.filter((m) => m.mutationId !== action.payload),
      };
    }

    default:
      return state;
  }
}
