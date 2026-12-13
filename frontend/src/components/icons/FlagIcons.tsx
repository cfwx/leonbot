'use client';

import React from 'react';
import { SupportedLocale } from '@/lib/types/domain';

export function BrazilFlagIcon({ className = 'w-5 h-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 20" className={`${className} rounded-[3px] shrink-0`} aria-hidden="true">
      <rect width="28" height="20" fill="#009c3b" />
      <polygon points="14,2.5 25,10 14,17.5 3,10" fill="#ffdf00" />
      <circle cx="14" cy="10" r="4.2" fill="#002776" />
      <path d="M10.1 9.6C12.5 8.9 15.6 9.3 17.9 10.6" stroke="#ffffff" strokeWidth="0.9" fill="none" />
    </svg>
  );
}

export function UsFlagIcon({ className = 'w-5 h-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 20" className={`${className} rounded-[3px] shrink-0`} aria-hidden="true">
      <rect width="28" height="20" fill="#ffffff" />
      <rect y="0" width="28" height="2.85" fill="#b22234" />
      <rect y="5.7" width="28" height="2.85" fill="#b22234" />
      <rect y="11.4" width="28" height="2.85" fill="#b22234" />
      <rect y="17.1" width="28" height="2.9" fill="#b22234" />
      <rect width="12.5" height="11.4" fill="#3c3b6e" />
      <circle cx="3" cy="3" r="0.8" fill="#ffffff" />
      <circle cx="6.2" cy="3" r="0.8" fill="#ffffff" />
      <circle cx="9.4" cy="3" r="0.8" fill="#ffffff" />
      <circle cx="4.6" cy="5.7" r="0.8" fill="#ffffff" />
      <circle cx="7.8" cy="5.7" r="0.8" fill="#ffffff" />
      <circle cx="3" cy="8.4" r="0.8" fill="#ffffff" />
      <circle cx="6.2" cy="8.4" r="0.8" fill="#ffffff" />
      <circle cx="9.4" cy="8.4" r="0.8" fill="#ffffff" />
    </svg>
  );
}

export function SpainFlagIcon({ className = 'w-5 h-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 20" className={`${className} rounded-[3px] shrink-0`} aria-hidden="true">
      <rect width="28" height="20" fill="#aa151b" />
      <rect y="5" width="28" height="10" fill="#f1bf00" />
      <rect x="6.5" y="7.5" width="3" height="5" rx="0.8" fill="#aa151b" />
      <rect x="7" y="6.3" width="2" height="1.2" fill="#c68a12" />
    </svg>
  );
}

export function CountryFlag({ locale, className }: { locale: SupportedLocale; className?: string }) {
  if (locale === 'pt') {
    return <BrazilFlagIcon className={className} />;
  }
  if (locale === 'es') {
    return <SpainFlagIcon className={className} />;
  }
  return <UsFlagIcon className={className} />;
}

export const LOCALE_META: Record<SupportedLocale, { label: string; region: string }> = {
  en: { label: 'English, US', region: 'United States' },
  pt: { label: 'Português, BR', region: 'Brasil' },
  es: { label: 'Español, ES', region: 'España' },
};
