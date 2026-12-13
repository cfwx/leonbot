'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { ManageableGuildSummary } from '@/lib/types/domain';

interface ServerSelectProps {
  guilds: ManageableGuildSummary[];
  value: string;
  onChange: (guildId: string) => void;
  className?: string;
  openDirection?: 'down' | 'up';
  compact?: boolean;
}

export function ServerSelect({
  guilds,
  value,
  onChange,
  className = '',
  openDirection = 'down',
  compact = false,
}: ServerSelectProps) {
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

  const selected = guilds.find((g) => g.guildId === value) || guilds[0];
  if (!selected) {
    return null;
  }

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-left text-xs font-medium hover:border-[var(--border-strong)] transition ${
          compact ? 'h-9 px-2.5 py-0' : 'px-3 py-2 gap-2.5'
        }`}
      >
        <div className={`flex items-center min-w-0 ${compact ? 'gap-2' : 'gap-2.5'}`}>
          {selected.iconUrl ? (
            <img
              src={selected.iconUrl}
              alt={selected.name}
              className={`shrink-0 rounded-full object-cover ring-1 ring-[var(--border-strong)] ${
                compact ? 'h-5 w-5' : 'h-6 w-6'
              }`}
            />
          ) : (
            <div
              className={`flex shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[10px] font-bold text-[var(--accent-light)] ${
                compact ? 'h-5 w-5' : 'h-6 w-6'
              }`}
            >
              {selected.name.slice(0, 2).toUpperCase()}
            </div>
          )}
          <span className="truncate text-[var(--text-primary)]">{selected.name}</span>
          <span className="shrink-0 rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[9px] font-semibold uppercase text-[var(--accent-light)]">
            {selected.planSlug}
          </span>
        </div>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 text-[var(--text-secondary)] transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          className={`absolute left-0 right-0 z-50 max-h-64 min-w-[230px] overflow-y-auto rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-1.5 shadow-2xl ${
            openDirection === 'up' ? 'bottom-full mb-1.5' : 'mt-1.5'
          }`}
        >
          {guilds.map((g) => {
            const active = g.guildId === selected.guildId;
            return (
              <button
                key={g.guildId}
                type="button"
                onClick={() => {
                  setOpen(false);
                  onChange(g.guildId);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition ${
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--text-primary)] font-medium'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {g.iconUrl ? (
                    <img
                      src={g.iconUrl}
                      alt={g.name}
                      className="h-6 w-6 shrink-0 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--bg-elevated)] text-[10px] font-bold">
                      {g.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="truncate">{g.name}</div>
                    <div className="flex items-center gap-1.5 text-[10px] text-[var(--text-muted)]">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          g.botPresent ? 'bg-[#00bb7f]' : 'bg-zinc-500'
                        }`}
                      />
                      <span className="uppercase">{g.planSlug}</span>
                    </div>
                  </div>
                </div>
                {active && <Check className="w-3.5 h-3.5 shrink-0 text-[var(--accent)]" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
