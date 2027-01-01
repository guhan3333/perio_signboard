import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, QrCode, AlertTriangle, RotateCcw, MapPin, ArrowRight, ImagePlus } from 'lucide-react';
import { useNavigationStore } from '../store/useNavigationStore';
import { getLocalizedName } from '../navigation/dijkstra';
import { parseQrTarget } from '../utils/qr';
import { VisitorHeader, BottomNav } from '../components/VisitorHeader';

export function QrScannerPage() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language || 'en';
  const navigate = useNavigate();

  const {
    data,
    destinationNodeId,
    isNavigating,
    setStartNodeId,
    clearActiveTrip,
    recordQrScan,
  } = useNavigationStore();

  const [cameraActive, setCameraActive] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [detectedNodeId, setDetectedNodeId] = useState(null);
  const scannerRef = useRef(null);

  const validNodeIds = useMemo(() => (data.nodes || []).map((n) => n.id), [data.nodes]);
  const validFloorIds = useMemo(() => (data.floors || []).map((f) => f.id), [data.floors]);
  const nodeMap = useMemo(
    () => new Map((data.nodes || []).map((n) => [n.id, n])),
    [data.nodes]
  );

  const stopScanner = async () => {
    try {
      if (scannerRef.current && scannerRef.current.isScanning) {
        await scannerRef.current.stop();
      }
      scannerRef.current?.clear();
    } catch {
      // Ignore cleanup errors
    } finally {
      setCameraActive(false);
    }
  };

  useEffect(() => {
    return () => {
      stopScanner();
    };
  }, []);

  const handleDecodedText = (decodedText) => {
    const target = parseQrTarget(decodedText, validNodeIds, validFloorIds);
    if (target?.type === 'floor') {
      recordQrScan();
      stopScanner();
      setStartNodeId(null);
      navigate(`/home?floor=${encodeURIComponent(target.floorId)}&qr=1`);
    } else if (target?.type === 'node') {
      recordQrScan();
      stopScanner();
      handleValidLocation(target.nodeId);
    } else {
      setErrorMsg(t('qr.invalidCode'));
    }
  };

  const handleStartCamera = async () => {
    setErrorMsg('');
    setDetectedNodeId(null);

    if (typeof window !== 'undefined' && window.isSecureContext === false) {
      setErrorMsg(t('qr.httpsNeeded'));
      return;
    }

    setCameraActive(true);

    try {
      const html5QrCode = new Html5Qrcode('rvs-qr-reader');
      scannerRef.current = html5QrCode;
      await html5QrCode.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 230, height: 230 } },
        handleDecodedText,
        () => {
          // Ignore per-frame decode misses
        }
      );
    } catch {
      setCameraActive(false);
      setErrorMsg(t('qr.permissionDenied'));
    }
  };

  const handleFileScan = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    try {
      const html5QrCode = new Html5Qrcode('rvs-qr-reader');
      const decodedText = await html5QrCode.scanFile(file, false);
      html5QrCode.clear();
      handleDecodedText(decodedText);
    } catch {
      setErrorMsg(t('qr.invalidCode'));
    } finally {
      e.target.value = '';
    }
  };

  const handleValidLocation = (locId) => {
    setStartNodeId(locId);
    if (isNavigating && destinationNodeId && destinationNodeId !== locId) {
      setDetectedNodeId(locId);
    } else {
      const locNode = nodeMap.get(locId);
      const fParam = locNode?.floorId ? `?floor=${encodeURIComponent(locNode.floorId)}&qr=1` : '';
      navigate(`/home${fParam}`);
    }
  };

  const qrLocations = useMemo(
    () =>
      (data.nodes || []).filter(
        (n) => n.qrEnabled || ['entrance', 'reception', 'department', 'lift', 'staircase'].includes(n.type)
      ),
    [data.nodes]
  );

  const detectedNode = detectedNodeId ? nodeMap.get(detectedNodeId) : null;
  const activeDestNode = destinationNodeId ? nodeMap.get(destinationNodeId) : null;

  return (
    <div className="min-h-screen bg-[#F7FAF8] pb-24">
      <VisitorHeader title={t('qr.title')} showBack backTo="/home" />

      <main className="max-w-lg mx-auto px-4 pt-5 space-y-5">
        {/* Scanner Card */}
        <section className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#EAF7EF] text-[#08783E] flex items-center justify-center mx-auto">
            <QrCode className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold text-[#142D21]">{t('qr.title')}</h1>
            <p className="text-xs sm:text-sm text-[#64748B] mt-1">{t('qr.subtitle')}</p>
          </div>

          {/* Camera Viewport */}
          <div className="relative rounded-2xl overflow-hidden bg-slate-900 min-h-[240px] flex items-center justify-center border-2 border-[#08783E]/30">
            <div id="rvs-qr-reader" className="w-full" />
            {!cameraActive && !detectedNode && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-white/90 gap-3">
                <Camera className="w-10 h-10 text-emerald-400" />
                <button
                  type="button"
                  onClick={handleStartCamera}
                  className="min-h-[44px] px-5 py-3 rounded-xl bg-[#08783E] hover:bg-[#16A34A] text-white font-bold text-sm shadow-md transition cursor-pointer"
                >
                  {t('qr.requestCamera')}
                </button>
                <label className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-xs inline-flex items-center gap-2 cursor-pointer">
                  <ImagePlus className="w-4 h-4" />
                  <span>{t('qr.takePhoto')}</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleFileScan}
                    className="hidden"
                  />
                </label>
              </div>
            )}
          </div>

          {errorMsg && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs font-medium text-amber-900 flex items-center justify-between gap-2 text-left">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>{errorMsg}</span>
              </div>
              <button
                type="button"
                onClick={handleStartCamera}
                className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-xs font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{t('nav.retry')}</span>
              </button>
            </div>
          )}

          {/* Active Trip Keep vs New Trip Prompt */}
          {detectedNode && activeDestNode && (
            <div className="bg-[#EAF7EF] border border-[#08783E]/30 rounded-2xl p-4 text-left space-y-3">
              <div className="text-sm font-bold text-[#064E2B]">
                {t('qr.detected', { name: getLocalizedName(detectedNode, lang) })}
              </div>
              <p className="text-xs text-[#142D21]">
                {t('qr.keepDestinationPrompt', { dest: getLocalizedName(activeDestNode, lang) })}
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={() => navigate('/guidance')}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-[#08783E] text-white text-xs font-bold cursor-pointer"
                >
                  {t('qr.keepDestination', { dest: getLocalizedName(activeDestNode, lang) })}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearActiveTrip(false);
                    navigate('/home');
                  }}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-white border border-slate-200 text-[#142D21] text-xs font-bold cursor-pointer"
                >
                  {t('qr.startNewTrip')}
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Manual Location Selection Fallback */}
        <section className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#08783E]" />
            <h2 className="text-sm font-bold text-[#142D21]">{t('qr.manualSelectTitle')}</h2>
          </div>
          <div className="grid grid-cols-1 gap-2 max-h-72 overflow-y-auto pr-1">
            {qrLocations.map((loc) => (
              <button
                key={loc.id}
                type="button"
                onClick={() => handleValidLocation(loc.id)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 hover:border-[#08783E] hover:bg-[#EAF7EF]/60 flex items-center justify-between text-left transition cursor-pointer"
              >
                <div>
                  <div className="text-xs sm:text-sm font-bold text-[#142D21]">
                    {getLocalizedName(loc, lang)}
                  </div>
                  <div className="text-[11px] text-[#64748B]">{t(`floors.${loc.floorId}`)}</div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#08783E]" />
              </button>
            ))}
          </div>
        </section>
      </main>

      <BottomNav />
    </div>
  );
}
