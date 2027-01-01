import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { ArrowRight, MapPin, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { RvsLogo } from '../components/RvsLogo';
import { LanguageSwitcher } from '../components/LanguageSwitcher';

export function WelcomePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#F7FAF8] flex flex-col justify-between px-4 py-6 sm:py-10">
      <div className="max-w-md w-full mx-auto flex-1 flex flex-col justify-center">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8"
        >
          {/* Brand Header */}
          <div className="flex flex-col items-center text-center">
            <RvsLogo size="lg" />
            <h1 className="mt-4 text-xl sm:text-2xl font-extrabold text-[#142D21] tracking-tight">
              {t('app.collegeName')}
            </h1>
            <p className="mt-1.5 text-sm text-[#64748B] leading-relaxed">
              {t('app.welcomeSubtitle')}
            </p>
          </div>

          {/* Subtle Animated Indoor Map Illustration */}
          <div className="my-6 bg-[#EAF7EF] rounded-2xl p-4 border border-[#08783E]/10 relative overflow-hidden">
            <svg viewBox="0 0 320 130" className="w-full h-28" aria-hidden="true">
              {/* Floor outline */}
              <rect x="16" y="14" width="288" height="102" rx="12" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
              {/* Rooms */}
              <rect x="28" y="24" width="66" height="36" rx="6" fill="#F1F5F9" stroke="#94A3B8" strokeWidth="1.5" />
              <rect x="28" y="70" width="66" height="36" rx="6" fill="#FEF3C7" stroke="#EAB308" strokeWidth="1.5" />
              <rect x="226" y="24" width="66" height="36" rx="6" fill="#E0F2FE" stroke="#0EA5E9" strokeWidth="1.5" />
              <rect x="226" y="70" width="66" height="36" rx="6" fill="#FCE7F3" stroke="#EC4899" strokeWidth="1.5" />
              {/* Central lift */}
              <rect x="136" y="24" width="48" height="32" rx="6" fill="#EAF7EF" stroke="#08783E" strokeWidth="1.5" />
              {/* Animated path */}
              <motion.path
                d="M 160 104 L 160 65 L 226 65 L 226 42"
                fill="none"
                stroke="#08783E"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 1.2, ease: 'easeInOut' }}
              />
              {/* Start dot */}
              <circle cx="160" cy="104" r="5.5" fill="#08783E" stroke="#FFFFFF" strokeWidth="2" />
              {/* Destination pin */}
              <circle cx="226" cy="42" r="5.5" fill="#DC2626" stroke="#FFFFFF" strokeWidth="2" />
            </svg>
            <div className="mt-2 flex items-center justify-center gap-1.5 text-xs font-semibold text-[#064E2B]">
              <MapPin className="w-3.5 h-3.5" />
              <span>4 Floors • 8 Depts • QR & Voice</span>
            </div>
          </div>

          {/* Language Selection */}
          <div className="space-y-2.5">
            <LanguageSwitcher variant="cards" />
          </div>

          {/* Primary CTA */}
          <button
            type="button"
            onClick={() => navigate('/home')}
            className="mt-5 w-full min-h-[48px] py-3.5 px-5 rounded-2xl bg-[#08783E] hover:bg-[#064E2B] text-white font-bold text-base shadow-sm flex items-center justify-center gap-2 transition active:scale-[0.99] cursor-pointer"
          >
            <span>{t('app.startNavigation')}</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </motion.div>
      </div>

      {/* Footer with Local Demo Admin Entry */}
      <footer className="max-w-md w-full mx-auto pt-4 flex items-center justify-between text-xs text-[#64748B]">
        <span>RVS Dental College</span>
        <Link
          to="/admin"
          className="inline-flex items-center gap-1 font-semibold text-[#08783E] hover:underline"
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>{t('admin.enterDemo')}</span>
        </Link>
      </footer>
    </div>
  );
}
