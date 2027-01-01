/**
 * Pure graph-based indoor routing engine using Dijkstra's shortest-path algorithm.
 * No side effects, DOM access, or store dependencies.
 */

export function getLocalizedName(item, lang = 'en') {
  if (!item) return '';
  if (typeof item.name === 'string') return item.name;
  return item.name?.[lang] || item.name?.en || item.id || '';
}

/**
 * Compute shortest path between startId and endId.
 */
export function findShortestPath({
  nodes = [],
  edges = [],
  floors = [],
  startId,
  endId,
  mode = 'lift',
  accessibleOnly = false,
  lang = 'en',
  t = null,
}) {
  if (!startId || !endId) {
    return { found: false, reason: 'missing_endpoints', pathNodeIds: [], pathNodes: [], floorSegments: [], steps: [] };
  }

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const startNode = nodeMap.get(startId);
  const endNode = nodeMap.get(endId);

  if (!startNode || !endNode) {
    return { found: false, reason: 'invalid_node', pathNodeIds: [], pathNodes: [], floorSegments: [], steps: [] };
  }

  if (startId === endId) {
    const floorSegments = [{ floorId: startNode.floorId, nodes: [startNode] }];
    const steps = generateDirections({ pathNodes: [startNode], edges, floors, lang, t });
    return {
      found: true,
      pathNodeIds: [startId],
      pathNodes: [startNode],
      totalWeight: 0,
      floorSegments,
      steps,
      usedFallback: false,
      floorChanges: 0,
    };
  }

  // Build adjacency list
  const adj = new Map();
  for (const n of nodes) {
    adj.set(n.id, []);
  }

  for (const edge of edges) {
    if (edge.available === false) continue;
    if (accessibleOnly && (edge.accessible === false || edge.type === 'staircase')) continue;

    const fromNode = nodeMap.get(edge.from);
    const toNode = nodeMap.get(edge.to);
    if (!fromNode || !toNode) continue;
    if (fromNode.available === false || toNode.available === false) continue;

    let effectiveWeight = Number(edge.weight) || 1;
    let isPenalty = false;

    if (mode === 'lift' && edge.type === 'staircase') {
      effectiveWeight *= 25;
      isPenalty = true;
    } else if (mode === 'staircase' && edge.type === 'lift') {
      effectiveWeight *= 25;
      isPenalty = true;
    }

    adj.get(edge.from)?.push({ to: edge.to, weight: effectiveWeight, rawWeight: Number(edge.weight) || 1, edge, isPenalty });
    adj.get(edge.to)?.push({ to: edge.from, weight: effectiveWeight, rawWeight: Number(edge.weight) || 1, edge, isPenalty });
  }

  // Dijkstra's algorithm
  const dist = new Map();
  const prev = new Map();
  const prevEdge = new Map();
  const visited = new Set();

  for (const n of nodes) {
    dist.set(n.id, Infinity);
  }
  dist.set(startId, 0);

  // Simple priority queue via sorted array (graph is < 200 nodes)
  const queue = [{ id: startId, d: 0 }];

  while (queue.length > 0) {
    queue.sort((a, b) => a.d - b.d);
    const { id: u } = queue.shift();
    if (visited.has(u)) continue;
    visited.add(u);

    if (u === endId) break;

    const neighbors = adj.get(u) || [];
    for (const { to: v, weight, edge, isPenalty } of neighbors) {
      if (visited.has(v)) continue;
      const alt = dist.get(u) + weight;
      if (alt < dist.get(v)) {
        dist.set(v, alt);
        prev.set(v, u);
        prevEdge.set(v, { edge, isPenalty });
        queue.push({ id: v, d: alt });
      }
    }
  }

  if (dist.get(endId) === Infinity) {
    return { found: false, reason: 'no_path', pathNodeIds: [], pathNodes: [], floorSegments: [], steps: [] };
  }

  const pathNodeIds = [];
  let curr = endId;
  let usedFallback = false;
  let totalWeight = 0;

  while (curr) {
    pathNodeIds.unshift(curr);
    const edgeInfo = prevEdge.get(curr);
    if (edgeInfo) {
      totalWeight += Number(edgeInfo.edge.weight) || 1;
      if (edgeInfo.isPenalty) usedFallback = true;
    }
    curr = prev.get(curr);
  }

  const pathNodes = pathNodeIds.map((id) => nodeMap.get(id)).filter(Boolean);
  const floorSegments = buildFloorSegments(pathNodes);
  const steps = generateDirections({ pathNodes, edges, floors, lang, t });
  const floorChanges = Math.max(0, floorSegments.length - 1);

  return {
    found: true,
    pathNodeIds,
    pathNodes,
    totalWeight,
    floorSegments,
    steps,
    usedFallback,
    floorChanges,
  };
}

export function buildFloorSegments(pathNodes) {
  const segments = [];
  for (const node of pathNodes) {
    const last = segments[segments.length - 1];
    if (!last || last.floorId !== node.floorId) {
      segments.push({ floorId: node.floorId, nodes: [node] });
    } else {
      last.nodes.push(node);
    }
  }
  return segments;
}

function defaultTranslate(key, vars = {}) {
  const templates = {
    'directions.startAt': `Start at ${vars.location} on ${vars.floor}.`,
    'directions.walkStraight': `Walk straight along the corridor toward ${vars.target}.`,
    'directions.turnLeft': `Turn left at ${vars.landmark} and continue toward ${vars.target}.`,
    'directions.turnRight': `Turn right at ${vars.landmark} and continue toward ${vars.target}.`,
    'directions.takeLift': `Take the Lift from ${vars.fromFloor} to ${vars.toFloor}.`,
    'directions.takeStairs': `Take the Staircase from ${vars.fromFloor} to ${vars.toFloor}.`,
    'directions.arriveAt': `Arrive at ${vars.destination} on ${vars.floor}.`,
  };
  return templates[key] || key;
}

export function generateDirections({ pathNodes = [], floors = [], lang = 'en', t = null }) {
  if (pathNodes.length === 0) return [];
  const tr = t || defaultTranslate;
  const floorMap = new Map(floors.map((f) => [f.id, getLocalizedName(f, lang)]));
  const getFloorName = (fid) => floorMap.get(fid) || fid;

  const start = pathNodes[0];
  const end = pathNodes[pathNodes.length - 1];
  const steps = [];

  steps.push({
    id: 'step-0',
    type: 'start',
    floorId: start.floorId,
    fromNodeId: start.id,
    toNodeId: start.id,
    instruction: tr('directions.startAt', {
      location: getLocalizedName(start, lang),
      floor: getFloorName(start.floorId),
    }),
  });

  if (pathNodes.length === 1) {
    steps.push({
      id: 'step-1',
      type: 'arrive',
      floorId: end.floorId,
      fromNodeId: end.id,
      toNodeId: end.id,
      instruction: tr('directions.arriveAt', {
        destination: getLocalizedName(end, lang),
        floor: getFloorName(end.floorId),
      }),
    });
    return steps;
  }

  let i = 0;
  while (i < pathNodes.length - 1) {
    const curr = pathNodes[i];
    const next = pathNodes[i + 1];

    // Cross-floor transition
    if (curr.floorId !== next.floorId) {
      const isLift = curr.type === 'lift' || next.type === 'lift';
      steps.push({
        id: `step-${steps.length}`,
        type: isLift ? 'lift' : 'stairs',
        floorId: curr.floorId,
        targetFloorId: next.floorId,
        fromNodeId: curr.id,
        toNodeId: next.id,
        instruction: tr(isLift ? 'directions.takeLift' : 'directions.takeStairs', {
          fromFloor: getFloorName(curr.floorId),
          toFloor: getFloorName(next.floorId),
        }),
      });
      i += 1;
      continue;
    }

    // Same-floor movement: collapse straight segments until a turn, floor change, or end
    let j = i + 1;
    while (j < pathNodes.length - 1) {
      const a = pathNodes[j - 1];
      const b = pathNodes[j];
      const c = pathNodes[j + 1];
      if (b.floorId !== c.floorId) break;

      const v1x = b.x - a.x;
      const v1y = b.y - a.y;
      const v2x = c.x - b.x;
      const v2y = c.y - b.y;
      const cross = v1x * v2y - v1y * v2x;
      const dot = v1x * v2x + v1y * v2y;
      const angleDeg = Math.abs((Math.atan2(cross, dot) * 180) / Math.PI);
      if (angleDeg > 25) break;
      j += 1;
    }

    const segmentStart = pathNodes[i];
    const segmentEnd = pathNodes[j];

    // Check if there was a turn entering segmentStart
    let stepType = 'walk';
    if (i > 0 && pathNodes[i - 1].floorId === segmentStart.floorId) {
      const prevN = pathNodes[i - 1];
      const v1x = segmentStart.x - prevN.x;
      const v1y = segmentStart.y - prevN.y;
      const v2x = pathNodes[i + 1].x - segmentStart.x;
      const v2y = pathNodes[i + 1].y - segmentStart.y;
      const cross = v1x * v2y - v1y * v2x;
      const dot = v1x * v2x + v1y * v2y;
      const angleDeg = (Math.atan2(cross, dot) * 180) / Math.PI;
      if (angleDeg > 25) stepType = 'turn_right';
      else if (angleDeg < -25) stepType = 'turn_left';
    }

    const targetLabel = getLocalizedName(segmentEnd, lang);
    const landmarkLabel = getLocalizedName(segmentStart, lang);

    const key =
      stepType === 'turn_left'
        ? 'directions.turnLeft'
        : stepType === 'turn_right'
        ? 'directions.turnRight'
        : 'directions.walkStraight';

    steps.push({
      id: `step-${steps.length}`,
      type: stepType,
      floorId: segmentStart.floorId,
      fromNodeId: segmentStart.id,
      toNodeId: segmentEnd.id,
      instruction: tr(key, {
        landmark: landmarkLabel,
        target: targetLabel,
      }),
    });

    i = j;
  }

  steps.push({
    id: `step-${steps.length}`,
    type: 'arrive',
    floorId: end.floorId,
    fromNodeId: end.id,
    toNodeId: end.id,
    instruction: tr('directions.arriveAt', {
      destination: getLocalizedName(end, lang),
      floor: getFloorName(end.floorId),
    }),
  });

  return steps;
}

/**
 * Validate graph connectivity from a reference node (default GF_RECEPTION).
 */
export function validateGraphConnectivity(nodes = [], edges = [], rootId = 'GF_RECEPTION') {
  const nodeIds = new Set(nodes.map((n) => n.id));
  if (!nodeIds.has(rootId)) {
    return { valid: false, disconnectedNodeIds: nodes.map((n) => n.id), missingRoot: true };
  }

  const adj = new Map();
  for (const n of nodes) adj.set(n.id, []);
  for (const e of edges) {
    if (e.available === false) continue;
    if (nodeIds.has(e.from) && nodeIds.has(e.to)) {
      adj.get(e.from).push(e.to);
      adj.get(e.to).push(e.from);
    }
  }

  const visited = new Set([rootId]);
  const queue = [rootId];
  while (queue.length > 0) {
    const curr = queue.shift();
    for (const nxt of adj.get(curr) || []) {
      if (!visited.has(nxt)) {
        visited.add(nxt);
        queue.push(nxt);
      }
    }
  }

  const disconnectedNodeIds = nodes.filter((n) => !visited.has(n.id)).map((n) => n.id);
  return {
    valid: disconnectedNodeIds.length === 0,
    disconnectedNodeIds,
    missingRoot: false,
  };
}
