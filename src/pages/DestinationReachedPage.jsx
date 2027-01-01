import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { CheckCircle2, Building2, RotateCcw, Home } from 'lucide-react';
import { useNavigationStore } from '../store/useNavigationStore';
import { getLocalizedName } from '../navigation/dijkstra';

export function DestinationReachedPage() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language || 'en';
  const navigate = useNavigate();
  const location = useLocation();

  const { data, setStartNodeId, setDestinationNodeId } = useNavigationStore();
  const destId = location.state?.destinationNodeId;
  const destNode = (data.nodes || []).find((n) => n.id === destId);

  return (
    <div className="min-h-screen bg-[#F7FAF8] flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="bg-white rounded-3xl border border-slate-200 max-w-md w-full p-6 sm:p-8 text-center shadow-sm space-y-5"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.1 }}
          className="w-20 h-20 rounded-full bg-[#EAF7EF] text-[#08783E] flex items-center justify-center mx-auto"
        >
          <CheckCircle2 className="w-12 h-12" />
        </motion.div>

        <div>
          <h1 className="text-2xl font-extrabold text-[#142D21]">{t('guidance.arrivedTitle')}</h1>
          <p className="text-sm text-[#64748B] mt-1">{t('guidance.arrivedSubtitle')}</p>
        </div>

        {destNode && (
          <div className="bg-[#EAF7EF] border border-[#08783E]/20 rounded-2xl p-4">
            <div className="text-xs font-bold uppercase text-[#08783E]">
              {t(`floors.${destNode.floorId}`)}
            </div>
            <div className="text-base font-bold text-[#142D21] mt-1">
              {getLocalizedName(destNode, lang)}
            </div>
          </div>
        )}

        <div className="space-y-2.5 pt-2">
          <button
            type="button"
            onClick={() => {
              if (destNode) setStartNodeId(destNode.id);
              navigate('/departments');
            }}
            className="w-full py-3.5 px-4 rounded-2xl bg-[#08783E] hover:bg-[#064E2B] text-white font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Building2 className="w-4 h-4" />
            <span>{t('guidance.navigateAnother')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (destNode) setStartNodeId(destNode.id);
              setDestinationNodeId('GF_RECEPTION');
              navigate('/route-preview');
            }}
            className="w-full py-3.5 px-4 rounded-2xl bg-[#EAF7EF] hover:bg-[#08783E]/15 text-[#064E2B] font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{t('guidance.returnToReception')}</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/home')}
            className="w-full py-3 px-4 rounded-2xl border border-slate-200 text-slate-700 font-bold text-sm flex items-center justify-center gap-2 hover:bg-slate-50 transition cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>{t('guidance.backToHome')}</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
