import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Home, Building2, QrCode, ShieldCheck, Map as MapIcon } from 'lucide-react';
import { RvsLogo } from './RvsLogo';
import { LanguageSwitcher } from './LanguageSwitcher';

export function VisitorHeader({ title, showBack = false, backTo = null }) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80 pt-safe">
      <div className="max-w-5xl mx-auto px-3 sm:px-4 min-h-[60px] py-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          {showBack ? (
            <button
              type="button"
              onClick={() => (backTo ? navigate(backTo) : navigate(-1))}
              className="w-11 h-11 rounded-xl bg-[#EAF7EF] text-[#064E2B] flex items-center justify-center hover:bg-[#08783E]/15 transition cursor-pointer shrink-0"
              aria-label={t('nav.back')}
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          ) : (
            <Link to="/home" className="shrink-0 min-h-[44px] flex items-center" aria-label={t('nav.home')}>
              <RvsLogo size="sm" />
            </Link>
          )}
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-bold text-[#142D21] leading-snug line-clamp-2">
              {title || t('app.collegeName')}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <LanguageSwitcher variant="compact" />
          <Link
            to="/admin"
            title={t('admin.enterDemo')}
            className="hidden sm:inline-flex items-center gap-1 px-3 min-h-[44px] rounded-xl text-xs font-semibold text-slate-600 hover:text-[#08783E] hover:bg-[#EAF7EF] transition"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{t('nav.admin')}</span>
          </Link>
        </div>
      </div>
    </header>
  );
}

export function BottomNav() {
  const { t } = useTranslation();
  const location = useLocation();

  const items = [
    { to: '/home', label: t('nav.home'), Icon: Home },
    { to: '/map', label: t('nav.routeMap'), Icon: MapIcon },
    { to: '/departments', label: t('nav.directory'), Icon: Building2 },
    { to: '/scan', label: t('nav.scan'), Icon: QrCode },
  ];

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
    >
      <div className="max-w-lg mx-auto grid grid-cols-4 min-h-[60px]">
        {items.map(({ to, label, Icon }) => {
          const active = location.pathname === to || location.pathname.startsWith(to + '/');
          return (
            <Link
              key={to}
              to={to}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 text-[11px] sm:text-xs font-semibold transition ${
                active ? 'text-[#08783E]' : 'text-slate-600 hover:text-[#142D21]'
              }`}
            >
              <div
                className={`px-4 py-1 rounded-full transition ${
                  active ? 'bg-[#EAF7EF]' : ''
                }`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <span className="leading-tight text-center truncate max-w-full">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
