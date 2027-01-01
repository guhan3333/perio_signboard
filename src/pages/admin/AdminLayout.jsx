import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  LayoutDashboard,
  Building2,
  Layers,
  Map as MapIcon,
  QrCode,
  Activity,
  Bell,
  Settings,
  LogOut,
  UploadCloud,
  RotateCcw,
  Menu,
  X,
  Info,
} from 'lucide-react';
import { useNavigationStore } from '../../store/useNavigationStore';
import { RvsLogo } from '../../components/RvsLogo';
import { AdminCoreModules } from './AdminCoreModules';
import { AdminMapEditor } from './AdminMapEditor';
import { AdminQrManager } from './AdminQrManager';

const TABS = [
  { id: 'dashboard', labelKey: 'admin.dashboard', Icon: LayoutDashboard },
  { id: 'departments', labelKey: 'admin.departments', Icon: Building2 },
  { id: 'statuses', labelKey: 'admin.statuses', Icon: Activity },
  { id: 'mapEditor', labelKey: 'admin.mapEditor', Icon: MapIcon },
  { id: 'floors', labelKey: 'admin.floors', Icon: Layers },
  { id: 'qrCodes', labelKey: 'admin.qrCodes', Icon: QrCode },
  { id: 'announcements', labelKey: 'admin.announcements', Icon: Bell },
  { id: 'settings', labelKey: 'admin.settings', Icon: Settings },
];

export function AdminLayout() {
  const { t } = useTranslation();
  const { hasUnpublishedDraft, publishDraft, discardDraft } = useNavigationStore();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="h-screen overflow-hidden bg-[#F7FAF8] flex flex-col">
      {/* Persistent Local Demo Notice (Fixed Top) */}
      <div className="bg-[#064E2B] text-white px-4 py-2 text-xs flex items-center justify-between gap-2 flex-wrap shrink-0">
        <div className="flex items-center gap-2">
          <span className="px-2 py-0.5 rounded bg-amber-400 text-[#142D21] font-extrabold text-[10px] tracking-wider">
            {t('admin.localDemoBadge')}
          </span>
          <span className="flex items-center gap-1 opacity-95">
            <Info className="w-3.5 h-3.5 shrink-0" />
            <span>{t('admin.localNotice')}</span>
          </span>
        </div>

        <Link
          to="/home"
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/15 hover:bg-white/25 font-bold transition"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>{t('admin.exitDemo')}</span>
        </Link>
      </div>

      <div className="flex-1 flex min-h-0 relative overflow-hidden">
        {/* Mobile Sidebar Overlay */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/40 z-30 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Sidebar (Fixed, never scrolls with content) */}
        <aside
          className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200 flex flex-col shrink-0 h-full transition-transform duration-200 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <RvsLogo size="sm" showSubtitle />
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden text-slate-500 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
            {TABS.map(({ id, labelKey, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setActiveTab(id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-[#08783E] text-white shadow-xs'
                      : 'text-[#142D21] hover:bg-[#EAF7EF]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{t(labelKey)}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Content Column (Header Fixed, Only Content Scrolls) */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
          {/* Top Bar (Fixed) */}
          <header className="bg-white border-b border-slate-200 px-4 sm:px-6 h-14 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Open navigation menu"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-slate-100 text-[#142D21] cursor-pointer"
              >
                <Menu className="w-5 h-5" />
              </button>
              <h1 className="text-base sm:text-lg font-extrabold text-[#142D21]">
                {t(TABS.find((tab) => tab.id === activeTab)?.labelKey || 'admin.title')}
              </h1>
            </div>

            {/* Draft vs Published Controls */}
            <div className="flex items-center gap-2">
              {hasUnpublishedDraft ? (
                <>
                  <span className="inline-block text-[11px] sm:text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 sm:px-2.5 py-1 rounded-full">
                    Unpublished Draft
                  </span>
                  <button
                    type="button"
                    onClick={discardDraft}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Discard</span>
                  </button>
                  <button
                    type="button"
                    onClick={publishDraft}
                    className="px-3.5 py-1.5 rounded-xl bg-[#08783E] hover:bg-[#064E2B] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
                  >
                    <UploadCloud className="w-3.5 h-3.5" />
                    <span>Publish Locally</span>
                  </button>
                </>
              ) : (
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
                  Published (Browser)
                </span>
              )}
            </div>
          </header>

          <main className="flex-1 overflow-y-auto p-4 sm:p-6">
            <div className="max-w-6xl w-full mx-auto">
              {activeTab === 'mapEditor' && <AdminMapEditor />}
              {activeTab === 'qrCodes' && <AdminQrManager />}
              {activeTab !== 'mapEditor' && activeTab !== 'qrCodes' && (
                <AdminCoreModules activeTab={activeTab} />
              )}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
