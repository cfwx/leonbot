'use client';

import { useState } from 'react';
import {
  Layers,
  MessageSquareText,
  Plus,
  Route,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { EntityAutocomplete, type AutocompleteOption } from '@/components/dashboard/EntityAutocomplete';
import { ModalFormStudio } from '@/components/dashboard/ModalFormStudio';
import { TicketControlsEditor } from '@/components/dashboard/TicketControlsEditor';
import { TicketMessagesEditor } from '@/components/dashboard/TicketMessagesEditor';
import { ColorPickerPanel } from '@/components/ui/ColorPickerPanel';
import { SelectDropdown, type SelectDropdownOption } from '@/components/ui/SelectDropdown';
import { ToggleSwitch } from '@/components/ui/ToggleSwitch';
import type {
  GuildResources,
  PlanLimits,
  TicketCategory,
  TicketDeliveryMode,
  TicketMessageTemplate,
  TicketPanelDocument,
} from '@/lib/types/domain';

interface CategoryModalEditorProps {
  panel: TicketPanelDocument;
  resources: GuildResources | null;
  limits: PlanLimits;
  serverName: string;
  initialCategoryKey?: string;
  cooldownSeconds?: number;
  saving?: boolean;
  onOpenPlans: () => void;
  onSave?: () => Promise<void>;
  onChange: (next: TicketPanelDocument) => void;
}

function defaultWelcomeTemplate(): TicketMessageTemplate {
  return {
    mode: 'v2',
    accentColor: '#5865f2',
    title: '{category}',
    body: 'Hello {user}, welcome to **{category}**.\n\n**Form Responses**\n{form.answers}',
    footer: 'Leon Support',
  };
}

export function CategoryModalEditor({
  panel,
  resources,
  limits,
  serverName,
  initialCategoryKey,
  cooldownSeconds = 0,
  saving = false,
  onOpenPlans,
  onSave,
  onChange,
}: CategoryModalEditorProps) {
  const { t } = useApp();
  const categories = panel.categories.length > 0 ? panel.categories : [];
  const [selectedKey, setSelectedKey] = useState<string>(
    initialCategoryKey || categories[0]?.key || 'support'
  );
  const [innerTab, setInnerTab] = useState<
    'modal' | 'routing' | 'welcome' | 'controls' | 'messages'
  >('modal');

  const activeCategory: TicketCategory =
    categories.find((c) => c.key === selectedKey) ||
    categories[0] || {
      key: 'support',
      label: 'Support',
      description: 'General help',
      welcomeTitle: 'Support Ticket',
      welcomeMessage: 'Describe how staff can help you.',
    };

  const modalMode: 'inherit' | 'custom' | 'disabled' =
    activeCategory.modalMode ||
    (activeCategory.modalEnabled ? 'custom' : 'inherit');

  const patchCategory = (patch: Partial<TicketCategory>) => {
    const exists = panel.categories.some((c) => c.key === activeCategory.key);
    const nextCategories = exists
      ? panel.categories.map((cat) =>
          cat.key === activeCategory.key ? { ...cat, ...patch } : cat
        )
      : [...panel.categories, { ...activeCategory, ...patch }];
    onChange({
      ...panel,
      categories: nextCategories,
    });
  };

  const addCategory = () => {
    const uid = Math.random().toString(36).slice(2, 6);
    const nextKey = `option_${uid}`;
    const created: TicketCategory = {
      key: nextKey,
      label: `Option ${categories.length + 1}`,
      description: '',
      welcomeTitle: `Option ${categories.length + 1}`,
      welcomeMessage: 'Welcome {user}! Support will reply shortly.\n\n{form.answers}',
      modalMode: 'inherit',
      modalEnabled: false,
      modalTitle: '',
      modalFields: [],
    };
    onChange({
      ...panel,
      categories: [...panel.categories, created],
    });
    setSelectedKey(nextKey);
  };

  const removeCategory = (key: string) => {
    if (panel.categories.length <= 1) return;
    const filtered = panel.categories.filter((c) => c.key !== key);
    onChange({
      ...panel,
      categories: filtered,
    });
    if (selectedKey === key && filtered[0]) {
      setSelectedKey(filtered[0].key);
    }
  };

  const categoryChannelOptions: SelectDropdownOption[] = [
    { value: '', label: t('options.inherit_category') },
    ...(resources?.categories || []).map((c) => ({
      value: c.id,
      label: c.name,
    })),
  ];

  const textChannelOptions: SelectDropdownOption[] = [
    { value: '', label: t('options.inherit_panel_channel') },
    ...(resources?.channels || []).map((c) => ({
      value: c.id,
      label: `#${c.name}`,
    })),
  ];

  const logChannelOptions: SelectDropdownOption[] = [
    { value: '', label: t('options.inherit_log') },
    ...(resources?.channels || []).map((c) => ({
      value: c.id,
      label: `#${c.name}`,
    })),
  ];

  const roleOptions: AutocompleteOption[] = (resources?.roles || []).map((r) => ({
    id: r.id,
    label: `@${r.name}`,
    colorHex: r.colorHex,
    kind: 'role',
  }));

  const memberOptions: AutocompleteOption[] = (resources?.members || []).map((m) => ({
    id: m.id,
    label: m.displayName || m.username,
    subtitle: `@${m.username}`,
    iconUrl: m.avatarUrl,
    colorHex: m.colorHex,
    kind: 'user',
  }));

  const deliveryOptions: SelectDropdownOption[] = [
    { value: 'inherit', label: t('options.delivery_inherit') },
    { value: 'thread', label: t('options.delivery_thread') },
    { value: 'category', label: t('options.delivery_category') },
  ];

  const modalModeOptions: SelectDropdownOption[] = [
    { value: 'inherit', label: t('options.modal_mode_inherit') },
    { value: 'custom', label: t('options.modal_mode_custom') },
    { value: 'disabled', label: t('options.modal_mode_disabled') },
  ];

  const welcomeTpl = activeCategory.welcomeTemplate || defaultWelcomeTemplate();

  return (
    <div className="space-y-4">
      <div className="leon-card rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              {t('options.studioTitle')}
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              {t('options.studioDesc')}
            </p>
          </div>
          <button
            type="button"
            onClick={addCategory}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
          >
            <Plus className="h-3.5 w-3.5" />
            {t('options.newOption')}
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => {
            const active = cat.key === activeCategory.key;
            const catModalMode =
              cat.modalMode || (cat.modalEnabled ? 'custom' : 'inherit');
            return (
              <div
                key={cat.key}
                className={`group inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs transition ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent)]/12 text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedKey(cat.key)}
                  className="inline-flex items-center gap-2 font-medium"
                >
                  <span>{cat.label || cat.key}</span>
                  {catModalMode === 'custom' && (
                    <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-300">
                      {t('options.badge_modal')} {(cat.modalFields || []).length}/5
                    </span>
                  )}
                  {catModalMode === 'disabled' && (
                    <span className="rounded bg-red-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-red-300">
                      {t('options.badge_modal_off')}
                    </span>
                  )}
                </button>
                {categories.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeCategory(cat.key)}
                    className="rounded p-0.5 text-[var(--text-muted)] opacity-60 hover:bg-red-500/15 hover:text-red-400 hover:opacity-100"
                    title={t('options.delete_option')}
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-[var(--border-subtle)] pt-3 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
              {t('options.option_label')}
            </label>
            <input
              type="text"
              value={activeCategory.label}
              onChange={(e) => patchCategory({ label: e.target.value })}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
              {t('options.internal_key')}
            </label>
            <input
              type="text"
              value={activeCategory.key}
              disabled
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono text-xs text-[var(--text-muted)] outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
              {t('options.option_desc')}
            </label>
            <input
              type="text"
              value={activeCategory.description}
              onChange={(e) => patchCategory({ description: e.target.value })}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5">
        <button
          type="button"
          onClick={() => setInnerTab('modal')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
            innerTab === 'modal'
              ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]'
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          {t('options.tabModal')}
        </button>
        <button
          type="button"
          onClick={() => setInnerTab('routing')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
            innerTab === 'routing'
              ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]'
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
          }`}
        >
          <Route className="h-3.5 w-3.5" />
          {t('options.tabRouting')}
        </button>
        <button
          type="button"
          onClick={() => setInnerTab('welcome')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
            innerTab === 'welcome'
              ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]'
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          {t('options.tabWelcome')}
        </button>
        <button
          type="button"
          onClick={() => setInnerTab('controls')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
            innerTab === 'controls'
              ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]'
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          {t('options.tabControls')}
        </button>
        <button
          type="button"
          onClick={() => setInnerTab('messages')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
            innerTab === 'messages'
              ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]'
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
          }`}
        >
          <MessageSquareText className="h-3.5 w-3.5" />
          {t('options.tabMessages')}
        </button>
      </div>

      {innerTab === 'modal' && (
        <div className="space-y-4">
          <div className="leon-card rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-[var(--text-primary)]">
                  {t('options.modal_mode_title')}
                </div>
                <div className="text-xs text-[var(--text-muted)]">
                  {t('options.modal_mode_desc')}
                </div>
              </div>
              <SelectDropdown
                value={modalMode}
                options={modalModeOptions}
                onChange={(val) => {
                  const nextMode = val as 'inherit' | 'custom' | 'disabled';
                  patchCategory({
                    modalMode: nextMode,
                    modalEnabled: nextMode === 'custom',
                  });
                }}
                className="w-72"
              />
            </div>

            {modalMode === 'inherit' && (
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
                {t('options.modal_inherit_info')}
              </div>
            )}

            {modalMode === 'disabled' && (
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-300">
                {t('options.modal_disabled_info')}
              </div>
            )}
          </div>

          {modalMode === 'custom' && (
            <ModalFormStudio
              key={`${activeCategory.key}_modal`}
              enabled
              showToggle={false}
              title={activeCategory.modalTitle || ''}
              fields={activeCategory.modalFields || []}
              serverEmojis={resources?.emojis || []}
              fallbackTitle={activeCategory.label || 'Ticket'}
              headerTitle={t('modal.option_title')}
              headerDesc={t('modal.option_desc')}
              onChange={({ title, fields }) =>
                patchCategory({
                  modalMode: 'custom',
                  modalEnabled: true,
                  modalTitle: title,
                  modalFields: fields,
                })
              }
            />
          )}
        </div>
      )}

      {innerTab === 'routing' && (
        <div className="leon-card rounded-xl space-y-4 p-4">
          <div>
            <h4 className="text-sm font-semibold text-[var(--text-primary)]">
              {t('options.routing_title')}
            </h4>
            <p className="text-xs text-[var(--text-muted)]">
              {t('options.routing_desc', { label: activeCategory.label || activeCategory.key })}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                {t('options.name_pattern')}
              </label>
              <input
                type="text"
                value={activeCategory.ticketNamePattern || ''}
                placeholder="ticket-{num}-{user}"
                onChange={(e) =>
                  patchCategory({ ticketNamePattern: e.target.value })
                }
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              />
              <div className="mt-1.5 flex flex-wrap gap-1">
                {['{num}', '{user}', '{userid}', '{category}'].map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() =>
                      patchCategory({
                        ticketNamePattern: `${activeCategory.ticketNamePattern || ''}${tag}`,
                      })
                    }
                    className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                {t('options.delivery_mode')}
              </label>
              <SelectDropdown
                value={activeCategory.deliveryMode || 'inherit'}
                options={deliveryOptions}
                onChange={(val) =>
                  patchCategory({
                    deliveryMode: val as 'inherit' | TicketDeliveryMode,
                  })
                }
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                {t('options.category_override')}
              </label>
              <SelectDropdown
                value={activeCategory.categoryId || ''}
                options={categoryChannelOptions}
                onChange={(val) => patchCategory({ categoryId: val || undefined })}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                {t('options.parent_override')}
              </label>
              <SelectDropdown
                value={activeCategory.parentChannelId || ''}
                options={textChannelOptions}
                onChange={(val) =>
                  patchCategory({ parentChannelId: val || undefined })
                }
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                {t('options.log_override')}
              </label>
              <SelectDropdown
                value={activeCategory.logChannelId || ''}
                options={logChannelOptions}
                onChange={(val) => patchCategory({ logChannelId: val || undefined })}
              />
            </div>

            <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5">
              <div>
                <div className="text-xs font-medium text-[var(--text-primary)]">
                  {t('options.ping_staff')}
                </div>
                <div className="text-[11px] text-[var(--text-muted)]">
                  {t('options.ping_staff_desc')}
                </div>
              </div>
              <ToggleSwitch
                checked={Boolean(activeCategory.pingStaffOnOpen)}
                onChange={(checked) =>
                  patchCategory({ pingStaffOnOpen: checked })
                }
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                {t('options.extra_staff_roles')}
              </label>
              <EntityAutocomplete
                options={roleOptions}
                selectedIds={activeCategory.staffRoleIds || []}
                multiple
                placeholder={t('options.search_roles')}
                onChange={(ids) => patchCategory({ staffRoleIds: ids })}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                {t('options.auto_add_roles')}
              </label>
              <EntityAutocomplete
                options={roleOptions}
                selectedIds={activeCategory.autoAddRoleIds || []}
                multiple
                placeholder={t('options.search_roles')}
                onChange={(ids) => patchCategory({ autoAddRoleIds: ids })}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                {t('options.auto_add_users')}
              </label>
              <EntityAutocomplete
                options={memberOptions}
                selectedIds={activeCategory.autoAddUserIds || []}
                multiple
                placeholder={t('options.search_users')}
                onChange={(ids) => patchCategory({ autoAddUserIds: ids })}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                {t('options.exclude_users')}
              </label>
              <EntityAutocomplete
                options={memberOptions}
                selectedIds={activeCategory.excludeAutoAddUserIds || []}
                multiple
                placeholder={t('options.search_users')}
                onChange={(ids) => patchCategory({ excludeAutoAddUserIds: ids })}
              />
            </div>
          </div>
        </div>
      )}

      {innerTab === 'welcome' && (
        <div className="leon-card rounded-xl space-y-4 p-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                {t('options.welcome_title')}
              </label>
              <input
                type="text"
                value={activeCategory.welcomeTitle}
                onChange={(e) =>
                  patchCategory({ welcomeTitle: e.target.value })
                }
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none"
              />
            </div>
            <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2">
              <div>
                <div className="text-xs font-medium text-[var(--text-primary)]">
                  {t('options.custom_welcome_toggle')}
                </div>
                <div className="text-[11px] text-[var(--text-muted)]">
                  {t('options.custom_welcome_desc', { label: activeCategory.label || activeCategory.key })}
                </div>
              </div>
              <ToggleSwitch
                checked={Boolean(activeCategory.useCustomWelcome)}
                onChange={(checked) =>
                  patchCategory({
                    useCustomWelcome: checked,
                    welcomeTemplate:
                      activeCategory.welcomeTemplate || defaultWelcomeTemplate(),
                  })
                }
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              {t('options.simple_welcome')}
            </label>
            <textarea
              rows={3}
              value={activeCategory.welcomeMessage}
              onChange={(e) =>
                patchCategory({ welcomeMessage: e.target.value })
              }
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none"
            />
          </div>

          {activeCategory.useCustomWelcome && (
            <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                    {t('options.template_format')}
                  </label>
                  <SelectDropdown
                    value={welcomeTpl.mode}
                    options={[
                      { value: 'v2', label: t('dash.mode_container') },
                      { value: 'embed', label: t('dash.mode_embed') },
                      { value: 'content', label: t('dash.mode_text') },
                    ]}
                    onChange={(val) =>
                      patchCategory({
                        welcomeTemplate: {
                          ...welcomeTpl,
                          mode: val as 'v2' | 'embed' | 'content',
                        },
                      })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                    {t('messages.accent_color')}
                  </label>
                  <ColorPickerPanel
                    value={welcomeTpl.accentColor}
                    onChange={(color) =>
                      patchCategory({
                        welcomeTemplate: {
                          ...welcomeTpl,
                          accentColor: color,
                        },
                      })
                    }
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                  {t('options.rich_welcome_title')}
                </label>
                <input
                  type="text"
                  value={welcomeTpl.title}
                  onChange={(e) =>
                    patchCategory({
                      welcomeTemplate: {
                        ...welcomeTpl,
                        title: e.target.value,
                      },
                    })
                  }
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                  {t('options.rich_welcome_body')}
                </label>
                <textarea
                  rows={4}
                  value={welcomeTpl.body}
                  onChange={(e) =>
                    patchCategory({
                      welcomeTemplate: {
                        ...welcomeTpl,
                        body: e.target.value,
                      },
                    })
                  }
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {innerTab === 'controls' && (
        <TicketControlsEditor
          key={`${activeCategory.key}_ctrl`}
          value={activeCategory.ticketControls || panel.ticketControls}
          serverEmojis={resources?.emojis || []}
          cooldownSeconds={cooldownSeconds}
          saving={saving}
          canUseAutoFill={limits.allowCustomMessages}
          onOpenPlans={onOpenPlans}
          isPanelScope
          scopeTitle={t('options.override_controls_title')}
          scopeDesc={t('options.override_controls_desc', { label: activeCategory.label || activeCategory.key })}
          useOverride={Boolean(activeCategory.useCustomControls)}
          onToggleOverride={(useCustomControls) =>
            patchCategory({ useCustomControls })
          }
          onChange={(ticketControls) => patchCategory({ ticketControls })}
          onSave={onSave}
        />
      )}

      {innerTab === 'messages' && (
        <TicketMessagesEditor
          key={`${activeCategory.key}_msgs`}
          serverName={serverName}
          serverEmojis={resources?.emojis || []}
          value={activeCategory.ticketMessages || panel.ticketMessages}
          limits={limits}
          cooldownSeconds={cooldownSeconds}
          isPanelScope
          useOverride={Boolean(activeCategory.useCustomMessages)}
          onToggleOverride={(useCustomMessages) =>
            patchCategory({ useCustomMessages })
          }
          onChange={(ticketMessages) => patchCategory({ ticketMessages })}
          onSave={onSave}
          onOpenPlans={onOpenPlans}
          saving={saving}
        />
      )}
    </div>
  );
}
