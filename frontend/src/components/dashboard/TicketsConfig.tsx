'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ExternalLink,
  FolderTree,
  GitBranch,
  ShieldAlert,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';
import { AutocompleteOption, EntityAutocomplete } from '@/components/dashboard/EntityAutocomplete';
import { useApp } from '@/components/providers/AppProvider';
import {
  GuildDocument,
  GuildResources,
  TicketDocument,
  TicketPanelDocument,
} from '@/lib/types/domain';

interface TicketsConfigProps {
  panel: TicketPanelDocument;
  settings: GuildDocument;
  resources: GuildResources;
  tickets: TicketDocument[];
  onChangePanel: (next: TicketPanelDocument) => void;
  onChangeSettings: (next: GuildDocument) => void;
  onSave: () => Promise<void>;
  saving: boolean;
}

export function TicketsConfig({
  panel,
  settings,
  resources,
  tickets,
  onChangePanel,
  onChangeSettings,
  onSave,
  saving,
}: TicketsConfigProps) {
  const { t } = useApp();
  const [announcePromptId, setAnnouncePromptId] = useState<string | null>(null);

  const roleOptions: AutocompleteOption[] = useMemo(
    () =>
      resources.roles.map((r) => ({
        id: r.id,
        label: `@${r.name}`,
        colorHex: r.colorHex,
        iconUrl: r.iconUrl,
        unicodeEmoji: r.unicodeEmoji,
        kind: 'role',
      })),
    [resources.roles]
  );

  const memberOptions: AutocompleteOption[] = useMemo(
    () =>
      resources.members.map((m) => ({
        id: m.id,
        label: m.displayName,
        subtitle: `@${m.username}`,
        iconUrl: m.avatarUrl,
        colorHex: m.colorHex,
        kind: 'user',
      })),
    [resources.members]
  );

  const categoryOptions: AutocompleteOption[] = useMemo(
    () =>
      resources.categories.map((c) => ({
        id: c.id,
        label: c.name,
        kind: 'category',
      })),
    [resources.categories]
  );

  const channelOptions: AutocompleteOption[] = useMemo(
    () =>
      resources.channels.map((c) => ({
        id: c.id,
        label: c.name,
        subtitle: c.type === 5 ? t('announce.badge') : undefined,
        kind: 'channel',
      })),
    [resources.channels, t]
  );

  const handleParentChannelChange = (ids: string[]) => {
    const picked = ids[0];
    if (picked && resources.channels.some((c) => c.id === picked && c.type === 5)) {
      setAnnouncePromptId(picked);
      return;
    }
    onChangePanel({ ...panel, parentChannelId: picked });
  };

  return (
    <div className="space-y-6">
      <div className="leon-card rounded-xl p-5 space-y-5">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <button
            type="button"
            onClick={() => {
              onChangePanel({ ...panel, deliveryMode: 'thread' });
              onChangeSettings({ ...settings, defaultDeliveryMode: 'thread' });
            }}
            className={`rounded-xl border p-4 text-left transition ${
              panel.deliveryMode === 'thread'
                ? 'border-[var(--accent)] bg-[var(--bg-elevated)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
            }`}
          >
            <div className="flex items-center gap-2 font-medium text-sm">
              <GitBranch className="w-4 h-4 text-[var(--accent)]" />
              <span>{t('dash.delivery_thread')}</span>
            </div>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {t('dash.delivery_thread_desc')}
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              onChangePanel({ ...panel, deliveryMode: 'category' });
              onChangeSettings({ ...settings, defaultDeliveryMode: 'category' });
            }}
            className={`rounded-xl border p-4 text-left transition ${
              panel.deliveryMode === 'category'
                ? 'border-[var(--accent)] bg-[var(--bg-elevated)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
            }`}
          >
            <div className="flex items-center gap-2 font-medium text-sm">
              <FolderTree className="w-4 h-4 text-[var(--accent)]" />
              <span>{t('dash.delivery_category')}</span>
            </div>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {t('dash.delivery_category_desc')}
            </p>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 text-xs">
          {panel.deliveryMode === 'category' ? (
            <div className="space-y-1.5">
              <label className="font-medium text-[var(--text-secondary)]">
                {t('tickets.server_category')} ({resources.categories.length})
              </label>
              <EntityAutocomplete
                options={categoryOptions}
                selectedIds={panel.categoryId ? [panel.categoryId] : []}
                multiple={false}
                placeholder={t('tickets.select_category')}
                emptyText={t('tickets.no_categories')}
                onChange={(ids) => onChangePanel({ ...panel, categoryId: ids[0] })}
              />
            </div>
          ) : (
            <div className="space-y-1.5">
              <label className="font-medium text-[var(--text-secondary)]">
                {t('tickets.parent_channel')}
              </label>
              <EntityAutocomplete
                options={channelOptions}
                selectedIds={panel.parentChannelId ? [panel.parentChannelId] : []}
                multiple={false}
                placeholder={t('tickets.same_channel')}
                onChange={handleParentChannelChange}
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label className="font-medium text-[var(--text-secondary)]">{t('tickets.log_channel')}</label>
            <EntityAutocomplete
              options={channelOptions}
              selectedIds={panel.logChannelId ? [panel.logChannelId] : []}
              multiple={false}
              placeholder={t('tickets.select_log')}
              onChange={(ids) => onChangePanel({ ...panel, logChannelId: ids[0] })}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="leon-card rounded-xl p-5 space-y-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <ShieldAlert className="w-4 h-4 text-[var(--accent)]" />
              <span>{t('dash.staff_roles')}</span>
            </div>
            <EntityAutocomplete
              options={roleOptions}
              selectedIds={panel.staffRoleIds}
              placeholder={t('tickets.ph_staff_roles')}
              onChange={(staffRoleIds) => onChangePanel({ ...panel, staffRoleIds })}
            />
          </div>

          <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <Users className="w-4 h-4 text-[var(--accent)]" />
              <span>{t('dash.staff_users')}</span>
            </div>
            <EntityAutocomplete
              options={memberOptions}
              selectedIds={panel.staffUserIds}
              placeholder={t('tickets.ph_staff_users')}
              onChange={(staffUserIds) => onChangePanel({ ...panel, staffUserIds })}
            />
          </div>
        </div>

        <div className="leon-card rounded-xl p-5 space-y-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <UserPlus className="w-4 h-4 text-emerald-400" />
              <span>{t('dash.autoadd_roles')}</span>
            </div>
            <EntityAutocomplete
              options={roleOptions}
              selectedIds={panel.autoAddRoleIds}
              placeholder={t('tickets.ph_autoadd_roles')}
              onChange={(autoAddRoleIds) => onChangePanel({ ...panel, autoAddRoleIds })}
            />
          </div>

          <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <UserPlus className="w-4 h-4 text-emerald-400" />
              <span>{t('dash.autoadd_users')}</span>
            </div>
            <EntityAutocomplete
              options={memberOptions}
              selectedIds={panel.autoAddUserIds}
              placeholder={t('tickets.ph_autoadd_users')}
              onChange={(autoAddUserIds) => onChangePanel({ ...panel, autoAddUserIds })}
            />
          </div>

          <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <UserMinus className="w-4 h-4 text-amber-400" />
              <span>{t('dash.exclude_users')}</span>
            </div>
            <EntityAutocomplete
              options={memberOptions}
              selectedIds={panel.excludeAutoAddUserIds}
              placeholder={t('tickets.ph_exclude_users')}
              onChange={(excludeAutoAddUserIds) =>
                onChangePanel({ ...panel, excludeAutoAddUserIds })
              }
            />
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          disabled={saving}
          onClick={onSave}
          className="leon-btn-primary rounded-lg px-5 py-2 text-xs font-medium"
        >
          {saving ? '...' : t('dash.save_settings')}
        </button>
      </div>

      <div className="leon-card rounded-xl p-5 space-y-3">
        <h3 className="text-sm font-medium">{t('tickets.recent_title')} ({tickets.length})</h3>
        {tickets.length === 0 ? (
          <p className="text-xs text-[var(--text-secondary)]">{t('tickets.no_recent')}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[var(--text-muted)] border-b border-[var(--border-subtle)]">
                <tr>
                  <th className="py-2 pr-3">{t('tickets.col_id')}</th>
                  <th className="py-2 pr-3">{t('tickets.col_category')}</th>
                  <th className="py-2 pr-3">{t('tickets.col_mode')}</th>
                  <th className="py-2 pr-3">{t('tickets.col_opener')}</th>
                  <th className="py-2 pr-3">{t('tickets.col_status')}</th>
                  <th className="py-2 pr-3">{t('tickets.col_transcript')}</th>
                </tr>
              </thead>
              <tbody>
                {tickets.map((tk) => (
                  <tr key={tk.ticketId} className="border-b border-[var(--border-subtle)]/50">
                    <td className="py-2 pr-3 font-mono">{tk.ticketId}</td>
                    <td className="py-2 pr-3">{tk.categoryKey}</td>
                    <td className="py-2 pr-3 uppercase">{tk.deliveryMode}</td>
                    <td className="py-2 pr-3 font-mono">{tk.openerId}</td>
                    <td className="py-2 pr-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-medium uppercase ${
                          tk.status === 'open'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-slate-500/20 text-slate-300'
                        }`}
                      >
                        {tk.status}
                      </span>
                    </td>
                    <td className="py-2 pr-3">
                      {tk.transcriptId ? (
                        <Link
                          href={`/transcript/${tk.transcriptId}`}
                          className="inline-flex items-center gap-1 text-[var(--accent-light)] hover:underline"
                        >
                          <span>{tk.transcriptId}</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      ) : (
                        <span className="text-[var(--text-muted)]">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {announcePromptId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
          <div className="leon-card w-full max-w-md rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2.5 text-amber-400">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                {t('announce.modal_title')}
              </h3>
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {t('announce.modal_body')}
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAnnouncePromptId(null)}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-medium"
              >
                {t('dash.confirm_send_no')}
              </button>
              <button
                type="button"
                onClick={() => {
                  onChangePanel({ ...panel, deliveryMode: 'category' });
                  onChangeSettings({ ...settings, defaultDeliveryMode: 'category' });
                  setAnnouncePromptId(null);
                }}
                className="leon-btn-primary rounded-lg px-4 py-2 text-xs font-medium"
              >
                {t('announce.modal_switch')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
