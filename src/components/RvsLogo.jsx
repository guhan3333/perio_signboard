import React from 'react';

export function RvsLogo({ size = 'md', showSubtitle = false }) {
  const dim = size === 'lg' ? 'w-14 h-14' : size === 'sm' ? 'w-8 h-8' : 'w-10 h-10';
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className={`${dim} rounded-xl bg-[#08783E] text-white flex items-center justify-center shadow-sm shrink-0 relative overflow-hidden`}
      >
        <svg viewBox="0 0 40 40" className="w-7 h-7" fill="none" aria-hidden="true">
          <path
            d="M14 9C10.5 9 8 12 8 16C8 21.5 11 26.5 12.5 31C13.2 33 15.2 33 16 30.8L18.2 24.5C18.8 22.8 21.2 22.8 21.8 24.5L24 30.8C24.8 33 26.8 33 27.5 31C29 26.5 32 21.5 32 16C32 12 29.5 9 26 9C23.5 9 21.8 10.2 20 11.4C18.2 10.2 16.5 9 14 9Z"
            fill="white"
            fillOpacity="0.95"
          />
          <path d="M20 14V20M17 17H23" stroke="#08783E" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      </div>
      {showSubtitle && (
        <div className="leading-tight">
          <div className="font-bold text-[#142D21] text-base tracking-tight">RVS Dental College</div>
          <div className="text-xs font-medium text-[#08783E]">Indoor Wayfinding</div>
        </div>
      )}
    </div>
  );
}
