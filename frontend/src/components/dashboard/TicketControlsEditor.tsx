'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ChevronDown,
  FileDown,
  FileText,
  Lock,
  Save,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Smile,
  Sparkles,
} from 'lucide-react';
import { EmojiDisplay, EmojiPicker } from '@/components/dashboard/EmojiPicker';
import { ModalFormStudio } from '@/components/dashboard/ModalFormStudio';
import { useApp } from '@/components/providers/AppProvider';
import { ColorPickerPanel } from '@/components/ui/ColorPickerPanel';
import { SelectDropdown, SelectDropdownOption } from '@/components/ui/SelectDropdown';
import { ToggleSwitch } from '@/components/ui/ToggleSwitch';
import type {
  ButtonStyleKind,
  DefaultEmojiPack,
  GuildEmojiResource,
  StaffActionItemConfig,
  StaffActionKey,
  StaffPanelVisualConfig,
  TicketActionButtonConfig,
  TicketControlsConfig,
} from '@/lib/types/domain';

const DEFAULT_STAFF_PANEL_CONFIG: StaffPanelVisualConfig = {
  title: 'Staff Control Panel',
  description: 'Select an action below to manage members, ticket name, claim owner, or export transcript.',
  accentColor: '#5865f2',
  displayMode: 'buttons',
  selectPlaceholder: 'Choose a staff action...',
  actionOrder: [
    'addMember',
    'removeMember',
    'notifyUser',
    'renameTicket',
    'unclaimTicket',
    'downloadHtml',
  ],
  items: {
    addMember: { enabled: true, label: 'Add Member', description: 'Grant channel access to a user', style: 'secondary', row: 1 },
    removeMember: { enabled: true, label: 'Remove Member', description: 'Revoke channel access from a user', style: 'secondary', row: 1 },
    notifyUser: { enabled: true, label: 'Notify User', description: 'Send a DM reminder to the ticket opener', style: 'primary', row: 1 },
    renameTicket: { enabled: true, label: 'Rename Ticket', description: 'Change this ticket channel or thread name', style: 'secondary', row: 2 },
    unclaimTicket: { enabled: true, label: 'Unclaim', description: 'Release claim ownership back to staff queue', style: 'secondary', row: 2 },
    downloadHtml: { enabled: true, label: 'Download HTML', description: 'Export local HTML transcript file', style: 'success', row: 2 },
  },
};

export const DEFAULT_TICKET_CONTROLS: TicketControlsConfig = {
  claim: { enabled: true, label: 'Claim Ticket', style: 'secondary', row: 1 },
  close: { enabled: true, label: 'Close Ticket', style: 'danger', row: 1 },
  staffPanel: { enabled: true, label: 'Staff Panel', style: 'primary', row: 1 },
  reopen: { enabled: true, label: 'Reopen Ticket', style: 'success', row: 1 },
  deleteTicket: { enabled: true, label: 'Delete Ticket', style: 'danger', row: 1 },
  buttonOrder: ['claim', 'close', 'staffPanel'],
  closeBehavior: 'instant',
  renameOnClose: true,
  notifyOpenerOnClaim: false,
  notifyOpenerOnReopen: true,
  controlsDisplayMode: 'buttons',
  controlsSelectPlaceholder: 'Choose a ticket action...',
  staffPanelConfig: DEFAULT_STAFF_PANEL_CONFIG,
  defaultEmojis: {},
  requireCloseConfirm: false,
  requireCloseReason: false,
  staffOnlyClose: false,
  lockToClaimer: false,
  pingStaffOnOpen: false,
  enableRating: true,
  ticketNamePattern: 'ticket-{num}-{user}',
  defaultModalEnabled: false,
  defaultModalTitle: '',
  defaultModalFields: [],
  staffPanelMode: 'button',
  staffActions: {
    addMember: true,
    removeMember: true,
    notifyUser: true,
    renameTicket: true,
    unclaimTicket: true,
    downloadHtml: true,
  },
};

const ALL_STAFF_KEYS: StaffActionKey[] = [
  'addMember',
  'removeMember',
  'notifyUser',
  'renameTicket',
  'unclaimTicket',
  'downloadHtml',
];

export function normalizeTicketControls(
  raw?: Partial<TicketControlsConfig>
): TicketControlsConfig {
  const order = raw?.buttonOrder;
  const rawStaffCfg = raw?.staffPanelConfig || {};
  const rawItems = (rawStaffCfg.items || {}) as Partial<Record<StaffActionKey, Partial<StaffActionItemConfig>>>;
  const mergedItems = { ...DEFAULT_STAFF_PANEL_CONFIG.items };
  for (const key of ALL_STAFF_KEYS) {
    mergedItems[key] = {
      ...DEFAULT_STAFF_PANEL_CONFIG.items[key],
      ...(rawItems[key] || {}),
      row: rawItems[key]?.row || DEFAULT_STAFF_PANEL_CONFIG.items[key].row || 1,
    };
  }
  const mergedStaffOrder =
    Array.isArray(rawStaffCfg.actionOrder) && rawStaffCfg.actionOrder.length > 0
      ? ALL_STAFF_KEYS.filter((k) => rawStaffCfg.actionOrder!.includes(k)).length === rawStaffCfg.actionOrder.length
        ? [...rawStaffCfg.actionOrder, ...ALL_STAFF_KEYS.filter((k) => !rawStaffCfg.actionOrder!.includes(k))]
        : DEFAULT_STAFF_PANEL_CONFIG.actionOrder
      : DEFAULT_STAFF_PANEL_CONFIG.actionOrder;

  return {
    claim: { ...DEFAULT_TICKET_CONTROLS.claim, ...(raw?.claim || {}), row: raw?.claim?.row || 1 },
    close: { ...DEFAULT_TICKET_CONTROLS.close, ...(raw?.close || {}), row: raw?.close?.row || 1 },
    staffPanel: { ...DEFAULT_TICKET_CONTROLS.staffPanel, ...(raw?.staffPanel || {}), row: raw?.staffPanel?.row || 1 },
    reopen: { ...DEFAULT_TICKET_CONTROLS.reopen!, ...(raw?.reopen || {}), row: raw?.reopen?.row || 1 },
    deleteTicket: { ...DEFAULT_TICKET_CONTROLS.deleteTicket!, ...(raw?.deleteTicket || {}), row: raw?.deleteTicket?.row || 1 },
    buttonOrder:
      Array.isArray(order) && order.length === 3 ? order : DEFAULT_TICKET_CONTROLS.buttonOrder,
    closeBehavior: raw?.closeBehavior || DEFAULT_TICKET_CONTROLS.closeBehavior,
    renameOnClose: raw?.renameOnClose ?? DEFAULT_TICKET_CONTROLS.renameOnClose,
    notifyOpenerOnClaim: raw?.notifyOpenerOnClaim ?? DEFAULT_TICKET_CONTROLS.notifyOpenerOnClaim,
    notifyOpenerOnReopen: raw?.notifyOpenerOnReopen ?? DEFAULT_TICKET_CONTROLS.notifyOpenerOnReopen,
    controlsDisplayMode: raw?.controlsDisplayMode || 'buttons',
    controlsSelectPlaceholder:
      raw?.controlsSelectPlaceholder || DEFAULT_TICKET_CONTROLS.controlsSelectPlaceholder,
    staffPanelConfig: {
      ...DEFAULT_STAFF_PANEL_CONFIG,
      ...rawStaffCfg,
      actionOrder: mergedStaffOrder,
      items: mergedItems,
    },
    defaultEmojis: { ...(raw?.defaultEmojis || {}) },
    requireCloseConfirm: raw?.requireCloseConfirm ?? false,
    requireCloseReason: raw?.requireCloseReason ?? false,
    staffOnlyClose: raw?.staffOnlyClose ?? false,
    lockToClaimer: raw?.lockToClaimer ?? false,
    pingStaffOnOpen: raw?.pingStaffOnOpen ?? false,
    enableRating: raw?.enableRating ?? true,
    ticketNamePattern: raw?.ticketNamePattern || 'ticket-{num}-{user}',
    defaultModalEnabled: raw?.defaultModalEnabled ?? false,
    defaultModalTitle: raw?.defaultModalTitle || '',
    defaultModalFields: Array.isArray(raw?.defaultModalFields) ? raw!.defaultModalFields : [],
    staffPanelMode: raw?.staffPanelMode || DEFAULT_TICKET_CONTROLS.staffPanelMode,
    staffActions: {
      ...DEFAULT_TICKET_CONTROLS.staffActions,
      ...(raw?.staffActions || {}),
    },
  };
}

type ControlKey = 'claim' | 'close' | 'staffPanel' | 'reopen' | 'deleteTicket';

const EMOJI_SLOTS: Array<{ key: keyof DefaultEmojiPack; baseName: string }> = [
  { key: 'ticket', baseName: 'ticket' },
  { key: 'claim', baseName: 'claim' },
  { key: 'close', baseName: 'close' },
  { key: 'reopen', baseName: 'reopen' },
  { key: 'deleteTicket', baseName: 'delete' },
  { key: 'staffPanel', baseName: 'staff' },
  { key: 'addMember', baseName: 'add_member' },
  { key: 'removeMember', baseName: 'remove_member' },
  { key: 'notifyUser', baseName: 'notify' },
  { key: 'renameTicket', baseName: 'rename' },
  { key: 'unclaimTicket', baseName: 'unclaim' },
  { key: 'downloadHtml', baseName: 'download_html' },
  { key: 'goToTicket', baseName: 'go_to_ticket' },
  { key: 'viewTranscript', baseName: 'transcript' },
];

interface TicketControlsEditorProps {
  value?: Partial<TicketControlsConfig>;
  serverEmojis: GuildEmojiResource[];
  cooldownSeconds?: number;
  saving?: boolean;
  canUseAutoFill?: boolean;
  onOpenPlans?: () => void;
  isPanelScope?: boolean;
  scopeTitle?: string;
  scopeDesc?: string;
  useOverride?: boolean;
  onToggleOverride?: (enabled: boolean) => void;
  onChange: (next: TicketControlsConfig) => void;
  onSave?: () => Promise<void>;
}

function previewBtnClass(style: ButtonStyleKind): string {
  switch (style) {
    case 'secondary':
      return 'bg-[#4e5058] text-white';
    case 'success':
      return 'bg-[#248046] text-white';
    case 'danger':
      return 'bg-[#da373c] text-white';
    default:
      return 'bg-[#5865f2] text-white';
  }
}

function groupPreviewIntoRows<T>(items: Array<{ row?: number; data: T }>): Array<{ rowNumber: number; items: T[] }> {
  const buckets = new Map<number, T[]>();
  for (const item of items) {
    const idx = Math.max(1, Math.min(5, Math.round(item.row || 1)));
    const list = buckets.get(idx) || [];
    list.push(item.data);
    buckets.set(idx, list);
  }
  const rows: Array<{ rowNumber: number; items: T[] }> = [];
  const sortedKeys = Array.from(buckets.keys()).sort((a, b) => a - b);
  for (const key of sortedKeys) {
    const list = buckets.get(key) || [];
    for (let i = 0; i < list.length; i += 5) {
      if (rows.length >= 5) break;
      rows.push({
        rowNumber: rows.length + 1,
        items: list.slice(i, i + 5),
      });
    }
  }
  return rows;
}

export function TicketControlsEditor({
  value,
  serverEmojis,
  cooldownSeconds = 0,
  saving = false,
  canUseAutoFill = false,
  onOpenPlans,
  isPanelScope = false,
  scopeTitle,
  scopeDesc,
  useOverride = false,
  onToggleOverride,
  onChange,
  onSave,
}: TicketControlsEditorProps) {
  const { t, bootstrap, refreshBootstrap } = useApp();
  const cfg = normalizeTicketControls(value);
  const [activeTab, setActiveTab] = useState<'controls' | 'staff' | 'emojis' | 'rules' | 'modal'>('controls');
  const [selectedControl, setSelectedControl] = useState<ControlKey>('claim');
  const [selectedStaffKey, setSelectedStaffKey] = useState<StaffActionKey>('addMember');
  const [applyingPack, setApplyingPack] = useState<'normal' | 'white' | 'rainbow' | null>(null);

  const controlsDisabled = isPanelScope && !useOverride;
  const order = cfg.buttonOrder || ['claim', 'close', 'staffPanel'];
  const staffCfg = (cfg.staffPanelConfig || DEFAULT_STAFF_PANEL_CONFIG) as StaffPanelVisualConfig;

  const styleOptions: SelectDropdownOption[] = [
    { value: 'primary', label: t('controls.style_primary'), dotColor: '#5865f2' },
    { value: 'secondary', label: t('controls.style_secondary'), dotColor: '#4e5058' },
    { value: 'success', label: t('controls.style_success'), dotColor: '#248046' },
    { value: 'danger', label: t('controls.style_danger'), dotColor: '#da373c' },
  ];

  const rowOptions: SelectDropdownOption[] = [1, 2, 3, 4, 5].map((n) => ({
    value: String(n),
    label: t('controls.row_n', { n }),
  }));

  const updateControl = (
    key: ControlKey,
    patch: Partial<TicketActionButtonConfig>
  ) => {
    const current = cfg[key] || DEFAULT_TICKET_CONTROLS[key]!;
    const merged = { ...current, ...patch };
    if (!merged.label.trim() && !(merged.emoji || '').trim()) {
      merged.label = DEFAULT_TICKET_CONTROLS[key]!.label;
    }
    onChange({ ...cfg, [key]: merged });
  };

  const moveOrder = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= order.length) return;
    const next = [...order] as Array<'claim' | 'close' | 'staffPanel'>;
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    onChange({ ...cfg, buttonOrder: next });
  };

  const updateStaffPanel = (patch: Partial<StaffPanelVisualConfig>) => {
    onChange({
      ...cfg,
      staffPanelConfig: {
        ...staffCfg,
        ...patch,
      },
      ...(patch.displayMode === 'select' ? { staffPanelMode: 'select' } : {}),
      ...(patch.displayMode === 'buttons' ? { staffPanelMode: 'button' } : {}),
    });
  };

  const updateStaffItem = (key: StaffActionKey, patch: Partial<StaffActionItemConfig>) => {
    const nextItems = {
      ...staffCfg.items,
      [key]: { ...staffCfg.items[key], ...patch },
    };
    onChange({
      ...cfg,
      staffPanelConfig: { ...staffCfg, items: nextItems },
      staffActions: {
        ...cfg.staffActions,
        [key]: nextItems[key].enabled,
      },
    });
  };

  const moveStaffAction = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= staffCfg.actionOrder.length) return;
    const nextOrder = [...staffCfg.actionOrder];
    const [moved] = nextOrder.splice(index, 1);
    nextOrder.splice(target, 0, moved);
    updateStaffPanel({ actionOrder: nextOrder });
  };

  const applyLeonTheme = async (pack: 'normal' | 'white' | 'rainbow') => {
    if (!canUseAutoFill) {
      onOpenPlans?.();
      return;
    }
    setApplyingPack(pack);
    try {
      let appEmojis = bootstrap.botEmojis || [];
      const hasPack = appEmojis.some((e) => {
        const lower = e.name.toLowerCase();
        if (pack === 'white') return lower.endsWith('_white');
        if (pack === 'rainbow') return lower.endsWith('_rainbow');
        return !lower.endsWith('_white') && !lower.endsWith('_rainbow');
      });
      if (!hasPack || appEmojis.length < 100) {
        const res = await fetch('/api/bootstrap', { cache: 'no-store' }).catch(() => null);
        if (res?.ok) {
          const fresh = (await res.json()) as { botEmojis?: typeof appEmojis };
          if (Array.isArray(fresh.botEmojis) && fresh.botEmojis.length > 0) {
            appEmojis = fresh.botEmojis;
          }
        }
        refreshBootstrap().catch(() => null);
      }

      const nextPack: DefaultEmojiPack = { ...(cfg.defaultEmojis || {}) };
      for (const slot of EMOJI_SLOTS) {
        const targetName =
          pack === 'normal' ? slot.baseName : `${slot.baseName}_${pack}`;
        const match = appEmojis.find(
          (e) => e.name.toLowerCase() === targetName.toLowerCase()
        );
        if (match) {
          nextPack[slot.key] = `<${match.animated ? 'a' : ''}:${match.name}:${match.id}>`;
        }
      }
      onChange({ ...cfg, defaultEmojis: nextPack });
    } finally {
      setApplyingPack(null);
    }
  };

  const activeControlItem = cfg[selectedControl] || DEFAULT_TICKET_CONTROLS[selectedControl]!;
  const activeStaffItem = staffCfg.items[selectedStaffKey];

  const openRows = groupPreviewIntoRows(
    order.map((key, idx) => ({
      row: (cfg[key] || DEFAULT_TICKET_CONTROLS[key]!).row || 1,
      data: { key, idx, item: cfg[key] || DEFAULT_TICKET_CONTROLS[key]! },
    }))
  );

  const staffRows = groupPreviewIntoRows(
    staffCfg.actionOrder.map((key) => ({
      row: staffCfg.items[key].row || 1,
      data: { key, item: staffCfg.items[key] },
    }))
  );

  return (
    <div className="space-y-4">
      <div className="leon-card rounded-xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              {t('controls.title')}
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              {t('controls.desc')}
            </p>
          </div>
          {onSave && (
            <button
              type="button"
              disabled={saving || cooldownSeconds > 0}
              onClick={onSave}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--btn-primary-bg)] px-4 py-2 text-xs font-medium text-[var(--btn-primary-fg)] transition disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              {saving
                ? t('dash.saving')
                : cooldownSeconds > 0
                  ? `${cooldownSeconds}s`
                  : t('dash.save')}
            </button>
          )}
        </div>

        {isPanelScope && onToggleOverride && (
          <div className="mt-3 flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5">
            <div>
              <div className="text-xs font-medium text-[var(--text-primary)]">
                {scopeTitle || t('controls.panelOverrideTitle')}
              </div>
              <div className="text-[11px] text-[var(--text-muted)]">
                {scopeDesc || t('controls.panelOverrideDesc')}
              </div>
            </div>
            <ToggleSwitch
              checked={useOverride}
              onChange={onToggleOverride}
              ariaLabel={scopeTitle || t('controls.panelOverrideTitle')}
            />
          </div>
        )}

        <div className="mt-3 flex flex-wrap gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1">
          <button
            type="button"
            onClick={() => setActiveTab('controls')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              activeTab === 'controls'
                ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            {t('controls.tabTicketBar')}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('staff')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              activeTab === 'staff'
                ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            {t('controls.tabStaffStudio')}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('emojis')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              activeTab === 'emojis'
                ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
            }`}
          >
            <Smile className="h-3.5 w-3.5" />
            {t('controls.tabDefaultEmojis')}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('rules')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              activeTab === 'rules'
                ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
            }`}
          >
            <Settings2 className="h-3.5 w-3.5" />
            {t('controls.tabRules')}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('modal')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              activeTab === 'modal'
                ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            {t('controls.tabDefaultModal')}
          </button>
        </div>
      </div>

      <div className={controlsDisabled ? 'pointer-events-none opacity-45' : ''}>
        {activeTab === 'controls' && (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            <div className="leon-card rounded-xl space-y-4 p-4 xl:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold text-[var(--text-primary)]">
                  {t('controls.live_bar_preview')}
                </div>
                <div className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5 text-[11px]">
                  {(['buttons', 'select'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onChange({ ...cfg, controlsDisplayMode: mode })}
                      className={`rounded-md px-2.5 py-1 font-medium ${
                        (cfg.controlsDisplayMode || 'buttons') === mode
                          ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {mode === 'buttons' ? t('dash.trigger_buttons') : t('dash.trigger_select')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-[#2b2d31] bg-[#313338] p-4 text-[#dbdee1]">
                <div className="mb-2 flex items-center gap-2 text-xs">
                  <span className="font-semibold text-white">Leon</span>
                  <span className="rounded bg-[#5865f2] px-1.5 py-0.5 text-[10px] font-bold text-white">
                    APP
                  </span>
                  <span className="text-[11px] text-[#949ba4]">#0012</span>
                </div>

                <div className="rounded-lg border-l-4 border-[#5865f2] bg-[#2b2d31] p-3.5">
                  <div className="mb-1 text-sm font-semibold text-white">
                    {t('controls.preview_welcome_title')}
                  </div>
                  <p className="mb-3 text-xs text-[#b5bac1]">
                    {t('controls.preview_welcome_body')}
                  </p>

                  {(cfg.controlsDisplayMode || 'buttons') === 'buttons' ? (
                    <div className="space-y-2">
                      {openRows.map((row) => (
                        <div key={row.rowNumber} className="space-y-1">
                          <div className="text-[10px] font-mono uppercase text-[#949ba4]">
                            {t('controls.row_n', { n: row.rowNumber })} ({row.items.length}/5)
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {row.items.map(({ key, idx, item }) => {
                              const isSelected = selectedControl === key;
                              const activeEmoji = item.emoji || cfg.defaultEmojis?.[key];
                              return (
                                <div key={key} className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedControl(key)}
                                    className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition ${previewBtnClass(
                                      item.style
                                    )} ${!item.enabled ? 'opacity-35 line-through' : ''} ${
                                      isSelected
                                        ? 'ring-2 ring-white ring-offset-2 ring-offset-[#2b2d31]'
                                        : ''
                                    }`}
                                  >
                                    {activeEmoji && <EmojiDisplay value={activeEmoji} size={14} />}
                                    {item.label ? <span>{item.label}</span> : null}
                                  </button>
                                  <div className="flex flex-col">
                                    <button
                                      type="button"
                                      disabled={idx === 0}
                                      onClick={() => moveOrder(idx, -1)}
                                      className="rounded p-0.5 text-[#949ba4] hover:text-white disabled:opacity-25"
                                    >
                                      <ArrowUp className="h-2.5 w-2.5" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={idx === order.length - 1}
                                      onClick={() => moveOrder(idx, 1)}
                                      className="rounded p-0.5 text-[#949ba4] hover:text-white disabled:opacity-25"
                                    >
                                      <ArrowDown className="h-2.5 w-2.5" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between rounded border border-[#1e1f22] bg-[#1e1f22] px-3 py-2 text-xs text-[#949ba4]">
                        <span>{cfg.controlsSelectPlaceholder || '...'}</span>
                        <ChevronDown className="h-4 w-4" />
                      </div>
                      <div className="space-y-1 rounded border border-[#1e1f22] bg-[#232428] p-1.5">
                        {order.map((key, idx) => {
                          const item = cfg[key] || DEFAULT_TICKET_CONTROLS[key]!;
                          const activeEmoji = item.emoji || cfg.defaultEmojis?.[key];
                          return (
                            <div
                              key={key}
                              onClick={() => setSelectedControl(key)}
                              className={`flex cursor-pointer items-center justify-between rounded px-2.5 py-1.5 text-xs ${
                                selectedControl === key
                                  ? 'bg-[#5865f2]/25 text-white'
                                  : 'hover:bg-[#2b2d31]'
                              } ${!item.enabled ? 'opacity-40' : ''}`}
                            >
                              <div className="flex items-center gap-2">
                                {activeEmoji && <EmojiDisplay value={activeEmoji} size={14} />}
                                <span>{item.label || key}</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    moveOrder(idx, -1);
                                  }}
                                  className="p-0.5 text-[#949ba4] hover:text-white disabled:opacity-30"
                                >
                                  <ArrowUp className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === order.length - 1}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    moveOrder(idx, 1);
                                  }}
                                  className="p-0.5 text-[#949ba4] hover:text-white disabled:opacity-30"
                                >
                                  <ArrowDown className="h-3 w-3" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-3 rounded-lg border border-[#3f4147] bg-[#2b2d31] p-3">
                  <div className="mb-2 text-[11px] font-medium text-[#b5bac1]">
                    {t('controls.closed_preview_label')}
                  </div>
                  <div className="space-y-2">
                    {groupPreviewIntoRows(
                      (['reopen', 'deleteTicket'] as const).map((key) => ({
                        row: (cfg[key] || DEFAULT_TICKET_CONTROLS[key]!).row || 1,
                        data: { key, item: cfg[key] || DEFAULT_TICKET_CONTROLS[key]! },
                      }))
                    ).map((row) => (
                      <div key={row.rowNumber} className="space-y-1">
                        <div className="text-[10px] font-mono uppercase text-[#949ba4]">
                          {t('controls.row_n', { n: row.rowNumber })} ({row.items.length}/5)
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {row.items.map(({ key, item }) => {
                            const activeEmoji = item.emoji || cfg.defaultEmojis?.[key];
                            const isSelected = selectedControl === key;
                            return (
                              <button
                                key={key}
                                type="button"
                                onClick={() => setSelectedControl(key)}
                                className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium ${previewBtnClass(
                                  item.style
                                )} ${!item.enabled ? 'opacity-35 line-through' : ''} ${
                                  isSelected
                                    ? 'ring-2 ring-white ring-offset-2 ring-offset-[#2b2d31]'
                                    : ''
                                }`}
                              >
                                {activeEmoji && <EmojiDisplay value={activeEmoji} size={14} />}
                                {item.label ? <span>{item.label}</span> : null}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {(cfg.controlsDisplayMode || 'buttons') === 'select' && (
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                    {t('controls.select_placeholder')}
                  </label>
                  <input
                    type="text"
                    value={cfg.controlsSelectPlaceholder || ''}
                    onChange={(e) =>
                      onChange({ ...cfg, controlsSelectPlaceholder: e.target.value })
                    }
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none"
                  />
                </div>
              )}
            </div>

            <div className="leon-card rounded-xl space-y-3 p-4 xl:col-span-5">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  {t(`controls.btn_key_${selectedControl}` as Parameters<typeof t>[0])}
                </span>
                <ToggleSwitch
                  checked={activeControlItem.enabled}
                  onChange={(checked) => updateControl(selectedControl, { enabled: checked })}
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                  {t('controls.button_label_hint')}
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={activeControlItem.label}
                  onChange={(e) => updateControl(selectedControl, { label: e.target.value })}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                    {t('controls.button_color')}
                  </label>
                  <SelectDropdown
                    value={activeControlItem.style}
                    options={styleOptions}
                    onChange={(val) =>
                      updateControl(selectedControl, { style: val as ButtonStyleKind })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                    {t('controls.action_row_slot')}
                  </label>
                  <SelectDropdown
                    value={String(activeControlItem.row || 1)}
                    options={rowOptions}
                    onChange={(val) =>
                      updateControl(selectedControl, { row: Number(val || 1) })
                    }
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                  {t('controls.button_emoji')}
                </label>
                <div className="flex items-center gap-2">
                  {activeControlItem.emoji && (
                    <EmojiDisplay value={activeControlItem.emoji} size={18} />
                  )}
                  <EmojiPicker
                    value={activeControlItem.emoji || ''}
                    serverEmojis={serverEmojis}
                    onChange={(emoji) => updateControl(selectedControl, { emoji })}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'staff' && (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            <div className="leon-card rounded-xl space-y-4 p-4 xl:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold text-[var(--text-primary)]">
                  {t('controls.staff_live_preview')}
                </div>
                <div className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5 text-[11px]">
                  {(['buttons', 'select', 'sections'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => updateStaffPanel({ displayMode: mode })}
                      className={`rounded-md px-2.5 py-1 font-medium ${
                        staffCfg.displayMode === mode
                          ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {t(`controls.staff_disp_${mode}` as Parameters<typeof t>[0])}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-[#2b2d31] bg-[#313338] p-4 text-[#dbdee1]">
                <div
                  className="rounded-xl border border-[#3f4147] border-l-4 bg-[#2b2d31] p-4"
                  style={{ borderLeftColor: staffCfg.accentColor || '#5865f2' }}
                >
                  <div className="mb-1 text-sm font-bold text-white">
                    {staffCfg.title || t('controls.tabStaffStudio')}
                  </div>
                  <p className="mb-3 text-xs text-[#b5bac1]">
                    {staffCfg.description}
                  </p>

                  {staffCfg.displayMode === 'buttons' && (
                    <div className="space-y-2.5">
                      <div className="rounded border border-[#3f4147] bg-[#232428] px-2.5 py-1.5 text-[11px] text-[#949ba4]">
                        {t('controls.row_rule_hint')}
                      </div>
                      {staffRows.map((row) => (
                        <div key={row.rowNumber} className="space-y-1">
                          <div className="text-[10px] font-mono uppercase text-[#949ba4]">
                            {t('controls.row_n', { n: row.rowNumber })} ({row.items.length}/5)
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {row.items.map(({ key, item }) => {
                              const em = item.emoji || cfg.defaultEmojis?.[key];
                              const isSel = selectedStaffKey === key;
                              return (
                                <button
                                  key={key}
                                  type="button"
                                  onClick={() => setSelectedStaffKey(key)}
                                  className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium ${previewBtnClass(
                                    item.style
                                  )} ${!item.enabled ? 'opacity-35 line-through' : ''} ${
                                    isSel ? 'ring-2 ring-white ring-offset-2 ring-offset-[#2b2d31]' : ''
                                  }`}
                                >
                                  {em && <EmojiDisplay value={em} size={14} />}
                                  <span>{item.label || key}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {staffCfg.displayMode === 'sections' && (
                    <div className="space-y-2 border-t border-[#3f4147] pt-3">
                      {staffCfg.actionOrder.map((key) => {
                        const item = staffCfg.items[key];
                        const em = item.emoji || cfg.defaultEmojis?.[key];
                        const isSel = selectedStaffKey === key;
                        return (
                          <div
                            key={key}
                            onClick={() => setSelectedStaffKey(key)}
                            className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg border p-2.5 ${
                              isSel
                                ? 'border-[#5865f2] bg-[#383a40]'
                                : 'border-[#3f4147] bg-[#232428]'
                            } ${!item.enabled ? 'opacity-40' : ''}`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-white">
                                {item.label}
                              </div>
                              <div className="truncate text-[11px] text-[#949ba4]">
                                {item.description || key}
                              </div>
                            </div>
                            <span
                              className={`inline-flex shrink-0 items-center gap-1 rounded px-2.5 py-1 text-[11px] font-medium ${previewBtnClass(
                                item.style
                              )}`}
                            >
                              {em && <EmojiDisplay value={em} size={12} />}
                              {item.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {staffCfg.displayMode === 'select' && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between rounded border border-[#1e1f22] bg-[#1e1f22] px-3 py-2 text-xs text-[#949ba4]">
                        <span>{staffCfg.selectPlaceholder || '...'}</span>
                        <ChevronDown className="h-4 w-4" />
                      </div>
                      <div className="space-y-1 rounded border border-[#1e1f22] bg-[#232428] p-1.5">
                        {staffCfg.actionOrder.map((key) => {
                          const item = staffCfg.items[key];
                          const em = item.emoji || cfg.defaultEmojis?.[key];
                          return (
                            <div
                              key={key}
                              onClick={() => setSelectedStaffKey(key)}
                              className={`cursor-pointer rounded px-2.5 py-1.5 text-xs ${
                                selectedStaffKey === key
                                  ? 'bg-[#5865f2]/25 text-white'
                                  : 'hover:bg-[#2b2d31]'
                              } ${!item.enabled ? 'opacity-40' : ''}`}
                            >
                              <div className="flex items-center gap-2 font-medium">
                                {em && <EmojiDisplay value={em} size={14} />}
                                <span>{item.label}</span>
                              </div>
                              {item.description && (
                                <div className="text-[10px] text-[#949ba4]">{item.description}</div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                    {t('controls.container_title')}
                  </label>
                  <input
                    type="text"
                    value={staffCfg.title}
                    onChange={(e) => updateStaffPanel({ title: e.target.value })}
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                    {t('messages.accent_color')}
                  </label>
                  <ColorPickerPanel
                    value={staffCfg.accentColor}
                    onChange={(color) => updateStaffPanel({ accentColor: color })}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                  {t('controls.container_desc')}
                </label>
                <textarea
                  rows={2}
                  value={staffCfg.description}
                  onChange={(e) => updateStaffPanel({ description: e.target.value })}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none"
                />
              </div>

              {staffCfg.displayMode === 'select' && (
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                    {t('controls.select_placeholder')}
                  </label>
                  <input
                    type="text"
                    value={staffCfg.selectPlaceholder}
                    onChange={(e) => updateStaffPanel({ selectPlaceholder: e.target.value })}
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none"
                  />
                </div>
              )}
            </div>

            <div className="leon-card rounded-xl space-y-4 p-4 xl:col-span-5">
              <div className="border-b border-[var(--border-subtle)] pb-2.5">
                <div className="text-xs font-semibold text-[var(--text-primary)]">
                  {t('controls.staff_order_title')}
                </div>
                <div className="text-[11px] text-[var(--text-muted)]">
                  {t('controls.staff_order_desc')}
                </div>
              </div>

              <div className="space-y-1.5">
                {staffCfg.actionOrder.map((key, idx) => {
                  const item = staffCfg.items[key];
                  return (
                    <div
                      key={key}
                      onClick={() => setSelectedStaffKey(key)}
                      className={`flex cursor-pointer items-center justify-between rounded-lg border px-2.5 py-2 text-xs ${
                        selectedStaffKey === key
                          ? 'border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--text-primary)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                          R{item.row || 1}
                        </span>
                        <span className="font-medium">{item.label || key}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={(e) => {
                            e.stopPropagation();
                            moveStaffAction(idx, -1);
                          }}
                          className="rounded p-0.5 hover:bg-[var(--bg-elevated)] disabled:opacity-30"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === staffCfg.actionOrder.length - 1}
                          onClick={(e) => {
                            e.stopPropagation();
                            moveStaffAction(idx, 1);
                          }}
                          className="rounded p-0.5 hover:bg-[var(--bg-elevated)] disabled:opacity-30"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                        <ToggleSwitch
                          checked={item.enabled}
                          onChange={(checked) => updateStaffItem(key, { enabled: checked })}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-3 border-t border-[var(--border-subtle)] pt-3">
                <div className="text-xs font-semibold text-[var(--text-primary)]">
                  {t(`controls.staff_key_${selectedStaffKey}` as Parameters<typeof t>[0])}
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                    {t('controls.action_label')}
                  </label>
                  <input
                    type="text"
                    value={activeStaffItem.label}
                    onChange={(e) => updateStaffItem(selectedStaffKey, { label: e.target.value })}
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                    {t('controls.action_desc')}
                  </label>
                  <input
                    type="text"
                    value={activeStaffItem.description || ''}
                    onChange={(e) =>
                      updateStaffItem(selectedStaffKey, { description: e.target.value })
                    }
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none"
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                      {t('controls.button_color')}
                    </label>
                    <SelectDropdown
                      value={activeStaffItem.style}
                      options={styleOptions}
                      onChange={(val) =>
                        updateStaffItem(selectedStaffKey, { style: val as ButtonStyleKind })
                      }
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                      {t('controls.action_row_slot')}
                    </label>
                    <SelectDropdown
                      value={String(activeStaffItem.row || 1)}
                      options={rowOptions}
                      onChange={(val) =>
                        updateStaffItem(selectedStaffKey, { row: Number(val || 1) })
                      }
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                    {t('controls.button_emoji')}
                  </label>
                  <div className="flex items-center gap-2">
                    {activeStaffItem.emoji && (
                      <EmojiDisplay value={activeStaffItem.emoji} size={18} />
                    )}
                    <EmojiPicker
                      value={activeStaffItem.emoji || ''}
                      serverEmojis={serverEmojis}
                      onChange={(em) => updateStaffItem(selectedStaffKey, { emoji: em })}
                    />
                  </div>
                </div>

                {selectedStaffKey === 'downloadHtml' && (
                  <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px] text-amber-300">
                    <FileDown className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{t('controls.local_html_warn')}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'emojis' && (
          <div className="leon-card rounded-xl space-y-4 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
              <div>
                <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                  {t('controls.emoji_pack_title')}
                </h4>
                <p className="text-xs text-[var(--text-muted)]">
                  {t('controls.emoji_pack_desc')}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(['normal', 'white', 'rainbow'] as const).map((pack) => (
                  <button
                    key={pack}
                    type="button"
                    disabled={applyingPack !== null}
                    onClick={() => {
                      applyLeonTheme(pack).catch(() => null);
                    }}
                    className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition disabled:opacity-50 ${
                      canUseAutoFill
                        ? pack === 'rainbow'
                          ? 'border-fuchsia-500/40 bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-fuchsia-400'
                          : pack === 'white'
                            ? 'border-white/30 bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-white/60'
                            : 'border-[var(--accent)]/40 bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--accent)]'
                        : 'border-amber-500/35 bg-amber-500/10 text-amber-200 hover:border-amber-400'
                    }`}
                  >
                    {!canUseAutoFill ? (
                      <Lock className="h-3.5 w-3.5 text-amber-400" />
                    ) : pack === 'rainbow' ? (
                      <span className="h-3 w-3 shrink-0 rounded-full bg-gradient-to-tr from-[#ff1e56] via-[#00e676] to-[#7c3aed]" />
                    ) : pack === 'white' ? (
                      <span className="h-3 w-3 shrink-0 rounded-full bg-white ring-1 ring-black/40" />
                    ) : (
                      <span className="h-3 w-3 shrink-0 rounded-full bg-gradient-to-tr from-[#3b82f6] to-[#34d399]" />
                    )}
                    <span>{t(`controls.autofill_${pack}` as Parameters<typeof t>[0])}</span>
                  </button>
                ))}
              </div>
            </div>

            {!canUseAutoFill && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
                <span>{t('controls.autofill_locked')}</span>
                {onOpenPlans && (
                  <button
                    type="button"
                    onClick={onOpenPlans}
                    className="font-semibold underline hover:text-white"
                  >
                    {t('dash.buy_plan')}
                  </button>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {EMOJI_SLOTS.map((slot) => {
                const val = cfg.defaultEmojis?.[slot.key] || '';
                return (
                  <div
                    key={slot.key}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      {val ? (
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                            val.toLowerCase().includes('_white')
                              ? 'bg-[#1e1f22] ring-1 ring-[#3f4147]'
                              : ''
                          }`}
                        >
                          <EmojiDisplay value={val} size={22} />
                        </span>
                      ) : (
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--bg-surface)] text-[10px] text-[var(--text-muted)]">
                          -
                        </span>
                      )}
                      <span className="truncate text-xs font-medium text-[var(--text-primary)]">
                        {t(`controls.emoji_slot_${slot.key}` as Parameters<typeof t>[0])}
                      </span>
                    </div>
                    <EmojiPicker
                      value={val}
                      serverEmojis={serverEmojis}
                      onChange={(em) =>
                        onChange({
                          ...cfg,
                          defaultEmojis: { ...(cfg.defaultEmojis || {}), [slot.key]: em },
                        })
                      }
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'rules' && (
          <div className="leon-card rounded-xl space-y-4 p-4">
            <div>
              <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                {t('controls.rules_title')}
              </h4>
              <p className="text-xs text-[var(--text-muted)]">
                {t('controls.rules_desc')}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  {t('controls.default_name_pattern')}
                </label>
                <input
                  type="text"
                  value={cfg.ticketNamePattern || 'ticket-{num}-{user}'}
                  onChange={(e) => onChange({ ...cfg, ticketNamePattern: e.target.value })}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  {t('controls.close_behavior')}
                </label>
                <SelectDropdown
                  value={cfg.closeBehavior || 'instant'}
                  options={[
                    { value: 'instant', label: t('controls.close_instant') },
                    { value: 'soft', label: t('controls.close_soft') },
                  ]}
                  onChange={(val) =>
                    onChange({ ...cfg, closeBehavior: val as 'instant' | 'soft' })
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {[
                { key: 'requireCloseConfirm', icon: AlertTriangle },
                { key: 'requireCloseReason', icon: Settings2 },
                { key: 'staffOnlyClose', icon: ShieldCheck },
                { key: 'lockToClaimer', icon: Lock },
                { key: 'renameOnClose', icon: Settings2 },
                { key: 'pingStaffOnOpen', icon: Sparkles },
                { key: 'notifyOpenerOnClaim', icon: Sparkles },
                { key: 'notifyOpenerOnReopen', icon: Sparkles },
                { key: 'enableRating', icon: Sparkles },
              ].map((toggle) => {
                const Icon = toggle.icon;
                const val = Boolean(cfg[toggle.key as keyof TicketControlsConfig]);
                return (
                  <div
                    key={toggle.key}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5"
                  >
                    <div className="flex items-start gap-2.5">
                      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                      <div>
                        <div className="text-xs font-medium text-[var(--text-primary)]">
                          {t(`controls.rule_${toggle.key}_title` as Parameters<typeof t>[0])}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)]">
                          {t(`controls.rule_${toggle.key}_desc` as Parameters<typeof t>[0])}
                        </div>
                      </div>
                    </div>
                    <ToggleSwitch
                      checked={val}
                      onChange={(checked) => onChange({ ...cfg, [toggle.key]: checked })}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'modal' && (
          <ModalFormStudio
            enabled={Boolean(cfg.defaultModalEnabled)}
            title={cfg.defaultModalTitle || ''}
            fields={cfg.defaultModalFields || []}
            serverEmojis={serverEmojis}
            fallbackTitle={t('modal.default_fallback_title')}
            headerTitle={t('modal.global_title')}
            headerDesc={t('modal.global_desc')}
            onChange={({ enabled, title, fields }) =>
              onChange({
                ...cfg,
                defaultModalEnabled: enabled,
                defaultModalTitle: title,
                defaultModalFields: fields,
              })
            }
          />
        )}
      </div>
    </div>
  );
}
