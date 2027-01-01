import React, { useMemo, useRef, useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Search,
  Mic,
  MicOff,
  QrCode,
  MapPin,
  Bell,
  ArrowRight,
  Building2,
  X,
  Clock,
  AlertTriangle,
  XCircle,
  Navigation,
  ArrowUpDown,
  Footprints,
} from 'lucide-react';
import { useNavigationStore } from '../store/useNavigationStore';
import { findShortestPath, getLocalizedName } from '../navigation/dijkstra';
import { VisitorHeader, BottomNav } from '../components/VisitorHeader';
import { FloorMapViewer } from '../components/FloorMapViewer';
import { StatusBadge } from '../components/StatusBadge';
import { DepartmentAlertModal } from '../components/DepartmentAlertModal';
import { createVoiceRecognizer, isVoiceRecognitionSupported } from '../utils/speech';

export function HomePage() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language || 'en';
  const navigate = useNavigate();

  const {
    data,
    startNodeId,
    destinationNodeId,
    routeMode,
    setStartNodeId,
    setDestinationNodeId,
    setRouteOptions,
    startGuidanceSession,
  } = useNavigationStore();

  const [searchParams] = useSearchParams();
  const qrFloor = searchParams.get('floor');
  const isQrMode = searchParams.get('qr') === '1';

  const [searchQuery, setSearchQuery] = useState('');
  const [singleFloorOnly, setSingleFloorOnly] = useState(Boolean(qrFloor && isQrMode));
  const [selectedFloor, setSelectedFloor] = useState(qrFloor || 'ALL');
  const [mapFloorId, setMapFloorId] = useState(qrFloor || 'GF');
  const [previewDestId, setPreviewDestId] = useState(destinationNodeId || null);
  const [alertDept, setAlertDept] = useState(null);
  const [pendingDestNodeId, setPendingDestNodeId] = useState(null);
  const [pendingNavigateToPreview, setPendingNavigateToPreview] = useState(false);
  const [showStartPicker, setShowStartPicker] = useState(false);

  useEffect(() => {
    if (qrFloor && ['GF', 'FF', 'SF', 'TF'].includes(qrFloor)) {
      setMapFloorId(qrFloor);
      if (isQrMode) {
        setSingleFloorOnly(true);
        setSelectedFloor(qrFloor);
      }
    }
  }, [qrFloor, isQrMode]);

  // Voice search state
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const recognizerRef = useRef(null);

  useEffect(() => {
    return () => {
      try {
        recognizerRef.current?.stop();
      } catch {
        // Ignore cleanup
      }
    };
  }, []);

  const nodeMap = useMemo(
    () => new Map((data.nodes || []).map((n) => [n.id, n])),
    [data.nodes]
  );

  const clinicMap = useMemo(
    () => new Map((data.clinics || []).map((c) => [c.id, c])),
    [data.clinics]
  );

  const startNode = startNodeId ? nodeMap.get(startNodeId) : null;

  const searchableItems = useMemo(() => {
    const items = [];
    // Add all clinics
    for (const clinic of data.clinics || []) {
      const dept = (data.departments || []).find((d) => d.id === clinic.deptId);
      items.push({
        id: clinic.nodeId,
        label: getLocalizedName(clinic, lang),
        enLabel: getLocalizedName(clinic, 'en'),
        dept,
        floorId: clinic.floorId,
        code: clinic.code,
        color: dept?.color || '#08783E',
      });
    }
    // Add key facilities & restrooms
    for (const node of data.nodes || []) {
      if (['facility', 'restroom', 'reception'].includes(node.type)) {
        items.push({
          id: node.id,
          label: getLocalizedName(node, lang),
          enLabel: getLocalizedName(node, 'en'),
          dept: null,
          floorId: node.floorId,
          code: node.type === 'restroom' ? 'WC' : node.floorId,
          color: node.type === 'restroom' ? '#2563EB' : '#08783E',
        });
      }
    }
    return items;
  }, [data, lang]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return searchableItems
      .filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.enLabel.toLowerCase().includes(q) ||
          item.code.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [searchQuery, searchableItems]);

  const filteredDepartments = useMemo(() => {
    if (selectedFloor === 'ALL') return data.departments || [];
    return (data.departments || []).filter((d) => d.floorId === selectedFloor);
  }, [data.departments, selectedFloor]);

  const activeAnnouncements = useMemo(
    () => (data.announcements || []).filter((a) => a.active),
    [data.announcements]
  );

  const effectiveStartId = startNodeId || null;

  const liveRouteResult = useMemo(() => {
    if (!previewDestId || !effectiveStartId) return null;
    return findShortestPath({
      nodes: data.nodes,
      edges: data.edges,
      floors: data.floors,
      startId: effectiveStartId,
      endId: previewDestId,
      mode: routeMode,
      lang,
      t,
    });
  }, [data, effectiveStartId, previewDestId, routeMode, lang, t]);

  const previewDestNode = previewDestId ? nodeMap.get(previewDestId) : null;

  const handleNavigateToNode = (nodeId, dept = null) => {
    if (dept && dept.status !== 'available') {
      setAlertDept(dept);
      setPendingDestNodeId(nodeId);
      setPendingNavigateToPreview(false);
      return;
    }
    setDestinationNodeId(nodeId);
    setPreviewDestId(nodeId);
    setSearchQuery('');
    const targetNode = nodeMap.get(nodeId);
    if (targetNode?.floorId && !qrFloor) {
      setMapFloorId(targetNode.floorId);
    }
    if (!startNodeId) {
      setShowStartPicker(true);
    }
  };

  const handleGetDepartmentDirections = (dept) => {
    const firstClinicId = dept?.clinics?.[0];
    if (!firstClinicId) return;
    const targetNodeId = clinicMap.get(firstClinicId)?.nodeId || firstClinicId;
    if (dept.status !== 'available') {
      setAlertDept(dept);
      setPendingDestNodeId(targetNodeId);
      setPendingNavigateToPreview(true);
      return;
    }
    if (!startNodeId) setStartNodeId('GF_RECEPTION');
    setDestinationNodeId(targetNodeId);
    navigate('/route-preview');
  };

  const handleVoiceSearch = () => {
    setVoiceError('');
    if (!isVoiceRecognitionSupported()) {
      setVoiceError(t('home.voiceNotSupported'));
      return;
    }
    if (isListening) {
      recognizerRef.current?.stop();
      setIsListening(false);
      return;
    }
    const rec = createVoiceRecognizer({
      lang,
      onResult: (transcript) => {
        setIsListening(false);
        const q = transcript.trim().toLowerCase();
        const match = searchableItems.find(
          (item) =>
            item.code.toLowerCase() === q ||
            item.label.toLowerCase().includes(q) ||
            item.enLabel.toLowerCase().includes(q)
        );
        if (match) {
          handleNavigateToNode(match.id, match.dept);
        } else {
          setSearchQuery(transcript);
        }
      },
      onError: (err) => {
        setIsListening(false);
        if (err === 'not-allowed' || err === 'service-not-allowed') {
          setVoiceError(t('home.voicePermissionDenied'));
        } else {
          setVoiceError(t('home.voiceNoMatch'));
        }
      },
      onEnd: () => setIsListening(false),
    });
    if (rec) {
      recognizerRef.current = rec;
      setIsListening(true);
      try {
        rec.start();
      } catch {
        setIsListening(false);
        setVoiceError(t('home.voiceNotSupported'));
      }
    }
  };

  const selectableStartNodes = useMemo(
    () =>
      (data.nodes || []).filter(
        (n) =>
          (!singleFloorOnly || n.floorId === mapFloorId) &&
          ['entrance', 'reception', 'department', 'lift', 'staircase', 'facility', 'landmark'].includes(n.type)
      ),
    [data.nodes, singleFloorOnly, mapFloorId]
  );

  const needsStartSelection = !startNodeId || (singleFloorOnly && startNode?.floorId !== mapFloorId);

  return (
    <div className="min-h-screen bg-[#F7FAF8] pb-24">
      <VisitorHeader title={t('app.collegeName')} />

      <main className="max-w-5xl mx-auto px-4 pt-4 space-y-5">
        {/* Starting Point Card */}
        <section className="bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#EAF7EF] text-[#08783E] flex items-center justify-center shrink-0">
              <MapPin className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                {t('home.startingPoint')}
              </div>
              <div className="text-sm font-bold text-[#142D21] truncate">
                {startNode ? getLocalizedName(startNode, lang) : t('home.notSet')}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowStartPicker((v) => !v)}
              className="min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold bg-[#EAF7EF] text-[#064E2B] hover:bg-[#08783E]/15 transition cursor-pointer"
            >
              {t('home.changeStart')}
            </button>
            <Link
              to="/scan"
              className="min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold bg-[#08783E] text-white hover:bg-[#064E2B] inline-flex items-center gap-1.5 transition"
            >
              <QrCode className="w-4 h-4" />
              <span>{t('home.scanQr')}</span>
            </Link>
          </div>
        </section>

        {/* Manual Start Location Picker Drawer (auto-shown when Floor QR is scanned without a start spot) */}
        {(showStartPicker || (isQrMode && needsStartSelection)) && (
          <section className="bg-white rounded-2xl border-2 border-[#08783E]/40 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-1.5">
              <h2 className="text-sm font-bold text-[#064E2B]">
                {t('route.selectStart')} — {t(`floors.${mapFloorId}`)}
              </h2>
              {!needsStartSelection && (
                <button
                  type="button"
                  onClick={() => setShowStartPicker(false)}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            {previewDestNode && needsStartSelection && (
              <p className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 mb-2.5">
                Selected destination: <strong>{getLocalizedName(previewDestNode, lang)}</strong>. Tap where you are standing now to view your route.
              </p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
              {selectableStartNodes.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    setStartNodeId(n.id);
                    setMapFloorId(n.floorId);
                    setShowStartPicker(false);
                  }}
                  className={`text-left px-3 py-2 rounded-xl border text-xs font-semibold transition cursor-pointer flex items-center justify-between ${startNodeId === n.id
                      ? 'border-[#08783E] bg-[#EAF7EF] text-[#064E2B]'
                      : 'border-slate-200 hover:border-[#08783E]/40 text-[#142D21]'
                    }`}
                >
                  <span className="truncate">{getLocalizedName(n, lang)}</span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 ml-2">
                    {n.floorId}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Search & Voice Search Bar */}
        <section className="relative" aria-label={t('home.searchPlaceholder')}>
          <div className="flex items-center gap-2 bg-white rounded-2xl border-2 border-[#08783E]/35 focus-within:border-[#08783E] px-3.5 py-1.5 shadow-sm transition min-h-[52px]">
            <Search className="w-5 h-5 text-[#08783E] shrink-0" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('home.searchPlaceholder')}
              aria-label={t('home.searchPlaceholder')}
              className="flex-1 bg-transparent text-sm sm:text-base text-[#142D21] placeholder:text-slate-500 focus:outline-none py-2 min-w-0"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="w-11 h-11 flex items-center justify-center text-slate-400 hover:text-slate-700 cursor-pointer shrink-0"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={handleVoiceSearch}
              aria-label={t('home.voiceSearch')}
              className={`w-11 h-11 rounded-xl flex items-center justify-center transition cursor-pointer shrink-0 ${isListening
                  ? 'bg-red-600 text-white'
                  : 'bg-[#EAF7EF] text-[#08783E] hover:bg-[#08783E]/15'
                }`}
            >
              {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>
          </div>

          {isListening && (
            <div className="mt-2 px-3.5 py-2 rounded-xl bg-[#EAF7EF] border border-[#08783E]/20 text-xs font-semibold text-[#064E2B] flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#08783E] animate-ping" />
              <span>{t('home.listening')}</span>
            </div>
          )}

          {voiceError && (
            <div className="mt-2 px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-xs font-medium text-amber-900">
              {voiceError}
            </div>
          )}

          {/* Live Search Suggestions */}
          {searchQuery.trim() && (
            <div className="mt-2 bg-white rounded-2xl border border-slate-200 shadow-lg overflow-hidden divide-y divide-slate-100">
              {searchResults.length === 0 ? (
                <div className="p-4 text-sm text-[#64748B] text-center">{t('home.noResults')}</div>
              ) : (
                searchResults.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigateToNode(item.id, item.dept)}
                    className="w-full px-4 py-3 text-left hover:bg-[#EAF7EF]/60 flex items-center justify-between gap-3 transition cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-8 h-8 rounded-lg text-white text-xs font-extrabold flex items-center justify-center shrink-0"
                        style={{ backgroundColor: item.color }}
                      >
                        {item.code}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#142D21] truncate">{item.label}</div>
                        <div className="text-xs text-[#64748B]">{t(`floors.${item.floorId}`)}</div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#08783E] shrink-0" />
                  </button>
                ))
              )}
            </div>
          )}
        </section>

        {/* Interactive 2D Floor Map (Primary View after QR Scan) */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-[#142D21]">
                {t('home.floorPreview')} — {t(`floors.${mapFloorId}`)}
              </h2>
              {singleFloorOnly && (
                <button
                  type="button"
                  onClick={() => {
                    setSingleFloorOnly(false);
                    setSelectedFloor('ALL');
                  }}
                  className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#EAF7EF] text-[#08783E] hover:bg-[#08783E]/15 cursor-pointer"
                >
                  {t('home.allFloors')}
                </button>
              )}
            </div>
            <Link
              to="/departments"
              className="text-xs font-bold text-[#08783E] hover:underline inline-flex items-center gap-1"
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>{t('home.openFullMap')}</span>
            </Link>
          </div>

          <FloorMapViewer
            data={data}
            activeFloorId={mapFloorId}
            onFloorChange={setMapFloorId}
            lockedFloorId={singleFloorOnly ? mapFloorId : null}
            routeResult={liveRouteResult}
            startNodeId={startNodeId}
            destinationNodeId={previewDestId}
            heightClass="h-[360px] sm:h-[440px]"
            onRoomSelect={(room, dept) => {
              if (room.nodeId) {
                handleNavigateToNode(room.nodeId, dept);
              }
            }}
          />

          {/* Instant Google-Maps-style Route Bar when a destination is tapped on the 2D map */}
          {previewDestNode && liveRouteResult?.found && (
            <div className="bg-[#EAF7EF] border-2 border-[#08783E]/30 rounded-2xl p-3.5 sm:p-4 shadow-sm space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#08783E]">
                    {t('route.to')} ({t(`floors.${previewDestNode.floorId}`)})
                  </div>
                  <div className="text-sm sm:text-base font-extrabold text-[#142D21] leading-snug">
                    {getLocalizedName(previewDestNode, lang)}
                  </div>
                  <div className="text-xs text-[#064E2B] font-semibold mt-0.5">
                    {t('route.stepsCount', { count: liveRouteResult.steps.length })}
                    {liveRouteResult.floorChanges > 0
                      ? ` • ${t('route.floorTransition', {
                        from: t(`floors.${nodeMap.get(effectiveStartId)?.floorId || 'GF'}`),
                        to: t(`floors.${previewDestNode.floorId}`),
                      })}`
                      : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewDestId(null)}
                  className="w-9 h-9 rounded-xl bg-white/80 text-slate-500 hover:text-slate-800 flex items-center justify-center shrink-0 cursor-pointer"
                  aria-label={t('nav.close')}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRouteOptions({ routeMode: 'lift', accessibleOnly: false })}
                  className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${routeMode === 'lift'
                      ? 'border-[#08783E] bg-white text-[#064E2B]'
                      : 'border-slate-200 bg-white/60 text-slate-600'
                    }`}
                >
                  <ArrowUpDown className="w-3.5 h-3.5" />
                  <span>{t('route.liftRoute')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRouteOptions({ routeMode: 'staircase', accessibleOnly: false })}
                  className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${routeMode === 'staircase'
                      ? 'border-[#08783E] bg-white text-[#064E2B]'
                      : 'border-slate-200 bg-white/60 text-slate-600'
                    }`}
                >
                  <Footprints className="w-3.5 h-3.5" />
                  <span>{t('route.stairRoute')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!startNodeId) setStartNodeId(effectiveStartId);
                    setDestinationNodeId(previewDestId);
                    startGuidanceSession();
                    navigate('/guidance');
                  }}
                  className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#08783E] hover:bg-[#064E2B] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                >
                  <Navigation className="w-4 h-4" />
                  <span>{t('route.startGuidance')}</span>
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Quick Access Buttons */}
        <section>
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#64748B] mb-2.5">
            {t('home.quickAccess')}
          </h2>
          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => handleNavigateToNode(`${mapFloorId}_RESTROOM_M`)}
              className="min-h-[44px] bg-white hover:bg-blue-50/70 border border-slate-200 rounded-2xl p-3 text-left transition cursor-pointer"
            >
              <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 font-bold text-xs flex items-center justify-center mb-1.5">
                WC-M
              </div>
              <div className="text-xs sm:text-sm font-bold text-[#142D21] leading-snug">
                {t('home.maleRestroom')}
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleNavigateToNode(`${mapFloorId}_RESTROOM_F`)}
              className="min-h-[44px] bg-white hover:bg-blue-50/70 border border-slate-200 rounded-2xl p-3 text-left transition cursor-pointer"
            >
              <div className="w-8 h-8 rounded-lg bg-pink-100 text-pink-700 font-bold text-xs flex items-center justify-center mb-1.5">
                WC-F
              </div>
              <div className="text-xs sm:text-sm font-bold text-[#142D21] leading-snug">
                {t('home.femaleRestroom')}
              </div>
            </button>

            <Link
              to="/scan"
              className="min-h-[44px] bg-[#EAF7EF] hover:bg-[#08783E]/15 border border-[#08783E]/20 rounded-2xl p-3 text-left transition"
            >
              <div className="w-8 h-8 rounded-lg bg-[#08783E] text-white flex items-center justify-center mb-1.5">
                <QrCode className="w-4 h-4" />
              </div>
              <div className="text-xs sm:text-sm font-bold text-[#064E2B] leading-snug">
                {t('home.scanQr')}
              </div>
            </Link>
          </div>
        </section>

        {/* Announcements */}
        {activeAnnouncements.length > 0 && (
          <section className="space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#64748B] flex items-center gap-1.5">
              <Bell className="w-3.5 h-3.5 text-[#08783E]" />
              <span>{t('home.announcements')}</span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {activeAnnouncements.map((ann) => (
                <div
                  key={ann.id}
                  className={`rounded-2xl p-3.5 border text-xs sm:text-sm ${ann.severity === 'warning'
                      ? 'bg-amber-50/90 border-amber-200 text-amber-950'
                      : 'bg-white border-slate-200 text-[#142D21]'
                    }`}
                >
                  <div className="font-bold">{ann.title?.[lang] || ann.title?.en}</div>
                  <p className="mt-1 text-xs opacity-90">{ann.message?.[lang] || ann.message?.en}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Floor-wise Department Directory Preview */}
        <section className="space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="text-sm font-bold text-[#142D21]">{t('nav.directory')}</h2>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {['ALL', 'GF', 'FF', 'SF', 'TF'].map((fid) => (
                <button
                  key={fid}
                  type="button"
                  onClick={() => setSelectedFloor(fid)}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${selectedFloor === fid
                      ? 'bg-[#08783E] text-white'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-[#EAF7EF]'
                    }`}
                >
                  {fid === 'ALL' ? t('home.allFloors') : t(`floors.${fid}`)}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {filteredDepartments.map((dept) => {
              const isClosed = dept.status === 'closed';
              const isDelayedOrWarn = dept.status !== 'available' && !isClosed;
              const statusNote = dept.statusNote?.[lang] || dept.statusNote?.en;
              return (
                <div
                  key={dept.id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-col justify-between gap-3"
                >
                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <div
                        className="w-12 h-12 rounded-xl text-white font-extrabold text-lg flex items-center justify-center shrink-0 shadow-xs"
                        style={{ backgroundColor: dept.color }}
                      >
                        {dept.number}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-[11px] font-bold text-[#64748B] uppercase">
                            {t(`floors.${dept.floorId}`)}
                          </span>
                          <StatusBadge status={dept.status} waitTimeMinutes={dept.waitTimeMinutes} />
                        </div>
                        <h3 className="text-sm sm:text-base font-bold text-[#142D21] mt-1 leading-snug break-words">
                          {getLocalizedName(dept, lang)}
                        </h3>
                      </div>
                    </div>

                    {/* Clear Inline Delay / Closure Notice */}
                    {(isClosed || isDelayedOrWarn) && (
                      <div
                        className={`rounded-xl px-3 py-2 text-xs font-semibold flex items-start gap-2 border ${isClosed
                            ? 'bg-red-50 border-red-200 text-red-900'
                            : 'bg-amber-50 border-amber-200 text-amber-950'
                          }`}
                      >
                        {isClosed ? (
                          <XCircle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
                        ) : dept.status === 'delayed' ? (
                          <Clock className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
                        )}
                        <div className="leading-snug">
                          {isClosed
                            ? t('department.closedWarning')
                            : dept.waitTimeMinutes
                              ? t('department.waitTime', { minutes: dept.waitTimeMinutes })
                              : t(`status.${dept.status}`)}
                          {statusNote ? <span className="block font-normal opacity-90 mt-0.5">{statusNote}</span> : null}
                        </div>
                      </div>
                    )}

                    {/* Quick Numbered Clinic Pills */}
                    {dept.clinics.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {dept.clinics.map((cid) => {
                          const c = clinicMap.get(cid);
                          if (!c) return null;
                          return (
                            <button
                              key={cid}
                              type="button"
                              disabled={isClosed}
                              onClick={() => handleNavigateToNode(c.nodeId, dept)}
                              className="min-h-[44px] px-3 py-1.5 rounded-xl border border-slate-200 bg-[#F7FAF8] hover:border-[#08783E] hover:bg-[#EAF7EF] text-xs font-bold text-[#142D21] inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <span
                                className="px-1.5 py-0.5 rounded text-white text-[10px] font-extrabold"
                                style={{ backgroundColor: dept.color }}
                              >
                                {c.code}
                              </span>
                              <span>{c.clinicType}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                    <Link
                      to={`/department/${dept.id}`}
                      className="min-h-[44px] inline-flex items-center text-xs font-semibold text-slate-600 hover:text-[#08783E] px-1"
                    >
                      {t('department.viewDetails')}
                    </Link>
                    <button
                      type="button"
                      disabled={isClosed}
                      onClick={() => handleGetDepartmentDirections(dept)}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-[#08783E] hover:bg-[#064E2B] disabled:bg-slate-200 disabled:text-slate-500 text-white text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer disabled:cursor-not-allowed"
                    >
                      <span>{t('department.getDirections')}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <BottomNav />

      <DepartmentAlertModal
        department={alertDept}
        onClose={() => {
          setAlertDept(null);
          setPendingDestNodeId(null);
          setPendingNavigateToPreview(false);
        }}
        onProceed={() => {
          const target = pendingDestNodeId;
          const shouldNavigate = pendingNavigateToPreview;
          setAlertDept(null);
          setPendingDestNodeId(null);
          setPendingNavigateToPreview(false);
          if (target) {
            if (!startNodeId) setStartNodeId('GF_RECEPTION');
            setDestinationNodeId(target);
            if (shouldNavigate) {
              navigate('/route-preview');
            } else {
              setPreviewDestId(target);
            }
          }
        }}
      />
    </div>
  );
}
