import { beforeEach, describe, expect, it } from 'vitest';
import fixtures from '../data/fixtures.json';

// Minimal localStorage mock for Node test environment
const storage = new Map();
globalThis.localStorage = {
  getItem: (k) => (storage.has(k) ? storage.get(k) : null),
  setItem: (k, v) => storage.set(k, String(v)),
  removeItem: (k) => storage.delete(k),
  clear: () => storage.clear(),
};

const { useNavigationStore, validateFixtureData } = await import('./useNavigationStore.js');

describe('Local Store Persistence, Draft Separation & Reset', () => {
  beforeEach(() => {
    storage.clear();
    useNavigationStore.getState().resetAllDemoData();
  });

  it('keeps admin draft edits separate from published visitor data until published', () => {
    const store = useNavigationStore.getState();
    expect(store.hasUnpublishedDraft).toBe(false);

    store.updateDraft((draft) => {
      draft.departments[0].status = 'delayed';
      draft.departments[0].waitTimeMinutes = 25;
      return draft;
    });

    const afterDraft = useNavigationStore.getState();
    expect(afterDraft.hasUnpublishedDraft).toBe(true);
    expect(afterDraft.draftData.departments[0].status).toBe('delayed');
    expect(afterDraft.data.departments[0].status).toBe('available');

    afterDraft.publishDraft();
    const afterPublish = useNavigationStore.getState();
    expect(afterPublish.hasUnpublishedDraft).toBe(false);
    expect(afterPublish.data.departments[0].status).toBe('delayed');
    expect(afterPublish.data.departments[0].waitTimeMinutes).toBe(25);
  });

  it('persists published changes in localStorage and restores fixtures on reset', () => {
    const store = useNavigationStore.getState();
    store.updateDraft((draft) => {
      draft.departments[1].status = 'closed';
      return draft;
    });
    useNavigationStore.getState().publishDraft();

    const persisted = JSON.parse(storage.get('rvs_nav_published_v1'));
    expect(persisted.departments[1].status).toBe('closed');

    useNavigationStore.getState().resetAllDemoData();
    const afterReset = useNavigationStore.getState();
    expect(afterReset.data.departments[1].status).toBe(fixtures.departments[1].status);
    expect(afterReset.draftData.departments[1].status).toBe(fixtures.departments[1].status);
    expect(afterReset.hasUnpublishedDraft).toBe(false);
  });

  it('validates imported JSON before mutating state', () => {
    expect(validateFixtureData(null).valid).toBe(false);
    expect(validateFixtureData({ floors: [] }).valid).toBe(false);
    expect(useNavigationStore.getState().importJsonData({ bad: true }).valid).toBe(false);
  });

  it('preserves destination on second QR start update and clears on arrival', () => {
    const store = useNavigationStore.getState();
    store.setStartNodeId('GF_RECEPTION');
    store.setDestinationNodeId('SF_7A');
    store.startGuidanceSession();

    // Second QR scan updates startNodeId while preserving destinationNodeId
    useNavigationStore.getState().setStartNodeId('FF_LIFT');
    expect(useNavigationStore.getState().startNodeId).toBe('FF_LIFT');
    expect(useNavigationStore.getState().destinationNodeId).toBe('SF_7A');
    expect(useNavigationStore.getState().isNavigating).toBe(true);

    // Confirm arrival clears active destination and increments completed trips
    useNavigationStore.getState().clearActiveTrip(true);
    expect(useNavigationStore.getState().destinationNodeId).toBeNull();
    expect(useNavigationStore.getState().isNavigating).toBe(false);
    expect(useNavigationStore.getState().demoStats.tripsCompleted).toBe(1);
  });
});
