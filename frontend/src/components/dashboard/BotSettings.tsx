'use client';

import React from 'react';
import { Crown, Hash, Languages, Lock, Terminal } from 'lucide-react';
import { CountryFlag, LOCALE_META } from '@/components/icons/FlagIcons';
import { useApp } from '@/components/providers/AppProvider';
import { ToggleSwitch } from '@/components/ui/ToggleSwitch';
import { CommandMode, GuildDocument, PlanLimits, SupportedLocale } from '@/lib/types/domain';

interface BotSettingsProps {
  settings: GuildDocument;
  limits: PlanLimits;
  cooldownSeconds: number;
  onChange: (next: GuildDocument) => void;
  onSave: () => Promise<void>;
  onOpenPlans: () => void;
  saving: boolean;
}

const LOCALES: SupportedLocale[] = ['en', 'pt', 'es'];

export function BotSettings({
  settings,
  limits,
  cooldownSeconds,
  onChange,
  onSave,
  onOpenPlans,
  saving,
}: BotSettingsProps) {
  const { t } = useApp();
  const canEditPrefix = limits.allowCustomPrefix;

  return (
    <div className="leon-card rounded-2xl p-6 space-y-6 max-w-3xl">
      <div className="space-y-4">
        <div className="flex items-center gap-2.5 text-sm font-semibold">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent-light)]">
            <Terminal className="w-4 h-4" />
          </div>
          <span>{t('dash.cmd_mode_title')}</span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {(
            [
              { id: 'both', desc: t('dash.cmd_mode_both_desc') },
              { id: 'slash', desc: t('dash.cmd_mode_slash_desc') },
              { id: 'prefix', desc: t('dash.cmd_mode_prefix_desc') },
            ] as Array<{ id: CommandMode; desc: string }>
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => onChange({ ...settings, commandMode: mode.id })}
              className={`rounded-xl border p-3.5 text-left text-xs transition ${
                settings.commandMode === mode.id
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 hover:border-[var(--border-strong)]'
              }`}
            >
              <div className="font-semibold uppercase">{mode.id}</div>
              <div className="mt-1 text-[var(--text-secondary)]">{mode.desc}</div>
            </button>
          ))}
        </div>

        <div className="space-y-2.5 pt-2">
          <div className="flex items-center gap-2">
            <Hash className="w-4 h-4 text-[var(--accent-light)]" />
            <label className="text-xs font-medium text-[var(--text-secondary)]">
              {t('dash.server_prefix')}
            </label>
            {!canEditPrefix && (
              <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                <Lock className="w-3 h-3" /> {t('plan.locked')}
              </span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <input
              type="text"
              maxLength={5}
              disabled={!canEditPrefix}
              value={settings.prefix}
              onChange={(e) => onChange({ ...settings, prefix: e.target.value })}
              className="w-32 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono text-sm outline-none focus:border-[var(--accent)] disabled:opacity-50"
            />
            {!canEditPrefix && (
              <div className="flex flex-1 items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200">
                <span>{t('dash.prefix_locked')}</span>
                <button
                  type="button"
                  onClick={onOpenPlans}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-500/20 px-2.5 py-1 text-[11px] font-semibold text-amber-100 hover:bg-amber-500/30 transition"
                >
                  <Crown className="w-3 h-3" />
                  <span>{t('dash.buy_plan')}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-4 border-t border-[var(--border-subtle)] pt-5">
        <div className="flex items-center gap-2.5 text-sm font-semibold">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent-light)]">
            <Languages className="w-4 h-4" />
          </div>
          <span>{t('dash.bot_lang_title')}</span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {LOCALES.map((loc) => (
            <button
              key={loc}
              type="button"
              onClick={() => onChange({ ...settings, defaultLocale: loc })}
              className={`rounded-xl border p-3.5 text-left text-xs transition ${
                settings.defaultLocale === loc
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 hover:border-[var(--border-strong)]'
              }`}
            >
              <div className="flex items-center gap-2">
                <CountryFlag locale={loc} className="w-5 h-3.5" />
                <span className="font-semibold uppercase">{loc}</span>
              </div>
              <div className="text-[var(--text-secondary)] mt-1.5">{LOCALE_META[loc].label}</div>
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-3 text-xs">
          <span className="text-[var(--text-primary)]">{t('dash.auto_detect_lang')}</span>
          <ToggleSwitch
            checked={settings.autoLocale}
            onChange={(autoLocale) => onChange({ ...settings, autoLocale })}
            ariaLabel={t('dash.auto_detect_lang')}
          />
        </div>
      </div>

      <div className="flex items-center justify-end gap-3">
        {cooldownSeconds > 0 && (
          <span className="text-xs font-mono text-amber-300">
            {t('dash.cooldown_wait', { s: cooldownSeconds })}
          </span>
        )}
        <button
          type="button"
          disabled={saving || cooldownSeconds > 0}
          onClick={onSave}
          className="leon-btn-primary rounded-xl px-5 py-2.5 text-xs font-semibold disabled:opacity-40 transition"
        >
          {saving ? '...' : t('dash.save_settings')}
        </button>
      </div>
    </div>
  );
}
