import React from 'react';
import { useTranslation } from 'react-i18next';
import { saveLanguage } from '../i18n';

const LANGUAGES = [
  { code: 'en', label: 'EN', full: 'English' },
  { code: 'ta', label: 'தமிழ்', full: 'தமிழ்' },
  { code: 'hi', label: 'हिन्दी', full: 'हिन्दी' },
];

export function LanguageSwitcher({ variant = 'compact' }) {
  const { i18n } = useTranslation();
  const current = i18n.language || 'en';

  const handleSelect = (code) => {
    i18n.changeLanguage(code);
    saveLanguage(code);
  };

  if (variant === 'cards') {
    return (
      <div className="grid grid-cols-3 gap-2.5 w-full" role="group" aria-label="Language selection">
        {LANGUAGES.map((lang) => {
          const active = current === lang.code;
          return (
            <button
              key={lang.code}
              type="button"
              aria-pressed={active}
              onClick={() => handleSelect(lang.code)}
              className={`min-h-[46px] py-3 px-2 rounded-xl border-2 text-sm font-bold transition-all cursor-pointer ${
                active
                  ? 'border-[#08783E] bg-[#EAF7EF] text-[#064E2B] shadow-sm'
                  : 'border-slate-200 bg-white text-[#142D21] hover:border-[#08783E]/40'
              }`}
            >
              {lang.full}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      className="inline-flex items-center bg-[#EAF7EF] p-1 rounded-xl border border-[#08783E]/20"
      role="group"
      aria-label="Language"
    >
      {LANGUAGES.map((lang) => {
        const active = current === lang.code;
        return (
          <button
            key={lang.code}
            type="button"
            aria-pressed={active}
            onClick={() => handleSelect(lang.code)}
            className={`min-h-[36px] sm:min-h-[38px] px-2.5 sm:px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              active
                ? 'bg-[#08783E] text-white shadow-xs'
                : 'text-[#064E2B] hover:bg-white/70'
            }`}
          >
            {lang.label}
          </button>
        );
      })}
    </div>
  );
}
