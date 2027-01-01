import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  Download,
  Upload,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { useNavigationStore } from '../../store/useNavigationStore';
import { StatusBadge } from '../../components/StatusBadge';

export function AdminCoreModules({ activeTab }) {
  const {
    draftData,
    updateDraft,
    demoStats,
    importJsonData,
    resetAllDemoData,
  } = useNavigationStore();

  const [newDeptName, setNewDeptName] = useState('');
  const [newDeptFloor, setNewDeptFloor] = useState('GF');
  const [newDeptColor, setNewDeptColor] = useState('#08783E');

  const [newAnnTitle, setNewAnnTitle] = useState('');
  const [newAnnMsg, setNewAnnMsg] = useState('');
  const [newAnnSeverity, setNewAnnSeverity] = useState('info');

  const [importStatus, setImportStatus] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);

  if (activeTab === 'dashboard') {
    const depts = draftData.departments || [];
    const avail = depts.filter((d) => d.status === 'available').length;
    const delayed = depts.filter((d) => d.status === 'delayed').length;
    const closed = depts.filter((d) => ['closed', 'maintenance', 'inspection'].includes(d.status)).length;
    const qrCount = (draftData.nodes || []).filter((n) => n.qrEnabled).length;

    const cards = [
      { label: 'Total Departments', value: depts.length },
      { label: 'Total Clinics', value: (draftData.clinics || []).length },
      { label: 'Total Floors', value: (draftData.floors || []).length },
      { label: 'QR Locations', value: qrCount },
      { label: 'Available Depts', value: avail, tone: 'text-emerald-700' },
      { label: 'Delayed Depts', value: delayed, tone: 'text-amber-600' },
      { label: 'Closed / Maintenance', value: closed, tone: 'text-red-600' },
      { label: 'Graph Nodes / Edges', value: `${draftData.nodes.length} / ${draftData.edges.length}` },
    ];

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          {cards.map((c) => (
            <div key={c.label} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
              <div className="text-xs font-semibold text-[#64748B]">{c.label}</div>
              <div className={`text-2xl font-extrabold mt-1 ${c.tone || 'text-[#142D21]'}`}>
                {c.value}
              </div>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#142D21]">Local Demo Usage Counts</h2>
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
              Scope: This Browser Only
            </span>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 rounded-xl bg-[#F7FAF8] border border-slate-100">
              <div className="text-xl font-extrabold text-[#08783E]">{demoStats.routesCalculated}</div>
              <div className="text-xs text-slate-600 mt-0.5">Routes Started</div>
            </div>
            <div className="p-3 rounded-xl bg-[#F7FAF8] border border-slate-100">
              <div className="text-xl font-extrabold text-[#08783E]">{demoStats.qrScans}</div>
              <div className="text-xs text-slate-600 mt-0.5">QR Scans</div>
            </div>
            <div className="p-3 rounded-xl bg-[#F7FAF8] border border-slate-100">
              <div className="text-xl font-extrabold text-[#08783E]">{demoStats.tripsCompleted}</div>
              <div className="text-xs text-slate-600 mt-0.5">Arrivals Confirmed</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === 'departments') {
    const handleAddDept = (e) => {
      e.preventDefault();
      if (!newDeptName.trim()) return;
      const num = String(draftData.departments.length + 1);
      const id = `DEPT_${Date.now().toString().slice(-4)}`;
      updateDraft((draft) => {
        draft.departments.push({
          id,
          number: num,
          color: newDeptColor,
          colorName: 'Custom',
          floorId: newDeptFloor,
          name: { en: newDeptName.trim(), ta: newDeptName.trim(), hi: newDeptName.trim() },
          description: { en: 'Custom department added in local demo.', ta: '', hi: '' },
          status: 'available',
          waitTimeMinutes: null,
          statusNote: { en: '', ta: '', hi: '' },
          clinics: [],
        });
        return draft;
      });
      setNewDeptName('');
    };

    const handleDeleteDept = (deptId) => {
      updateDraft((draft) => {
        draft.departments = draft.departments.filter((d) => d.id !== deptId);
        return draft;
      });
    };

    return (
      <div className="space-y-5">
        <form
          onSubmit={handleAddDept}
          className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-end gap-3"
        >
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-bold text-slate-600 mb-1">New Department Name</label>
            <input
              type="text"
              value={newDeptName}
              onChange={(e) => setNewDeptName(e.target.value)}
              placeholder="e.g. Oral Pathology"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Floor</label>
            <select
              value={newDeptFloor}
              onChange={(e) => setNewDeptFloor(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold"
            >
              {draftData.floors.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name.en}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Colour</label>
            <input
              type="color"
              value={newDeptColor}
              onChange={(e) => setNewDeptColor(e.target.value)}
              className="h-9 w-14 rounded-lg border border-slate-200 cursor-pointer"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#08783E] text-white text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add</span>
          </button>
        </form>

        <div className="space-y-3">
          {draftData.departments.map((dept) => (
            <div
              key={dept.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="w-10 h-10 rounded-xl text-white font-extrabold flex items-center justify-center shrink-0"
                  style={{ backgroundColor: dept.color }}
                >
                  {dept.number}
                </span>
                <div className="min-w-0">
                  <input
                    type="text"
                    value={dept.name.en}
                    onChange={(e) =>
                      updateDraft((draft) => {
                        const target = draft.departments.find((d) => d.id === dept.id);
                        if (target) target.name.en = e.target.value;
                        return draft;
                      })
                    }
                    className="font-bold text-sm text-[#142D21] border-b border-transparent focus:border-[#08783E] focus:outline-none bg-transparent"
                  />
                  <div className="text-xs text-[#64748B]">
                    Floor: {dept.floorId} • Clinics: {dept.clinics.join(', ') || 'None'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <StatusBadge status={dept.status} waitTimeMinutes={dept.waitTimeMinutes} />
                <button
                  type="button"
                  onClick={() => handleDeleteDept(dept.id)}
                  className="p-2 rounded-xl text-red-600 hover:bg-red-50 cursor-pointer"
                  title="Delete department"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (activeTab === 'statuses') {
    const statuses = ['available', 'delayed', 'inspection', 'maintenance', 'closed'];
    return (
      <div className="space-y-3">
        {draftData.departments.map((dept) => (
          <div
            key={dept.id}
            className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2.5">
                <span
                  className="w-8 h-8 rounded-lg text-white font-bold text-sm flex items-center justify-center"
                  style={{ backgroundColor: dept.color }}
                >
                  {dept.number}
                </span>
                <span className="font-bold text-sm text-[#142D21]">{dept.name.en}</span>
              </div>
              <StatusBadge status={dept.status} waitTimeMinutes={dept.waitTimeMinutes} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Status</label>
                <select
                  value={dept.status}
                  onChange={(e) =>
                    updateDraft((draft) => {
                      const t = draft.departments.find((d) => d.id === dept.id);
                      if (t) t.status = e.target.value;
                      return draft;
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
                >
                  {statuses.map((s) => (
                    <option key={s} value={s}>
                      {s.toUpperCase()}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  Wait Time (min)
                </label>
                <input
                  type="number"
                  min="0"
                  placeholder="Optional"
                  value={dept.waitTimeMinutes ?? ''}
                  onChange={(e) =>
                    updateDraft((draft) => {
                      const t = draft.departments.find((d) => d.id === dept.id);
                      if (t) t.waitTimeMinutes = e.target.value ? Number(e.target.value) : null;
                      return draft;
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  Notice (English)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Sterilization in progress"
                  value={dept.statusNote?.en || ''}
                  onChange={(e) =>
                    updateDraft((draft) => {
                      const t = draft.departments.find((d) => d.id === dept.id);
                      if (t) t.statusNote = { ...(t.statusNote || {}), en: e.target.value };
                      return draft;
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (activeTab === 'floors') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {draftData.floors.map((floor) => {
          const roomCount = draftData.rooms.filter((r) => r.floorId === floor.id).length;
          const nodeCount = draftData.nodes.filter((n) => n.floorId === floor.id).length;
          return (
            <div key={floor.id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-[#08783E]">{floor.id}</span>
                  <h3 className="text-base font-bold text-[#142D21]">{floor.name.en}</h3>
                </div>
                <span className="text-xs font-semibold text-slate-500">
                  {roomCount} rooms • {nodeCount} nodes
                </span>
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(floor.unverifiedDemo)}
                  onChange={(e) =>
                    updateDraft((draft) => {
                      const f = draft.floors.find((fl) => fl.id === floor.id);
                      if (f) f.unverifiedDemo = e.target.checked;
                      return draft;
                    })
                  }
                  className="rounded accent-[#08783E]"
                />
                <span>Show "Unverified Demo Map" notice on visitor view</span>
              </label>

              <input
                type="text"
                value={floor.verificationNote || ''}
                onChange={(e) =>
                  updateDraft((draft) => {
                    const f = draft.floors.find((fl) => fl.id === floor.id);
                    if (f) f.verificationNote = e.target.value;
                    return draft;
                  })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-600"
              />
            </div>
          );
        })}
      </div>
    );
  }

  if (activeTab === 'announcements') {
    const handleAddAnn = (e) => {
      e.preventDefault();
      if (!newAnnTitle.trim() || !newAnnMsg.trim()) return;
      updateDraft((draft) => {
        draft.announcements.unshift({
          id: `ANN_${Date.now().toString().slice(-4)}`,
          active: true,
          severity: newAnnSeverity,
          title: { en: newAnnTitle.trim(), ta: newAnnTitle.trim(), hi: newAnnTitle.trim() },
          message: { en: newAnnMsg.trim(), ta: newAnnMsg.trim(), hi: newAnnMsg.trim() },
          scheduleLabel: 'Active Now',
        });
        return draft;
      });
      setNewAnnTitle('');
      setNewAnnMsg('');
    };

    return (
      <div className="space-y-4">
        <form
          onSubmit={handleAddAnn}
          className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3"
        >
          <h2 className="text-sm font-bold text-[#142D21]">Create Announcement</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              placeholder="Title"
              value={newAnnTitle}
              onChange={(e) => setNewAnnTitle(e.target.value)}
              className="sm:col-span-2 rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <select
              value={newAnnSeverity}
              onChange={(e) => setNewAnnSeverity(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold"
            >
              <option value="info">Info</option>
              <option value="warning">Warning</option>
            </select>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Announcement message..."
              value={newAnnMsg}
              onChange={(e) => setNewAnnMsg(e.target.value)}
              className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#08783E] text-white text-sm font-bold cursor-pointer"
            >
              Add
            </button>
          </div>
        </form>

        <div className="space-y-2.5">
          {draftData.announcements.map((ann) => (
            <div
              key={ann.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-3"
            >
              <div>
                <div className="font-bold text-sm text-[#142D21]">{ann.title.en}</div>
                <div className="text-xs text-slate-600 mt-0.5">{ann.message.en}</div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    updateDraft((draft) => {
                      const a = draft.announcements.find((x) => x.id === ann.id);
                      if (a) a.active = !a.active;
                      return draft;
                    })
                  }
                  className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                    ann.active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {ann.active ? 'Active' : 'Inactive'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateDraft((draft) => {
                      draft.announcements = draft.announcements.filter((x) => x.id !== ann.id);
                      return draft;
                    })
                  }
                  className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Settings & Data Management
  const handleExport = () => {
    const blob = new Blob([JSON.stringify(draftData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'rvs-navigation-config.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const res = importJsonData(parsed);
        setImportStatus(
          res.valid
            ? { ok: true, msg: 'Configuration imported & published locally.' }
            : { ok: false, msg: res.error }
        );
      } catch {
        setImportStatus({ ok: false, msg: 'Invalid JSON file.' });
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-4 max-w-2xl">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <h2 className="text-sm font-bold text-[#142D21]">Site & QR Settings</h2>

        <div>
          <label className="block text-xs font-bold text-slate-600 mb-1">
            Public QR Base URL (leave empty to use current origin)
          </label>
          <input
            type="url"
            placeholder="https://nav.rvsdental.edu.in"
            value={draftData.siteSettings?.publicBaseUrl || ''}
            onChange={(e) =>
              updateDraft((draft) => {
                draft.siteSettings.publicBaseUrl = e.target.value;
                return draft;
              })
            }
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-600 mb-1">
            Default Audio Speech Speed ({draftData.siteSettings?.audioRate || 1.0}x)
          </label>
          <input
            type="range"
            min="0.7"
            max="1.4"
            step="0.05"
            value={draftData.siteSettings?.audioRate || 1.0}
            onChange={(e) =>
              updateDraft((draft) => {
                draft.siteSettings.audioRate = Number(e.target.value);
                return draft;
              })
            }
            className="w-full accent-[#08783E]"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <h2 className="text-sm font-bold text-[#142D21]">Export, Import & Reset Demo Data</h2>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="px-4 py-2.5 rounded-xl bg-[#EAF7EF] text-[#064E2B] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export JSON</span>
          </button>

          <label className="px-4 py-2.5 rounded-xl border border-slate-200 text-[#142D21] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-slate-50 cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>Import JSON</span>
            <input type="file" accept=".json,application/json" onChange={handleImport} className="hidden" />
          </label>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="px-4 py-2.5 rounded-xl border border-red-200 text-red-700 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-red-50 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset Demo Data</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  resetAllDemoData();
                  setConfirmReset(false);
                }}
                className="px-3.5 py-2 rounded-xl bg-red-600 text-white text-xs font-bold cursor-pointer"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        {importStatus && (
          <div
            className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
              importStatus.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'
            }`}
          >
            {importStatus.ok ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <AlertTriangle className="w-4 h-4" />
            )}
            <span>{importStatus.msg}</span>
          </div>
        )}
      </div>
    </div>
  );
}
