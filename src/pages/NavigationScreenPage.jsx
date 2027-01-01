import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowUp,
  CornerUpLeft,
  CornerUpRight,
  ArrowUpDown,
  Flag,
  MapPin,
  X,
  ChevronLeft,
  ChevronRight,
  Volume2,
  VolumeX,
  RotateCcw,
  HelpCircle,
  QrCode,
  CheckCircle2,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';
import { useNavigationStore } from '../store/useNavigationStore';
import { findShortestPath, getLocalizedName } from '../navigation/dijkstra';
import { FloorMapViewer } from '../components/FloorMapViewer';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { buildStepAudioClips, getAvailableVoicesForLang, speakInstruction, stopSpeaking } from '../utils/speech';

function StepIcon({ type }) {
  switch (type) {
    case 'turn_left':
      return <CornerUpLeft className="w-6 h-6" />;
    case 'turn_right':
      return <CornerUpRight className="w-6 h-6" />;
    case 'lift':
    case 'stairs':
      return <ArrowUpDown className="w-6 h-6" />;
    case 'arrive':
      return <Flag className="w-6 h-6" />;
    case 'start':
      return <MapPin className="w-6 h-6" />;
    default:
      return <ArrowUp className="w-6 h-6" />;
  }
}

export function NavigationScreenPage() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language || 'en';
  const navigate = useNavigate();

  const {
    data,
    startNodeId,
    destinationNodeId,
    routeMode,
    accessibleOnly,
    currentStepIndex,
    setCurrentStepIndex,
    setStartNodeId,
    clearActiveTrip,
  } = useNavigationStore();

  const effectiveStartId = startNodeId || 'GF_RECEPTION';
  const nodeMap = useMemo(
    () => new Map((data.nodes || []).map((n) => [n.id, n])),
    [data.nodes]
  );
  const destNode = destinationNodeId ? nodeMap.get(destinationNodeId) : null;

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

  const steps = routeResult?.steps || [];
  const safeIndex = Math.min(currentStepIndex, Math.max(0, steps.length - 1));
  const activeStep = steps[safeIndex] || null;

  const [mapFloorId, setMapFloorId] = useState(activeStep?.floorId || 'GF');
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [speechRate, setSpeechRate] = useState(data.siteSettings?.audioRate || 1.0);
  const [voices, setVoices] = useState(() => getAvailableVoicesForLang(lang));
  const [selectedVoiceURI, setSelectedVoiceURI] = useState('');
  const [audioFallbackNotice, setAudioFallbackNotice] = useState(false);
  const [showLostModal, setShowLostModal] = useState(false);
  const [showManualRelocate, setShowManualRelocate] = useState(false);

  // Sync available natural voices when browser loads voices asynchronously or language changes
  useEffect(() => {
    const refreshVoices = () => {
      const list = getAvailableVoicesForLang(lang);
      setVoices(list);
      setSelectedVoiceURI((prev) =>
        list.some((v) => v.voiceURI === prev) ? prev : list[0]?.voiceURI || ''
      );
    };
    refreshVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices);
      return () => {
        window.speechSynthesis.removeEventListener?.('voiceschanged', refreshVoices);
      };
    }
  }, [lang]);

  // Sync map floor automatically when user steps to a new floor
  useEffect(() => {
    if (activeStep?.floorId) {
      setMapFloorId(activeStep.floorId);
    }
  }, [activeStep?.floorId]);

  // Speak current step when step, language, voice, or mute changes
  useEffect(() => {
    if (!activeStep || isMuted) {
      stopSpeaking();
      return;
    }
    const res = speakInstruction({
      text: activeStep.instruction,
      lang,
      rate: speechRate,
      voiceURI: selectedVoiceURI,
      audioClips: buildStepAudioClips(activeStep, lang),
    });
    setAudioFallbackNotice(Boolean(res?.fallback && !res?.supported));
  }, [activeStep?.instruction, activeStep?.type, activeStep?.toNodeId, lang, isMuted, speechRate, selectedVoiceURI]);

  // Always stop audio when leaving navigation screen
  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  if (!destinationNodeId || !routeResult?.found) {
    return (
      <div className="min-h-screen bg-[#F7FAF8] flex flex-col items-center justify-center p-6 text-center">
        <p className="text-base font-bold text-[#142D21] mb-4">{t('route.noRouteFound')}</p>
        <button
          type="button"
          onClick={() => navigate('/home')}
          className="px-5 py-3 rounded-xl bg-[#08783E] text-white font-bold text-sm cursor-pointer"
        >
          {t('guidance.backToHome')}
        </button>
      </div>
    );
  }

  const isFirstStep = safeIndex === 0;
  const isLastStep = safeIndex === steps.length - 1;

  const handleNext = () => {
    if (isLastStep) {
      stopSpeaking();
      clearActiveTrip(true);
      navigate('/arrived', { state: { destinationNodeId } });
      return;
    }
    setCurrentStepIndex(safeIndex + 1);
  };

  const handlePrev = () => {
    if (!isFirstStep) {
      setCurrentStepIndex(safeIndex - 1);
    }
  };

  const handleExit = () => {
    stopSpeaking();
    clearActiveTrip(false);
    navigate('/home');
  };

  const handleReplayAudio = () => {
    if (!activeStep) return;
    setIsMuted(false);
    speakInstruction({
      text: activeStep.instruction,
      lang,
      rate: speechRate,
      voiceURI: selectedVoiceURI,
      audioClips: buildStepAudioClips(activeStep, lang),
    });
  };

  const selectableNodes = (data.nodes || []).filter((n) =>
    ['entrance', 'reception', 'department', 'lift', 'staircase', 'facility', 'junction'].includes(n.type)
  );

  return (
    <div className="h-screen flex flex-col bg-[#F7FAF8] overflow-hidden">
      {/* Top Green Direction Instruction Panel */}
      <header className="bg-[#08783E] text-white px-4 py-3 shadow-md z-30 shrink-0">
        <div className="max-w-4xl mx-auto flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0 mt-0.5">
              <StepIcon type={activeStep?.type} />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-100 truncate">
                {t('route.to')}: {getLocalizedName(destNode, lang)}
              </div>
              <div className="text-sm sm:text-base font-bold leading-snug mt-0.5">
                {activeStep?.instruction}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleExit}
            className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold flex items-center gap-1 shrink-0 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>{t('guidance.endNav')}</span>
          </button>
        </div>

        {/* Cross-floor prompt if step leads to another floor */}
        {activeStep?.targetFloorId && mapFloorId !== activeStep.targetFloorId && (
          <div className="max-w-4xl mx-auto mt-2 bg-[#064E2B] rounded-xl px-3 py-1.5 flex items-center justify-between text-xs">
            <span>
              {t('guidance.floorSwitchPrompt', { floor: t(`floors.${activeStep.targetFloorId}`) })}
            </span>
            <button
              type="button"
              onClick={() => setMapFloorId(activeStep.targetFloorId)}
              className="px-2.5 py-1 rounded-lg bg-white text-[#064E2B] font-bold cursor-pointer"
            >
              {t('guidance.switchToFloor', { floor: activeStep.targetFloorId })}
            </button>
          </div>
        )}
      </header>

      {/* Middle Interactive 2D Floor Map — always stays visible even when steps expand */}
      <div className="flex-1 min-h-[240px] sm:min-h-[320px] relative p-2 sm:p-3 overflow-hidden">
        <FloorMapViewer
          data={data}
          activeFloorId={mapFloorId}
          onFloorChange={setMapFloorId}
          routeResult={routeResult}
          startNodeId={effectiveStartId}
          destinationNodeId={destinationNodeId}
          activeStep={activeStep}
          heightClass="h-full"
          bottomInsetPx={sheetExpanded ? 36 : 16}
          compact
        />
      </div>

      {/* Bottom Expandable Navigation Sheet */}
      <section className="bg-white border-t border-slate-200 rounded-t-3xl shadow-[0_-4px_20px_rgba(0,0,0,0.06)] z-30 shrink-0 px-4 pt-2.5 pb-safe">
        <div className="max-w-4xl mx-auto space-y-2.5">
          {/* Handle + Step Progress */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs font-bold text-[#08783E] bg-[#EAF7EF] px-2.5 py-1.5 rounded-full">
              {t('guidance.stepOf', { current: safeIndex + 1, total: steps.length })}
            </span>

            <button
              type="button"
              aria-expanded={sheetExpanded}
              onClick={() => setSheetExpanded((v) => !v)}
              className="min-h-[44px] px-2.5 text-xs font-semibold text-slate-600 hover:text-[#142D21] inline-flex items-center gap-1 cursor-pointer"
            >
              <span>{sheetExpanded ? 'Less' : 'All Steps & Audio'}</span>
              {sheetExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setShowLostModal(true)}
              className="min-h-[44px] text-xs font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-3 py-1.5 rounded-full inline-flex items-center gap-1 cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>{t('guidance.lostWay')}</span>
            </button>
          </div>

          {/* Audio Controls Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 rounded-xl px-3 py-2 border border-slate-200/80">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsMuted((m) => !m)}
                className="p-1.5 rounded-lg bg-white border border-slate-200 text-[#142D21] hover:bg-[#EAF7EF] cursor-pointer"
                title={isMuted ? t('guidance.audioUnmute') : t('guidance.audioMute')}
              >
                {isMuted ? <VolumeX className="w-4 h-4 text-red-600" /> : <Volume2 className="w-4 h-4 text-[#08783E]" />}
              </button>
              <button
                type="button"
                onClick={handleReplayAudio}
                className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-[#142D21] hover:bg-[#EAF7EF] inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t('guidance.audioReplay')}</span>
              </button>
              <LanguageSwitcher variant="compact" />
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {voices.length > 0 && (
                <select
                  aria-label="Voice"
                  value={selectedVoiceURI}
                  onChange={(e) => setSelectedVoiceURI(e.target.value)}
                  className="max-w-[140px] rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-[#142D21] truncate"
                >
                  {voices.map((v) => (
                    <option key={v.voiceURI} value={v.voiceURI}>
                      {v.name}
                    </option>
                  ))}
                </select>
              )}
              <span className="text-[11px] font-semibold text-slate-500">{t('guidance.audioSpeed')}:</span>
              {[0.85, 1.0, 1.25].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setSpeechRate(r)}
                  className={`px-2 py-0.5 rounded-md text-[11px] font-bold cursor-pointer ${
                    speechRate === r
                      ? 'bg-[#08783E] text-white'
                      : 'bg-white border border-slate-200 text-slate-600'
                  }`}
                >
                  {r}x
                </button>
              ))}
            </div>
          </div>

          {audioFallbackNotice && (
            <div className="text-[11px] text-amber-700 bg-amber-50 px-3 py-1.5 rounded-lg">
              {t('guidance.audioFallbackNotice')}
            </div>
          )}

          {/* Expanded All Steps List */}
          {sheetExpanded && (
            <ol className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
              {steps.map((s, idx) => (
                <li
                  key={s.id}
                  onClick={() => setCurrentStepIndex(idx)}
                  className={`px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-2 cursor-pointer ${
                    idx === safeIndex
                      ? 'bg-[#EAF7EF] text-[#064E2B] font-bold border border-[#08783E]/30'
                      : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-[#08783E] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <span className="flex-1">{s.instruction}</span>
                </li>
              ))}
            </ol>
          )}

          {/* Prev / Next Controls */}
          <div className="grid grid-cols-2 gap-3 pb-1">
            <button
              type="button"
              onClick={handlePrev}
              disabled={isFirstStep}
              className="min-h-[48px] py-3 px-4 rounded-xl border border-slate-200 bg-white text-[#142D21] font-bold text-sm flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>{t('guidance.previous')}</span>
            </button>

            <button
              type="button"
              onClick={handleNext}
              className="min-h-[48px] py-3 px-4 rounded-xl bg-[#08783E] hover:bg-[#064E2B] text-white font-bold text-sm flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
            >
              {isLastStep ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{t('guidance.finish')}</span>
                </>
              ) : (
                <>
                  <span>{t('guidance.next')}</span>
                  <ChevronRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* "I Lost My Way" Manual Rerouting Modal */}
      {showLostModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#142D21]">{t('guidance.lostModalTitle')}</h2>
              <button
                type="button"
                onClick={() => {
                  setShowLostModal(false);
                  setShowManualRelocate(false);
                }}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs sm:text-sm text-slate-600">{t('guidance.lostModalDesc')}</p>

            {!showManualRelocate ? (
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    stopSpeaking();
                    navigate('/scan');
                  }}
                  className="w-full py-3 px-4 rounded-xl bg-[#08783E] text-white font-bold text-sm flex items-center gap-2.5 cursor-pointer"
                >
                  <QrCode className="w-4 h-4" />
                  <span>{t('guidance.scanNearbyQr')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowManualRelocate(true)}
                  className="w-full py-3 px-4 rounded-xl bg-[#EAF7EF] text-[#064E2B] font-bold text-sm flex items-center gap-2.5 cursor-pointer"
                >
                  <MapPin className="w-4 h-4" />
                  <span>{t('guidance.selectCurrentLocation')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setStartNodeId('GF_RECEPTION');
                    setCurrentStepIndex(0);
                    setShowLostModal(false);
                  }}
                  className="w-full py-3 px-4 rounded-xl border border-slate-200 text-[#142D21] font-bold text-sm flex items-center gap-2.5 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{t('guidance.returnToReception')}</span>
                </button>
              </div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {selectableNodes.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      setStartNodeId(n.id);
                      setCurrentStepIndex(0);
                      setShowManualRelocate(false);
                      setShowLostModal(false);
                    }}
                    className="w-full text-left px-3 py-2.5 rounded-xl border border-slate-200 hover:border-[#08783E] hover:bg-[#EAF7EF]/60 text-xs font-semibold flex items-center justify-between cursor-pointer"
                  >
                    <span>{getLocalizedName(n, lang)}</span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100">
                      {n.floorId}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
