'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Folder, Hash, Search, X } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';

export interface AutocompleteOption {
  id: string;
  label: string;
  subtitle?: string;
  iconUrl?: string;
  unicodeEmoji?: string;
  colorHex?: string;
  kind: 'role' | 'user' | 'category' | 'channel';
}

interface EntityAutocompleteProps {
  options: AutocompleteOption[];
  selectedIds: string[];
  multiple?: boolean;
  placeholder: string;
  emptyText?: string;
  onChange: (nextIds: string[]) => void;
}

function EntityBadge({ item }: { item: AutocompleteOption }) {
  if (item.kind === 'category') {
    return <Folder className="w-3.5 h-3.5 shrink-0 text-[var(--text-secondary)]" />;
  }
  if (item.kind === 'channel') {
    return <Hash className="w-3.5 h-3.5 shrink-0 text-[var(--text-secondary)]" />;
  }
  if (item.iconUrl) {
    return (
      <img
        src={item.iconUrl}
        alt={item.label}
        className="h-4 w-4 shrink-0 rounded-full object-cover"
      />
    );
  }
  if (item.unicodeEmoji) {
    return <span className="text-xs leading-none shrink-0">{item.unicodeEmoji}</span>;
  }
  if (item.kind === 'user') {
    return (
      <span
        style={{ backgroundColor: item.colorHex || '#3b82f6' }}
        className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] font-bold text-white uppercase"
      >
        {item.label.slice(0, 1)}
      </span>
    );
  }
  return (
    <span
      style={{ backgroundColor: item.colorHex || '#71717a' }}
      className="h-3 w-3 shrink-0 rounded-full"
    />
  );
}

export function EntityAutocomplete({
  options,
  selectedIds,
  multiple = true,
  placeholder,
  emptyText,
  onChange,
}: EntityAutocompleteProps) {
  const { t } = useApp();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const optionMap = useMemo(() => new Map(options.map((o) => [o.id, o])), [options]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        (o.subtitle && o.subtitle.toLowerCase().includes(q))
    );
  }, [options, query]);

  const selectedItems = useMemo(
    () => selectedIds.map((id) => optionMap.get(id)).filter((x): x is AutocompleteOption => Boolean(x)),
    [optionMap, selectedIds]
  );

  const toggle = (id: string) => {
    if (!multiple) {
      onChange(selectedIds[0] === id ? [] : [id]);
      setOpen(false);
      return;
    }
    onChange(selectedIds.includes(id) ? selectedIds.filter((x) => x !== id) : [...selectedIds, id]);
  };

  return (
    <div ref={rootRef} className="relative space-y-2">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-left text-xs hover:border-[var(--border-strong)] transition"
      >
        {!multiple && selectedItems[0] ? (
          <div className="flex items-center gap-2 truncate">
            <EntityBadge item={selectedItems[0]} />
            <span className="truncate font-medium">{selectedItems[0].label}</span>
          </div>
        ) : (
          <span className="text-[var(--text-secondary)] truncate">{placeholder}</span>
        )}
        <ChevronDown className="w-3.5 h-3.5 shrink-0 text-[var(--text-muted)]" />
      </button>

      {multiple && selectedItems.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selectedItems.map((item) => (
            <span
              key={item.id}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2 py-1 text-xs"
            >
              <EntityBadge item={item} />
              <span>{item.label}</span>
              <button
                type="button"
                onClick={() => onChange(selectedIds.filter((x) => x !== item.id))}
                className="text-[var(--text-muted)] hover:text-red-400"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {open && (
        <div className="absolute left-0 right-0 z-50 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2 shadow-2xl space-y-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('ui.filter_placeholder')}
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-8 pr-3 py-1.5 text-xs outline-none focus:border-[var(--accent)]"
            />
          </div>

          <div className="max-h-52 overflow-y-auto space-y-0.5">
            {filtered.map((item) => {
              const selected = selectedIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggle(item.id)}
                  className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-xs transition ${
                    selected ? 'bg-[var(--bg-elevated)] font-medium' : 'hover:bg-[var(--bg-elevated)]/70'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <EntityBadge item={item} />
                    <div className="truncate">
                      <span>{item.label}</span>
                      {item.subtitle && (
                        <span className="ml-1.5 text-[10px] text-[var(--text-muted)]">
                          {item.subtitle}
                        </span>
                      )}
                    </div>
                  </div>
                  {selected && <Check className="w-3.5 h-3.5 shrink-0 text-[var(--accent)]" />}
                </button>
              );
            })}
            {filtered.length === 0 && (
              <div className="py-4 text-center text-xs text-[var(--text-muted)]">{emptyText}</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
