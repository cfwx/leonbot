'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface SelectDropdownOption {
  value: string;
  label: string;
  description?: string;
  dotColor?: string;
  icon?: React.ReactNode;
}

interface SelectDropdownProps {
  value: string;
  options: SelectDropdownOption[];
  onChange: (value: string) => void;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
}

export function SelectDropdown({
  value,
  options,
  onChange,
  disabled = false,
  placeholder = 'Select...',
  className = '',
}: SelectDropdownProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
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
  }, [open]);

  const current = options.find((opt) => opt.value === value);

  return (
    <div
      ref={rootRef}
      onMouseDown={(e) => e.stopPropagation()}
      onDragStart={(e) => e.stopPropagation()}
      className={`relative inline-block ${className}`}
    >
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen(!open)}
        className="flex w-full items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-left text-xs text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-45 transition"
      >
        <span className="flex items-center gap-2 min-w-0">
          {current?.dotColor && (
            <span
              style={{ backgroundColor: current.dotColor }}
              className="h-2.5 w-2.5 rounded-full shrink-0 ring-1 ring-white/20"
            />
          )}
          {current?.icon}
          <span className="truncate font-medium">
            {current ? current.label : placeholder}
          </span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 text-[var(--text-muted)] transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && !disabled && (
        <div className="absolute left-0 top-full z-50 mt-1.5 min-w-full w-max max-w-xs rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-1 shadow-2xl space-y-0.5 max-h-60 overflow-y-auto">
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition ${
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {opt.dotColor && (
                    <span
                      style={{ backgroundColor: opt.dotColor }}
                      className="h-2.5 w-2.5 rounded-full shrink-0 ring-1 ring-white/20"
                    />
                  )}
                  {opt.icon}
                  <div className="min-w-0">
                    <div className="truncate font-medium">{opt.label}</div>
                    {opt.description && (
                      <div className="truncate text-[10px] text-[var(--text-muted)]">
                        {opt.description}
                      </div>
                    )}
                  </div>
                </div>
                {active && <Check className="w-3.5 h-3.5 shrink-0 text-[var(--accent-light)]" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}