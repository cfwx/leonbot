'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { CountryFlag, LOCALE_META } from '@/components/icons/FlagIcons';
import { SupportedLocale } from '@/lib/types/domain';

interface LanguageSelectProps {
  value: SupportedLocale;
  onChange: (next: SupportedLocale) => void;
  className?: string;
}

const LOCALES: SupportedLocale[] = ['en', 'pt', 'es'];

export function LanguageSelect({ value, onChange, className = '' }: LanguageSelectProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex w-full min-w-[200px] items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-medium hover:border-[var(--border-strong)] transition"
      >
        <div className="flex items-center gap-2.5">
          <CountryFlag locale={value} className="w-5 h-3.5 shrink-0" />
          <span>{LOCALE_META[value].label}</span>
        </div>
        <ChevronDown
          className={`w-3.5 h-3.5 text-[var(--text-secondary)] transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-1.5 w-full min-w-[210px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-1 shadow-2xl">
          {LOCALES.map((loc) => (
            <button
              key={loc}
              type="button"
              onClick={() => {
                onChange(loc);
                setOpen(false);
              }}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs transition ${
                value === loc
                  ? 'bg-[var(--accent-soft)] text-[var(--text-primary)] font-medium'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <CountryFlag locale={loc} className="w-5 h-3.5 shrink-0" />
                <span>{LOCALE_META[loc].label}</span>
              </div>
              {value === loc && <Check className="w-3.5 h-3.5 text-[var(--accent-light)]" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
