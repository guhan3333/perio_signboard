import { create } from 'zustand';
import defaultFixtures from '../data/fixtures.json';

const PUBLISHED_STORAGE_KEY = 'rvs_nav_published_v1';
const DRAFT_STORAGE_KEY = 'rvs_nav_draft_v1';
const TRIP_STORAGE_KEY = 'rvs_nav_active_trip_v1';
const STATS_STORAGE_KEY = 'rvs_nav_demo_stats_v1';

function cloneDeep(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function safeReadStorage(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed;
  } catch {
    return fallback;
  }
}

function safeWriteStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function validateFixtureData(data) {
  if (!data || typeof data !== 'object') {
    return { valid: false, error: 'Root must be a JSON object.' };
  }
  const requiredArrays = ['floors', 'departments', 'clinics', 'nodes', 'edges', 'rooms'];
  for (const field of requiredArrays) {
    if (!Array.isArray(data[field])) {
      return { valid: false, error: `Missing or invalid "${field}" array.` };
    }
  }
  if (!data.siteSettings || typeof data.siteSettings !== 'object') {
    return { valid: false, error: 'Missing "siteSettings" object.' };
  }
  return { valid: true };
}

function loadInitialPublished() {
  const saved = safeReadStorage(PUBLISHED_STORAGE_KEY);
  if (saved && validateFixtureData(saved).valid) {
    return saved;
  }
  return cloneDeep(defaultFixtures);
}

function loadInitialDraft(published) {
  const saved = safeReadStorage(DRAFT_STORAGE_KEY);
  if (saved && validateFixtureData(saved).valid) {
    return saved;
  }
  return cloneDeep(published);
}

function loadInitialTrip() {
  const saved = safeReadStorage(TRIP_STORAGE_KEY);
  if (saved && typeof saved === 'object') {
    return {
      startNodeId: saved.startNodeId || null,
      destinationNodeId: saved.destinationNodeId || null,
      routeMode: saved.routeMode || 'lift',
      accessibleOnly: Boolean(saved.accessibleOnly),
      currentStepIndex: Number(saved.currentStepIndex) || 0,
      isNavigating: Boolean(saved.isNavigating),
    };
  }
  return {
    startNodeId: null,
    destinationNodeId: null,
    routeMode: 'lift',
    accessibleOnly: false,
    currentStepIndex: 0,
    isNavigating: false,
  };
}

function loadInitialStats() {
  const saved = safeReadStorage(STATS_STORAGE_KEY);
  if (saved && typeof saved === 'object') {
    return {
      routesCalculated: Number(saved.routesCalculated) || 0,
      qrScans: Number(saved.qrScans) || 0,
      tripsCompleted: Number(saved.tripsCompleted) || 0,
    };
  }
  return { routesCalculated: 0, qrScans: 0, tripsCompleted: 0 };
}

const initialPublished = loadInitialPublished();
const initialDraft = loadInitialDraft(initialPublished);
const initialTrip = loadInitialTrip();
const initialStats = loadInitialStats();

export const useNavigationStore = create((set, get) => ({
  // Published data used by visitor UI
  data: initialPublished,
  // Draft data used by admin panel until published locally
  draftData: initialDraft,
  hasUnpublishedDraft: JSON.stringify(initialPublished) !== JSON.stringify(initialDraft),

  // Active visitor trip
  ...initialTrip,

  // Local browser demo stats
  demoStats: initialStats,

  // Trip actions
  setStartNodeId: (startNodeId) =>
    set((state) => {
      const next = { ...state, startNodeId };
      safeWriteStorage(TRIP_STORAGE_KEY, {
        startNodeId: next.startNodeId,
        destinationNodeId: next.destinationNodeId,
        routeMode: next.routeMode,
        accessibleOnly: next.accessibleOnly,
        currentStepIndex: next.currentStepIndex,
        isNavigating: next.isNavigating,
      });
      return { startNodeId };
    }),

  setDestinationNodeId: (destinationNodeId) =>
    set((state) => {
      const next = { ...state, destinationNodeId, currentStepIndex: 0 };
      safeWriteStorage(TRIP_STORAGE_KEY, {
        startNodeId: next.startNodeId,
        destinationNodeId: next.destinationNodeId,
        routeMode: next.routeMode,
        accessibleOnly: next.accessibleOnly,
        currentStepIndex: 0,
        isNavigating: next.isNavigating,
      });
      return { destinationNodeId, currentStepIndex: 0 };
    }),

  setRouteOptions: ({ routeMode, accessibleOnly }) =>
    set((state) => {
      const nextMode = routeMode ?? state.routeMode;
      const nextAccessible = accessibleOnly ?? state.accessibleOnly;
      safeWriteStorage(TRIP_STORAGE_KEY, {
        startNodeId: state.startNodeId,
        destinationNodeId: state.destinationNodeId,
        routeMode: nextMode,
        accessibleOnly: nextAccessible,
        currentStepIndex: 0,
        isNavigating: state.isNavigating,
      });
      return { routeMode: nextMode, accessibleOnly: nextAccessible, currentStepIndex: 0 };
    }),

  startGuidanceSession: () =>
    set((state) => {
      const nextStats = { ...state.demoStats, routesCalculated: state.demoStats.routesCalculated + 1 };
      safeWriteStorage(STATS_STORAGE_KEY, nextStats);
      safeWriteStorage(TRIP_STORAGE_KEY, {
        startNodeId: state.startNodeId,
        destinationNodeId: state.destinationNodeId,
        routeMode: state.routeMode,
        accessibleOnly: state.accessibleOnly,
        currentStepIndex: 0,
        isNavigating: true,
      });
      return { isNavigating: true, currentStepIndex: 0, demoStats: nextStats };
    }),

  setCurrentStepIndex: (idx) =>
    set((state) => {
      safeWriteStorage(TRIP_STORAGE_KEY, {
        startNodeId: state.startNodeId,
        destinationNodeId: state.destinationNodeId,
        routeMode: state.routeMode,
        accessibleOnly: state.accessibleOnly,
        currentStepIndex: idx,
        isNavigating: state.isNavigating,
      });
      return { currentStepIndex: idx };
    }),

  clearActiveTrip: (completed = false) =>
    set((state) => {
      const nextStats = completed
        ? { ...state.demoStats, tripsCompleted: state.demoStats.tripsCompleted + 1 }
        : state.demoStats;
      if (completed) safeWriteStorage(STATS_STORAGE_KEY, nextStats);
      safeWriteStorage(TRIP_STORAGE_KEY, {
        startNodeId: state.startNodeId,
        destinationNodeId: null,
        routeMode: state.routeMode,
        accessibleOnly: state.accessibleOnly,
        currentStepIndex: 0,
        isNavigating: false,
      });
      return {
        destinationNodeId: null,
        currentStepIndex: 0,
        isNavigating: false,
        demoStats: nextStats,
      };
    }),

  recordQrScan: () =>
    set((state) => {
      const nextStats = { ...state.demoStats, qrScans: state.demoStats.qrScans + 1 };
      safeWriteStorage(STATS_STORAGE_KEY, nextStats);
      return { demoStats: nextStats };
    }),

  // Admin draft editing actions
  updateDraft: (updater) =>
    set((state) => {
      const nextDraft = typeof updater === 'function' ? updater(cloneDeep(state.draftData)) : updater;
      safeWriteStorage(DRAFT_STORAGE_KEY, nextDraft);
      return {
        draftData: nextDraft,
        hasUnpublishedDraft: true,
      };
    }),

  publishDraft: () =>
    set((state) => {
      const published = cloneDeep(state.draftData);
      safeWriteStorage(PUBLISHED_STORAGE_KEY, published);
      safeWriteStorage(DRAFT_STORAGE_KEY, published);
      return {
        data: published,
        draftData: cloneDeep(published),
        hasUnpublishedDraft: false,
      };
    }),

  discardDraft: () =>
    set((state) => {
      const reverted = cloneDeep(state.data);
      safeWriteStorage(DRAFT_STORAGE_KEY, reverted);
      return {
        draftData: reverted,
        hasUnpublishedDraft: false,
      };
    }),

  importJsonData: (parsedJson) => {
    const check = validateFixtureData(parsedJson);
    if (!check.valid) return check;
    const next = cloneDeep(parsedJson);
    safeWriteStorage(PUBLISHED_STORAGE_KEY, next);
    safeWriteStorage(DRAFT_STORAGE_KEY, next);
    set({
      data: next,
      draftData: cloneDeep(next),
      hasUnpublishedDraft: false,
    });
    return { valid: true };
  },

  resetAllDemoData: () => {
    const fresh = cloneDeep(defaultFixtures);
    safeWriteStorage(PUBLISHED_STORAGE_KEY, fresh);
    safeWriteStorage(DRAFT_STORAGE_KEY, fresh);
    safeWriteStorage(TRIP_STORAGE_KEY, {
      startNodeId: null,
      destinationNodeId: null,
      routeMode: 'lift',
      accessibleOnly: false,
      currentStepIndex: 0,
      isNavigating: false,
    });
    safeWriteStorage(STATS_STORAGE_KEY, { routesCalculated: 0, qrScans: 0, tripsCompleted: 0 });
    set({
      data: fresh,
      draftData: cloneDeep(fresh),
      hasUnpublishedDraft: false,
      startNodeId: null,
      destinationNodeId: null,
      routeMode: 'lift',
      accessibleOnly: false,
      currentStepIndex: 0,
      isNavigating: false,
      demoStats: { routesCalculated: 0, qrScans: 0, tripsCompleted: 0 },
    });
  },
}));
