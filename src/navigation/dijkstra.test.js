import { describe, expect, it } from 'vitest';
import fixtures from '../data/fixtures.json';
import { findShortestPath, validateGraphConnectivity } from './dijkstra';
import { parseQrLocationId, parseQrTarget } from '../utils/qr';

describe('RVS Indoor Navigation Graph & Dijkstra Routing', () => {
  it('validates that all fixture nodes are connected to GF_RECEPTION', () => {
    const result = validateGraphConnectivity(fixtures.nodes, fixtures.edges, 'GF_RECEPTION');
    expect(result.valid).toBe(true);
    expect(result.disconnectedNodeIds).toEqual([]);
  });

  it('calculates same-floor route from Reception to Dept 1 (Oral Medicine)', () => {
    const res = findShortestPath({
      nodes: fixtures.nodes,
      edges: fixtures.edges,
      floors: fixtures.floors,
      startId: 'GF_RECEPTION',
      endId: 'GF_1',
      mode: 'lift',
    });
    expect(res.found).toBe(true);
    expect(res.floorChanges).toBe(0);
    expect(res.pathNodeIds[0]).toBe('GF_RECEPTION');
    expect(res.pathNodeIds[res.pathNodeIds.length - 1]).toBe('GF_1');
    expect(res.steps.length).toBeGreaterThan(2);
  });

  it('calculates cross-floor route from GF_RECEPTION to SF_7A via Lift and via Stairs', () => {
    const liftRes = findShortestPath({
      nodes: fixtures.nodes,
      edges: fixtures.edges,
      floors: fixtures.floors,
      startId: 'GF_RECEPTION',
      endId: 'SF_7A',
      mode: 'lift',
    });
    expect(liftRes.found).toBe(true);
    expect(liftRes.floorChanges).toBe(2);
    expect(liftRes.pathNodeIds).toContain('GF_LIFT');
    expect(liftRes.pathNodeIds).toContain('FF_LIFT');
    expect(liftRes.pathNodeIds).toContain('SF_LIFT');
    expect(liftRes.pathNodeIds).not.toContain('GF_STAIRS');

    const stairRes = findShortestPath({
      nodes: fixtures.nodes,
      edges: fixtures.edges,
      floors: fixtures.floors,
      startId: 'GF_RECEPTION',
      endId: 'SF_7A',
      mode: 'staircase',
    });
    expect(stairRes.found).toBe(true);
    expect(stairRes.floorChanges).toBe(2);
    expect(stairRes.pathNodeIds).toContain('GF_STAIRS');
    expect(stairRes.pathNodeIds).toContain('FF_STAIRS');
    expect(stairRes.pathNodeIds).toContain('SF_STAIRS');
    expect(stairRes.pathNodeIds).not.toContain('GF_LIFT');
  });

  it('calculates department-to-department route from GF_2B to FF_6A via Lift and via Stairs', () => {
    const liftRes = findShortestPath({
      nodes: fixtures.nodes,
      edges: fixtures.edges,
      floors: fixtures.floors,
      startId: 'GF_2B',
      endId: 'FF_6A',
      mode: 'lift',
    });
    expect(liftRes.found).toBe(true);
    expect(liftRes.floorChanges).toBe(1);
    expect(liftRes.pathNodeIds[0]).toBe('GF_2B');
    expect(liftRes.pathNodeIds[liftRes.pathNodeIds.length - 1]).toBe('FF_6A');
    expect(liftRes.pathNodeIds).toContain('GF_LIFT');
    expect(liftRes.pathNodeIds).toContain('FF_LIFT');

    const stairRes = findShortestPath({
      nodes: fixtures.nodes,
      edges: fixtures.edges,
      floors: fixtures.floors,
      startId: 'GF_2B',
      endId: 'FF_6A',
      mode: 'staircase',
    });
    expect(stairRes.found).toBe(true);
    expect(stairRes.floorChanges).toBe(1);
    expect(stairRes.pathNodeIds[0]).toBe('GF_2B');
    expect(stairRes.pathNodeIds[stairRes.pathNodeIds.length - 1]).toBe('FF_6A');
    expect(stairRes.pathNodeIds).toContain('GF_STAIRS');
    expect(stairRes.pathNodeIds).toContain('FF_STAIRS');
  });

  it('calculates cross-floor route via Staircase when staircase mode is selected', () => {
    const res = findShortestPath({
      nodes: fixtures.nodes,
      edges: fixtures.edges,
      floors: fixtures.floors,
      startId: 'GF_RECEPTION',
      endId: 'FF_5A',
      mode: 'staircase',
    });
    expect(res.found).toBe(true);
    expect(res.pathNodeIds).toContain('GF_STAIRS');
    expect(res.pathNodeIds).toContain('FF_STAIRS');
    expect(res.pathNodeIds).not.toContain('GF_LIFT');
  });

  it('blocks staircase when accessibleOnly is true and lift is unavailable', () => {
    const blockedEdges = fixtures.edges.map((e) =>
      e.type === 'lift' ? { ...e, available: false } : e
    );
    const res = findShortestPath({
      nodes: fixtures.nodes,
      edges: blockedEdges,
      floors: fixtures.floors,
      startId: 'GF_RECEPTION',
      endId: 'TF_8',
      mode: 'lift',
      accessibleOnly: true,
    });
    expect(res.found).toBe(false);
  });

  it('falls back to staircase when lift is unavailable and accessibleOnly is false', () => {
    const blockedEdges = fixtures.edges.map((e) =>
      e.type === 'lift' ? { ...e, available: false } : e
    );
    const res = findShortestPath({
      nodes: fixtures.nodes,
      edges: blockedEdges,
      floors: fixtures.floors,
      startId: 'GF_RECEPTION',
      endId: 'FF_4A',
      mode: 'lift',
      accessibleOnly: false,
    });
    expect(res.found).toBe(true);
    expect(res.usedFallback).toBe(true);
    expect(res.pathNodeIds).toContain('GF_STAIRS');
  });

  it('validates QR location IDs and rejects arbitrary external URLs', () => {
    const validIds = fixtures.nodes.map((n) => n.id);
    expect(parseQrLocationId('https://example.com/navigate?from=GF_RECEPTION', validIds)).toBe(
      'GF_RECEPTION'
    );
    expect(parseQrLocationId('/navigate?from=FF_4B', validIds)).toBe('FF_4B');
    expect(parseQrLocationId('SF_7A', validIds)).toBe('SF_7A');
    expect(parseQrLocationId('https://evil.example/phish', validIds)).toBeNull();
    expect(parseQrLocationId('https://example.com/navigate?from=UNKNOWN_ID', validIds)).toBeNull();

    const floorIds = fixtures.floors.map((f) => f.id);
    expect(parseQrTarget('https://example.com/navigate?floor=GF', validIds, floorIds)).toEqual({
      type: 'floor',
      floorId: 'GF',
    });
    expect(parseQrTarget('/navigate?floor=SF', validIds, floorIds)).toEqual({
      type: 'floor',
      floorId: 'SF',
    });
    expect(parseQrTarget('https://example.com/navigate?floor=BAD', validIds, floorIds)).toBeNull();
  });

  it('generates valid Tamil and Hindi directions and non-empty localized labels for all departments and clinics', () => {
    for (const dept of fixtures.departments) {
      expect(dept.name.ta.length).toBeGreaterThan(0);
      expect(dept.name.hi.length).toBeGreaterThan(0);
    }
    for (const clinic of fixtures.clinics) {
      expect(clinic.name.ta.length).toBeGreaterThan(0);
      expect(clinic.name.hi.length).toBeGreaterThan(0);
    }

    for (const lang of ['en', 'ta', 'hi']) {
      const res = findShortestPath({
        nodes: fixtures.nodes,
        edges: fixtures.edges,
        floors: fixtures.floors,
        startId: 'GF_RECEPTION',
        endId: 'SF_7A',
        mode: 'lift',
        lang,
      });
      expect(res.found).toBe(true);
      expect(res.steps.length).toBeGreaterThan(2);
      for (const step of res.steps) {
        expect(typeof step.instruction).toBe('string');
        expect(step.instruction.length).toBeGreaterThan(5);
      }
    }
  });

  it('finds valid routes for all 196 clinic pairs in lift, staircase, and accessibleOnly modes', () => {
    const clinicNodeIds = fixtures.clinics.map((c) => c.nodeId);
    const stairNodeIds = new Set(['GF_STAIRS', 'FF_STAIRS', 'SF_STAIRS', 'TF_STAIRS']);

    for (const fromId of clinicNodeIds) {
      for (const toId of clinicNodeIds) {
        const liftRes = findShortestPath({
          nodes: fixtures.nodes,
          edges: fixtures.edges,
          floors: fixtures.floors,
          startId: fromId,
          endId: toId,
          mode: 'lift',
        });
        expect(liftRes.found).toBe(true);

        const stairRes = findShortestPath({
          nodes: fixtures.nodes,
          edges: fixtures.edges,
          floors: fixtures.floors,
          startId: fromId,
          endId: toId,
          mode: 'staircase',
        });
        expect(stairRes.found).toBe(true);

        const accRes = findShortestPath({
          nodes: fixtures.nodes,
          edges: fixtures.edges,
          floors: fixtures.floors,
          startId: fromId,
          endId: toId,
          mode: 'lift',
          accessibleOnly: true,
        });
        expect(accRes.found).toBe(true);
        for (const nid of accRes.pathNodeIds) {
          expect(stairNodeIds.has(nid)).toBe(false);
        }
      }
    }
  });

  it('handles same-location requests and blocked corridor rerouting cleanly', () => {
    const sameRes = findShortestPath({
      nodes: fixtures.nodes,
      edges: fixtures.edges,
      floors: fixtures.floors,
      startId: 'GF_RECEPTION',
      endId: 'GF_RECEPTION',
    });
    expect(sameRes.found).toBe(true);
    expect(sameRes.pathNodeIds).toEqual(['GF_RECEPTION']);
    expect(sameRes.totalWeight).toBe(0);

    // Block main west corridor E_GF_19 (GF_J_CENTER <-> GF_J_WEST); route should bypass via North corridor
    const blockedCorridorEdges = fixtures.edges.map((e) =>
      e.id === 'E_GF_19' ? { ...e, available: false } : e
    );
    const bypassRes = findShortestPath({
      nodes: fixtures.nodes,
      edges: blockedCorridorEdges,
      floors: fixtures.floors,
      startId: 'GF_RECEPTION',
      endId: 'GF_1',
    });
    expect(bypassRes.found).toBe(true);
    expect(bypassRes.pathNodeIds).toContain('GF_J_NCENTER');
    expect(bypassRes.pathNodeIds).not.toContain('GF_J_WEST');
  });
});
