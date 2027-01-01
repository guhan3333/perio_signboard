import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Clock, AlertTriangle, Building2 } from 'lucide-react';
import { useNavigationStore } from '../store/useNavigationStore';
import { getLocalizedName } from '../navigation/dijkstra';
import { VisitorHeader, BottomNav } from '../components/VisitorHeader';
import { StatusBadge } from '../components/StatusBadge';
import { DepartmentAlertModal } from '../components/DepartmentAlertModal';

export function DepartmentDetailsPage() {
  const { deptId } = useParams();
  const { t, i18n } = useTranslation();
  const lang = i18n.language || 'en';
  const navigate = useNavigate();

  const { data, startNodeId, setStartNodeId, setDestinationNodeId } = useNavigationStore();
  const dept = (data.departments || []).find((d) => d.id === deptId);
  const clinics = useMemo(
    () => (data.clinics || []).filter((c) => c.deptId === deptId),
    [data.clinics, deptId]
  );

  const [selectedClinicId, setSelectedClinicId] = useState(clinics[0]?.id || '');
  const [showAlert, setShowAlert] = useState(false);

  if (!dept) {
    return (
      <div className="min-h-screen bg-[#F7FAF8] pb-24">
        <VisitorHeader title={t('nav.directory')} showBack backTo="/departments" />
        <div className="max-w-lg mx-auto p-6 text-center">
          <p className="text-slate-600">Department not found.</p>
        </div>
        <BottomNav />
      </div>
    );
  }

  const activeClinic = clinics.find((c) => c.id === selectedClinicId) || clinics[0];
  const note = dept.statusNote?.[lang] || dept.statusNote?.en;

  const handleGetDirections = () => {
    if (dept.status !== 'available') {
      setShowAlert(true);
      return;
    }
    setDestinationNodeId(activeClinic.nodeId);
    if (!startNodeId) setStartNodeId('GF_RECEPTION');
    navigate('/route-preview');
  };

  return (
    <div className="min-h-screen bg-[#F7FAF8] pb-24">
      <VisitorHeader title={getLocalizedName(dept, lang)} showBack backTo="/departments" />

      <main className="max-w-2xl mx-auto px-4 pt-5 space-y-4">
        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs">
          {/* Department Color Header */}
          <div className="h-3 w-full" style={{ backgroundColor: dept.color }} />

          <div className="p-5 sm:p-6 space-y-5">
            <div className="flex items-start gap-4">
              <div
                className="w-14 h-14 rounded-2xl text-white font-extrabold text-2xl flex items-center justify-center shrink-0 shadow-sm"
                style={{ backgroundColor: dept.color }}
              >
                {dept.number}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#64748B]">
                    <Building2 className="w-3.5 h-3.5" />
                    {t(`floors.${dept.floorId}`)}
                  </span>
                  <StatusBadge status={dept.status} waitTimeMinutes={dept.waitTimeMinutes} size="md" />
                </div>
                <h1 className="text-xl font-extrabold text-[#142D21] mt-1.5">
                  {getLocalizedName(dept, lang)}
                </h1>
              </div>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              {dept.description?.[lang] || dept.description?.en}
            </p>

            {/* Wait time or maintenance notification */}
            {(dept.waitTimeMinutes || note || dept.status !== 'available') && (
              <div
                className={`rounded-2xl p-4 border flex items-start gap-3 ${dept.status === 'closed'
                  ? 'bg-red-50 border-red-200 text-red-900'
                  : 'bg-amber-50 border-amber-200 text-amber-950'
                  }`}
              >
                {dept.waitTimeMinutes ? (
                  <Clock className="w-5 h-5 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                )}
                <div className="text-sm space-y-1">
                  {dept.waitTimeMinutes && (
                    <div className="font-bold">
                      {t('department.waitTime', { minutes: dept.waitTimeMinutes })}
                    </div>
                  )}
                  {note && <div className="text-xs opacity-90">{note}</div>}
                </div>
              </div>
            )}

            {/* Clinic Selector */}
            {clinics.length > 0 && (
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#64748B] mb-2">
                  {t('department.selectClinic')}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {clinics.map((c) => {
                    const active = (activeClinic?.id || '') === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSelectedClinicId(c.id)}
                        className={`p-3 rounded-xl border text-left transition cursor-pointer ${active
                          ? 'border-[#08783E] bg-[#EAF7EF] text-[#064E2B]'
                          : 'border-slate-200 bg-slate-50 text-[#142D21] hover:bg-slate-100'
                          }`}
                      >
                        <div className="text-xs font-bold uppercase opacity-75">{c.clinicType}</div>
                        <div className="text-sm font-bold mt-0.5">{getLocalizedName(c, lang)}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={handleGetDirections}
              disabled={dept.status === 'closed'}
              className={`w-full py-3.5 px-5 rounded-2xl font-bold text-base flex items-center justify-center gap-2 transition cursor-pointer ${dept.status === 'closed'
                ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                : 'bg-[#08783E] hover:bg-[#064E2B] text-white shadow-sm'
                }`}
            >
              <span>{t('department.getDirections')}</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </main>

      <BottomNav />

      <DepartmentAlertModal
        department={showAlert ? dept : null}
        onClose={() => setShowAlert(false)}
        onProceed={() => {
          setShowAlert(false);
          setDestinationNodeId(activeClinic.nodeId);
          if (!startNodeId) setStartNodeId('GF_RECEPTION');
          navigate('/route-preview');
        }}
      />
    </div>
  );
}
