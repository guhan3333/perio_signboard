import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, MapPin } from 'lucide-react';
import { useNavigationStore } from '../store/useNavigationStore';
import { getLocalizedName } from '../navigation/dijkstra';
import { parseQrTarget } from '../utils/qr';

export function NavigateDeepLinkPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const lang = i18n.language || 'en';

  const {
    data,
    destinationNodeId,
    isNavigating,
    setStartNodeId,
    clearActiveTrip,
    recordQrScan,
  } = useNavigationStore();

  const [invalidCode, setInvalidCode] = useState(false);
  const [promptNodeId, setPromptNodeId] = useState(null);

  const validNodeIds = useMemo(() => (data.nodes || []).map((n) => n.id), [data.nodes]);
  const validFloorIds = useMemo(() => (data.floors || []).map((f) => f.id), [data.floors]);
  const nodeMap = useMemo(
    () => new Map((data.nodes || []).map((n) => [n.id, n])),
    [data.nodes]
  );

  useEffect(() => {
    const rawFloor = searchParams.get('floor');
    const rawFrom = searchParams.get('from');
    const payload = rawFloor ? `?floor=${rawFloor}` : rawFrom ? `?from=${rawFrom}` : '';
    const target = parseQrTarget(payload, validNodeIds, validFloorIds);

    if (!target) {
      setInvalidCode(true);
      return;
    }

    recordQrScan();

    if (target.type === 'floor') {
      // Floor-level QR code: visitor must manually select their exact current location on this floor
      setStartNodeId(null);
      navigate(`/home?floor=${encodeURIComponent(target.floorId)}&qr=1`, { replace: true });
      return;
    }

    // Specific node QR code
    setStartNodeId(target.nodeId);
    if (isNavigating && destinationNodeId && destinationNodeId !== target.nodeId) {
      setPromptNodeId(target.nodeId);
    } else {
      const scannedNode = nodeMap.get(target.nodeId);
      const fParam = scannedNode?.floorId ? `?floor=${encodeURIComponent(scannedNode.floorId)}&qr=1` : '';
      navigate(`/home${fParam}`, { replace: true });
    }
  }, [searchParams, validNodeIds, validFloorIds]);

  const startNode = promptNodeId ? nodeMap.get(promptNodeId) : null;
  const destNode = destinationNodeId ? nodeMap.get(destinationNodeId) : null;

  if (invalidCode) {
    return (
      <div className="min-h-screen bg-[#F7FAF8] flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl border border-slate-200 max-w-md w-full p-6 text-center space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-red-100 text-[#DC2626] flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-bold text-[#142D21]">{t('qr.invalidCode')}</h1>
          <button
            type="button"
            onClick={() => navigate('/scan', { replace: true })}
            className="w-full min-h-[44px] py-3 rounded-xl bg-[#08783E] text-white font-bold text-sm cursor-pointer"
          >
            {t('home.scanQr')}
          </button>
        </div>
      </div>
    );
  }

  if (startNode && destNode) {
    return (
      <div className="min-h-screen bg-[#F7FAF8] flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#EAF7EF] text-[#08783E] flex items-center justify-center">
              <MapPin className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#08783E] uppercase">QR Location</div>
              <div className="text-base font-bold text-[#142D21]">
                {getLocalizedName(startNode, lang)}
              </div>
            </div>
          </div>
          <p className="text-sm text-slate-600">
            {t('qr.keepDestinationPrompt', { dest: getLocalizedName(destNode, lang) })}
          </p>
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => navigate('/guidance', { replace: true })}
              className="w-full min-h-[44px] py-3 rounded-xl bg-[#08783E] text-white font-bold text-sm cursor-pointer"
            >
              {t('qr.keepDestination', { dest: getLocalizedName(destNode, lang) })}
            </button>
            <button
              type="button"
              onClick={() => {
                clearActiveTrip(false);
                navigate('/home', { replace: true });
              }}
              className="w-full min-h-[44px] py-3 rounded-xl border border-slate-200 text-[#142D21] font-bold text-sm cursor-pointer"
            >
              {t('qr.startNewTrip')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
