import React, { useMemo, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Navigation,
  Accessibility,
  ArrowUpDown,
  Footprints,
  AlertTriangle,
  MapPin,
  Flag,
} from 'lucide-react';
import { useNavigationStore } from '../store/useNavigationStore';
import { findShortestPath, getLocalizedName } from '../navigation/dijkstra';
import { VisitorHeader } from '../components/VisitorHeader';
import { FloorMapViewer } from '../components/FloorMapViewer';

export function RoutePreviewPage() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language || 'en';
  const navigate = useNavigate();

  const {
    data,
    startNodeId,
    destinationNodeId,
    routeMode,
    accessibleOnly,
    setStartNodeId,
    setDestinationNodeId,
    setRouteOptions,
    startGuidanceSession,
  } = useNavigationStore();

  const effectiveStartId = startNodeId || 'GF_RECEPTION';
  const nodeMap = useMemo(
    () => new Map((data.nodes || []).map((n) => [n.id, n])),
    [data.nodes]
  );

  const startNode = nodeMap.get(effectiveStartId);
  const destNode = destinationNodeId ? nodeMap.get(destinationNodeId) : null;

  const [previewFloorId, setPreviewFloorId] = useState(startNode?.floorId || 'GF');

  useEffect(() => {
    if (startNode?.floorId) setPreviewFloorId(startNode.floorId);
  }, [startNode?.floorId]);

  const routeResult = useMemo(() => {
    if (!destinationNodeId) return null;
    return findShortestPath({
      nodes: data.nodes,
      edges: data.edges,
      floors: data.floors,
      startId: effectiveStartId,
      endId: destinationNodeId,
      mode: routeMode,
      accessibleOnly,
      lang,
      t,
    });
  }, [data, effectiveStartId, destinationNodeId, routeMode, accessibleOnly, lang, t]);

  const selectableNodes = useMemo(
    () =>
      (data.nodes || []).filter((n) =>
        ['entrance', 'reception', 'department', 'lift', 'staircase', 'facility', 'restroom'].includes(n.type)
      ),
    [data.nodes]
  );

  const handleStartGuidance = () => {
    if (!routeResult?.found) return;
    if (!startNodeId) setStartNodeId(effectiveStartId);
    startGuidanceSession();
    navigate('/guidance');
  };

  return (
    <div className="min-h-screen bg-[#F7FAF8] pb-10">
      <VisitorHeader title={t('route.previewTitle')} showBack backTo="/home" />

      <main className="max-w-4xl mx-auto px-4 pt-4 space-y-4">
        {/* From / To Selection Card */}
        <section className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] flex items-center gap-1 mb-1">
                <MapPin className="w-3.5 h-3.5 text-[#08783E]" />
                <span>{t('route.from')}</span>
              </label>
              <select
                value={effectiveStartId}
                onChange={(e) => setStartNodeId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-[#142D21] focus:border-[#08783E] focus:outline-none"
              >
                {selectableNodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {getLocalizedName(n, lang)} ({n.floorId})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] flex items-center gap-1 mb-1">
                <Flag className="w-3.5 h-3.5 text-[#DC2626]" />
                <span>{t('route.to')}</span>
              </label>
              <select
                value={destinationNodeId || ''}
                onChange={(e) => setDestinationNodeId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-[#142D21] focus:border-[#08783E] focus:outline-none"
              >
                <option value="" disabled>
                  Select destination...
                </option>
                {selectableNodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {getLocalizedName(n, lang)} ({n.floorId})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Route Mode Selection */}
          <div className="pt-2 border-t border-slate-100">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] mb-2">
              {t('route.routeMode')}
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setRouteOptions({ routeMode: 'lift', accessibleOnly: false })}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${routeMode === 'lift' && !accessibleOnly
                    ? 'border-[#08783E] bg-[#EAF7EF] text-[#064E2B]'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
              >
                <ArrowUpDown className="w-3.5 h-3.5" />
                <span>{t('route.liftRoute')}</span>
              </button>

              <button
                type="button"
                onClick={() => setRouteOptions({ routeMode: 'staircase', accessibleOnly: false })}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${routeMode === 'staircase' && !accessibleOnly
                    ? 'border-[#08783E] bg-[#EAF7EF] text-[#064E2B]'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
              >
                <Footprints className="w-3.5 h-3.5" />
                <span>{t('route.stairRoute')}</span>
              </button>

              <button
                type="button"
                onClick={() => setRouteOptions({ routeMode: 'lift', accessibleOnly: true })}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${accessibleOnly
                    ? 'border-[#08783E] bg-[#EAF7EF] text-[#064E2B]'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
              >
                <Accessibility className="w-3.5 h-3.5" />
                <span className="truncate">{t('route.accessibleRoute')}</span>
              </button>
            </div>
          </div>
        </section>

        {/* Warnings if no route or fallback */}
        {routeResult && !routeResult.found && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-center gap-3 text-sm text-red-900">
            <AlertTriangle className="w-5 h-5 text-[#DC2626] shrink-0" />
            <span>{t('route.noRouteFound')}</span>
          </div>
        )}

        {routeResult?.usedFallback && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 flex items-center gap-3 text-xs sm:text-sm text-amber-900">
            <AlertTriangle className="w-5 h-5 text-[#F59E0B] shrink-0" />
            <span>{t('route.blockedWarning')}</span>
          </div>
        )}

        {/* Interactive Map Preview */}
        <FloorMapViewer
          data={data}
          activeFloorId={previewFloorId}
          onFloorChange={setPreviewFloorId}
          routeResult={routeResult}
          startNodeId={effectiveStartId}
          destinationNodeId={destinationNodeId}
          heightClass="h-[340px] sm:h-[420px]"
        />

        {/* Route Summary + Written Directions Preview */}
        {routeResult?.found && (
          <section className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="text-sm font-bold text-[#142D21]">
                {routeResult.floorChanges === 0
                  ? t('route.sameFloor', { floor: t(`floors.${startNode?.floorId}`) })
                  : t('route.floorTransition', {
                    from: t(`floors.${startNode?.floorId}`),
                    to: t(`floors.${destNode?.floorId}`),
                  })}
              </div>
              <span className="px-2.5 py-1 rounded-full bg-[#EAF7EF] text-[#064E2B] text-xs font-bold">
                {t('route.stepsCount', { count: routeResult.steps.length })}
              </span>
            </div>

            <ol className="space-y-2">
              {routeResult.steps.map((step, idx) => (
                <li
                  key={step.id}
                  onClick={() => setPreviewFloorId(step.floorId)}
                  className="flex items-start gap-3 p-2.5 rounded-xl bg-slate-50 hover:bg-[#EAF7EF]/60 transition cursor-pointer"
                >
                  <span className="w-6 h-6 rounded-full bg-[#08783E] text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <div className="text-xs sm:text-sm text-[#142D21] font-medium flex-1">
                    {step.instruction}
                  </div>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
                    {step.floorId}
                  </span>
                </li>
              ))}
            </ol>

            <button
              type="button"
              onClick={handleStartGuidance}
              className="w-full py-3.5 px-5 rounded-2xl bg-[#08783E] hover:bg-[#064E2B] text-white font-bold text-base shadow-sm flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Navigation className="w-5 h-5" />
              <span>{t('route.startGuidance')}</span>
            </button>
          </section>
        )}
      </main>
    </div>
  );
}
