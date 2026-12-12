import { lazy, Suspense, useState, useEffect, useMemo, useCallback } from 'react';
import { TripProvider, useTrip } from './context/TripProvider';
import ErrorBoundary from './components/ErrorBoundary';
import Header from './components/Header';
import Toolbar from './components/Toolbar';
import ItineraryBoard from './components/ItineraryBoard';
import ConfirmDialog from './components/ConfirmDialog';
import Toast from './components/Toast';
import { loadPreferences, savePreferences } from './services/storage';
import { setMockMode } from './mocks/handlers';
import { calculateTripRollup, filterActivities, CATEGORY_TAGS } from './utils/helpers';

// Code-split heavy modals with React.lazy
const ActivityDetailModal = lazy(() => import('./components/ActivityDetailModal'));
const ConflictModal = lazy(() => import('./components/ConflictModal'));

function readFiltersFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const q = params.get('q') || '';
  const tags = params.getAll('tag').filter((t) => CATEGORY_TAGS.includes(t));
  return { q, tags };
}

function ModalFallback({ label }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="rounded-xl bg-white dark:bg-slate-900 px-6 py-4 text-sm font-medium text-slate-800 dark:text-slate-200 shadow-lg">
        {label}
      </div>
    </div>
  );
}

function TripWorkspace() {
  const {
    state,
    isOnline,
    isSyncing,
    toasts,
    conflict,
    liveAnnouncement,
    canUndo,
    canRedo,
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
    dismissToast,
    announce,
    resolveConflictKeepLocal,
    resolveConflictUseServer,
    dismissConflict,
  } = useTrip();

  // Local transient UI preferences (not polluting global trip reducer)
  const initialPrefs = useMemo(() => loadPreferences(), []);
  const [theme, setTheme] = useState(initialPrefs.theme || 'light');
  const [currency, setCurrency] = useState(initialPrefs.currency || 'L.E.');

  // URL-synced filters
  const initialUrlFilters = useMemo(() => readFiltersFromUrl(), []);
  const [searchQuery, setSearchQuery] = useState(initialUrlFilters.q);
  const [selectedTags, setSelectedTags] = useState(initialUrlFilters.tags);

  // Modal & UI control state
  const [activityModal, setActivityModal] = useState({
    isOpen: false,
    activity: null,
    defaultDayId: '',
  });
  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmLabel: 'Confirm',
    onConfirm: null,
  });
  const [showArchived, setShowArchived] = useState(false);
  const [mockMode, setLocalMockMode] = useState('normal');

  // Effect 1: Apply Dark/Light theme class to document.documentElement + save prefs
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    savePreferences({ theme, currency });

    return () => {
      root.classList.remove('dark');
    };
  }, [theme, currency]);

  // Effect 2: Sync filters -> URLSearchParams
  useEffect(() => {
    const params = new URLSearchParams();
    if (searchQuery.trim() !== '') {
      params.set('q', searchQuery.trim());
    }
    for (const tag of selectedTags) {
      params.append('tag', tag);
    }

    const queryString = params.toString();
    const nextUrl = queryString ? `${window.location.pathname}?${queryString}` : window.location.pathname;
    window.history.replaceState(null, '', nextUrl);
  }, [searchQuery, selectedTags]);

  // Effect 3: Sync URLSearchParams -> state on browser back/forward (popstate)
  useEffect(() => {
    function handlePopState() {
      const next = readFiltersFromUrl();
      setSearchQuery(next.q);
      setSelectedTags(next.tags);
    }
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  // Derived data (memoized)
  const activeDays = useMemo(
    () => state.days.filter((day) => !day.archived),
    [state.days]
  );

  const archivedDays = useMemo(
    () => state.days.filter((day) => day.archived),
    [state.days]
  );

  const tripRollup = useMemo(
    () => calculateTripRollup(state.days, state.activities),
    [state.days, state.activities]
  );

  const filteredActivities = useMemo(
    () => filterActivities(state.activities, searchQuery, selectedTags),
    [state.activities, searchQuery, selectedTags]
  );

  const hasActiveFilters = searchQuery.trim() !== '' || selectedTags.length > 0;

  // Announce budget warning when spend exceeds budget
  useEffect(() => {
    if (state.hydrated && tripRollup.totalCost > state.trip.budget) {
      announce('Warning: Total trip spend has exceeded your budget.');
    }
  }, [state.hydrated, tripRollup.totalCost, state.trip.budget, announce]);

  // Stable callbacks for child components
  const handleOpenAddActivity = useCallback(
    (dayId) => {
      const targetDayId = dayId || activeDays[0]?.id || '';
      setActivityModal({ isOpen: true, activity: null, defaultDayId: targetDayId });
    },
    [activeDays]
  );

  const handleOpenEditActivity = useCallback((activity) => {
    setActivityModal({ isOpen: true, activity, defaultDayId: activity.dayId });
  }, []);

  const handleCloseActivityModal = useCallback(() => {
    setActivityModal({ isOpen: false, activity: null, defaultDayId: '' });
  }, []);

  const handleSaveActivity = useCallback(
    (fields, existingId) => {
      if (existingId) {
        updateActivity(existingId, fields);
      } else {
        addActivity(fields);
      }
      setActivityModal({ isOpen: false, activity: null, defaultDayId: '' });
    },
    [addActivity, updateActivity]
  );

  const handleRequestDeleteActivity = useCallback(
    (activity) => {
      setConfirmDialog({
        isOpen: true,
        title: 'Delete Activity',
        message: `Are you sure you want to delete "${activity.title}"? You can undo this with Ctrl+Z.`,
        confirmLabel: 'Delete',
        onConfirm: () => {
          deleteActivity(activity.id);
          setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
          setActivityModal({ isOpen: false, activity: null, defaultDayId: '' });
        },
      });
    },
    [deleteActivity]
  );

  const handleRequestArchiveDay = useCallback(
    (day) => {
      setConfirmDialog({
        isOpen: true,
        title: 'Archive Day Column',
        message: `Archive "${day.title}"? Its activities will be hidden from the active board until restored.`,
        confirmLabel: 'Archive',
        onConfirm: () => {
          archiveDay(day.id);
          setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
        },
      });
    },
    [archiveDay]
  );

  const handleToggleTag = useCallback(
    (tag) => {
      setSelectedTags((prev) => {
        const next = prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag];
        announce(
          next.length > 0
            ? `Filtering by tags: ${next.join(', ')}`
            : 'Cleared category tag filters.'
        );
        return next;
      });
    },
    [announce]
  );

  const handleClearFilters = useCallback(() => {
    setSearchQuery('');
    setSelectedTags([]);
    announce('All filters cleared.');
  }, [announce]);

  const handleMockModeChange = useCallback((mode) => {
    setLocalMockMode(mode);
    setMockMode(mode);
  }, []);

  // Effect 4: Global keyboard shortcuts (Ctrl/Cmd + Z, Ctrl/Cmd + Y, Ctrl/Cmd + N)
  useEffect(() => {
    function handleKeyDown(e) {
      const modKey = e.ctrlKey || e.metaKey;
      if (!modKey) return;

      const tag = e.target?.tagName?.toLowerCase();
      const isTyping =
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        e.target?.isContentEditable;

      if (isTyping) return;

      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if (key === 'y' || (key === 'z' && e.shiftKey)) {
        e.preventDefault();
        redo();
      } else if (key === 'n') {
        e.preventDefault();
        if (activeDays.length > 0) {
          handleOpenAddActivity(activeDays[0].id);
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [undo, redo, activeDays, handleOpenAddActivity]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Screen-reader live region for ARIA announcements */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      <Header
        trip={state.trip}
        tripRollup={tripRollup}
        currency={currency}
        onCurrencyChange={setCurrency}
        theme={theme}
        onThemeToggle={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        isOnline={isOnline}
        isSyncing={isSyncing}
        pendingCount={state.pendingQueue.length}
        onSyncNow={flushPendingQueue}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={undo}
        onRedo={redo}
        onUpdateTripMeta={updateTripMeta}
      />

      <Toolbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedTags={selectedTags}
        onToggleTag={handleToggleTag}
        onClearFilters={handleClearFilters}
        onAddDay={addDay}
        onQuickAddActivity={() => handleOpenAddActivity(activeDays[0]?.id)}
        mockMode={mockMode}
        onMockModeChange={handleMockModeChange}
        onSeedData={seedLargeDataset}
        onResetData={resetToDefault}
        archivedCount={archivedDays.length}
        showArchived={showArchived}
        onToggleShowArchived={() => setShowArchived((v) => !v)}
      />

      <ItineraryBoard
        hydrated={state.hydrated}
        activeDays={activeDays}
        archivedDays={archivedDays}
        showArchived={showArchived}
        filteredActivities={filteredActivities}
        hasActiveFilters={hasActiveFilters}
        currency={currency}
        onClearFilters={handleClearFilters}
        onRenameDay={renameDay}
        onArchiveDay={handleRequestArchiveDay}
        onRestoreDay={restoreDay}
        onAddActivity={handleOpenAddActivity}
        onEditActivity={handleOpenEditActivity}
        onDeleteActivity={handleRequestDeleteActivity}
        onMoveActivity={moveActivity}
      />

      {/* Lazy-loaded ActivityDetailModal */}
      {activityModal.isOpen && (
        <Suspense fallback={<ModalFallback label="Loading activity editor..." />}>
          <ActivityDetailModal
            isOpen={activityModal.isOpen}
            activity={activityModal.activity}
            defaultDayId={activityModal.defaultDayId}
            days={activeDays}
            onSave={handleSaveActivity}
            onDelete={handleRequestDeleteActivity}
            onClose={handleCloseActivityModal}
          />
        </Suspense>
      )}

      {/* Lazy-loaded ConflictModal */}
      {conflict && (
        <Suspense fallback={<ModalFallback label="Loading conflict resolver..." />}>
          <ConflictModal
            conflict={conflict}
            days={state.days}
            currency={currency}
            onKeepLocal={resolveConflictKeepLocal}
            onUseServer={resolveConflictUseServer}
            onClose={dismissConflict}
          />
        </Suspense>
      )}

      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        title={confirmDialog.title}
        message={confirmDialog.message}
        confirmLabel={confirmDialog.confirmLabel}
        onConfirm={() => confirmDialog.onConfirm && confirmDialog.onConfirm()}
        onCancel={() => setConfirmDialog((prev) => ({ ...prev, isOpen: false }))}
      />

      <Toast toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <TripProvider>
        <TripWorkspace />
      </TripProvider>
    </ErrorBoundary>
  );
}
