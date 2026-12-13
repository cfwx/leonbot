'use client';

import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckSquare,
  CircleDot,
  FileUp,
  Hash,
  ListChecks,
  ListFilter,
  MessageSquare,
  Plus,
  Settings2,
  Shield,
  Trash2,
  Type,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { EmojiDisplay, EmojiPicker } from '@/components/dashboard/EmojiPicker';
import { SelectDropdown } from '@/components/ui/SelectDropdown';
import { ToggleSwitch } from '@/components/ui/ToggleSwitch';
import type {
  GuildEmojiResource,
  ModalChoiceOption,
  ModalFieldConfig,
  ModalFieldKind,
} from '@/lib/types/domain';

interface ModalFormStudioProps {
  enabled: boolean;
  title: string;
  fields: ModalFieldConfig[];
  serverEmojis: GuildEmojiResource[];
  fallbackTitle: string;
  headerTitle: string;
  headerDesc: string;
  showToggle?: boolean;
  onChange: (next: {
    enabled: boolean;
    title: string;
    fields: ModalFieldConfig[];
  }) => void;
}

const MODAL_KINDS: ModalFieldKind[] = [
  'text_input',
  'string_select',
  'user_select',
  'role_select',
  'channel_select',
  'mentionable_select',
  'radio_group',
  'checkbox_group',
  'checkbox',
  'file_upload',
  'text_display',
];

function kindIcon(kind: ModalFieldKind) {
  if (kind === 'text_input') return Type;
  if (kind === 'string_select') return ListFilter;
  if (kind === 'user_select') return UserCheck;
  if (kind === 'role_select') return Shield;
  if (kind === 'channel_select') return Hash;
  if (kind === 'mentionable_select') return Users;
  if (kind === 'radio_group') return CircleDot;
  if (kind === 'checkbox_group') return ListChecks;
  if (kind === 'checkbox') return CheckSquare;
  if (kind === 'file_upload') return FileUp;
  return MessageSquare;
}

function makeChoiceOption(index: number): ModalChoiceOption {
  const uid = Math.random().toString(36).slice(2, 7);
  return {
    id: `opt_${uid}`,
    label: `Option ${index + 1}`,
    value: `option_${index + 1}`,
    description: '',
    isDefault: false,
  };
}

function createModalField(kind: ModalFieldKind, defaultLabel: string): ModalFieldConfig {
  const uid = Math.random().toString(36).slice(2, 8);
  const base: ModalFieldConfig = {
    id: `fld_${uid}`,
    kind,
    label: defaultLabel,
    description: '',
    placeholder: '',
    required: kind !== 'text_display' && kind !== 'checkbox',
  };
  if (kind === 'text_input') {
    base.textStyle = 'paragraph';
    base.placeholder = '...';
    base.minLength = 5;
    base.maxLength = 1000;
  } else if (kind === 'string_select') {
    base.placeholder = '...';
    base.minValues = 1;
    base.maxValues = 1;
    base.options = [makeChoiceOption(0), makeChoiceOption(1)];
  } else if (kind === 'radio_group') {
    base.options = [makeChoiceOption(0), makeChoiceOption(1)];
    base.options[0].isDefault = true;
  } else if (kind === 'checkbox_group') {
    base.minValues = 0;
    base.maxValues = 2;
    base.options = [makeChoiceOption(0), makeChoiceOption(1)];
  } else if (kind === 'checkbox') {
    base.defaultChecked = false;
  } else if (kind === 'file_upload') {
    base.minValues = 1;
    base.maxValues = 3;
  } else if (kind === 'text_display') {
    base.content = defaultLabel;
    base.required = false;
  } else {
    base.minValues = 1;
    base.maxValues = 1;
  }
  return base;
}

export function ModalFormStudio({
  enabled,
  title,
  fields,
  serverEmojis,
  fallbackTitle,
  headerTitle,
  headerDesc,
  showToggle = true,
  onChange,
}: ModalFormStudioProps) {
  const { t } = useApp();
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(
    fields[0]?.id || null
  );

  const activeField =
    fields.find((f) => f.id === selectedFieldId) || fields[0] || null;

  const updateFields = (nextFields: ModalFieldConfig[]) => {
    onChange({ enabled, title, fields: nextFields.slice(0, 5) });
  };

  const addField = (kind: ModalFieldKind) => {
    if (fields.length >= 5) return;
    const defaultLabel = t(`modal.kind_${kind}` as Parameters<typeof t>[0]);
    const created = createModalField(kind, defaultLabel);
    const next = [...fields, created];
    updateFields(next);
    setSelectedFieldId(created.id);
  };

  const moveField = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= fields.length) return;
    const next = [...fields];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    updateFields(next);
  };

  const patchField = (fieldId: string, patch: Partial<ModalFieldConfig>) => {
    updateFields(fields.map((f) => (f.id === fieldId ? { ...f, ...patch } : f)));
  };

  const deleteField = (fieldId: string) => {
    const next = fields.filter((f) => f.id !== fieldId);
    updateFields(next);
    if (selectedFieldId === fieldId) {
      setSelectedFieldId(next[0]?.id || null);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
      <div className="leon-card rounded-xl space-y-4 p-4 xl:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
          <div>
            <div className="text-sm font-semibold text-[var(--text-primary)]">
              {headerTitle}
            </div>
            <div className="text-xs text-[var(--text-muted)]">{headerDesc}</div>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-[var(--bg-elevated)] px-2 py-1 font-mono text-[11px] text-[var(--text-secondary)]">
              {fields.length}/5 {t('modal.components_count')}
            </span>
            {showToggle && (
              <ToggleSwitch
                checked={enabled}
                onChange={(nextEnabled) =>
                  onChange({ enabled: nextEnabled, title, fields })
                }
                ariaLabel={headerTitle}
              />
            )}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
            {t('modal.title_label')}
          </label>
          <input
            type="text"
            maxLength={45}
            value={title}
            placeholder={fallbackTitle}
            onChange={(e) =>
              onChange({ enabled, title: e.target.value, fields })
            }
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
          />
        </div>

        <div className="rounded-xl border border-[#2b2d31] bg-[#313338] p-4 text-[#dbdee1] shadow-inner">
          <div className="mb-3 flex items-center justify-between border-b border-[#3f4147] pb-2.5">
            <span className="text-sm font-semibold text-white">
              {title || fallbackTitle}
            </span>
            <X className="h-4 w-4 text-[#b5bac1]" />
          </div>

          {!enabled && (
            <div className="mb-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-300">
              {t('modal.disabled_banner')}
            </div>
          )}

          {fields.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#4e5058] px-4 py-8 text-center text-xs text-[#949ba4]">
              {t('modal.empty_fields')}
            </div>
          ) : (
            <div className="space-y-3">
              {fields.map((fld, idx) => {
                const isSelected = activeField?.id === fld.id;
                const Icon = kindIcon(fld.kind);
                return (
                  <div
                    key={fld.id}
                    onClick={() => setSelectedFieldId(fld.id)}
                    className={`group relative cursor-pointer rounded-lg border p-3 transition ${
                      isSelected
                        ? 'border-[#5865f2] bg-[#2b2d31]'
                        : 'border-[#3f4147] bg-[#2b2d31]/65 hover:border-[#4e5058]'
                    }`}
                  >
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#f2f3f5]">
                        <Icon className="h-3.5 w-3.5 text-[#949ba4]" />
                        <span>
                          {fld.kind === 'text_display'
                            ? fld.label || t('modal.kind_text_display')
                            : fld.label}
                        </span>
                        {fld.required && fld.kind !== 'text_display' && (
                          <span className="text-red-400">*</span>
                        )}
                      </div>
                      <div className="flex items-center gap-1 opacity-85 group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            moveField(idx, -1);
                          }}
                          disabled={idx === 0}
                          className="rounded p-1 text-[#b5bac1] hover:bg-[#3f4147] disabled:opacity-30"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            moveField(idx, 1);
                          }}
                          disabled={idx === fields.length - 1}
                          className="rounded p-1 text-[#b5bac1] hover:bg-[#3f4147] disabled:opacity-30"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteField(fld.id);
                          }}
                          className="rounded p-1 text-[#b5bac1] hover:bg-red-500/20 hover:text-red-400"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>

                    {fld.description && fld.kind !== 'text_display' && (
                      <div className="mb-1.5 text-[11px] text-[#949ba4]">
                        {fld.description}
                      </div>
                    )}

                    {fld.kind === 'text_input' && (
                      <div
                        className={`rounded bg-[#1e1f22] px-2.5 py-2 text-xs text-[#949ba4] ${
                          fld.textStyle === 'paragraph' ? 'min-h-[54px]' : ''
                        }`}
                      >
                        {fld.defaultValue || fld.placeholder || '...'}
                      </div>
                    )}

                    {(fld.kind === 'string_select' ||
                      fld.kind === 'user_select' ||
                      fld.kind === 'role_select' ||
                      fld.kind === 'channel_select' ||
                      fld.kind === 'mentionable_select') && (
                      <div className="flex items-center justify-between rounded bg-[#1e1f22] px-2.5 py-2 text-xs text-[#949ba4]">
                        <span>
                          {fld.placeholder ||
                            t(`modal.kind_${fld.kind}` as Parameters<typeof t>[0])}
                        </span>
                        <span className="text-[10px]">
                          {fld.kind === 'string_select'
                            ? `${(fld.options || []).length} ${t('modal.choices_count')}`
                            : 'Discord'}
                        </span>
                      </div>
                    )}

                    {(fld.kind === 'radio_group' || fld.kind === 'checkbox_group') && (
                      <div className="space-y-1.5">
                        {(fld.options || []).map((opt) => (
                          <div
                            key={opt.id}
                            className="flex items-center gap-2 rounded bg-[#1e1f22] px-2.5 py-1.5 text-xs text-[#dbdee1]"
                          >
                            <span
                              className={`h-3.5 w-3.5 border border-[#b5bac1] ${
                                fld.kind === 'radio_group' ? 'rounded-full' : 'rounded'
                              } ${opt.isDefault ? 'border-[#5865f2] bg-[#5865f2]' : ''}`}
                            />
                            <span>{opt.label}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {fld.kind === 'checkbox' && (
                      <div className="flex items-center gap-2 rounded bg-[#1e1f22] px-2.5 py-1.5 text-xs text-[#dbdee1]">
                        <span
                          className={`h-3.5 w-3.5 rounded border border-[#b5bac1] ${
                            fld.defaultChecked ? 'border-[#5865f2] bg-[#5865f2]' : ''
                          }`}
                        />
                        <span>{fld.label}</span>
                      </div>
                    )}

                    {fld.kind === 'file_upload' && (
                      <div className="rounded border border-dashed border-[#4e5058] bg-[#1e1f22] px-3 py-3 text-center text-[11px] text-[#949ba4]">
                        {t('modal.upload_preview', { max: fld.maxValues || 1 })}
                      </div>
                    )}

                    {fld.kind === 'text_display' && (
                      <div className="whitespace-pre-wrap text-xs text-[#dbdee1]">
                        {fld.content || ''}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-4 flex justify-end gap-2 border-t border-[#3f4147] pt-3">
            <span className="rounded px-3 py-1.5 text-xs font-medium text-[#b5bac1]">
              {t('modal.cancel_preview')}
            </span>
            <span className="rounded bg-[#5865f2] px-4 py-1.5 text-xs font-semibold text-white">
              {t('modal.submit_preview')}
            </span>
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-medium text-[var(--text-secondary)]">
            {t('modal.add_component')}
          </div>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {MODAL_KINDS.map((kind) => {
              const Icon = kindIcon(kind);
              return (
                <button
                  key={kind}
                  type="button"
                  disabled={fields.length >= 5}
                  onClick={() => addField(kind)}
                  className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-2 text-left transition hover:border-[var(--border-strong)] disabled:opacity-40"
                >
                  <Icon className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                  <div className="min-w-0">
                    <div className="truncate text-[11px] font-medium text-[var(--text-primary)]">
                      {t(`modal.kind_${kind}` as Parameters<typeof t>[0])}
                    </div>
                    <div className="truncate text-[10px] text-[var(--text-muted)]">
                      {t(`modal.hint_${kind}` as Parameters<typeof t>[0])}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="leon-card rounded-xl space-y-4 p-4 xl:col-span-5">
        <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-3">
          <Settings2 className="h-4 w-4 text-[var(--accent)]" />
          <div className="text-sm font-semibold text-[var(--text-primary)]">
            {t('modal.inspector_title')}
          </div>
        </div>

        {!activeField ? (
          <div className="py-10 text-center text-xs text-[var(--text-muted)]">
            {t('modal.inspector_empty')}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="rounded-lg bg-[var(--bg-elevated)] px-3 py-1.5 font-mono text-[11px] text-[var(--text-secondary)]">
              {t(`modal.kind_${activeField.kind}` as Parameters<typeof t>[0])}
            </div>

            {activeField.kind === 'text_display' ? (
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                  {t('modal.display_content')}
                </label>
                <textarea
                  rows={4}
                  value={activeField.content || ''}
                  onChange={(e) =>
                    patchField(activeField.id, { content: e.target.value })
                  }
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                />
              </div>
            ) : (
              <>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                    {t('modal.field_label')}
                  </label>
                  <input
                    type="text"
                    maxLength={45}
                    value={activeField.label}
                    onChange={(e) =>
                      patchField(activeField.id, { label: e.target.value })
                    }
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                    {t('modal.field_desc')}
                  </label>
                  <input
                    type="text"
                    maxLength={100}
                    value={activeField.description || ''}
                    onChange={(e) =>
                      patchField(activeField.id, { description: e.target.value })
                    }
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>

                <div className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2">
                  <span className="text-xs text-[var(--text-primary)]">
                    {t('modal.required')}
                  </span>
                  <ToggleSwitch
                    checked={Boolean(activeField.required)}
                    onChange={(checked) =>
                      patchField(activeField.id, { required: checked })
                    }
                  />
                </div>
              </>
            )}

            {activeField.kind === 'text_input' && (
              <>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                    {t('modal.text_style')}
                  </label>
                  <SelectDropdown
                    value={activeField.textStyle || 'paragraph'}
                    options={[
                      { value: 'short', label: t('modal.style_short') },
                      { value: 'paragraph', label: t('modal.style_paragraph') },
                    ]}
                    onChange={(val) =>
                      patchField(activeField.id, {
                        textStyle: val as 'short' | 'paragraph',
                      })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                    {t('modal.placeholder')}
                  </label>
                  <input
                    type="text"
                    maxLength={100}
                    value={activeField.placeholder || ''}
                    onChange={(e) =>
                      patchField(activeField.id, { placeholder: e.target.value })
                    }
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                    {t('modal.default_value')}
                  </label>
                  <input
                    type="text"
                    maxLength={1000}
                    value={activeField.defaultValue || ''}
                    onChange={(e) =>
                      patchField(activeField.id, { defaultValue: e.target.value })
                    }
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                      {t('modal.min_len')}
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={4000}
                      value={activeField.minLength ?? 0}
                      onChange={(e) =>
                        patchField(activeField.id, {
                          minLength: Number(e.target.value || 0),
                        })
                      }
                      className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                      {t('modal.max_len')}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={4000}
                      value={activeField.maxLength ?? 1000}
                      onChange={(e) =>
                        patchField(activeField.id, {
                          maxLength: Number(e.target.value || 1000),
                        })
                      }
                      className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none"
                    />
                  </div>
                </div>
              </>
            )}

            {activeField.kind === 'checkbox' && (
              <div className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2">
                <span className="text-xs text-[var(--text-primary)]">
                  {t('modal.default_checked')}
                </span>
                <ToggleSwitch
                  checked={Boolean(activeField.defaultChecked)}
                  onChange={(checked) =>
                    patchField(activeField.id, { defaultChecked: checked })
                  }
                />
              </div>
            )}

            {(activeField.kind === 'string_select' ||
              activeField.kind === 'user_select' ||
              activeField.kind === 'role_select' ||
              activeField.kind === 'channel_select' ||
              activeField.kind === 'mentionable_select' ||
              activeField.kind === 'file_upload' ||
              activeField.kind === 'checkbox_group') && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                    {t('modal.min_select')}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={25}
                    value={activeField.minValues ?? 1}
                    onChange={(e) =>
                      patchField(activeField.id, {
                        minValues: Number(e.target.value || 0),
                      })
                    }
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                    {t('modal.max_select')}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={25}
                    value={activeField.maxValues ?? 1}
                    onChange={(e) =>
                      patchField(activeField.id, {
                        maxValues: Number(e.target.value || 1),
                      })
                    }
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none"
                  />
                </div>
              </div>
            )}

            {(activeField.kind === 'string_select' ||
              activeField.kind === 'user_select' ||
              activeField.kind === 'role_select' ||
              activeField.kind === 'channel_select' ||
              activeField.kind === 'mentionable_select') && (
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                  {t('modal.placeholder')}
                </label>
                <input
                  type="text"
                  value={activeField.placeholder || ''}
                  onChange={(e) =>
                    patchField(activeField.id, { placeholder: e.target.value })
                  }
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none"
                />
              </div>
            )}

            {(activeField.kind === 'string_select' ||
              activeField.kind === 'radio_group' ||
              activeField.kind === 'checkbox_group') && (
              <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[var(--text-primary)]">
                    {t('modal.choices')} ({(activeField.options || []).length})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const opts = activeField.options || [];
                      if (opts.length >= 25) return;
                      patchField(activeField.id, {
                        options: [...opts, makeChoiceOption(opts.length)],
                      });
                    }}
                    className="inline-flex items-center gap-1 rounded bg-[var(--bg-elevated)] px-2 py-1 text-[11px] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                  >
                    <Plus className="h-3 w-3" />
                    {t('modal.add_choice')}
                  </button>
                </div>

                <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                  {(activeField.options || []).map((opt) => (
                    <div
                      key={opt.id}
                      className="space-y-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5"
                    >
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={opt.label}
                          placeholder={t('modal.field_label')}
                          onChange={(e) =>
                            patchField(activeField.id, {
                              options: (activeField.options || []).map((o) =>
                                o.id === opt.id ? { ...o, label: e.target.value } : o
                              ),
                            })
                          }
                          className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-xs text-[var(--text-primary)] outline-none"
                        />
                        <input
                          type="text"
                          value={opt.value}
                          placeholder={t('modal.choice_value')}
                          onChange={(e) =>
                            patchField(activeField.id, {
                              options: (activeField.options || []).map((o) =>
                                o.id === opt.id ? { ...o, value: e.target.value } : o
                              ),
                            })
                          }
                          className="w-28 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 font-mono text-[11px] text-[var(--text-primary)] outline-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            patchField(activeField.id, {
                              options: (activeField.options || []).filter(
                                (o) => o.id !== opt.id
                              ),
                            })
                          }
                          className="rounded p-1 text-[var(--text-muted)] hover:bg-red-500/15 hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <input
                        type="text"
                        value={opt.description || ''}
                        placeholder={t('modal.field_desc')}
                        onChange={(e) =>
                          patchField(activeField.id, {
                            options: (activeField.options || []).map((o) =>
                              o.id === opt.id
                                ? { ...o, description: e.target.value }
                                : o
                            ),
                          })
                        }
                        className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] text-[var(--text-secondary)] outline-none"
                      />

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        {activeField.kind === 'string_select' ? (
                          <div className="flex items-center gap-1.5">
                            {opt.emoji && <EmojiDisplay value={opt.emoji} size={14} />}
                            <EmojiPicker
                              value={opt.emoji || ''}
                              serverEmojis={serverEmojis}
                              onChange={(em) =>
                                patchField(activeField.id, {
                                  options: (activeField.options || []).map((o) =>
                                    o.id === opt.id ? { ...o, emoji: em } : o
                                  ),
                                })
                              }
                            />
                          </div>
                        ) : (
                          <span />
                        )}
                        <label className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                          <ToggleSwitch
                            checked={Boolean(opt.isDefault)}
                            onChange={(checked) =>
                              patchField(activeField.id, {
                                options: (activeField.options || []).map((o) => {
                                  if (activeField.kind === 'radio_group' && checked) {
                                    return { ...o, isDefault: o.id === opt.id };
                                  }
                                  return o.id === opt.id
                                    ? { ...o, isDefault: checked }
                                    : o;
                                }),
                              })
                            }
                          />
                          {t('modal.choice_default')}
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
