import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Info, Clock, AlertTriangle, XCircle } from 'lucide-react';
import { useNavigationStore } from '../store/useNavigationStore';
import { getLocalizedName } from '../navigation/dijkstra';
import { VisitorHeader, BottomNav } from '../components/VisitorHeader';
import { StatusBadge } from '../components/StatusBadge';
import { DepartmentAlertModal } from '../components/DepartmentAlertModal';

export function DirectoryPage() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language || 'en';
  const navigate = useNavigate();

  const { data, startNodeId, setStartNodeId, setDestinationNodeId } = useNavigationStore();
  const [floorFilter, setFloorFilter] = useState('ALL');
  const [selectedClinics, setSelectedClinics] = useState({});
  const [alertDept, setAlertDept] = useState(null);
  const [pendingNodeId, setPendingNodeId] = useState(null);

  const clinicMap = useMemo(
    () => new Map((data.clinics || []).map((c) => [c.id, c])),
    [data.clinics]
  );

  const departments = useMemo(() => {
    if (floorFilter === 'ALL') return data.departments || [];
    return (data.departments || []).filter((d) => d.floorId === floorFilter);
  }, [data.departments, floorFilter]);

  const handleDirections = (dept) => {
    const chosenClinicId = selectedClinics[dept.id] || dept.clinics[0];
    if (dept.status !== 'available') {
      setAlertDept(dept);
      setPendingNodeId(chosenClinicId);
      return;
    }
    setDestinationNodeId(chosenClinicId);
    if (!startNodeId) setStartNodeId('GF_RECEPTION');
    navigate('/route-preview');
  };

  return (
    <div className="min-h-screen bg-[#F7FAF8] pb-24">
      <VisitorHeader title={t('nav.directory')} showBack backTo="/home" />

      <main className="max-w-5xl mx-auto px-4 pt-4 space-y-4">
        {/* Floor Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {['ALL', 'GF', 'FF', 'SF', 'TF'].map((fid) => (
            <button
              key={fid}
              type="button"
              onClick={() => setFloorFilter(fid)}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                floorFilter === fid
                  ? 'bg-[#08783E] text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-[#142D21] hover:bg-[#EAF7EF]'
              }`}
            >
              {fid === 'ALL' ? t('home.allFloors') : t(`floors.${fid}`)}
            </button>
          ))}
        </div>

        {/* Department Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {departments.map((dept) => {
            const activeClinicId = selectedClinics[dept.id] || dept.clinics[0];
            const isClosed = dept.status === 'closed';
            const isDelayedOrWarn = dept.status !== 'available' && !isClosed;
            const statusNote = dept.statusNote?.[lang] || dept.statusNote?.en;
            return (
              <div
                key={dept.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <div
                      className="w-12 h-12 rounded-xl text-white font-extrabold text-xl flex items-center justify-center shrink-0"
                      style={{ backgroundColor: dept.color }}
                    >
                      {dept.number}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="text-xs font-bold text-[#64748B]">
                          {t(`floors.${dept.floorId}`)}
                        </span>
                        <StatusBadge status={dept.status} waitTimeMinutes={dept.waitTimeMinutes} />
                      </div>
                      <h2 className="text-base font-bold text-[#142D21] mt-1 leading-snug break-words">
                        {getLocalizedName(dept, lang)}
                      </h2>
                    </div>
                  </div>

                  {(isClosed || isDelayedOrWarn) && (
                    <div
                      className={`rounded-xl px-3 py-2 text-xs font-semibold flex items-start gap-2 border ${
                        isClosed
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

                  {/* UG / PG Clinic Selection */}
                  {dept.clinics.length > 1 && (
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] mb-1.5">
                        {t('department.selectClinic')}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {dept.clinics.map((cid) => {
                          const c = clinicMap.get(cid);
                          const active = activeClinicId === cid;
                          return (
                            <button
                              key={cid}
                              type="button"
                              aria-pressed={active}
                              onClick={() =>
                                setSelectedClinics((prev) => ({ ...prev, [dept.id]: cid }))
                              }
                              className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-bold transition cursor-pointer ${
                                active
                                  ? 'border-[#08783E] bg-[#EAF7EF] text-[#064E2B]'
                                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                              }`}
                            >
                              {c?.code} — {c?.clinicType}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
                  <Link
                    to={`/department/${dept.id}`}
                    className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#08783E] px-1"
                  >
                    <Info className="w-4 h-4" />
                    <span>{t('department.viewDetails')}</span>
                  </Link>
                  <button
                    type="button"
                    disabled={isClosed}
                    onClick={() => handleDirections(dept)}
                    className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#08783E] hover:bg-[#064E2B] disabled:bg-slate-200 disabled:text-slate-500 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition cursor-pointer disabled:cursor-not-allowed"
                  >
                    <span>{t('department.getDirections')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      <BottomNav />

      <DepartmentAlertModal
        department={alertDept}
        onClose={() => {
          setAlertDept(null);
          setPendingNodeId(null);
        }}
        onProceed={() => {
          const target = pendingNodeId;
          setAlertDept(null);
          setPendingNodeId(null);
          if (target) {
            setDestinationNodeId(target);
            if (!startNodeId) setStartNodeId('GF_RECEPTION');
            navigate('/route-preview');
          }
        }}
      />
    </div>
  );
}
