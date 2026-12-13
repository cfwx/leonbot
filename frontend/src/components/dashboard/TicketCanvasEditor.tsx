'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  FileText,
  GripVertical,
  Image as ImageIcon,
  Layers,
  MessageSquare,
  Pencil,
  Plus,
  Rocket,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { EmojiDisplay, EmojiPicker } from '@/components/dashboard/EmojiPicker';
import { AutocompleteOption, EntityAutocomplete } from '@/components/dashboard/EntityAutocomplete';
import { ImageInput } from '@/components/dashboard/ImageInput';
import { useApp } from '@/components/providers/AppProvider';
import { ColorPickerPanel } from '@/components/ui/ColorPickerPanel';
import { SelectDropdown, SelectDropdownOption } from '@/components/ui/SelectDropdown';
import { ToggleSwitch } from '@/components/ui/ToggleSwitch';
import { PanelSerializer } from '@/lib/services/PanelSerializer';
import {
  ButtonStyleKind,
  GuildResources,
  PanelRenderMode,
  PlanLimits,
  TicketPanelDocument,
  V2ActionRowBlock,
  V2ChildBlock,
  V2ContainerBlock,
  V2SectionBlock,
} from '@/lib/types/domain';

interface TicketCanvasEditorProps {
  panel: TicketPanelDocument;
  limits: PlanLimits;
  resources: GuildResources;
  dirty: boolean;
  cooldownSeconds: number;
  onChange: (next: TicketPanelDocument) => void;
  onSave: () => Promise<boolean>;
  onDiscard: () => void;
  onDeploy: (channelId: string) => Promise<void>;
  onDelete?: () => Promise<void>;
  onOpenPlans: () => void;
  onConfigureCategory?: (categoryKey: string) => void;
  saving: boolean;
  deploying: boolean;
}

function uid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}`;
}

function discordBtnStyle(style?: ButtonStyleKind): string {
  switch (style) {
    case 'secondary':
      return 'bg-[#4e5058] hover:bg-[#6d6f78] text-white';
    case 'success':
      return 'bg-[#248046] hover:bg-[#1a6334] text-white';
    case 'danger':
      return 'bg-[#da373c] hover:bg-[#a12828] text-white';
    case 'link':
      return 'bg-[#4e5058] hover:bg-[#6d6f78] text-white';
    default:
      return 'bg-[#5865f2] hover:bg-[#4752c4] text-white';
  }
}

export function TicketCanvasEditor({
  panel,
  limits,
  resources,
  dirty,
  cooldownSeconds,
  onChange: rawOnChange,
  onSave,
  onDiscard,
  onDeploy,
  onDelete,
  onOpenPlans,
  onConfigureCategory,
  saving,
  deploying,
}: TicketCanvasEditorProps) {
  const { t } = useApp();
  const serializer = useMemo(() => new PanelSerializer(), []);
  const report = useMemo(() => serializer.inspect(panel), [panel, serializer]);

  const STYLE_OPTIONS: SelectDropdownOption[] = [
    { value: 'primary', label: t('ui.color_blue'), dotColor: '#5865f2' },
    { value: 'secondary', label: t('ui.color_gray'), dotColor: '#4e5058' },
    { value: 'success', label: t('ui.color_green'), dotColor: '#248046' },
    { value: 'danger', label: t('ui.color_red'), dotColor: '#da373c' },
    { value: 'link', label: t('ui.color_link'), dotColor: '#949ba4' },
  ];
  const ACCESSORY_OPTIONS: SelectDropdownOption[] = [
    { value: 'button', label: t('ui.acc_button') },
    { value: 'thumbnail', label: t('ui.acc_thumbnail') },
  ];
  const SPACING_OPTIONS: SelectDropdownOption[] = [
    { value: 'small', label: t('ui.space_small') },
    { value: 'large', label: t('ui.space_large') },
  ];

  const syncPanelCategories = (next: TicketPanelDocument): TicketPanelDocument => {
    const keys = new Map<string, string>();
    const register = (key?: string, label?: string) => {
      const clean = (key || '').trim();
      if (clean && !keys.has(clean)) {
        keys.set(clean, (label || clean).trim());
      }
    };
    for (const b of next.contentButtons) if (b.style !== 'link') register(b.categoryKey, b.label);
    for (const o of next.contentSelectOptions) register(o.categoryKey, o.label);
    for (const row of next.legacyActionRows || []) {
      for (const b of row.buttons) if (b.style !== 'link') register(b.categoryKey, b.label);
      for (const o of row.selectOptions) register(o.categoryKey, o.label);
    }
    const walkChild = (ch: V2ChildBlock) => {
      if (ch.kind === 'section' && ch.accessoryType === 'button' && ch.buttonStyle !== 'link') {
        register(ch.buttonCategoryKey, ch.buttonLabel);
      } else if (ch.kind === 'action_row') {
        for (const b of ch.buttons) if (b.style !== 'link') register(b.categoryKey, b.label);
        for (const o of ch.selectOptions) register(o.categoryKey, o.label);
      }
    };
    for (const blk of next.v2Blocks) {
      if (blk.kind === 'container') blk.children.forEach(walkChild);
      else walkChild(blk);
    }
    const missing = Array.from(keys.entries()).filter(
      ([k]) => !next.categories.some((c) => c.key === k)
    );
    if (missing.length === 0) return next;
    return {
      ...next,
      categories: [
        ...next.categories,
        ...missing.map(([key, label]) => ({
          key,
          label,
          description: '',
          welcomeTitle: label,
          welcomeMessage: 'Welcome {user}! Support will reply shortly.',
        })),
      ],
    };
  };

  const onChange = (next: TicketPanelDocument) => rawOnChange(syncPanelCategories(next));

  const openOptionModal = (rawKey: string, fallbackLabel?: string) => {
    const key = rawKey.trim() || 'support';
    const exists = panel.categories.some((c) => c.key === key);
    if (!exists) {
      onChange({
        ...panel,
        categories: [
          ...panel.categories,
          {
            key,
            label: fallbackLabel || key,
            description: 'Ticket option',
            welcomeTitle: fallbackLabel || key,
            welcomeMessage: 'Welcome {user}! Staff will reply shortly.',
          },
        ],
      });
    }
    onConfigureCategory?.(key);
  };

  const [editingId, setEditingId] = useState<string | null>(null);
  const [inlineTextId, setInlineTextId] = useState<string | null>(null);
  const [openSelectId, setOpenSelectId] = useState<string | null>(null);
  const [selectedChannelId, setSelectedChannelId] = useState(panel.channelId || '');
  const [dragArmedId, setDragArmedId] = useState<string | null>(null);
  const [dragTopIdx, setDragTopIdx] = useState<number | null>(null);
  const [dragChild, setDragChild] = useState<{ containerId: string; idx: number } | null>(null);
  const [dragContentBtn, setDragContentBtn] = useState(false);
  const [confirmSendOpen, setConfirmSendOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [announcePromptChannelId, setAnnouncePromptChannelId] = useState<string | null>(null);

  const quotaAlerts: string[] = [];
  if (report.stats.containerCount >= limits.maxContainersPerMessage) {
    quotaAlerts.push(
      t('dash.limit_reached_emoji', {
        limit: `${report.stats.containerCount}/${limits.maxContainersPerMessage} ${t('plan.containers')}`,
      })
    );
  }
  if (report.stats.buttonCount > limits.maxButtonsPerPanel) {
    quotaAlerts.push(
      t('dash.limit_reached_emoji', {
        limit: `${report.stats.buttonCount}/${limits.maxButtonsPerPanel} ${t('plan.buttons')}`,
      })
    );
  }
  if (report.stats.selectOptionCount > limits.maxSelectOptions) {
    quotaAlerts.push(
      t('dash.limit_reached_emoji', {
        limit: `${report.stats.selectOptionCount}/${limits.maxSelectOptions} ${t('plan.selects')}`,
      })
    );
  }

  const hardBlockingErrors = [
    ...report.errors,
    ...(report.stats.containerCount > limits.maxContainersPerMessage ? ['Container limit exceeded'] : []),
    ...(report.stats.embedCount > limits.maxEmbedsPerMessage ? ['Embed limit exceeded'] : []),
    ...(report.stats.buttonCount > limits.maxButtonsPerPanel ? ['Button limit exceeded'] : []),
    ...(report.stats.selectOptionCount > limits.maxSelectOptions ? ['Select option limit exceeded'] : []),
  ];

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

  const isAnnouncementChannel = (channelId: string) =>
    resources.channels.some((c) => c.id === channelId && c.type === 5);

  const handleSelectChannel = (nextChannelId: string) => {
    setSelectedChannelId(nextChannelId);
    if (
      nextChannelId &&
      panel.deliveryMode === 'thread' &&
      !panel.parentChannelId &&
      isAnnouncementChannel(nextChannelId)
    ) {
      setAnnouncePromptChannelId(nextChannelId);
    }
  };

  const createChild = (
    kind: V2ChildBlock['kind'],
    actionTrigger?: 'buttons' | 'select'
  ): V2ChildBlock => {
    if (kind === 'text') {
      return { id: uid('txt'), kind: 'text', content: '## Support Section\nDouble-click to edit text.' };
    }
    if (kind === 'separator') {
      return { id: uid('sep'), kind: 'separator', divider: true, spacing: 'small' };
    }
    if (kind === 'section') {
      return {
        id: uid('sec'),
        kind: 'section',
        texts: ['**Quick Assistance**', 'Click the button on the right to open a ticket.'],
        accessoryType: 'button',
        buttonLabel: 'Open Ticket',
        buttonStyle: 'primary',
        buttonCategoryKey: 'support',
      };
    }
    if (kind === 'file') {
      return {
        id: uid('fil'),
        kind: 'file',
        fileName: 'support-guide.txt',
        fileUrl: '',
        spoiler: false,
      };
    }
    if (kind === 'media') {
      return {
        id: uid('med'),
        kind: 'media',
        urls: ['/brand/leon-banner.jpg'],
        items: [{ url: '/brand/leon-banner.jpg', description: '', spoiler: false }],
      };
    }
    return {
      id: uid('row'),
      kind: 'action_row',
      triggerKind: actionTrigger || panel.triggerKind,
      placeholder: 'Select a category',
      buttons: [{ id: uid('btn'), categoryKey: 'support', label: 'Open Ticket', style: 'primary' }],
      selectOptions: [{ id: uid('opt'), categoryKey: 'support', label: 'General Support', description: 'Ask anything' }],
    };
  };

  const applyV2Preset = (preset: 'banner_section' | 'dual_container' | 'no_container' | 'classic_container') => {
    setEditingId(null);
    setInlineTextId(null);
    if (preset === 'banner_section') {
      onChange({
        ...panel,
        v2Blocks: [
          {
            id: uid('med'),
            kind: 'media',
            urls: ['/brand/leon-banner.jpg'],
            items: [{ url: '/brand/leon-banner.jpg', description: 'Ticket Banner', spoiler: false }],
          },
          {
            id: uid('sec'),
            kind: 'section',
            texts: ['**Need help from our team?**', 'Click the button on the right to open a private ticket.'],
            accessoryType: 'button',
            buttonLabel: 'Open Ticket',
            buttonStyle: 'secondary',
            buttonCategoryKey: 'support',
          },
        ],
      });
      return;
    }
    if (preset === 'dual_container') {
      onChange({
        ...panel,
        v2Blocks: [
          {
            id: uid('ctr'),
            kind: 'container',
            accentColor: '#5865f2',
            useAccentColor: true,
            spoiler: false,
            children: [
              {
                id: uid('sec'),
                kind: 'section',
                texts: ['## Support Desk', 'Choose the department you want to contact below.'],
                accessoryType: 'thumbnail',
                thumbnailUrl: '/brand/leon-avatar.jpg',
              },
            ],
          },
          { id: uid('sep'), kind: 'separator', divider: true, spacing: 'small' },
          {
            id: uid('ctr'),
            kind: 'container',
            accentColor: '#10b981',
            useAccentColor: true,
            spoiler: false,
            children: [
              {
                id: uid('txt'),
                kind: 'text',
                content: '-# Direct actions work cleanly inside a second container.',
              },
              createChild('action_row', panel.triggerKind),
            ],
          },
        ],
      });
      return;
    }
    if (preset === 'no_container') {
      onChange({
        ...panel,
        v2Blocks: [
          {
            id: uid('med'),
            kind: 'media',
            urls: ['/brand/leon-banner.jpg'],
            items: [{ url: '/brand/leon-banner.jpg', description: '', spoiler: false }],
          },
          { id: uid('sep'), kind: 'separator', divider: true, spacing: 'small' },
          {
            id: uid('txt'),
            kind: 'text',
            content: '## Support Center\nUse the actions below to open a ticket without any container box.',
          },
          createChild('action_row', panel.triggerKind),
        ],
      });
      return;
    }
    onChange({
      ...panel,
      v2Blocks: [
        {
          id: uid('ctr'),
          kind: 'container',
          accentColor: '#2563eb',
          useAccentColor: true,
          spoiler: false,
          children: [
            {
              id: uid('sec'),
              kind: 'section',
              texts: ['# Support Center', 'Select an option below to open a private conversation.'],
              accessoryType: 'thumbnail',
              thumbnailUrl: '/brand/leon-avatar.jpg',
            },
            { id: uid('sep'), kind: 'separator', divider: true, spacing: 'small' },
            createChild('action_row', panel.triggerKind),
          ],
        },
      ],
    });
  };

  const moveTop = (from: number, to: number) => {
    if (from === to || to < 0 || to >= panel.v2Blocks.length) return;
    const next = [...panel.v2Blocks];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange({ ...panel, v2Blocks: next });
  };

  const moveChild = (containerIdx: number, from: number, to: number) => {
    const ctr = panel.v2Blocks[containerIdx];
    if (!ctr || ctr.kind !== 'container' || from === to || to < 0 || to >= ctr.children.length) {
      return;
    }
    const children = [...ctr.children];
    const [moved] = children.splice(from, 1);
    children.splice(to, 0, moved);
    const nextTop = [...panel.v2Blocks];
    nextTop[containerIdx] = { ...ctr, children };
    onChange({ ...panel, v2Blocks: nextTop });
  };

  const stopInputDrag = {
    onMouseDown: (e: React.MouseEvent) => e.stopPropagation(),
    onDragStart: (e: React.DragEvent) => e.stopPropagation(),
  };

  const renderInlineMarkdown = (line: string) => {
    const tokens = line.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
    return tokens.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return (
          <strong key={idx} className="font-semibold text-white">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
        return (
          <em key={idx} className="italic">
            {part.slice(1, -1)}
          </em>
        );
      }
      if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
        return (
          <code key={idx} className="rounded bg-[#1e1f22] px-1 py-0.5 font-mono text-[12px] text-[#e3e5e8]">
            {part.slice(1, -1)}
          </code>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  };

  const renderMarkdownLines = (text: string) =>
    text.split('\n').map((line, i) => {
      if (line.startsWith('# ')) {
        return (
          <div key={i} className="text-lg font-bold text-white leading-snug">
            {renderInlineMarkdown(line.slice(2))}
          </div>
        );
      }
      if (line.startsWith('## ')) {
        return (
          <div key={i} className="text-base font-semibold text-white leading-snug">
            {renderInlineMarkdown(line.slice(3))}
          </div>
        );
      }
      if (line.startsWith('### ')) {
        return (
          <div key={i} className="text-sm font-semibold text-white leading-snug">
            {renderInlineMarkdown(line.slice(4))}
          </div>
        );
      }
      if (line.startsWith('-# ')) {
        return (
          <div key={i} className="text-[11px] text-[#949ba4]">
            {renderInlineMarkdown(line.slice(3))}
          </div>
        );
      }
      if (line.startsWith('> ')) {
        return (
          <div key={i} className="border-l-2 border-[#4e5058] pl-2.5 text-[13px] leading-relaxed text-[#dbdee1]/90">
            {renderInlineMarkdown(line.slice(2))}
          </div>
        );
      }
      return (
        <div key={i} className="text-[13px] leading-relaxed text-[#dbdee1]">
          {line ? renderInlineMarkdown(line) : '\u00A0'}
        </div>
      );
    });

  const renderHoverControls = (
    blockId: string,
    onDelete: () => void,
    allowDrag: boolean,
    topMeta?: { idx: number; total: number; onMoveUp: () => void; onMoveDown: () => void }
  ) => (
    <div className="pointer-events-none absolute -top-3 right-2 z-30 flex items-center gap-1 opacity-0 transition-opacity group-hover/item:opacity-100">
      {topMeta && (
        <>
          <button
            type="button"
            disabled={topMeta.idx === 0}
            onClick={(e) => {
              e.stopPropagation();
              topMeta.onMoveUp();
            }}
            className="pointer-events-auto rounded-md bg-[#1e1f22] p-1 text-[#b5bac1] hover:text-white border border-[#3f4147] shadow-md disabled:opacity-35"
          >
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={topMeta.idx >= topMeta.total - 1}
            onClick={(e) => {
              e.stopPropagation();
              topMeta.onMoveDown();
            }}
            className="pointer-events-auto rounded-md bg-[#1e1f22] p-1 text-[#b5bac1] hover:text-white border border-[#3f4147] shadow-md disabled:opacity-35"
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
        </>
      )}
      {allowDrag && (
        <button
          type="button"
          onMouseDown={(e) => {
            e.stopPropagation();
            setDragArmedId(blockId);
          }}
          onMouseUp={() => setDragArmedId(null)}
          className="pointer-events-auto cursor-grab rounded-md bg-[#1e1f22] p-1 text-[#b5bac1] hover:text-white border border-[#3f4147] shadow-md"
        >
          <GripVertical className="w-3.5 h-3.5" />
        </button>
      )}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setEditingId(editingId === blockId ? null : blockId);
        }}
        className="pointer-events-auto rounded-md bg-[#1e1f22] p-1 text-[#b5bac1] hover:text-white border border-[#3f4147] shadow-md"
      >
        <Pencil className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onDelete();
        }}
        className="pointer-events-auto rounded-md bg-[#1e1f22] p-1 text-red-400 hover:bg-red-500/20 border border-[#3f4147] shadow-md"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );

  const renderActionRow = (
    row: V2ActionRowBlock,
    onUpdate: (next: V2ActionRowBlock) => void,
    onDelete: () => void,
    allowDrag: boolean,
    topMeta?: { idx: number; total: number; onMoveUp: () => void; onMoveDown: () => void }
  ) => {
    const isEditing = editingId === row.id;

    return (
      <div
        key={row.id}
        className="group/item relative rounded-lg p-1.5 transition hover:bg-white/[0.03] hover:ring-1 hover:ring-[#5865f2]/60"
      >
        {renderHoverControls(row.id, onDelete, allowDrag, topMeta)}

        {row.triggerKind === 'select' ? (
          <div className="relative max-w-md">
            <button
              type="button"
              onClick={() => setOpenSelectId(openSelectId === row.id ? null : row.id)}
              className="flex w-full items-center justify-between rounded-md bg-[#1e1f22] border border-[#3f4147] px-3 py-2 text-xs text-[#b5bac1] hover:border-[#5865f2]/70 transition"
            >
              <span className="truncate">{row.placeholder || 'Select a category'}</span>
              <ChevronDown className="w-4 h-4 shrink-0" />
            </button>
            {openSelectId === row.id && (
              <div className="mt-1 rounded-md border border-[#3f4147] bg-[#2b2d31] p-1 shadow-xl space-y-0.5">
                {row.selectOptions.map((opt) => (
                  <div
                    key={opt.id}
                    className="flex items-center gap-2.5 rounded px-2.5 py-1.5 hover:bg-[#35373c]"
                  >
                    {opt.emoji && <EmojiDisplay value={opt.emoji} size={16} />}
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-white truncate">{opt.label}</div>
                      {opt.description && (
                        <div className="text-[11px] text-[#949ba4] truncate">{opt.description}</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {row.buttons.map((btn) => (
              <button
                key={btn.id}
                type="button"
                onDoubleClick={() => setEditingId(row.id)}
                className={`inline-flex items-center gap-1.5 rounded px-3.5 py-1.5 text-xs font-medium ${discordBtnStyle(
                  btn.style
                )}`}
              >
                {btn.emoji && <EmojiDisplay value={btn.emoji} size={15} />}
                <span>{btn.label}</span>
              </button>
            ))}
          </div>
        )}

        {isEditing && (
          <div
            {...stopInputDrag}
            className="mt-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3 text-xs text-[var(--text-primary)] space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => onUpdate({ ...row, triggerKind: 'buttons' })}
                  className={`rounded px-2.5 py-1 font-medium ${
                    row.triggerKind === 'buttons'
                      ? 'leon-btn-primary'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                  }`}
                >
                  Buttons
                </button>
                <button
                  type="button"
                  onClick={() => onUpdate({ ...row, triggerKind: 'select' })}
                  className={`rounded px-2.5 py-1 font-medium ${
                    row.triggerKind === 'select'
                      ? 'leon-btn-primary'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                  }`}
                >
                  Select Menu
                </button>
              </div>
              <button
                type="button"
                onClick={() => setEditingId(null)}
                className="text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                Done
              </button>
            </div>

            {row.triggerKind === 'buttons' ? (
              <div className="space-y-2">
                {row.buttons.map((btn, i) => (
                  <div key={btn.id} className="flex flex-wrap items-center gap-1.5">
                    <EmojiPicker
                      value={btn.emoji}
                      serverEmojis={resources.emojis}
                      onChange={(emoji) => {
                        const next = [...row.buttons];
                        next[i] = { ...btn, emoji };
                        onUpdate({ ...row, buttons: next });
                      }}
                    />
                    <input
                      type="text"
                      value={btn.label}
                      onChange={(e) => {
                        const next = [...row.buttons];
                        next[i] = { ...btn, label: e.target.value };
                        onUpdate({ ...row, buttons: next });
                      }}
                      placeholder="Label"
                      className="flex-1 min-w-[110px] rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 outline-none focus:border-[var(--accent)]"
                    />
                    <input
                      type="text"
                      value={btn.categoryKey}
                      onChange={(e) => {
                        const next = [...row.buttons];
                        next[i] = { ...btn, categoryKey: e.target.value };
                        onUpdate({ ...row, buttons: next });
                      }}
                      placeholder="Category key"
                      className="w-24 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 font-mono outline-none"
                    />
                    <SelectDropdown
                      value={btn.style}
                      options={STYLE_OPTIONS}
                      onChange={(val) => {
                        const next = [...row.buttons];
                        next[i] = { ...btn, style: val as ButtonStyleKind };
                        onUpdate({ ...row, buttons: next });
                      }}
                      className="w-28"
                    />
                    {btn.style === 'link' && (
                      <input
                        type="url"
                        value={btn.url || ''}
                        placeholder="https://..."
                        onChange={(e) => {
                          const next = [...row.buttons];
                          next[i] = { ...btn, url: e.target.value };
                          onUpdate({ ...row, buttons: next });
                        }}
                        className="w-40 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-[11px] outline-none"
                      />
                    )}
                    <label className="inline-flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                      <ToggleSwitch
                        checked={Boolean(btn.disabled)}
                        onChange={(disabled) => {
                          const next = [...row.buttons];
                          next[i] = { ...btn, disabled };
                          onUpdate({ ...row, buttons: next });
                        }}
                      />
                      Off
                    </label>
                    {onConfigureCategory && btn.style !== 'link' && (
                      <button
                        type="button"
                        onClick={() => openOptionModal(btn.categoryKey, btn.label)}
                        className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-[10px] font-medium text-[var(--accent-light)] hover:border-[var(--accent)]"
                        title={t('dash.configure_option_modal')}
                      >
                        <SlidersHorizontal className="w-3 h-3" />
                        <span>{t('dash.configure_option_modal')}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        onUpdate({ ...row, buttons: row.buttons.filter((_, idx) => idx !== i) })
                      }
                      className="p-1 text-red-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                {row.buttons.length < 5 && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdate({
                        ...row,
                        buttons: [
                          ...row.buttons,
                          {
                            id: uid('btn'),
                            categoryKey: `dept_${row.buttons.length + 1}`,
                            label: 'New Button',
                            style: 'primary',
                          },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-[11px]"
                  >
                    <Plus className="w-3 h-3" /> Add Button
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={row.placeholder || ''}
                    onChange={(e) => onUpdate({ ...row, placeholder: e.target.value })}
                    placeholder="Placeholder"
                    className="flex-1 min-w-[160px] rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 outline-none focus:border-[var(--accent)]"
                  />
                  <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                    <span>{t('dash.select_min_max')}</span>
                    <input
                      type="number"
                      min={1}
                      max={Math.max(1, row.selectOptions.length)}
                      value={row.minValues ?? 1}
                      onChange={(e) =>
                        onUpdate({
                          ...row,
                          minValues: Math.max(1, Math.min(25, Number(e.target.value) || 1)),
                        })
                      }
                      className="w-12 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-1 text-center outline-none"
                    />
                    <input
                      type="number"
                      min={1}
                      max={Math.max(1, row.selectOptions.length)}
                      value={row.maxValues ?? 1}
                      onChange={(e) =>
                        onUpdate({
                          ...row,
                          maxValues: Math.max(1, Math.min(25, Number(e.target.value) || 1)),
                        })
                      }
                      className="w-12 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-1 text-center outline-none"
                    />
                  </div>
                </div>
                {row.selectOptions.map((opt, i) => (
                  <div key={opt.id} className="flex flex-wrap items-center gap-1.5">
                    <EmojiPicker
                      value={opt.emoji}
                      serverEmojis={resources.emojis}
                      onChange={(emoji) => {
                        const next = [...row.selectOptions];
                        next[i] = { ...opt, emoji };
                        onUpdate({ ...row, selectOptions: next });
                      }}
                    />
                    <input
                      type="text"
                      value={opt.label}
                      onChange={(e) => {
                        const next = [...row.selectOptions];
                        next[i] = { ...opt, label: e.target.value };
                        onUpdate({ ...row, selectOptions: next });
                      }}
                      placeholder="Label"
                      className="flex-1 min-w-[100px] rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 outline-none"
                    />
                    <input
                      type="text"
                      value={opt.description || ''}
                      onChange={(e) => {
                        const next = [...row.selectOptions];
                        next[i] = { ...opt, description: e.target.value };
                        onUpdate({ ...row, selectOptions: next });
                      }}
                      placeholder="Description"
                      className="flex-1 min-w-[100px] rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 outline-none"
                    />
                    <input
                      type="text"
                      value={opt.categoryKey}
                      onChange={(e) => {
                        const next = [...row.selectOptions];
                        next[i] = { ...opt, categoryKey: e.target.value };
                        onUpdate({ ...row, selectOptions: next });
                      }}
                      placeholder="Key"
                      className="w-20 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 font-mono outline-none"
                    />
                    <label className="inline-flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                      <ToggleSwitch
                        checked={Boolean(opt.isDefault)}
                        onChange={(isDefault) => {
                          const next = [...row.selectOptions];
                          next[i] = { ...opt, isDefault };
                          onUpdate({ ...row, selectOptions: next });
                        }}
                      />
                      Default
                    </label>
                    {onConfigureCategory && (
                      <button
                        type="button"
                        onClick={() => openOptionModal(opt.categoryKey, opt.label)}
                        className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-[10px] font-medium text-[var(--accent-light)] hover:border-[var(--accent)]"
                        title={t('dash.configure_option_modal')}
                      >
                        <SlidersHorizontal className="w-3 h-3" />
                        <span>{t('dash.configure_option_modal')}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        onUpdate({
                          ...row,
                          selectOptions: row.selectOptions.filter((_, idx) => idx !== i),
                        })
                      }
                      className="p-1 text-red-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                {row.selectOptions.length < limits.maxSelectOptions && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdate({
                        ...row,
                        selectOptions: [
                          ...row.selectOptions,
                          {
                            id: uid('opt'),
                            categoryKey: `topic_${row.selectOptions.length + 1}`,
                            label: 'New Topic',
                            description: 'Support queue',
                          },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-[11px]"
                  >
                    <Plus className="w-3 h-3" /> Add Option
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderSection = (
    sec: V2SectionBlock,
    onUpdate: (next: V2SectionBlock) => void,
    onDelete: () => void,
    allowDrag: boolean,
    topMeta?: { idx: number; total: number; onMoveUp: () => void; onMoveDown: () => void }
  ) => {
    const isEditing = editingId === sec.id;
    const isInline = inlineTextId === sec.id;

    return (
      <div
        key={sec.id}
        className="group/item relative rounded-lg p-1.5 transition hover:bg-white/[0.03] hover:ring-1 hover:ring-[#5865f2]/60"
      >
        {renderHoverControls(sec.id, onDelete, allowDrag, topMeta)}

        <div className="flex items-start justify-between gap-3">
          <div
            {...stopInputDrag}
            className="flex-1 space-y-1 cursor-text"
            onDoubleClick={() => setInlineTextId(sec.id)}
          >
            {isInline ? (
              <textarea
                autoFocus
                rows={3}
                value={sec.texts.join('\n')}
                onBlur={() => setInlineTextId(null)}
                onChange={(e) => onUpdate({ ...sec, texts: e.target.value.split('\n').slice(0, 3) })}
                className="w-full rounded bg-[#1e1f22] border border-[#5865f2] p-2 text-xs text-white outline-none"
              />
            ) : (
              sec.texts.slice(0, 3).map((txt, idx) => <div key={idx}>{renderMarkdownLines(txt)}</div>)
            )}
          </div>

          {sec.accessoryType === 'thumbnail' ? (
            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-md bg-[#1e1f22] border border-[#3f4147] flex items-center justify-center">
              {sec.thumbnailUrl ? (
                <img src={sec.thumbnailUrl} alt="thumb" className="h-full w-full object-cover" />
              ) : (
                <ImageIcon className="w-5 h-5 text-[#949ba4]" />
              )}
            </div>
          ) : (
            <button
              type="button"
              onDoubleClick={() => setEditingId(sec.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium ${discordBtnStyle(
                sec.buttonStyle
              )}`}
            >
              {sec.buttonEmoji && <EmojiDisplay value={sec.buttonEmoji} size={15} />}
              <span>{sec.buttonLabel || 'Open'}</span>
            </button>
          )}
        </div>

        {isEditing && (
          <div
            {...stopInputDrag}
            className="mt-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3 text-xs text-[var(--text-primary)] space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <SelectDropdown
                value={sec.accessoryType}
                options={ACCESSORY_OPTIONS}
                onChange={(val) =>
                  onUpdate({ ...sec, accessoryType: val as 'button' | 'thumbnail' })
                }
                className="w-48"
              />
              <button
                type="button"
                onClick={() => setEditingId(null)}
                className="text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                Done
              </button>
            </div>

            {sec.accessoryType === 'thumbnail' ? (
              <div className="space-y-2">
                <ImageInput
                  value={sec.thumbnailUrl || ''}
                  onChange={(thumbnailUrl) => onUpdate({ ...sec, thumbnailUrl })}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={sec.thumbnailDescription || ''}
                    placeholder="Alt text / description"
                    onChange={(e) =>
                      onUpdate({ ...sec, thumbnailDescription: e.target.value })
                    }
                    className="flex-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-[11px] outline-none"
                  />
                  <label className="inline-flex items-center gap-1.5 text-[11px]">
                    <ToggleSwitch
                      checked={Boolean(sec.thumbnailSpoiler)}
                      onChange={(thumbnailSpoiler) =>
                        onUpdate({ ...sec, thumbnailSpoiler })
                      }
                    />
                    Spoiler
                  </label>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-1.5">
                <EmojiPicker
                  value={sec.buttonEmoji}
                  serverEmojis={resources.emojis}
                  onChange={(buttonEmoji) => onUpdate({ ...sec, buttonEmoji })}
                />
                <input
                  type="text"
                  value={sec.buttonLabel || ''}
                  onChange={(e) => onUpdate({ ...sec, buttonLabel: e.target.value })}
                  placeholder="Button label"
                  className="flex-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 outline-none"
                />
                <input
                  type="text"
                  value={sec.buttonCategoryKey || 'support'}
                  onChange={(e) => onUpdate({ ...sec, buttonCategoryKey: e.target.value })}
                  placeholder="Category"
                  className="w-24 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 font-mono outline-none"
                />
                <SelectDropdown
                  value={sec.buttonStyle || 'primary'}
                  options={STYLE_OPTIONS}
                  onChange={(val) =>
                    onUpdate({ ...sec, buttonStyle: val as ButtonStyleKind })
                  }
                  className="w-28"
                />
                {sec.buttonStyle === 'link' && (
                  <input
                    type="url"
                    value={sec.buttonUrl || ''}
                    placeholder="https://..."
                    onChange={(e) => onUpdate({ ...sec, buttonUrl: e.target.value })}
                    className="w-40 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-[11px] outline-none"
                  />
                )}
                <label className="inline-flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                  <ToggleSwitch
                    checked={Boolean(sec.buttonDisabled)}
                    onChange={(buttonDisabled) => onUpdate({ ...sec, buttonDisabled })}
                  />
                  Off
                </label>
                {onConfigureCategory && sec.buttonStyle !== 'link' && (
                  <button
                    type="button"
                    onClick={() =>
                      openOptionModal(sec.buttonCategoryKey || 'support', sec.buttonLabel)
                    }
                    className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-[10px] font-medium text-[var(--accent-light)] hover:border-[var(--accent)]"
                  >
                    <SlidersHorizontal className="w-3 h-3" />
                    <span>{t('dash.configure_option_modal')}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderChildBlock = (
    child: V2ChildBlock,
    onUpdate: (next: V2ChildBlock) => void,
    onDelete: () => void,
    containerId?: string,
    childIdx?: number,
    containerIdx?: number,
    topMeta?: { idx: number; total: number; onMoveUp: () => void; onMoveDown: () => void }
  ) => {
    const canDragChild = containerId !== undefined && childIdx !== undefined && containerIdx !== undefined;
    const allowDrag = canDragChild || Boolean(topMeta);
    const dragProps = canDragChild
      ? {
          draggable: dragArmedId === child.id,
          onDragStart: (e: React.DragEvent) => {
            if (dragArmedId !== child.id) {
              e.preventDefault();
              return;
            }
            e.stopPropagation();
            setDragChild({ containerId: containerId!, idx: childIdx! });
          },
          onDragOver: (e: React.DragEvent) => e.preventDefault(),
          onDrop: (e: React.DragEvent) => {
            e.stopPropagation();
            if (dragChild && dragChild.containerId === containerId) {
              moveChild(containerIdx!, dragChild.idx, childIdx!);
            }
            setDragChild(null);
            setDragArmedId(null);
          },
          onDragEnd: () => {
            setDragChild(null);
            setDragArmedId(null);
          },
        }
      : {};

    if (child.kind === 'section') {
      return (
        <div key={child.id} {...dragProps}>
          {renderSection(child, (n) => onUpdate(n), onDelete, allowDrag, topMeta)}
        </div>
      );
    }

    if (child.kind === 'action_row') {
      return (
        <div key={child.id} {...dragProps}>
          {renderActionRow(child, (n) => onUpdate(n), onDelete, allowDrag, topMeta)}
        </div>
      );
    }

    if (child.kind === 'text') {
      const isInline = inlineTextId === child.id;
      const isEdit = editingId === child.id;
      return (
        <div
          key={child.id}
          {...dragProps}
          onDoubleClick={() => setInlineTextId(child.id)}
          className="group/item relative rounded-lg p-1.5 transition hover:bg-white/[0.03] hover:ring-1 hover:ring-[#5865f2]/60 cursor-text"
        >
          {renderHoverControls(child.id, onDelete, allowDrag, topMeta)}
          {isInline || isEdit ? (
            <textarea
              {...stopInputDrag}
              autoFocus
              rows={3}
              value={child.content}
              onBlur={() => {
                setInlineTextId(null);
                setEditingId(null);
              }}
              onChange={(e) => onUpdate({ ...child, content: e.target.value })}
              className="w-full rounded bg-[#1e1f22] border border-[#5865f2] p-2 text-xs text-white outline-none"
            />
          ) : (
            renderMarkdownLines(child.content)
          )}
        </div>
      );
    }

    if (child.kind === 'separator') {
      const isEdit = editingId === child.id;
      return (
        <div
          key={child.id}
          {...dragProps}
          className="group/item relative rounded-lg px-1.5 py-2 transition hover:bg-white/[0.03] hover:ring-1 hover:ring-[#5865f2]/60"
        >
          {renderHoverControls(child.id, onDelete, allowDrag, topMeta)}
          <div className={child.spacing === 'large' ? 'py-2' : 'py-0.5'}>
            {child.divider ? (
              <div className="h-px w-full bg-[#3f4147]" />
            ) : (
              <div className="h-2 w-full border border-dashed border-[#3f4147]/50 rounded" />
            )}
          </div>
          {isEdit && (
            <div
              {...stopInputDrag}
              className="mt-2 flex items-center gap-3 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2 text-xs text-[var(--text-primary)]"
            >
              <span className="text-[11px]">{t('ui.visible_line')}</span>
              <ToggleSwitch
                checked={child.divider}
                onChange={(divider) => onUpdate({ ...child, divider })}
              />
              <SelectDropdown
                value={child.spacing}
                options={SPACING_OPTIONS}
                onChange={(val) =>
                  onUpdate({ ...child, spacing: val as 'small' | 'large' })
                }
                className="w-28"
              />
            </div>
          )}
        </div>
      );
    }

    if (child.kind === 'file') {
      const isEdit = editingId === child.id;
      return (
        <div
          key={child.id}
          {...dragProps}
          className="group/item relative rounded-lg p-1.5 transition hover:bg-white/[0.03] hover:ring-1 hover:ring-[#5865f2]/60"
        >
          {renderHoverControls(child.id, onDelete, allowDrag, topMeta)}
          <div className="flex items-center justify-between gap-3 rounded-lg border border-[#3f4147] bg-[#2b2d31] px-3.5 py-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#1e1f22] text-[#00a8fc]">
                <FileText className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="truncate text-xs font-medium text-[#00a8fc]">
                    {child.fileName || 'attachment.txt'}
                  </span>
                  {child.spoiler && (
                    <span className="rounded bg-[#1e1f22] px-1.5 py-0.5 text-[9px] font-semibold uppercase text-[#b5bac1]">
                      SPOILER
                    </span>
                  )}
                </div>
                <div className="truncate text-[11px] text-[#949ba4]">
                  {child.fileUrl ? 'Type 13 File Attachment' : t('dash.file_upload_hint')}
                </div>
              </div>
            </div>
          </div>
          {isEdit && (
            <div
              {...stopInputDrag}
              className="mt-2 space-y-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2.5 text-xs text-[var(--text-primary)]"
            >
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={child.fileName}
                  onChange={(e) => onUpdate({ ...child, fileName: e.target.value })}
                  placeholder="file-name.txt"
                  className="flex-1 min-w-[140px] rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-xs outline-none"
                />
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] hover:border-[var(--accent)]">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload</span>
                  <input
                    type="file"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file || file.size > 2 * 1024 * 1024) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        if (typeof reader.result === 'string') {
                          onUpdate({
                            ...child,
                            fileName: file.name,
                            fileUrl: reader.result,
                          });
                        }
                      };
                      reader.readAsDataURL(file);
                    }}
                  />
                </label>
                <label className="inline-flex items-center gap-1 text-[11px]">
                  <ToggleSwitch
                    checked={Boolean(child.spoiler)}
                    onChange={(spoiler) => onUpdate({ ...child, spoiler })}
                  />
                  Spoiler
                </label>
              </div>
              <input
                type="url"
                value={child.fileUrl.startsWith('data:') ? '' : child.fileUrl}
                onChange={(e) => onUpdate({ ...child, fileUrl: e.target.value })}
                placeholder={t('dash.file_upload_hint')}
                className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-[11px] outline-none"
              />
            </div>
          )}
        </div>
      );
    }

    const isEdit = editingId === child.id;
    const previewMedia = (
      child.items && child.items.length > 0
        ? child.items
        : child.urls.map((u) => ({ url: u, description: '', spoiler: false }))
    )
      .filter((x) => Boolean(x.url))
      .slice(0, 10);

    return (
      <div
        key={child.id}
        {...dragProps}
        className="group/item relative rounded-lg p-1.5 transition hover:bg-white/[0.03] hover:ring-1 hover:ring-[#5865f2]/60"
      >
        {renderHoverControls(child.id, onDelete, allowDrag, topMeta)}
        {previewMedia.length <= 1 ? (
          previewMedia[0] && (
            <div className="relative overflow-hidden rounded-lg border border-[#3f4147]/60 bg-[#1e1f22]">
              <img
                src={previewMedia[0].url}
                alt={previewMedia[0].description || 'media'}
                className={`max-h-72 w-full object-cover ${
                  previewMedia[0].spoiler ? 'blur-md scale-105' : ''
                }`}
              />
              {previewMedia[0].spoiler && (
                <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black/80 px-3 py-1 text-[11px] font-bold tracking-wider text-white">
                  SPOILER
                </span>
              )}
            </div>
          )
        ) : (
          <div
            className={`grid gap-1.5 ${
              previewMedia.length === 2 ? 'grid-cols-2' : 'grid-cols-3'
            }`}
          >
            {previewMedia.map((m, idx) => (
              <div
                key={idx}
                className="relative overflow-hidden rounded-md border border-[#3f4147]/60 bg-[#1e1f22]"
              >
                <img
                  src={m.url}
                  alt={m.description || 'media'}
                  className={`w-full object-cover ${
                    previewMedia.length === 2 ? 'h-44' : 'h-28'
                  } ${m.spoiler ? 'blur-md scale-105' : ''}`}
                />
                {m.spoiler && (
                  <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black/80 px-2 py-0.5 text-[10px] font-bold text-white">
                    SPOILER
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
        {isEdit && (
          <div
            {...stopInputDrag}
            className="mt-2 space-y-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2.5 text-xs text-[var(--text-primary)]"
          >
            {(child.items && child.items.length > 0
              ? child.items
              : child.urls.map((u) => ({ url: u, description: '', spoiler: false }))
            ).map((mItem, mi, arr) => (
              <div key={mi} className="space-y-1.5 rounded border border-[var(--border-subtle)] p-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium">Media Item {mi + 1}</span>
                  {arr.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        const filtered = arr.filter((_, j) => j !== mi);
                        onUpdate({
                          ...child,
                          items: filtered,
                          urls: filtered.map((x) => x.url).filter(Boolean),
                        });
                      }}
                      className="text-red-400 p-0.5"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <ImageInput
                  value={mItem.url}
                  onChange={(url) => {
                    const nextItems = [...arr];
                    nextItems[mi] = { ...mItem, url };
                    onUpdate({
                      ...child,
                      items: nextItems,
                      urls: nextItems.map((x) => x.url).filter(Boolean),
                    });
                  }}
                />
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={mItem.description || ''}
                    placeholder="Alt text / description"
                    onChange={(e) => {
                      const nextItems = [...arr];
                      nextItems[mi] = { ...mItem, description: e.target.value };
                      onUpdate({
                        ...child,
                        items: nextItems,
                        urls: nextItems.map((x) => x.url).filter(Boolean),
                      });
                    }}
                    className="flex-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-[11px] outline-none"
                  />
                  <label className="inline-flex items-center gap-1 text-[11px]">
                    <ToggleSwitch
                      checked={Boolean(mItem.spoiler)}
                      onChange={(spoiler) => {
                        const nextItems = [...arr];
                        nextItems[mi] = { ...mItem, spoiler };
                        onUpdate({
                          ...child,
                          items: nextItems,
                          urls: nextItems.map((x) => x.url).filter(Boolean),
                        });
                      }}
                    />
                    Spoiler
                  </label>
                </div>
              </div>
            ))}
            {(child.items?.length || child.urls.length) < 10 && (
              <button
                type="button"
                onClick={() => {
                  const base =
                    child.items && child.items.length > 0
                      ? child.items
                      : child.urls.map((u) => ({ url: u, description: '', spoiler: false }));
                  const nextItems = [...base, { url: '', description: '', spoiler: false }];
                  onUpdate({
                    ...child,
                    items: nextItems,
                    urls: nextItems.map((x) => x.url).filter(Boolean),
                  });
                }}
                className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-[11px]"
              >
                <Plus className="w-3 h-3" /> Add Media (up to 10)
              </button>
            )}
          </div>
        )}
      </div>
    );
  };

  const switchTriggerKind = (nextKind: 'buttons' | 'select') => {
    const nextBlocks = panel.v2Blocks.map((block) => {
      if (block.kind === 'container') {
        return {
          ...block,
          children: block.children.map((ch) =>
            ch.kind === 'action_row' ? { ...ch, triggerKind: nextKind } : ch
          ),
        };
      }
      if (block.kind === 'action_row') {
        return { ...block, triggerKind: nextKind };
      }
      return block;
    });
    onChange({
      ...panel,
      triggerKind: nextKind,
      v2Blocks: nextBlocks,
    });
  };

  const handleDeployClick = () => {
    const targetId = selectedChannelId || panel.channelId || '';
    if (
      targetId &&
      panel.deliveryMode === 'thread' &&
      !panel.parentChannelId &&
      isAnnouncementChannel(targetId)
    ) {
      setAnnouncePromptChannelId(targetId);
      return;
    }
    if (dirty) {
      setConfirmSendOpen(true);
      return;
    }
    onDeploy(targetId);
  };

  return (
    <div className="space-y-4">
      <div className="leon-card rounded-xl p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="text"
            value={panel.name}
            onChange={(e) => onChange({ ...panel, name: e.target.value })}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-sm font-medium outline-none focus:border-[var(--accent)]"
          />

          <div className="flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5">
            {(['v2', 'embed', 'content'] as PanelRenderMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => onChange({ ...panel, renderMode: mode })}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                  panel.renderMode === mode
                    ? 'leon-btn-primary'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {mode === 'v2' && <Layers className="w-3.5 h-3.5" />}
                {mode === 'embed' && <ImageIcon className="w-3.5 h-3.5" />}
                {mode === 'content' && <MessageSquare className="w-3.5 h-3.5" />}
                <span>
                  {mode === 'v2'
                    ? t('dash.mode_container')
                    : mode === 'embed'
                      ? t('dash.mode_embed')
                      : t('dash.mode_text')}
                </span>
              </button>
            ))}
          </div>

          <div className="flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5">
            <button
              type="button"
              onClick={() => switchTriggerKind('buttons')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                panel.triggerKind === 'buttons'
                  ? 'leon-btn-primary'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t('dash.trigger_buttons')}
            </button>
            <button
              type="button"
              onClick={() => switchTriggerKind('select')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                panel.triggerKind === 'select'
                  ? 'leon-btn-primary'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t('dash.trigger_select')}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="w-52">
            <EntityAutocomplete
              options={channelOptions}
              selectedIds={selectedChannelId ? [selectedChannelId] : []}
              multiple={false}
              placeholder="Channel"
              onChange={(ids) => handleSelectChannel(ids[0] || '')}
            />
          </div>

          <button
            type="button"
            disabled={saving || cooldownSeconds > 0 || hardBlockingErrors.length > 0}
            onClick={onSave}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-medium disabled:opacity-40"
          >
            <Save className="w-3.5 h-3.5" />
            <span>
              {cooldownSeconds > 0
                ? t('dash.cooldown_wait', { s: cooldownSeconds })
                : saving
                  ? '...'
                  : t('dash.save_panel')}
            </span>
          </button>

          <button
            type="button"
            disabled={deploying || hardBlockingErrors.length > 0}
            onClick={handleDeployClick}
            className="leon-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium disabled:opacity-40"
          >
            <Rocket className="w-3.5 h-3.5" />
            <span>{deploying ? '...' : t('dash.deploy_panel')}</span>
          </button>

          {onDelete && (
            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(true)}
              title={t('dash.delete_panel')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-400 hover:bg-red-500/20"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {dirty && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-4 py-2.5 text-xs">
          <span className="font-medium">{t('dash.unsaved_notice')}</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onDiscard}
              className="inline-flex items-center gap-1 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1 font-medium"
            >
              <RotateCcw className="w-3 h-3" />
              <span>{t('dash.discard')}</span>
            </button>
            <button
              type="button"
              disabled={saving || cooldownSeconds > 0}
              onClick={onSave}
              className="leon-btn-primary inline-flex items-center gap-1 rounded-md px-3 py-1 font-medium disabled:opacity-40"
            >
              <Save className="w-3 h-3" />
              <span>
                {cooldownSeconds > 0
                  ? t('dash.cooldown_wait', { s: cooldownSeconds })
                  : t('dash.save_panel')}
              </span>
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)] px-1">
        <span>{t('dash.canvas_hint')}</span>
        <div className="flex flex-wrap items-center gap-3 font-mono">
          <span>
            {t('plan.containers')}: {report.stats.containerCount}/{limits.maxContainersPerMessage}
          </span>
          <span>
            {t('plan.embeds')}: {report.stats.embedCount}/{limits.maxEmbedsPerMessage}
          </span>
          <span>
            {t('plan.buttons')}: {report.stats.buttonCount}/{limits.maxButtonsPerPanel}
          </span>
          <span>
            {t('plan.selects')}: {report.stats.selectOptionCount}/{limits.maxSelectOptions}
          </span>
          <span className="text-[var(--text-muted)]">·</span>
          <span>
            {t('messages.discord_limits')}{' '}
            {panel.renderMode === 'v2'
              ? `${report.stats.componentCount}/40 · ${report.stats.textChars}/4000`
              : panel.renderMode === 'embed'
                ? `${report.stats.embedCount}/10 · ${report.stats.embedChars}/6000`
                : `${panel.contentText.length}/2000`}
          </span>
        </div>
      </div>

      {quotaAlerts.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
          <span>{quotaAlerts[0]}</span>
          <button
            type="button"
            onClick={onOpenPlans}
            className="font-semibold underline hover:text-white"
          >
            {t('dash.buy_plan')}
          </button>
        </div>
      )}

      {hardBlockingErrors.length > 0 && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300 space-y-1">
          {hardBlockingErrors.map((err, i) => (
            <div key={i} className="flex items-center gap-2">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{err}</span>
            </div>
          ))}
        </div>
      )}

      {panel.renderMode === 'v2' && (
        <div className="leon-card rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-secondary)] mr-1">
              <Sparkles className="w-3.5 h-3.5 text-[var(--accent-light)]" />
              <span>{t('dash.v2_presets')}</span>
            </span>
            <button
              type="button"
              onClick={() => applyV2Preset('banner_section')}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-medium hover:border-[var(--accent)] transition"
            >
              {t('dash.preset_banner_section')}
            </button>
            <button
              type="button"
              onClick={() => applyV2Preset('no_container')}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-medium hover:border-[var(--accent)] transition"
            >
              {t('dash.preset_no_container')}
            </button>
            <button
              type="button"
              disabled={limits.maxContainersPerMessage < 2}
              onClick={() => applyV2Preset('dual_container')}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-medium hover:border-[var(--accent)] transition disabled:opacity-40"
            >
              {t('dash.preset_dual_container')}
            </button>
            <button
              type="button"
              onClick={() => applyV2Preset('classic_container')}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-medium hover:border-[var(--accent)] transition"
            >
              {t('dash.preset_classic_container')}
            </button>
          </div>
          {report.stats.containerCount === 0 && (
            <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--accent-light)]">
              {t('dash.v2_no_container_badge')}
            </span>
          )}
        </div>
      )}

      <div className="rounded-xl border border-[#2f3136] bg-[#313338] p-5 text-[#dbdee1] shadow-2xl">
        <div className="flex items-start gap-3.5">
          <img
            src="/brand/leon-avatar.jpg"
            alt="Leon"
            className="h-10 w-10 shrink-0 rounded-full object-cover"
          />

          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-semibold text-white">Leon</span>
              <span className="rounded bg-[#5865f2] px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
                APP
              </span>
              <span className="text-[11px] text-[#949ba4]">14:20</span>
            </div>

            {panel.renderMode === 'v2' && (
              <div className="space-y-3">
                {panel.v2Blocks.map((block, topIdx) => {
                  if (block.kind !== 'container') {
                    return (
                      <div
                        key={block.id}
                        draggable={dragArmedId === block.id}
                        onDragStart={(e) => {
                          if (dragArmedId !== block.id) {
                            e.preventDefault();
                            return;
                          }
                          setDragTopIdx(topIdx);
                        }}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => {
                          if (dragTopIdx !== null) moveTop(dragTopIdx, topIdx);
                          setDragTopIdx(null);
                          setDragArmedId(null);
                        }}
                        onDragEnd={() => {
                          setDragTopIdx(null);
                          setDragArmedId(null);
                        }}
                      >
                        {renderChildBlock(
                          block,
                          (next) => {
                            const copy = [...panel.v2Blocks];
                            copy[topIdx] = next;
                            onChange({ ...panel, v2Blocks: copy });
                          },
                          () =>
                            onChange({
                              ...panel,
                              v2Blocks: panel.v2Blocks.filter((_, i) => i !== topIdx),
                            }),
                          undefined,
                          undefined,
                          undefined,
                          {
                            idx: topIdx,
                            total: panel.v2Blocks.length,
                            onMoveUp: () => moveTop(topIdx, topIdx - 1),
                            onMoveDown: () => moveTop(topIdx, topIdx + 1),
                          }
                        )}
                      </div>
                    );
                  }

                  const isCtrEditing = editingId === block.id;
                  const showAccentBar = block.useAccentColor !== false;
                  return (
                    <div
                      key={block.id}
                      draggable={dragArmedId === block.id}
                      onDragStart={(e) => {
                        if (dragArmedId !== block.id) {
                          e.preventDefault();
                          return;
                        }
                        setDragTopIdx(topIdx);
                      }}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (dragTopIdx !== null) moveTop(dragTopIdx, topIdx);
                        setDragTopIdx(null);
                        setDragArmedId(null);
                      }}
                      onDragEnd={() => {
                        setDragTopIdx(null);
                        setDragArmedId(null);
                      }}
                      style={showAccentBar ? { borderLeftColor: block.accentColor || '#5865f2' } : undefined}
                      className={`group/ctr relative rounded-lg border border-[#3f4147] ${
                        showAccentBar ? 'border-l-4' : ''
                      } bg-[#2b2d31] p-3.5 space-y-2.5`}
                    >
                      <div className="flex items-center justify-between border-b border-[#3f4147]/50 pb-1.5 text-[11px] text-[#949ba4]">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onMouseDown={() => setDragArmedId(block.id)}
                            onMouseUp={() => setDragArmedId(null)}
                            className="cursor-grab p-0.5 hover:text-white"
                          >
                            <GripVertical className="w-3.5 h-3.5" />
                          </button>
                          <span className="font-medium">Container</span>
                          {block.spoiler && (
                            <span className="rounded bg-[#1e1f22] px-1.5 py-0.5 text-[9px] font-semibold uppercase text-[#b5bac1]">
                              SPOILER
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 opacity-65 transition-opacity group-hover/ctr:opacity-100">
                          <button
                            type="button"
                            disabled={topIdx === 0}
                            onClick={() => moveTop(topIdx, topIdx - 1)}
                            className="rounded p-1 hover:bg-[#1e1f22] hover:text-white disabled:opacity-35"
                          >
                            <ChevronUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={topIdx >= panel.v2Blocks.length - 1}
                            onClick={() => moveTop(topIdx, topIdx + 1)}
                            className="rounded p-1 hover:bg-[#1e1f22] hover:text-white disabled:opacity-35"
                          >
                            <ChevronDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(editingId === block.id ? null : block.id)}
                            className="rounded p-1 hover:bg-[#1e1f22] hover:text-white"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onChange({
                                ...panel,
                                v2Blocks: panel.v2Blocks.filter((_, i) => i !== topIdx),
                              })
                            }
                            className="rounded p-1 text-red-400 hover:bg-red-500/20"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {isCtrEditing && (
                        <div
                          {...stopInputDrag}
                          className="flex flex-wrap items-center gap-3 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2.5 text-xs text-[var(--text-primary)]"
                        >
                          <label className="inline-flex items-center gap-1.5 text-[11px]">
                            <ToggleSwitch
                              checked={showAccentBar}
                              onChange={(useAccentColor) => {
                                const copy = [...panel.v2Blocks];
                                copy[topIdx] = { ...block, useAccentColor };
                                onChange({ ...panel, v2Blocks: copy });
                              }}
                            />
                            {t('dash.accent_bar_toggle')}
                          </label>
                          {showAccentBar && (
                            <>
                              <span>{t('messages.accent_color')}</span>
                              <ColorPickerPanel
                                value={block.accentColor}
                                defaultColor="#5865f2"
                                onChange={(accentColor) => {
                                  const copy = [...panel.v2Blocks];
                                  copy[topIdx] = { ...block, accentColor };
                                  onChange({ ...panel, v2Blocks: copy });
                                }}
                              />
                            </>
                          )}
                          <label className="inline-flex items-center gap-1.5 text-[11px]">
                            <ToggleSwitch
                              checked={Boolean(block.spoiler)}
                              onChange={(spoiler) => {
                                const copy = [...panel.v2Blocks];
                                copy[topIdx] = { ...block, spoiler };
                                onChange({ ...panel, v2Blocks: copy });
                              }}
                            />
                            Spoiler
                          </label>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="ml-auto text-[11px] text-[var(--text-secondary)]"
                          >
                            Done
                          </button>
                        </div>
                      )}

                      <div className="space-y-2">
                        {block.children.map((child, childIdx) =>
                          renderChildBlock(
                            child,
                            (nextChild) => {
                              const nextChildren = [...block.children];
                              nextChildren[childIdx] = nextChild;
                              const copy = [...panel.v2Blocks];
                              copy[topIdx] = { ...block, children: nextChildren };
                              onChange({ ...panel, v2Blocks: copy });
                            },
                            () => {
                              const nextChildren = block.children.filter((_, i) => i !== childIdx);
                              const copy = [...panel.v2Blocks];
                              copy[topIdx] = { ...block, children: nextChildren };
                              onChange({ ...panel, v2Blocks: copy });
                            },
                            block.id,
                            childIdx,
                            topIdx
                          )
                        )}
                      </div>

                      <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[#3f4147]/60">
                        {(['text', 'section', 'separator', 'media', 'file'] as const).map(
                          (kind) => (
                            <button
                              key={kind}
                              type="button"
                              onClick={() => {
                                const copy = [...panel.v2Blocks];
                                copy[topIdx] = {
                                  ...block,
                                  children: [...block.children, createChild(kind)],
                                };
                                onChange({ ...panel, v2Blocks: copy });
                              }}
                              className="inline-flex items-center gap-1 rounded bg-[#1e1f22] px-2 py-1 text-[11px] text-[#b5bac1] hover:text-white border border-[#3f4147]"
                            >
                              <Plus className="w-3 h-3" /> {kind === 'file' ? t('dash.add_file') : kind}
                            </button>
                          )
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            const copy = [...panel.v2Blocks];
                            copy[topIdx] = {
                              ...block,
                              children: [...block.children, createChild('action_row', 'buttons')],
                            };
                            onChange({ ...panel, v2Blocks: copy });
                          }}
                          className="inline-flex items-center gap-1 rounded bg-[#1e1f22] px-2 py-1 text-[11px] text-[#b5bac1] hover:text-white border border-[#3f4147]"
                        >
                          <Plus className="w-3 h-3" /> {t('dash.add_btn_row')}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const copy = [...panel.v2Blocks];
                            copy[topIdx] = {
                              ...block,
                              children: [...block.children, createChild('action_row', 'select')],
                            };
                            onChange({ ...panel, v2Blocks: copy });
                          }}
                          className="inline-flex items-center gap-1 rounded bg-[#1e1f22] px-2 py-1 text-[11px] text-[#b5bac1] hover:text-white border border-[#3f4147]"
                        >
                          <Plus className="w-3 h-3" /> {t('dash.add_select_row')}
                        </button>
                      </div>
                    </div>
                  );
                })}

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    disabled={report.stats.containerCount >= limits.maxContainersPerMessage}
                    onClick={() => {
                      const nextContainer: V2ContainerBlock = {
                        id: uid('ctr'),
                        kind: 'container',
                        accentColor: '#5865f2',
                        spoiler: false,
                        children: [createChild('text'), createChild('action_row')],
                      };
                      onChange({ ...panel, v2Blocks: [...panel.v2Blocks, nextContainer] });
                    }}
                    className="inline-flex items-center gap-1 rounded bg-[#2b2d31] px-2.5 py-1.5 text-xs text-[#dbdee1] border border-[#3f4147] disabled:opacity-40"
                  >
                    <Plus className="w-3.5 h-3.5" /> Container
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({ ...panel, v2Blocks: [...panel.v2Blocks, createChild('section')] })
                    }
                    className="inline-flex items-center gap-1 rounded bg-[#2b2d31] px-2.5 py-1.5 text-xs text-[#dbdee1] border border-[#3f4147]"
                  >
                    <Plus className="w-3.5 h-3.5" /> Section
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({ ...panel, v2Blocks: [...panel.v2Blocks, createChild('text')] })
                    }
                    className="inline-flex items-center gap-1 rounded bg-[#2b2d31] px-2.5 py-1.5 text-xs text-[#dbdee1] border border-[#3f4147]"
                  >
                    <Plus className="w-3.5 h-3.5" /> Text
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({ ...panel, v2Blocks: [...panel.v2Blocks, createChild('media')] })
                    }
                    className="inline-flex items-center gap-1 rounded bg-[#2b2d31] px-2.5 py-1.5 text-xs text-[#dbdee1] border border-[#3f4147]"
                  >
                    <Plus className="w-3.5 h-3.5" /> {t('dash.add_media')}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({ ...panel, v2Blocks: [...panel.v2Blocks, createChild('separator')] })
                    }
                    className="inline-flex items-center gap-1 rounded bg-[#2b2d31] px-2.5 py-1.5 text-xs text-[#dbdee1] border border-[#3f4147]"
                  >
                    <Plus className="w-3.5 h-3.5" /> {t('dash.add_separator')}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({ ...panel, v2Blocks: [...panel.v2Blocks, createChild('file')] })
                    }
                    className="inline-flex items-center gap-1 rounded bg-[#2b2d31] px-2.5 py-1.5 text-xs text-[#dbdee1] border border-[#3f4147]"
                  >
                    <Plus className="w-3.5 h-3.5" /> {t('dash.add_file')}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...panel,
                        v2Blocks: [...panel.v2Blocks, createChild('action_row', 'buttons')],
                      })
                    }
                    className="inline-flex items-center gap-1 rounded bg-[#2b2d31] px-2.5 py-1.5 text-xs text-[#dbdee1] border border-[#3f4147]"
                  >
                    <Plus className="w-3.5 h-3.5" /> {t('dash.add_btn_row')}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...panel,
                        v2Blocks: [...panel.v2Blocks, createChild('action_row', 'select')],
                      })
                    }
                    className="inline-flex items-center gap-1 rounded bg-[#2b2d31] px-2.5 py-1.5 text-xs text-[#dbdee1] border border-[#3f4147]"
                  >
                    <Plus className="w-3.5 h-3.5" /> {t('dash.add_select_row')}
                  </button>
                </div>
              </div>
            )}

            {panel.renderMode === 'embed' && (
              <div className="space-y-3">
                {panel.embeds.map((emb, idx) => (
                  <div
                    key={emb.id}
                    style={{ borderLeftColor: emb.color || '#5865f2' }}
                    className="group/item relative rounded border-l-4 bg-[#2b2d31] p-3.5 space-y-2"
                  >
                    {renderHoverControls(
                      emb.id,
                      () =>
                        onChange({
                          ...panel,
                          embeds: panel.embeds.filter((_, i) => i !== idx),
                        }),
                      false
                    )}

                    {emb.authorName && (
                      <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#dbdee1]">
                        {emb.authorIconUrl && (
                          <img src={emb.authorIconUrl} alt="author" className="h-4 w-4 rounded-full object-cover" />
                        )}
                        <span>{emb.authorName}</span>
                      </div>
                    )}

                    <div
                      {...stopInputDrag}
                      onDoubleClick={() => setInlineTextId(`${emb.id}_title`)}
                      className="cursor-text text-sm font-semibold text-white"
                    >
                      {inlineTextId === `${emb.id}_title` ? (
                        <input
                          autoFocus
                          type="text"
                          value={emb.title}
                          onBlur={() => setInlineTextId(null)}
                          onChange={(e) => {
                            const next = [...panel.embeds];
                            next[idx] = { ...emb, title: e.target.value };
                            onChange({ ...panel, embeds: next });
                          }}
                          className="w-full rounded bg-[#1e1f22] border border-[#5865f2] px-2 py-1 text-sm outline-none"
                        />
                      ) : (
                        emb.title || 'Embed Title'
                      )}
                    </div>

                    <div
                      {...stopInputDrag}
                      onDoubleClick={() => setInlineTextId(`${emb.id}_desc`)}
                      className="cursor-text text-[13px] text-[#dbdee1] whitespace-pre-wrap"
                    >
                      {inlineTextId === `${emb.id}_desc` ? (
                        <textarea
                          autoFocus
                          rows={3}
                          value={emb.description}
                          onBlur={() => setInlineTextId(null)}
                          onChange={(e) => {
                            const next = [...panel.embeds];
                            next[idx] = { ...emb, description: e.target.value };
                            onChange({ ...panel, embeds: next });
                          }}
                          className="w-full rounded bg-[#1e1f22] border border-[#5865f2] p-2 text-xs outline-none"
                        />
                      ) : (
                        emb.description
                      )}
                    </div>

                    {emb.thumbnailUrl && (
                      <img src={emb.thumbnailUrl} alt="thumb" className="h-14 w-14 rounded object-cover" />
                    )}
                    {(emb.footer || emb.timestamp) && (
                      <div className="flex items-center gap-2 text-[11px] text-[#949ba4]">
                        {emb.footerIconUrl && (
                          <img src={emb.footerIconUrl} alt="footer" className="h-3.5 w-3.5 rounded-full object-cover" />
                        )}
                        {emb.footer && <span>{emb.footer}</span>}
                        {emb.footer && emb.timestamp && <span>·</span>}
                        {emb.timestamp && <span>Today at 14:20</span>}
                      </div>
                    )}

                    {editingId === emb.id && (
                      <div
                        {...stopInputDrag}
                        className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2.5 text-xs text-[var(--text-primary)] space-y-2"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={emb.authorName || ''}
                            onChange={(e) => {
                              const next = [...panel.embeds];
                              next[idx] = { ...emb, authorName: e.target.value };
                              onChange({ ...panel, embeds: next });
                            }}
                            placeholder="Author name"
                            className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-xs outline-none"
                          />
                          <input
                            type="url"
                            value={emb.url || ''}
                            onChange={(e) => {
                              const next = [...panel.embeds];
                              next[idx] = { ...emb, url: e.target.value };
                              onChange({ ...panel, embeds: next });
                            }}
                            placeholder="Title URL (https://...)"
                            className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-xs outline-none"
                          />
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span>{t('messages.accent_color')}</span>
                          <ColorPickerPanel
                            value={emb.color}
                            defaultColor="#5865f2"
                            onChange={(color) => {
                              const next = [...panel.embeds];
                              next[idx] = { ...emb, color };
                              onChange({ ...panel, embeds: next });
                            }}
                          />
                          <input
                            type="text"
                            value={emb.footer || ''}
                            onChange={(e) => {
                              const next = [...panel.embeds];
                              next[idx] = { ...emb, footer: e.target.value };
                              onChange({ ...panel, embeds: next });
                            }}
                            placeholder="Footer"
                            className="flex-1 min-w-[120px] rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1"
                          />
                          <label className="inline-flex items-center gap-1.5 text-[11px]">
                            <ToggleSwitch
                              checked={Boolean(emb.timestamp)}
                              onChange={(timestamp) => {
                                const next = [...panel.embeds];
                                next[idx] = { ...emb, timestamp };
                                onChange({ ...panel, embeds: next });
                              }}
                            />
                            {t('ui.timestamp')}
                          </label>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <div>
                            <div className="text-[11px] text-[var(--text-muted)] mb-1">{t('ui.thumbnail')}</div>
                            <ImageInput
                              value={emb.thumbnailUrl || ''}
                              onChange={(thumbnailUrl) => {
                                const next = [...panel.embeds];
                                next[idx] = { ...emb, thumbnailUrl };
                                onChange({ ...panel, embeds: next });
                              }}
                            />
                          </div>
                          <div>
                            <div className="text-[11px] text-[var(--text-muted)] mb-1">{t('ui.banner_image')}</div>
                            <ImageInput
                              value={emb.imageUrl || ''}
                              onChange={(imageUrl) => {
                                const next = [...panel.embeds];
                                next[idx] = { ...emb, imageUrl };
                                onChange({ ...panel, embeds: next });
                              }}
                            />
                          </div>
                          <div>
                            <div className="text-[11px] text-[var(--text-muted)] mb-1">{t('ui.author_icon')}</div>
                            <ImageInput
                              value={emb.authorIconUrl || ''}
                              onChange={(authorIconUrl) => {
                                const next = [...panel.embeds];
                                next[idx] = { ...emb, authorIconUrl };
                                onChange({ ...panel, embeds: next });
                              }}
                            />
                          </div>
                          <div>
                            <div className="text-[11px] text-[var(--text-muted)] mb-1">{t('ui.footer_icon')}</div>
                            <ImageInput
                              value={emb.footerIconUrl || ''}
                              onChange={(footerIconUrl) => {
                                const next = [...panel.embeds];
                                next[idx] = { ...emb, footerIconUrl };
                                onChange({ ...panel, embeds: next });
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}

                {panel.embeds.length < limits.maxEmbedsPerMessage && (
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...panel,
                        embeds: [
                          ...panel.embeds,
                          {
                            id: uid('emb'),
                            title: 'Support Tickets',
                            description: 'Double-click to edit description.',
                            color: '#5865f2',
                          },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 rounded bg-[#2b2d31] px-2.5 py-1.5 text-xs border border-[#3f4147]"
                  >
                    <Plus className="w-3.5 h-3.5" /> Embed
                  </button>
                )}

                {(() => {
                  const currentLegacyRows: V2ActionRowBlock[] =
                    panel.legacyActionRows && panel.legacyActionRows.length > 0
                      ? panel.legacyActionRows
                      : [
                          {
                            id: 'embed_trigger',
                            kind: 'action_row',
                            triggerKind: panel.triggerKind,
                            placeholder: panel.contentSelectPlaceholder,
                            buttons: panel.contentButtons,
                            selectOptions: panel.contentSelectOptions,
                          },
                        ];
                  return (
                    <div className="space-y-2">
                      {currentLegacyRows.map((row, rowIdx) =>
                        renderActionRow(
                          row,
                          (next) => {
                            const updated = [...currentLegacyRows];
                            updated[rowIdx] = next;
                            onChange({
                              ...panel,
                              legacyActionRows: updated,
                              ...(rowIdx === 0
                                ? {
                                    triggerKind: next.triggerKind,
                                    contentSelectPlaceholder: next.placeholder || 'Select a category',
                                    contentButtons: next.buttons,
                                    contentSelectOptions: next.selectOptions,
                                  }
                                : {}),
                            });
                          },
                          () => {
                            if (currentLegacyRows.length <= 1) return;
                            onChange({
                              ...panel,
                              legacyActionRows: currentLegacyRows.filter((_, i) => i !== rowIdx),
                            });
                          },
                          false
                        )
                      )}
                      {currentLegacyRows.length < 5 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() =>
                              onChange({
                                ...panel,
                                legacyActionRows: [
                                  ...currentLegacyRows,
                                  createChild('action_row', 'buttons') as V2ActionRowBlock,
                                ],
                              })
                            }
                            className="inline-flex items-center gap-1 rounded bg-[#2b2d31] px-2.5 py-1 text-[11px] text-[#dbdee1] border border-[#3f4147]"
                          >
                            <Plus className="w-3 h-3" /> {t('dash.add_btn_row')}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onChange({
                                ...panel,
                                legacyActionRows: [
                                  ...currentLegacyRows,
                                  createChild('action_row', 'select') as V2ActionRowBlock,
                                ],
                              })
                            }
                            className="inline-flex items-center gap-1 rounded bg-[#2b2d31] px-2.5 py-1 text-[11px] text-[#dbdee1] border border-[#3f4147]"
                          >
                            <Plus className="w-3 h-3" /> {t('dash.add_select_row')}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}

            {panel.renderMode === 'content' && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-3 md:grid-cols-12 items-start">
                  <div
                    {...stopInputDrag}
                    onDoubleClick={() => setInlineTextId('content_text')}
                    className={`group/item relative rounded-lg p-2 transition hover:bg-white/[0.03] hover:ring-1 hover:ring-[#5865f2]/60 cursor-text ${
                      panel.triggerKind === 'buttons' && panel.contentButtonPlacement === 'side'
                        ? 'md:col-span-8'
                        : 'md:col-span-12'
                    }`}
                  >
                    {inlineTextId === 'content_text' ? (
                      <textarea
                        autoFocus
                        rows={3}
                        value={panel.contentText}
                        onBlur={() => setInlineTextId(null)}
                        onChange={(e) => onChange({ ...panel, contentText: e.target.value })}
                        className="w-full rounded bg-[#1e1f22] border border-[#5865f2] p-2 text-sm text-white outline-none"
                      />
                    ) : (
                      <div className="text-sm text-[#dbdee1] whitespace-pre-wrap">
                        {panel.contentText}
                      </div>
                    )}
                  </div>

                  {panel.triggerKind === 'buttons' && panel.contentButtonPlacement === 'side' && (
                    <div
                      draggable={dragArmedId === 'side_btn'}
                      onDragStart={(e) => {
                        if (dragArmedId !== 'side_btn') {
                          e.preventDefault();
                          return;
                        }
                        setDragContentBtn(true);
                      }}
                      onDragEnd={() => {
                        setDragContentBtn(false);
                        setDragArmedId(null);
                      }}
                      className="md:col-span-4 flex justify-end"
                    >
                      <div className="group/item relative rounded-lg p-1 hover:ring-1 hover:ring-[#5865f2]/60">
                        {renderHoverControls(
                          'side_btn',
                          () => onChange({ ...panel, contentButtonPlacement: 'below' }),
                          true
                        )}
                        <button
                          type="button"
                          onClick={() => setEditingId(editingId === 'side_btn' ? null : 'side_btn')}
                          className={`inline-flex items-center gap-1.5 rounded px-3.5 py-1.5 text-xs font-medium ${discordBtnStyle(
                            panel.contentButtonStyle
                          )}`}
                        >
                          {panel.contentButtonEmoji && (
                            <EmojiDisplay value={panel.contentButtonEmoji} size={15} />
                          )}
                          <span>{panel.contentButtonLabel || 'Open Ticket'}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {dragContentBtn && (
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      onChange({ ...panel, contentButtonPlacement: 'below' });
                      setDragContentBtn(false);
                      setDragArmedId(null);
                    }}
                    className="rounded-lg border border-dashed border-[#5865f2] py-2 text-center text-xs text-[#949ba4]"
                  >
                    Drop here to move button below text
                  </div>
                )}

                {panel.triggerKind === 'buttons' && panel.contentButtonPlacement === 'side' ? (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => onChange({ ...panel, contentButtonPlacement: 'below' })}
                      className="rounded bg-[#2b2d31] px-2.5 py-1 text-[11px] border border-[#3f4147]"
                    >
                      Move button below
                    </button>
                    {editingId === 'side_btn' && (
                      <div
                        {...stopInputDrag}
                        className="flex flex-wrap items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2 text-[var(--text-primary)]"
                      >
                        <EmojiPicker
                          value={panel.contentButtonEmoji}
                          serverEmojis={resources.emojis}
                          onChange={(contentButtonEmoji) =>
                            onChange({ ...panel, contentButtonEmoji })
                          }
                        />
                        <input
                          type="text"
                          value={panel.contentButtonLabel}
                          onChange={(e) =>
                            onChange({ ...panel, contentButtonLabel: e.target.value })
                          }
                          className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1"
                        />
                        <SelectDropdown
                          value={panel.contentButtonStyle}
                          options={STYLE_OPTIONS}
                          onChange={(val) =>
                            onChange({
                              ...panel,
                              contentButtonStyle: val as ButtonStyleKind,
                            })
                          }
                          className="w-28"
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {panel.triggerKind === 'buttons' && (
                      <button
                        type="button"
                        onClick={() => onChange({ ...panel, contentButtonPlacement: 'side' })}
                        className="rounded bg-[#2b2d31] px-2.5 py-1 text-[11px] border border-[#3f4147]"
                      >
                        Place single button on right side
                      </button>
                    )}
                    {(() => {
                      const currentLegacyRows: V2ActionRowBlock[] =
                        panel.legacyActionRows && panel.legacyActionRows.length > 0
                          ? panel.legacyActionRows
                          : [
                              {
                                id: 'content_trigger',
                                kind: 'action_row',
                                triggerKind: panel.triggerKind,
                                placeholder: panel.contentSelectPlaceholder,
                                buttons: panel.contentButtons,
                                selectOptions: panel.contentSelectOptions,
                              },
                            ];
                      return (
                        <div className="space-y-2">
                          {currentLegacyRows.map((row, rowIdx) =>
                            renderActionRow(
                              row,
                              (next) => {
                                const updated = [...currentLegacyRows];
                                updated[rowIdx] = next;
                                onChange({
                                  ...panel,
                                  legacyActionRows: updated,
                                  ...(rowIdx === 0
                                    ? {
                                        triggerKind: next.triggerKind,
                                        contentSelectPlaceholder: next.placeholder || 'Select a category',
                                        contentButtons: next.buttons,
                                        contentSelectOptions: next.selectOptions,
                                      }
                                    : {}),
                                });
                              },
                              () => {
                                if (currentLegacyRows.length <= 1) return;
                                onChange({
                                  ...panel,
                                  legacyActionRows: currentLegacyRows.filter((_, i) => i !== rowIdx),
                                });
                              },
                              false
                            )
                          )}
                          {currentLegacyRows.length < 5 && (
                            <div className="flex flex-wrap gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() =>
                                  onChange({
                                    ...panel,
                                    legacyActionRows: [
                                      ...currentLegacyRows,
                                      createChild('action_row', 'buttons') as V2ActionRowBlock,
                                    ],
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded bg-[#2b2d31] px-2.5 py-1 text-[11px] text-[#dbdee1] border border-[#3f4147]"
                              >
                                <Plus className="w-3 h-3" /> {t('dash.add_btn_row')}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onChange({
                                    ...panel,
                                    legacyActionRows: [
                                      ...currentLegacyRows,
                                      createChild('action_row', 'select') as V2ActionRowBlock,
                                    ],
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded bg-[#2b2d31] px-2.5 py-1 text-[11px] text-[#dbdee1] border border-[#3f4147]"
                              >
                                <Plus className="w-3 h-3" /> {t('dash.add_select_row')}
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {announcePromptChannelId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
          <div className="leon-card w-full max-w-md rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2.5 text-amber-400">
              <AlertCircle className="w-5 h-5 shrink-0" />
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
                onClick={() => setAnnouncePromptChannelId(null)}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-medium"
              >
                {t('dash.confirm_send_no')}
              </button>
              <button
                type="button"
                onClick={() => {
                  onChange({ ...panel, deliveryMode: 'category', channelId: announcePromptChannelId });
                  setAnnouncePromptChannelId(null);
                }}
                className="leon-btn-primary rounded-lg px-4 py-2 text-xs font-medium"
              >
                {t('announce.modal_switch')}
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmDeleteOpen && onDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
          <div className="leon-card w-full max-w-md rounded-xl p-6 space-y-4">
            <h3 className="text-base font-semibold text-red-400">{t('dash.delete_panel')}</h3>
            <p className="text-xs text-[var(--text-secondary)]">
              {t('dash.delete_confirm')} ({panel.name})
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(false)}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-medium"
              >
                {t('dash.confirm_send_no')}
              </button>
              <button
                type="button"
                onClick={async () => {
                  setConfirmDeleteOpen(false);
                  await onDelete();
                }}
                className="rounded-lg bg-red-600 hover:bg-red-500 px-4 py-2 text-xs font-semibold text-white"
              >
                {t('dash.delete_panel')}
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmSendOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
          <div className="leon-card w-full max-w-md rounded-xl p-6 space-y-4">
            <h3 className="text-base font-semibold">{t('dash.confirm_send_title')}</h3>
            <p className="text-xs text-[var(--text-secondary)]">{t('dash.confirm_send_body')}</p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmSendOpen(false)}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-medium"
              >
                {t('dash.confirm_send_no')}
              </button>
              <button
                type="button"
                disabled={cooldownSeconds > 0}
                onClick={async () => {
                  const ok = await onSave();
                  setConfirmSendOpen(false);
                  if (ok) {
                    await onDeploy(selectedChannelId || panel.channelId || '');
                  }
                }}
                className="leon-btn-primary rounded-lg px-4 py-2 text-xs font-medium disabled:opacity-40"
              >
                {cooldownSeconds > 0
                  ? t('dash.cooldown_wait', { s: cooldownSeconds })
                  : t('dash.confirm_send_yes')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
