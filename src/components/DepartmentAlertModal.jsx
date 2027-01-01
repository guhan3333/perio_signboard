import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, XCircle, ArrowRight } from 'lucide-react';
import { getLocalizedName } from '../navigation/dijkstra';

export function DepartmentAlertModal({ department, onClose, onProceed }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language || 'en';

  useEffect(() => {
    if (!department) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [department, onClose]);

  if (!department) return null;

  const isClosed = department.status === 'closed';
  const deptName = getLocalizedName(department, lang);
  const statusLabel = t(`status.${department.status}`);
  const customNote = department.statusNote?.[lang] || department.statusNote?.en || '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px] p-4 pb-safe"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dept-alert-title"
    >
      <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-xl border border-slate-200">
        <div className="flex items-start gap-3">
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
              isClosed ? 'bg-red-100 text-[#DC2626]' : 'bg-amber-100 text-[#F59E0B]'
            }`}
          >
            {isClosed ? <XCircle className="w-6 h-6" /> : <AlertTriangle className="w-6 h-6" />}
          </div>
          <div className="flex-1 min-w-0">
            <h3 id="dept-alert-title" className="text-base font-bold text-[#142D21] leading-snug">
              {deptName}
            </h3>
            <p className="text-sm font-medium mt-1 text-slate-700 leading-relaxed">
              {isClosed
                ? t('department.closedWarning')
                : department.waitTimeMinutes
                ? t('department.delayedWarning', {
                    name: deptName,
                    status: statusLabel,
                    minutes: department.waitTimeMinutes,
                  })
                : t('department.delayedWarningNoTime', {
                    name: deptName,
                    status: statusLabel,
                  })}
            </p>
            {customNote && (
              <p className="text-xs text-slate-600 mt-2 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                {customNote}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 mt-5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition cursor-pointer"
          >
            {t('nav.close')}
          </button>
          {!isClosed && onProceed && (
            <button
              type="button"
              onClick={onProceed}
              className="min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#08783E] hover:bg-[#064E2B] inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <span>{t('department.proceedAnyway')}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
