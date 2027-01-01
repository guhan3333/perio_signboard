import React, { useMemo, useState } from 'react';
import { Plus, Link2, CheckCircle2, AlertTriangle, Trash2, Route } from 'lucide-react';
import { useNavigationStore } from '../../store/useNavigationStore';
import { findShortestPath, validateGraphConnectivity } from '../../navigation/dijkstra';
import { FloorMapViewer } from '../../components/FloorMapViewer';

export function AdminMapEditor() {
  const { draftData, updateDraft } = useNavigationStore();
  const [floorId, setFloorId] = useState('GF');
  const [mode, setMode] = useState('select'); // 'select' | 'addNode' | 'connect'
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [connectFromId, setConnectFromId] = useState(null);
  const [previewStart, setPreviewStart] = useState('GF_RECEPTION');
  const [previewEnd, setPreviewEnd] = useState('FF_5A');

  const selectedNode = useMemo(
    () => (draftData.nodes || []).find((n) => n.id === selectedNodeId) || null,
    [draftData.nodes, selectedNodeId]
  );

  const connectivity = useMemo(
    () => validateGraphConnectivity(draftData.nodes, draftData.edges, 'GF_RECEPTION'),
    [draftData.nodes, draftData.edges]
  );

  const previewRoute = useMemo(() => {
    if (!previewStart || !previewEnd) return null;
    return findShortestPath({
      nodes: draftData.nodes,
      edges: draftData.edges,
      floors: draftData.floors,
      startId: previewStart,
      endId: previewEnd,
    });
  }, [draftData, previewStart, previewEnd]);

  const handleSvgClick = ({ x, y, floorId: fId }) => {
    if (mode !== 'addNode') return;
    const id = `${fId}_NODE_${Date.now().toString().slice(-4)}`;
    updateDraft((draft) => {
      draft.nodes.push({
        id,
        floorId: fId,
        x,
        y,
        type: 'junction',
        available: true,
        qrEnabled: false,
        name: { en: `Junction ${id}`, ta: `சந்திப்பு ${id}`, hi: `जंक्शन ${id}` },
      });
      return draft;
    });
    setSelectedNodeId(id);
    setMode('select');
  };

  const handleNodeClick = (node) => {
    if (mode === 'connect') {
      if (!connectFromId) {
        setConnectFromId(node.id);
        setSelectedNodeId(node.id);
      } else if (connectFromId !== node.id) {
        const fromNode = draftData.nodes.find((n) => n.id === connectFromId);
        const weight = fromNode
          ? Math.round(Math.hypot(node.x - fromNode.x, node.y - fromNode.y)) || 50
          : 50;
        const edgeType =
          fromNode && fromNode.floorId !== node.floorId
            ? node.type === 'lift'
              ? 'lift'
              : 'staircase'
            : 'corridor';

        updateDraft((draft) => {
          const exists = draft.edges.some(
            (e) =>
              (e.from === connectFromId && e.to === node.id) ||
              (e.from === node.id && e.to === connectFromId)
          );
          if (!exists) {
            draft.edges.push({
              id: `E_${Date.now().toString().slice(-5)}`,
              from: connectFromId,
              to: node.id,
              weight,
              type: edgeType,
              accessible: edgeType !== 'staircase',
              available: true,
            });
          }
          return draft;
        });
        setConnectFromId(null);
        setMode('select');
      }
      return;
    }
    setSelectedNodeId(node.id);
  };

  const updateSelectedNodeCoord = (axis, value) => {
    if (!selectedNode) return;
    const num = Math.max(40, Math.min(960, Number(value) || 0));
    updateDraft((draft) => {
      const target = draft.nodes.find((n) => n.id === selectedNode.id);
      if (target) target[axis] = num;
      return draft;
    });
  };

  const toggleNodeAvailability = (nodeId) => {
    updateDraft((draft) => {
      const target = draft.nodes.find((n) => n.id === nodeId);
      if (target) target.available = target.available === false;
      return draft;
    });
  };

  const toggleEdgeAvailability = (edgeId) => {
    updateDraft((draft) => {
      const target = draft.edges.find((e) => e.id === edgeId);
      if (target) target.available = target.available === false;
      return draft;
    });
  };

  const deleteSelectedNode = () => {
    if (!selectedNode) return;
    updateDraft((draft) => {
      draft.nodes = draft.nodes.filter((n) => n.id !== selectedNode.id);
      draft.edges = draft.edges.filter(
        (e) => e.from !== selectedNode.id && e.to !== selectedNode.id
      );
      return draft;
    });
    setSelectedNodeId(null);
  };

  const connectedEdges = useMemo(
    () =>
      selectedNode
        ? (draftData.edges || []).filter(
            (e) => e.from === selectedNode.id || e.to === selectedNode.id
          )
        : [],
    [draftData.edges, selectedNode]
  );

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => {
              setMode('select');
              setConnectFromId(null);
            }}
            className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
              mode === 'select' ? 'bg-[#08783E] text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            Select / Inspect
          </button>
          <button
            type="button"
            onClick={() => setMode('addNode')}
            className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
              mode === 'addNode' ? 'bg-[#08783E] text-white' : 'bg-[#EAF7EF] text-[#064E2B]'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Click Map to Add Node</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('connect');
              setConnectFromId(selectedNodeId);
            }}
            className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
              mode === 'connect' ? 'bg-[#08783E] text-white' : 'bg-[#EAF7EF] text-[#064E2B]'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>{connectFromId ? `Connecting from ${connectFromId}...` : 'Connect Nodes'}</span>
          </button>
        </div>

        {/* Connectivity Validation */}
        <div
          className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${
            connectivity.valid
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-red-50 text-red-800 border border-red-200'
          }`}
        >
          {connectivity.valid ? (
            <>
              <CheckCircle2 className="w-4 h-4" />
              <span>All {draftData.nodes.length} nodes connected</span>
            </>
          ) : (
            <>
              <AlertTriangle className="w-4 h-4" />
              <span>{connectivity.disconnectedNodeIds.length} disconnected node(s)</span>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Interactive Map */}
        <div className="lg:col-span-2">
          <FloorMapViewer
            data={draftData}
            activeFloorId={floorId}
            onFloorChange={setFloorId}
            routeResult={previewRoute}
            startNodeId={previewStart}
            destinationNodeId={previewEnd}
            adminMode
            showGraphOverlay
            selectedNodeId={selectedNodeId}
            onNodeClick={handleNodeClick}
            onSvgClick={mode === 'addNode' ? handleSvgClick : null}
            heightClass="h-[320px] sm:h-[460px]"
          />
        </div>

        {/* Inspector & Route Preview */}
        <div className="space-y-4">
          {/* Selected Node Inspector */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <h2 className="text-sm font-bold text-[#142D21]">Node & Edge Inspector</h2>
            {selectedNode ? (
              <div className="space-y-3 text-xs">
                <div className="font-bold text-[#08783E] break-all">{selectedNode.id}</div>
                <div className="text-slate-600">{selectedNode.name?.en}</div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">X Coord</label>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => updateSelectedNodeCoord('x', selectedNode.x - 5)}
                        className="min-w-[38px] min-h-[38px] rounded-lg border border-slate-200 bg-slate-50 font-bold cursor-pointer"
                        aria-label="Decrease X"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        value={selectedNode.x}
                        onChange={(e) => updateSelectedNodeCoord('x', e.target.value)}
                        className="w-full min-h-[38px] rounded-lg border border-slate-200 px-2 py-1.5 font-semibold text-center"
                      />
                      <button
                        type="button"
                        onClick={() => updateSelectedNodeCoord('x', selectedNode.x + 5)}
                        className="min-w-[38px] min-h-[38px] rounded-lg border border-slate-200 bg-slate-50 font-bold cursor-pointer"
                        aria-label="Increase X"
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">Y Coord</label>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => updateSelectedNodeCoord('y', selectedNode.y - 5)}
                        className="min-w-[38px] min-h-[38px] rounded-lg border border-slate-200 bg-slate-50 font-bold cursor-pointer"
                        aria-label="Decrease Y"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        value={selectedNode.y}
                        onChange={(e) => updateSelectedNodeCoord('y', e.target.value)}
                        className="w-full min-h-[38px] rounded-lg border border-slate-200 px-2 py-1.5 font-semibold text-center"
                      />
                      <button
                        type="button"
                        onClick={() => updateSelectedNodeCoord('y', selectedNode.y + 5)}
                        className="min-w-[38px] min-h-[38px] rounded-lg border border-slate-200 bg-slate-50 font-bold cursor-pointer"
                        aria-label="Increase Y"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() => toggleNodeAvailability(selectedNode.id)}
                    className={`min-h-[44px] px-3.5 py-2 rounded-xl font-bold cursor-pointer ${
                      selectedNode.available === false
                        ? 'bg-red-100 text-red-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {selectedNode.available === false ? 'Blocked (Enable)' : 'Available (Block)'}
                  </button>
                  <button
                    type="button"
                    onClick={deleteSelectedNode}
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-red-600 hover:bg-red-50 cursor-pointer"
                    title="Delete node"
                    aria-label="Delete node"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Connected Edges */}
                <div className="pt-2 border-t border-slate-100 space-y-1.5">
                  <div className="font-bold text-slate-500">Connected Edges ({connectedEdges.length})</div>
                  <div className="max-h-32 overflow-y-auto space-y-1">
                    {connectedEdges.map((edge) => (
                      <div
                        key={edge.id}
                        className="flex items-center justify-between bg-slate-50 px-2.5 py-1.5 rounded-lg"
                      >
                        <span className="truncate font-medium">
                          {edge.from === selectedNode.id ? edge.to : edge.from} ({edge.type})
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleEdgeAvailability(edge.id)}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                            edge.available === false
                              ? 'bg-red-100 text-red-700'
                              : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {edge.available === false ? 'Blocked' : 'Open'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                Click any node on the map to inspect coordinates, block/unblock corridors, or connect edges.
              </p>
            )}
          </div>

          {/* Route Test Preview */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <h2 className="text-sm font-bold text-[#142D21] flex items-center gap-1.5">
              <Route className="w-4 h-4 text-[#08783E]" />
              <span>Preview Calculated Route</span>
            </h2>
            <div className="space-y-2 text-xs">
              <select
                value={previewStart}
                onChange={(e) => setPreviewStart(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-2.5 py-2 font-semibold"
              >
                {draftData.nodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    From: {n.id} ({n.floorId})
                  </option>
                ))}
              </select>
              <select
                value={previewEnd}
                onChange={(e) => setPreviewEnd(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-2.5 py-2 font-semibold"
              >
                {draftData.nodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    To: {n.id} ({n.floorId})
                  </option>
                ))}
              </select>
              <div className="p-2.5 rounded-xl bg-slate-50 font-medium text-slate-700">
                {previewRoute?.found
                  ? `Path found: ${previewRoute.pathNodeIds.length} nodes, ${previewRoute.steps.length} steps`
                  : 'No path found with current blocked edges/nodes.'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
