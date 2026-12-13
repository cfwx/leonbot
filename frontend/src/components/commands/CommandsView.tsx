'use client';

import React, { useMemo, useState } from 'react';
import { Check, Copy, Search, Shield, Terminal } from 'lucide-react';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { useApp } from '@/components/providers/AppProvider';
import { WebTranslationKey } from '@/lib/i18n/I18nManager';
import { CommandMode } from '@/lib/types/domain';

export function CommandsView() {
  const { bootstrap, t } = useApp();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | 'tickets' | 'config' | 'utility'>('all');
  const [mode, setMode] = useState<CommandMode>('both');
  const [previewPrefix, setPreviewPrefix] = useState('!');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bootstrap.commands.filter((cmd) => {
      if (category !== 'all' && cmd.category !== category) {
        return false;
      }
      if (!q) {
        return true;
      }
      const desc = t(cmd.descriptionKey as WebTranslationKey).toLowerCase();
      return cmd.name.toLowerCase().includes(q) || desc.includes(q);
    });
  }, [bootstrap.commands, category, query, t]);

  const copyCommand = (id: string, text: string) => {
    navigator.clipboard.writeText(text).catch(() => null);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 space-y-6">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
            <Terminal className="w-3.5 h-3.5" />
            <span>Slash + Prefix</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t('commands.title')}</h1>
          <p className="text-sm text-[var(--text-secondary)] max-w-2xl">{t('commands.subtitle')}</p>
        </div>

        <div className="leon-card rounded-xl p-4 space-y-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('commands.search')}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-9 pr-4 py-2 text-sm outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(['both', 'slash', 'prefix'] as CommandMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                    mode === m
                      ? 'leon-btn-primary'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                  }`}
                >
                  {m === 'both'
                    ? t('commands.mode_both')
                    : m === 'slash'
                      ? t('commands.mode_slash')
                      : t('commands.mode_prefix')}
                </button>
              ))}

              <div className="flex items-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1">
                <span className="text-[11px] text-[var(--text-secondary)]">{t('commands.preview_prefix')}</span>
                <input
                  type="text"
                  maxLength={5}
                  value={previewPrefix}
                  onChange={(e) => setPreviewPrefix(e.target.value || '!')}
                  className="w-11 rounded bg-[var(--bg-surface)] px-1.5 py-0.5 text-center font-mono text-xs outline-none border border-[var(--border-subtle)]"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(['all', 'tickets', 'config', 'utility'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                  category === cat
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-strong)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {t(`commands.${cat}` as WebTranslationKey)}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filtered.map((cmd) => {
            const prefixSyntax = cmd.prefixUsage.replace('{prefix}', previewPrefix);
            const activeSyntax = mode === 'prefix' ? prefixSyntax : cmd.slashUsage;

            return (
              <div
                key={cmd.name}
                className="leon-card rounded-xl p-4 flex flex-col justify-between space-y-3 hover:border-[var(--border-strong)] transition"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-semibold">{cmd.name}</span>
                    <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)]">
                      <Shield className="w-3 h-3" />
                      {cmd.permission}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {t(cmd.descriptionKey as WebTranslationKey)}
                  </p>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-[var(--border-subtle)]">
                  {(mode === 'both' || mode === 'slash') && (
                    <div className="flex items-center justify-between rounded-md bg-[var(--bg-elevated)] px-3 py-1.5 font-mono text-xs">
                      <span>{cmd.slashUsage}</span>
                      <button
                        type="button"
                        onClick={() => copyCommand(`${cmd.name}-s`, cmd.slashUsage)}
                        className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      >
                        {copiedId === `${cmd.name}-s` ? (
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  )}

                  {(mode === 'both' || mode === 'prefix') && (
                    <div className="flex items-center justify-between rounded-md bg-[var(--bg-elevated)] px-3 py-1.5 font-mono text-xs">
                      <span>{prefixSyntax}</span>
                      <button
                        type="button"
                        onClick={() => copyCommand(`${cmd.name}-p`, activeSyntax)}
                        className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      >
                        {copiedId === `${cmd.name}-p` ? (
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </main>

      <Footer />
    </div>
  );
}
