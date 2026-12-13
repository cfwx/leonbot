'use client';

import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Crown,
  ExternalLink,
  Eye,
  FileCode2,
  FileText,
  GripVertical,
  Image as ImageIcon,
  Layers,
  Lock,
  MessageSquare,
  MessageSquareText,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { EmojiDisplay, EmojiPicker } from '@/components/dashboard/EmojiPicker';
import { ImageInput } from '@/components/dashboard/ImageInput';
import { useApp } from '@/components/providers/AppProvider';
import { ColorPickerPanel } from '@/components/ui/ColorPickerPanel';
import { SelectDropdown, SelectDropdownOption } from '@/components/ui/SelectDropdown';
import { ToggleSwitch } from '@/components/ui/ToggleSwitch';
import {
  ButtonStyleKind,
  GuildEmojiResource,
  MessageEmbedBlock,
  MessageEmbedField,
  MessageV2ActionRowBlock,
  MessageV2ChildBlock,
  MessageV2ContainerBlock,
  MessageV2TopBlock,
  PlanLimits,
  TicketControlActionType,
  TicketMessageTemplate,
  TicketMessagesConfig,
} from '@/lib/types/domain';
import {
  DEFAULT_TICKET_MESSAGES,
  MessageEventKey,
  TICKET_PLACEHOLDERS,
  TemplateEngine,
  normalizeTicketMessages,
} from '@/lib/utils/TemplateEngine';

interface TicketMessagesEditorProps {
  serverName: string;
  serverEmojis: GuildEmojiResource[];
  value?: Partial<TicketMessagesConfig>;
  limits: PlanLimits;
  cooldownSeconds: number;
  isPanelScope?: boolean;
  useOverride?: boolean;
  onToggleOverride?: (enabled: boolean) => void;
  onChange: (next: TicketMessagesConfig) => void;
  onSave?: () => Promise<void>;
  onOpenPlans: () => void;
  saving: boolean;
}

const templateEngine = new TemplateEngine();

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

export function TicketMessagesEditor({
  serverName,
  serverEmojis,
  value,
  limits,
  cooldownSeconds,
  isPanelScope = false,
  useOverride = false,
  onToggleOverride,
  onChange,
  onSave,
  onOpenPlans,
  saving,
}: TicketMessagesEditorProps) {
  const { t } = useApp();
  const [activeEvent, setActiveEvent] = useState<MessageEventKey>('welcome');

  const STYLE_OPTIONS: SelectDropdownOption[] = [
    { value: 'primary', label: t('ui.color_blue'), dotColor: '#5865f2' },
    { value: 'secondary', label: t('ui.color_gray'), dotColor: '#4e5058' },
    { value: 'success', label: t('ui.color_green'), dotColor: '#248046' },
    { value: 'danger', label: t('ui.color_red'), dotColor: '#da373c' },
    { value: 'link', label: t('ui.color_link'), dotColor: '#949ba4' },
  ];
  const ACTION_OPTIONS: SelectDropdownOption[] = [
    { value: 'claim', label: t('ui.act_claim') },
    { value: 'close', label: t('ui.act_close') },
    { value: 'close_instant', label: t('ui.act_close_instant') },
    { value: 'reopen', label: t('ui.act_reopen') },
    { value: 'delete_ticket', label: t('ui.act_delete') },
    { value: 'staff_panel', label: t('ui.act_staff') },
    { value: 'transcript_local', label: t('ui.act_transcript_local') },
    { value: 'link_ticket', label: t('ui.act_link_ticket') },
    { value: 'link_transcript', label: t('ui.act_link_transcript') },
  ];
  const SECTION_ACC_OPTIONS: SelectDropdownOption[] = [
    { value: 'none', label: t('ui.acc_none') },
    { value: 'thumbnail', label: t('ui.acc_thumbnail') },
    { value: 'button', label: t('ui.acc_button') },
  ];
  const SPACING_OPTIONS: SelectDropdownOption[] = [
    { value: 'small', label: t('ui.space_small') },
    { value: 'large', label: t('ui.space_large') },
  ];
  const [livePreview, setLivePreview] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [inlineId, setInlineId] = useState<string | null>(null);
  const [openSelectId, setOpenSelectId] = useState<string | null>(null);
  const [dragArmedId, setDragArmedId] = useState<string | null>(null);
  const [dragTopIdx, setDragTopIdx] = useState<number | null>(null);
  const [dragChild, setDragChild] = useState<{ containerId: string; idx: number } | null>(null);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const activeInputRef = useRef<{
    el: HTMLInputElement | HTMLTextAreaElement;
    apply: (next: string) => void;
  } | null>(null);

  const locked = !limits.allowCustomMessages;
  const mutedByDefault = isPanelScope && !useOverride;
  const config = normalizeTicketMessages(value);
  const activeTemplate: TicketMessageTemplate =
    config[activeEvent] || DEFAULT_TICKET_MESSAGES[activeEvent]!;
  const v2Blocks = TemplateEngine.ensureV2Blocks(activeTemplate, activeEvent);
  const embedsList = TemplateEngine.ensureEmbeds(activeTemplate);
  const actionRows = TemplateEngine.ensureActionRows(activeTemplate);
  const report = TemplateEngine.inspectTemplateLimits(activeTemplate);

  const eventTabs: Array<{ key: MessageEventKey; label: string }> = [
    { key: 'openedReply', label: t('messages.opened_reply') },
    { key: 'welcome', label: t('messages.welcome_body') },
    { key: 'claimed', label: t('messages.claimed_notice') },
    { key: 'ticketClosed', label: t('messages.ticket_closed') },
    { key: 'reopened', label: t('messages.reopened') },
    { key: 'closing', label: t('messages.closed_notice') },
    { key: 'closedDm', label: t('messages.closed_dm') },
    { key: 'staffNotify', label: t('messages.staff_notify') },
    { key: 'memberAdded', label: t('messages.member_added') },
    { key: 'memberRemoved', label: t('messages.member_removed') },
    { key: 'limitReached', label: t('messages.limit_reached') },
    { key: 'createFailed', label: t('messages.create_failed') },
    { key: 'transcriptLog', label: t('messages.transcript_log') },
  ];

  const updateConfig = (nextConfig: TicketMessagesConfig) => {
    onChange(nextConfig);
  };

  const updateActiveTemplate = (patch: Partial<TicketMessageTemplate>) => {
    updateConfig({
      ...config,
      [activeEvent]: {
        ...activeTemplate,
        ...patch,
      },
    });
  };

  const setV2Blocks = (next: MessageV2TopBlock[]) => {
    updateActiveTemplate({ v2Blocks: next });
  };

  const setEmbeds = (next: MessageEmbedBlock[]) => {
    const first = next[0];
    updateActiveTemplate({
      embeds: next,
      ...(first
        ? {
            title: first.title,
            body: first.description,
            accentColor: first.color,
            footer: first.footer,
            thumbnailUrl: first.thumbnailUrl,
            imageUrl: first.imageUrl,
          }
        : {}),
    });
  };

  const setLegacyActionRows = (next: MessageV2ActionRowBlock[]) => {
    updateActiveTemplate({ actionRows: next });
  };

  const createV2Child = (
    kind: MessageV2ChildBlock['kind'],
    actionTrigger?: 'buttons' | 'select'
  ): MessageV2ChildBlock => {
    if (kind === 'text') {
      return { id: uid('mtxt'), kind: 'text', content: '## Support Update\nDouble-click to edit text.' };
    }
    if (kind === 'separator') {
      return { id: uid('msep'), kind: 'separator', divider: true, spacing: 'small' };
    }
    if (kind === 'section') {
      return {
        id: uid('msec'),
        kind: 'section',
        texts: ['**Ticket Actions**', 'Use the button on the side for quick control.'],
        accessoryType: 'button',
        buttonAction: 'close',
        buttonLabel: 'Close',
        buttonStyle: 'danger',
      };
    }
    if (kind === 'file') {
      return {
        id: uid('mfil'),
        kind: 'file',
        fileName: 'ticket-info.txt',
        fileUrl: '',
        spoiler: false,
      };
    }
    if (kind === 'action_row') {
      return {
        id: uid('mrow'),
        kind: 'action_row',
        triggerKind: actionTrigger || 'buttons',
        placeholder: 'Select a ticket action',
        buttons: [
          { id: uid('mbtn'), action: 'staff_panel', label: 'Staff Panel', style: 'primary' },
          { id: uid('mbtn'), action: 'claim', label: 'Claim', style: 'secondary' },
          { id: uid('mbtn'), action: 'close', label: 'Close', style: 'danger' },
        ],
        selectOptions: [
          { id: uid('mopt'), action: 'claim', label: 'Claim Ticket', description: 'Take ticket' },
          { id: uid('mopt'), action: 'staff_panel', label: 'Staff Panel', description: 'Manage ticket' },
          { id: uid('mopt'), action: 'close', label: 'Close Ticket', description: 'Close or lock' },
        ],
      };
    }
    return {
      id: uid('mmed'),
      kind: 'media',
      urls: ['/brand/leon-banner.jpg'],
      items: [{ url: '/brand/leon-banner.jpg', description: '', spoiler: false }],
    };
  };

  const applyV2Preset = (
    preset: 'banner_section' | 'dual_container' | 'no_container' | 'classic_container'
  ) => {
    setEditingId(null);
    setInlineId(null);
    if (preset === 'banner_section') {
      setV2Blocks([
        {
          id: uid('mmed'),
          kind: 'media',
          urls: ['/brand/leon-banner.jpg'],
          items: [{ url: '/brand/leon-banner.jpg', description: 'Banner', spoiler: false }],
        },
        {
          id: uid('msec'),
          kind: 'section',
          texts: ['**{category} · #{ticket.id}**', 'Welcome {user}, support will reply shortly.'],
          accessoryType: 'button',
          buttonAction: 'close',
          buttonLabel: 'Close',
          buttonStyle: 'secondary',
        },
      ]);
      return;
    }
    if (preset === 'dual_container') {
      setV2Blocks([
        {
          id: uid('mctr'),
          kind: 'container',
          accentColor: '#3080ff',
          useAccentColor: true,
          spoiler: false,
          children: [
            {
              id: uid('msec'),
              kind: 'section',
              texts: ['## {category} · #{ticket.id}', 'Hello {user}, our team is ready to assist you.'],
              accessoryType: 'thumbnail',
              thumbnailUrl: '/brand/leon-avatar.jpg',
            },
          ],
        },
        { id: uid('msep'), kind: 'separator', divider: true, spacing: 'small' },
        {
          id: uid('mctr'),
          kind: 'container',
          accentColor: '#10b981',
          useAccentColor: true,
          spoiler: false,
          children: [
            { id: uid('mtxt'), kind: 'text', content: '-# Ticket controls in a second container' },
            createV2Child('action_row', 'buttons'),
          ],
        },
      ]);
      return;
    }
    if (preset === 'no_container') {
      setV2Blocks([
        {
          id: uid('mmed'),
          kind: 'media',
          urls: ['/brand/leon-banner.jpg'],
          items: [{ url: '/brand/leon-banner.jpg', description: '', spoiler: false }],
        },
        { id: uid('msep'), kind: 'separator', divider: true, spacing: 'small' },
        {
          id: uid('mtxt'),
          kind: 'text',
          content: '## {category} · #{ticket.id}\nHello {user}, welcome to **{server}**.',
        },
        createV2Child('action_row', 'buttons'),
      ]);
      return;
    }
    setV2Blocks(TemplateEngine.ensureV2Blocks({ ...activeTemplate, v2Blocks: undefined }, activeEvent));
  };

  const moveTop = (from: number, to: number) => {
    if (from === to || to < 0 || to >= v2Blocks.length) return;
    const copy = [...v2Blocks];
    const [moved] = copy.splice(from, 1);
    copy.splice(to, 0, moved);
    setV2Blocks(copy);
  };

  const moveChild = (containerIdx: number, from: number, to: number) => {
    const ctr = v2Blocks[containerIdx];
    if (!ctr || ctr.kind !== 'container' || from === to || to < 0 || to >= ctr.children.length) {
      return;
    }
    const children = [...ctr.children];
    const [moved] = children.splice(from, 1);
    children.splice(to, 0, moved);
    const copy = [...v2Blocks];
    copy[containerIdx] = { ...ctr, children };
    setV2Blocks(copy);
  };

  const registerFocus = (
    el: HTMLInputElement | HTMLTextAreaElement | null,
    apply: (next: string) => void
  ) => {
    if (el) {
      activeInputRef.current = { el, apply };
    }
  };

  const handleTokenClick = (token: string) => {
    if (locked) return;
    const ref = activeInputRef.current;
    if (ref && document.body.contains(ref.el)) {
      const start = ref.el.selectionStart ?? ref.el.value.length;
      const end = ref.el.selectionEnd ?? start;
      const nextVal = `${ref.el.value.slice(0, start)}${token}${ref.el.value.slice(end)}`;
      ref.apply(nextVal);
      requestAnimationFrame(() => {
        ref.el.focus();
        ref.el.setSelectionRange(start + token.length, start + token.length);
      });
      return;
    }
    navigator.clipboard?.writeText(token).catch(() => null);
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(null), 1200);
  };

  const formatText = (raw?: string) => {
    if (!raw) return '';
    return livePreview ? templateEngine.renderSample(raw, serverName) : raw;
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

  const renderMarkdownLines = (text: string) => {
    const display = formatText(text);
    return display.split('\n').map((line, i) => {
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
  };

  const stopInputDrag = {
    onMouseDown: (e: React.MouseEvent) => e.stopPropagation(),
    onDragStart: (e: React.DragEvent) => e.stopPropagation(),
  };

  const renderHoverControls = (
    blockId: string,
    onDelete: () => void,
    allowDrag: boolean,
    topMeta?: { idx: number; total: number; onMoveUp: () => void; onMoveDown: () => void }
  ) => {
    if (locked) return null;
    return (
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
  };

  const renderActionRowBlock = (
    row: MessageV2ActionRowBlock,
    onUpdate: (next: MessageV2ActionRowBlock) => void,
    onDelete: () => void,
    allowDrag: boolean,
    topMeta?: { idx: number; total: number; onMoveUp: () => void; onMoveDown: () => void }
  ) => {
    const isEditing = editingId === row.id;

    const moveButton = (idx: number, delta: -1 | 1) => {
      const target = idx + delta;
      if (target < 0 || target >= row.buttons.length) return;
      const next = [...row.buttons];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      onUpdate({ ...row, buttons: next });
    };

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
              <span className="truncate">{row.placeholder || 'Select ticket action'}</span>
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
                onDoubleClick={() => !locked && setEditingId(row.id)}
                className={`inline-flex items-center gap-1.5 rounded px-3.5 py-1.5 text-xs font-medium ${discordBtnStyle(
                  btn.style
                )}`}
              >
                {btn.emoji && <EmojiDisplay value={btn.emoji} size={15} />}
                {btn.label.trim() ? <span>{btn.label}</span> : null}
                {(btn.action === 'link_ticket' || btn.action === 'link_transcript') && (
                  <ExternalLink className="w-3 h-3" />
                )}
              </button>
            ))}
          </div>
        )}

        {isEditing && !locked && (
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
                    <button
                      type="button"
                      disabled={i === 0}
                      onClick={() => moveButton(i, -1)}
                      className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1 disabled:opacity-35"
                    >
                      <ArrowLeft className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={i === row.buttons.length - 1}
                      onClick={() => moveButton(i, 1)}
                      className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1 disabled:opacity-35"
                    >
                      <ArrowRight className="w-3 h-3" />
                    </button>
                    <EmojiPicker
                      value={btn.emoji}
                      serverEmojis={serverEmojis}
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
                      placeholder="Label (or emoji only)"
                      className="flex-1 min-w-[100px] rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 outline-none focus:border-[var(--accent)]"
                    />
                    <SelectDropdown
                      value={btn.action}
                      options={ACTION_OPTIONS}
                      onChange={(val) => {
                        const next = [...row.buttons];
                        next[i] = { ...btn, action: val as TicketControlActionType };
                        onUpdate({ ...row, buttons: next });
                      }}
                      className="w-40"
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
                            id: uid('mbtn'),
                            action: 'claim',
                            label: 'Claim Ticket',
                            style: 'secondary',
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
                      serverEmojis={serverEmojis}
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
                      className="flex-1 min-w-[90px] rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 outline-none"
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
                      className="flex-1 min-w-[90px] rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 outline-none"
                    />
                    <SelectDropdown
                      value={opt.action}
                      options={ACTION_OPTIONS.filter(
                        (o) => o.value !== 'link_ticket' && o.value !== 'link_transcript'
                      )}
                      onChange={(val) => {
                        const next = [...row.selectOptions];
                        next[i] = { ...opt, action: val as TicketControlActionType };
                        onUpdate({ ...row, selectOptions: next });
                      }}
                      className="w-40"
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
                {row.selectOptions.length < 25 && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdate({
                        ...row,
                        selectOptions: [
                          ...row.selectOptions,
                          {
                            id: uid('mopt'),
                            action: 'staff_panel',
                            label: 'Staff Panel',
                            description: 'Manage ticket',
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

  const renderV2Child = (
    child: MessageV2ChildBlock,
    onUpdate: (next: MessageV2ChildBlock) => void,
    onDelete: () => void,
    containerId?: string,
    childIdx?: number,
    containerIdx?: number,
    topMeta?: { idx: number; total: number; onMoveUp: () => void; onMoveDown: () => void }
  ) => {
    const canDragChild = containerId !== undefined && childIdx !== undefined && containerIdx !== undefined;
    const allowDrag = canDragChild || Boolean(topMeta);
    const dragProps = canDragChild && !locked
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

    if (child.kind === 'action_row') {
      return (
        <div key={child.id} {...dragProps}>
          {renderActionRowBlock(
            child,
            (next) => onUpdate(next),
            onDelete,
            allowDrag,
            topMeta
          )}
        </div>
      );
    }

    if (child.kind === 'text') {
      const isInline = inlineId === child.id || editingId === child.id;
      return (
        <div
          key={child.id}
          {...dragProps}
          onDoubleClick={() => !locked && setInlineId(child.id)}
          className="group/item relative rounded-lg p-1.5 transition hover:bg-white/[0.03] hover:ring-1 hover:ring-[#5865f2]/60 cursor-text"
        >
          {renderHoverControls(child.id, onDelete, allowDrag, topMeta)}
          {isInline && !locked ? (
            <textarea
              {...stopInputDrag}
              autoFocus
              rows={3}
              value={child.content}
              onFocus={(e) =>
                registerFocus(e.currentTarget, (val) => onUpdate({ ...child, content: val }))
              }
              onBlur={() => {
                setInlineId(null);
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

    if (child.kind === 'section') {
      const isInline = inlineId === child.id;
      const isEdit = editingId === child.id;
      const accType = child.accessoryType || (child.thumbnailUrl ? 'thumbnail' : 'none');

      return (
        <div
          key={child.id}
          {...dragProps}
          className="group/item relative rounded-lg p-1.5 transition hover:bg-white/[0.03] hover:ring-1 hover:ring-[#5865f2]/60"
        >
          {renderHoverControls(child.id, onDelete, allowDrag, topMeta)}
          <div className="flex items-start justify-between gap-3">
            <div
              {...stopInputDrag}
              onDoubleClick={() => !locked && setInlineId(child.id)}
              className="flex-1 space-y-1 cursor-text"
            >
              {isInline && !locked ? (
                <textarea
                  autoFocus
                  rows={3}
                  value={child.texts.join('\n')}
                  onFocus={(e) =>
                    registerFocus(e.currentTarget, (val) =>
                      onUpdate({ ...child, texts: val.split('\n').slice(0, 3) })
                    )
                  }
                  onBlur={() => setInlineId(null)}
                  onChange={(e) =>
                    onUpdate({ ...child, texts: e.target.value.split('\n').slice(0, 3) })
                  }
                  className="w-full rounded bg-[#1e1f22] border border-[#5865f2] p-2 text-xs text-white outline-none"
                />
              ) : (
                child.texts.slice(0, 3).map((line, i) => (
                  <div key={i}>{renderMarkdownLines(line)}</div>
                ))
              )}
            </div>

            {accType === 'thumbnail' && (
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-md bg-[#1e1f22] border border-[#3f4147] flex items-center justify-center">
                {child.thumbnailUrl ? (
                  <img src={child.thumbnailUrl} alt="thumb" className="h-full w-full object-cover" />
                ) : (
                  <ImageIcon className="w-5 h-5 text-[#949ba4]" />
                )}
              </div>
            )}

            {accType === 'button' && (
              <button
                type="button"
                onDoubleClick={() => !locked && setEditingId(child.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium ${discordBtnStyle(
                  child.buttonStyle || 'danger'
                )}`}
              >
                {child.buttonEmoji && <EmojiDisplay value={child.buttonEmoji} size={15} />}
                <span>{child.buttonLabel || 'Action'}</span>
              </button>
            )}
          </div>

          {isEdit && !locked && (
            <div
              {...stopInputDrag}
              className="mt-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3 text-xs text-[var(--text-primary)] space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <SelectDropdown
                  value={accType}
                  options={SECTION_ACC_OPTIONS}
                  onChange={(val) =>
                    onUpdate({
                      ...child,
                      accessoryType: val as 'none' | 'thumbnail' | 'button',
                    })
                  }
                  className="w-48"
                />
                <button
                  type="button"
                  onClick={() => setEditingId(null)}
                  className="text-[11px] text-[var(--text-secondary)]"
                >
                  Done
                </button>
              </div>
              {accType === 'thumbnail' && (
                <div className="space-y-2">
                  <ImageInput
                    value={child.thumbnailUrl || ''}
                    onChange={(thumbnailUrl) => onUpdate({ ...child, thumbnailUrl })}
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={child.thumbnailDescription || ''}
                      placeholder="Alt text / description"
                      onChange={(e) =>
                        onUpdate({ ...child, thumbnailDescription: e.target.value })
                      }
                      className="flex-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-[11px] outline-none"
                    />
                    <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                      <ToggleSwitch
                        checked={Boolean(child.thumbnailSpoiler)}
                        onChange={(thumbnailSpoiler) =>
                          onUpdate({ ...child, thumbnailSpoiler })
                        }
                      />
                      Spoiler
                    </label>
                  </div>
                </div>
              )}
              {accType === 'button' && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <EmojiPicker
                    value={child.buttonEmoji}
                    serverEmojis={serverEmojis}
                    onChange={(buttonEmoji) => onUpdate({ ...child, buttonEmoji })}
                  />
                  <input
                    type="text"
                    value={child.buttonLabel || ''}
                    onChange={(e) => onUpdate({ ...child, buttonLabel: e.target.value })}
                    placeholder="Button label"
                    className="flex-1 min-w-[100px] rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 outline-none"
                  />
                  <SelectDropdown
                    value={child.buttonAction || 'close'}
                    options={ACTION_OPTIONS}
                    onChange={(val) =>
                      onUpdate({ ...child, buttonAction: val as TicketControlActionType })
                    }
                    className="w-40"
                  />
                  <SelectDropdown
                    value={child.buttonStyle || 'danger'}
                    options={STYLE_OPTIONS}
                    onChange={(val) =>
                      onUpdate({ ...child, buttonStyle: val as ButtonStyleKind })
                    }
                    className="w-28"
                  />
                  {child.buttonStyle === 'link' && (
                    <input
                      type="url"
                      value={child.buttonUrl || ''}
                      placeholder="https://..."
                      onChange={(e) => onUpdate({ ...child, buttonUrl: e.target.value })}
                      className="w-40 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-[11px] outline-none"
                    />
                  )}
                  <label className="inline-flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                    <ToggleSwitch
                      checked={Boolean(child.buttonDisabled)}
                      onChange={(buttonDisabled) =>
                        onUpdate({ ...child, buttonDisabled })
                      }
                    />
                    Off
                  </label>
                </div>
              )}
            </div>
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
          {isEdit && !locked && (
            <div
              {...stopInputDrag}
              className="mt-2 flex items-center gap-3 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2 text-xs text-[var(--text-primary)]"
            >
              <span className="text-[11px]">Divider</span>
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
          {isEdit && !locked && (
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
            {previewMedia.map((m, i) => (
              <div
                key={i}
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
        {isEdit && !locked && (
          <div
            {...stopInputDrag}
            className="mt-2 space-y-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2.5 text-xs text-[var(--text-primary)]"
          >
            {((child.items && child.items.length > 0
              ? child.items
              : child.urls.map((u) => ({ url: u, description: '', spoiler: false }))
            )).map((mItem, mi, arr) => (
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

  const defaultButtonFallback =
    activeEvent === 'openedReply' ||
    activeEvent === 'closedDm' ||
    activeEvent === 'transcriptLog' ||
    activeEvent === 'staffNotify';

  return (
    <div className="space-y-4 max-w-6xl">
      <div className="leon-card rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-light)]">
            <MessageSquareText className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold">{t('messages.title')}</h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">{t('messages.subtitle')}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isPanelScope && onToggleOverride && (
            <div className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs">
              <span>{t('controls.override_msg_panel')}</span>
              <ToggleSwitch checked={useOverride} onChange={onToggleOverride} />
            </div>
          )}

          <div className="flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5">
            {(['v2', 'embed', 'content'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                disabled={locked}
                onClick={() => updateActiveTemplate({ mode })}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                  activeTemplate.mode === mode
                    ? 'leon-btn-primary'
                    : 'text-[var(--text-secondary)]'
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

          <button
            type="button"
            onClick={() => setLivePreview(!livePreview)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
              livePreview
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{t('messages.live_preview')}</span>
          </button>

          {locked ? (
            <button
              type="button"
              onClick={onOpenPlans}
              className="leon-btn-primary inline-flex items-center gap-2 rounded-lg px-4 py-1.5 text-xs font-medium"
            >
              <Crown className="w-3.5 h-3.5" />
              <span>{t('dash.buy_plan')}</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() =>
                  updateConfig({
                    ...config,
                    [activeEvent]: DEFAULT_TICKET_MESSAGES[activeEvent],
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium hover:border-[var(--border-strong)]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t('messages.reset_event')}</span>
              </button>
              {onSave && (
                <button
                  type="button"
                  disabled={saving || cooldownSeconds > 0 || !report.valid}
                  onClick={onSave}
                  className="leon-btn-primary inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-medium disabled:opacity-45"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>
                    {cooldownSeconds > 0
                      ? t('dash.cooldown_wait', { s: cooldownSeconds })
                      : saving
                        ? '...'
                        : t('dash.save_settings')}
                  </span>
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {locked && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
          <span className="inline-flex items-center gap-2">
            <Lock className="w-4 h-4 shrink-0" />
            <span>{t('messages.locked_notice')}</span>
          </span>
          <button
            type="button"
            onClick={onOpenPlans}
            className="font-semibold underline hover:text-white"
          >
            {t('dash.buy_plan')}
          </button>
        </div>
      )}

      <div className={mutedByDefault ? 'opacity-50 pointer-events-none space-y-4' : 'space-y-4'}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {eventTabs.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setActiveEvent(item.key);
                  setInlineId(null);
                  setEditingId(null);
                }}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                  activeEvent === item.key
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {activeEvent === 'closedDm' && !locked && (
            <div className="flex items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs">
              <span>{t('messages.dm_toggle')}</span>
              <ToggleSwitch
                checked={config.closedDmEnabled !== false}
                onChange={(closedDmEnabled) => updateConfig({ ...config, closedDmEnabled })}
              />
            </div>
          )}
        </div>

        <div className="leon-card rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[var(--text-muted)] mr-1">{t('messages.variables_hint')}</span>
            {TICKET_PLACEHOLDERS.map((token) => (
              <button
                key={token}
                type="button"
                disabled={locked}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => handleTokenClick(token)}
                className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[10px] text-[var(--accent-light)] hover:border-[var(--accent)] disabled:opacity-45"
              >
                {copiedToken === token ? <Check className="w-2.5 h-2.5 text-emerald-400" /> : null}
                <span>{token}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 font-mono text-[var(--text-secondary)]">
            <span className="text-[var(--text-muted)]">{t('messages.discord_limits')}</span>
            {activeTemplate.mode === 'v2' && (
              <>
                <span className={report.componentCount > 40 ? 'text-red-400' : ''}>
                  Components {report.componentCount}/40
                </span>
                <span className={report.textChars > 4000 ? 'text-red-400' : ''}>
                  Chars {report.textChars}/4000
                </span>
              </>
            )}
            {activeTemplate.mode === 'embed' && (
              <>
                <span className={report.embedCount > 10 ? 'text-red-400' : ''}>
                  Embeds {report.embedCount}/10
                </span>
                <span className={report.rowCount > 5 ? 'text-red-400' : ''}>
                  Rows {report.rowCount}/5
                </span>
                <span className={report.textChars > 6000 ? 'text-red-400' : ''}>
                  Chars {report.textChars}/6000
                </span>
              </>
            )}
            {activeTemplate.mode === 'content' && (
              <>
                <span className={report.contentChars > 2000 ? 'text-red-400' : ''}>
                  Chars {report.contentChars}/2000
                </span>
                <span className={report.rowCount > 5 ? 'text-red-400' : ''}>
                  Rows {report.rowCount}/5
                </span>
              </>
            )}
          </div>
        </div>

        {!report.valid && (
          <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300 space-y-1">
            {report.errors.map((err, i) => (
              <div key={i} className="flex items-center gap-2">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{err}</span>
              </div>
            ))}
          </div>
        )}

        {activeTemplate.mode === 'v2' && !locked && (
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
                onClick={() => applyV2Preset('dual_container')}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-medium hover:border-[var(--accent)] transition"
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
            {!v2Blocks.some((b) => b.kind === 'container') && (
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
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-semibold text-white">Leon</span>
                  <span className="rounded bg-[#5865f2] px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
                    APP
                  </span>
                  <span className="text-[11px] text-[#949ba4]">15:40</span>
                </div>
                {!locked && (
                  <span className="text-[11px] text-[#949ba4]">{t('dash.canvas_hint')}</span>
                )}
              </div>

              {activeTemplate.mode === 'v2' && (
                <div className="space-y-3">
                  {v2Blocks.map((block, topIdx) => {
                    if (block.kind !== 'container') {
                      return (
                        <div
                          key={block.id}
                          draggable={!locked && dragArmedId === block.id}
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
                          {renderV2Child(
                            block,
                            (next) => {
                              const copy = [...v2Blocks];
                              copy[topIdx] = next;
                              setV2Blocks(copy);
                            },
                            () => setV2Blocks(v2Blocks.filter((_, i) => i !== topIdx)),
                            undefined,
                            undefined,
                            undefined,
                            {
                              idx: topIdx,
                              total: v2Blocks.length,
                              onMoveUp: () => moveTop(topIdx, topIdx - 1),
                              onMoveDown: () => moveTop(topIdx, topIdx + 1),
                            }
                          )}
                        </div>
                      );
                    }

                    const ctr: MessageV2ContainerBlock = block;
                    const isCtrEdit = editingId === ctr.id;
                    const showAccentBar = ctr.useAccentColor !== false;
                    return (
                      <div
                        key={ctr.id}
                        draggable={!locked && dragArmedId === ctr.id}
                        onDragStart={(e) => {
                          if (dragArmedId !== ctr.id) {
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
                        style={showAccentBar ? { borderLeftColor: ctr.accentColor || '#5865f2' } : undefined}
                        className={`group/ctr relative rounded-lg border border-[#3f4147] ${
                          showAccentBar ? 'border-l-4' : ''
                        } bg-[#2b2d31] p-3.5 space-y-2.5 max-w-2xl`}
                      >
                        <div className="flex items-center justify-between border-b border-[#3f4147]/50 pb-1.5 text-[11px] text-[#949ba4]">
                          <div className="flex items-center gap-2">
                            {!locked && (
                              <button
                                type="button"
                                onMouseDown={() => setDragArmedId(ctr.id)}
                                onMouseUp={() => setDragArmedId(null)}
                                className="cursor-grab p-0.5 hover:text-white"
                              >
                                <GripVertical className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <span className="font-medium">Container</span>
                            {ctr.spoiler && (
                              <span className="rounded bg-[#1e1f22] px-1.5 py-0.5 text-[9px] font-semibold uppercase text-[#b5bac1]">
                                SPOILER
                              </span>
                            )}
                          </div>
                          {!locked && (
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
                                disabled={topIdx >= v2Blocks.length - 1}
                                onClick={() => moveTop(topIdx, topIdx + 1)}
                                className="rounded p-1 hover:bg-[#1e1f22] hover:text-white disabled:opacity-35"
                              >
                                <ChevronDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingId(editingId === ctr.id ? null : ctr.id)}
                                className="rounded p-1 hover:bg-[#1e1f22] hover:text-white"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  v2Blocks.length > 1 &&
                                  setV2Blocks(v2Blocks.filter((_, i) => i !== topIdx))
                                }
                                className="rounded p-1 text-red-400 hover:bg-red-500/20"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>

                        {isCtrEdit && !locked && (
                          <div
                            {...stopInputDrag}
                            className="flex flex-wrap items-center gap-3 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2.5 text-xs text-[var(--text-primary)]"
                          >
                            <label className="inline-flex items-center gap-1.5 text-[11px]">
                              <ToggleSwitch
                                checked={showAccentBar}
                                onChange={(useAccentColor) => {
                                  const copy = [...v2Blocks];
                                  copy[topIdx] = { ...ctr, useAccentColor };
                                  setV2Blocks(copy);
                                }}
                              />
                              {t('dash.accent_bar_toggle')}
                            </label>
                            {showAccentBar && (
                              <>
                                <span>{t('messages.accent_color')}</span>
                                <ColorPickerPanel
                                  value={ctr.accentColor}
                                  defaultColor="#5865f2"
                                  onChange={(accentColor) => {
                                    const copy = [...v2Blocks];
                                    copy[topIdx] = { ...ctr, accentColor };
                                    setV2Blocks(copy);
                                  }}
                                />
                              </>
                            )}
                            <label className="inline-flex items-center gap-1.5 text-[11px]">
                              <ToggleSwitch
                                checked={Boolean(ctr.spoiler)}
                                onChange={(spoiler) => {
                                  const copy = [...v2Blocks];
                                  copy[topIdx] = { ...ctr, spoiler };
                                  setV2Blocks(copy);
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
                          {ctr.children.map((child, childIdx) =>
                            renderV2Child(
                              child,
                              (nextChild) => {
                                const nextChildren = [...ctr.children];
                                nextChildren[childIdx] = nextChild;
                                const copy = [...v2Blocks];
                                copy[topIdx] = { ...ctr, children: nextChildren };
                                setV2Blocks(copy);
                              },
                              () => {
                                const nextChildren = ctr.children.filter((_, i) => i !== childIdx);
                                const copy = [...v2Blocks];
                                copy[topIdx] = { ...ctr, children: nextChildren };
                                setV2Blocks(copy);
                              },
                              ctr.id,
                              childIdx,
                              topIdx
                            )
                          )}
                        </div>

                        {activeEvent === 'transcriptLog' && topIdx === v2Blocks.length - 1 && (
                          <div className="flex items-center justify-between rounded-md border border-[#3f4147] bg-[#1e1f22] px-3 py-2 text-xs">
                            <span className="inline-flex items-center gap-2 text-[#54a2ff]">
                              <FileCode2 className="w-4 h-4" />
                              <span>transcript-a1b2c3d4.html</span>
                            </span>
                            <span className="text-[10px] text-[#949ba4]">HTML</span>
                          </div>
                        )}

                        {!locked && (
                          <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[#3f4147]/60">
                            {(['text', 'section', 'separator', 'media', 'file'] as const).map((kind) => (
                              <button
                                key={kind}
                                type="button"
                                onClick={() => {
                                  const copy = [...v2Blocks];
                                  copy[topIdx] = {
                                    ...ctr,
                                    children: [...ctr.children, createV2Child(kind)],
                                  };
                                  setV2Blocks(copy);
                                }}
                                className="inline-flex items-center gap-1 rounded bg-[#1e1f22] px-2 py-1 text-[11px] text-[#b5bac1] hover:text-white border border-[#3f4147]"
                              >
                                <Plus className="w-3 h-3" /> {kind === 'file' ? t('dash.add_file') : kind}
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={() => {
                                const copy = [...v2Blocks];
                                copy[topIdx] = {
                                  ...ctr,
                                  children: [...ctr.children, createV2Child('action_row', 'buttons')],
                                };
                                setV2Blocks(copy);
                              }}
                              className="inline-flex items-center gap-1 rounded bg-[#1e1f22] px-2 py-1 text-[11px] text-[#b5bac1] hover:text-white border border-[#3f4147]"
                            >
                              <Plus className="w-3 h-3" /> {t('dash.add_btn_row')}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const copy = [...v2Blocks];
                                copy[topIdx] = {
                                  ...ctr,
                                  children: [...ctr.children, createV2Child('action_row', 'select')],
                                };
                                setV2Blocks(copy);
                              }}
                              className="inline-flex items-center gap-1 rounded bg-[#1e1f22] px-2 py-1 text-[11px] text-[#b5bac1] hover:text-white border border-[#3f4147]"
                            >
                              <Plus className="w-3 h-3" /> {t('dash.add_select_row')}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {!locked && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          setV2Blocks([
                            ...v2Blocks,
                            {
                              id: uid('mctr'),
                              kind: 'container',
                              accentColor: '#5865f2',
                              spoiler: false,
                              children: [createV2Child('text')],
                            },
                          ])
                        }
                        className="inline-flex items-center gap-1 rounded bg-[#2b2d31] px-2.5 py-1.5 text-xs text-[#dbdee1] border border-[#3f4147]"
                      >
                        <Plus className="w-3.5 h-3.5" /> Container
                      </button>
                      <button
                        type="button"
                        onClick={() => setV2Blocks([...v2Blocks, createV2Child('section')])}
                        className="inline-flex items-center gap-1 rounded bg-[#2b2d31] px-2.5 py-1.5 text-xs text-[#dbdee1] border border-[#3f4147]"
                      >
                        <Plus className="w-3.5 h-3.5" /> Section
                      </button>
                      <button
                        type="button"
                        onClick={() => setV2Blocks([...v2Blocks, createV2Child('text')])}
                        className="inline-flex items-center gap-1 rounded bg-[#2b2d31] px-2.5 py-1.5 text-xs text-[#dbdee1] border border-[#3f4147]"
                      >
                        <Plus className="w-3.5 h-3.5" /> Text
                      </button>
                      <button
                        type="button"
                        onClick={() => setV2Blocks([...v2Blocks, createV2Child('media')])}
                        className="inline-flex items-center gap-1 rounded bg-[#2b2d31] px-2.5 py-1.5 text-xs text-[#dbdee1] border border-[#3f4147]"
                      >
                        <Plus className="w-3.5 h-3.5" /> {t('dash.add_media')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setV2Blocks([...v2Blocks, createV2Child('separator')])}
                        className="inline-flex items-center gap-1 rounded bg-[#2b2d31] px-2.5 py-1.5 text-xs text-[#dbdee1] border border-[#3f4147]"
                      >
                        <Plus className="w-3.5 h-3.5" /> {t('dash.add_separator')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setV2Blocks([...v2Blocks, createV2Child('file')])}
                        className="inline-flex items-center gap-1 rounded bg-[#2b2d31] px-2.5 py-1.5 text-xs text-[#dbdee1] border border-[#3f4147]"
                      >
                        <Plus className="w-3.5 h-3.5" /> {t('dash.add_file')}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setV2Blocks([...v2Blocks, createV2Child('action_row', 'buttons')])
                        }
                        className="inline-flex items-center gap-1 rounded bg-[#2b2d31] px-2.5 py-1.5 text-xs text-[#dbdee1] border border-[#3f4147]"
                      >
                        <Plus className="w-3.5 h-3.5" /> {t('dash.add_btn_row')}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setV2Blocks([...v2Blocks, createV2Child('action_row', 'select')])
                        }
                        className="inline-flex items-center gap-1 rounded bg-[#2b2d31] px-2.5 py-1.5 text-xs text-[#dbdee1] border border-[#3f4147]"
                      >
                        <Plus className="w-3.5 h-3.5" /> {t('dash.add_select_row')}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {activeTemplate.mode === 'embed' && (
                <div className="space-y-3 max-w-2xl">
                  {embedsList.map((emb, idx) => {
                    const isEdit = editingId === emb.id;
                    const fields = emb.fields || [];
                    return (
                      <div
                        key={emb.id}
                        style={{ borderLeftColor: emb.color || '#5865f2' }}
                        className="group/item relative rounded border-l-4 bg-[#2b2d31] p-4 space-y-2.5"
                      >
                        {renderHoverControls(
                          emb.id,
                          () => embedsList.length > 1 && setEmbeds(embedsList.filter((_, i) => i !== idx)),
                          false
                        )}

                        <div className="flex items-start justify-between gap-4">
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div
                              {...stopInputDrag}
                              onDoubleClick={() => !locked && setInlineId(`${emb.id}_title`)}
                              className="cursor-text text-sm font-semibold text-white"
                            >
                              {inlineId === `${emb.id}_title` && !locked ? (
                                <input
                                  autoFocus
                                  type="text"
                                  value={emb.title}
                                  onFocus={(e) =>
                                    registerFocus(e.currentTarget, (val) => {
                                      const next = [...embedsList];
                                      next[idx] = { ...emb, title: val };
                                      setEmbeds(next);
                                    })
                                  }
                                  onBlur={() => setInlineId(null)}
                                  onChange={(e) => {
                                    const next = [...embedsList];
                                    next[idx] = { ...emb, title: e.target.value };
                                    setEmbeds(next);
                                  }}
                                  className="w-full rounded bg-[#1e1f22] border border-[#5865f2] px-2 py-1 text-sm outline-none"
                                />
                              ) : (
                                formatText(emb.title) || '...'
                              )}
                            </div>

                            <div
                              {...stopInputDrag}
                              onDoubleClick={() => !locked && setInlineId(`${emb.id}_desc`)}
                              className="cursor-text text-[13px] text-[#dbdee1] whitespace-pre-wrap"
                            >
                              {inlineId === `${emb.id}_desc` && !locked ? (
                                <textarea
                                  autoFocus
                                  rows={3}
                                  value={emb.description}
                                  onFocus={(e) =>
                                    registerFocus(e.currentTarget, (val) => {
                                      const next = [...embedsList];
                                      next[idx] = { ...emb, description: val };
                                      setEmbeds(next);
                                    })
                                  }
                                  onBlur={() => setInlineId(null)}
                                  onChange={(e) => {
                                    const next = [...embedsList];
                                    next[idx] = { ...emb, description: e.target.value };
                                    setEmbeds(next);
                                  }}
                                  className="w-full rounded bg-[#1e1f22] border border-[#5865f2] p-2 text-xs outline-none"
                                />
                              ) : (
                                formatText(emb.description) || '...'
                              )}
                            </div>

                            {fields.length > 0 && (
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2">
                                {fields.map((f, fi) => (
                                  <div
                                    key={f.id}
                                    className={`rounded bg-[#1e1f22]/70 p-2 ${
                                      f.inline ? '' : 'sm:col-span-3'
                                    }`}
                                  >
                                    <div className="text-xs font-semibold text-white">
                                      {formatText(f.name)}
                                    </div>
                                    <div className="text-xs text-[#dbdee1]">
                                      {formatText(f.value)}
                                    </div>
                                    {isEdit && !locked && (
                                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                                        <input
                                          type="text"
                                          value={f.name}
                                          onChange={(e) => {
                                            const nextFields = [...fields];
                                            nextFields[fi] = { ...f, name: e.target.value };
                                            const next = [...embedsList];
                                            next[idx] = { ...emb, fields: nextFields };
                                            setEmbeds(next);
                                          }}
                                          placeholder="Field name"
                                          className="w-28 rounded bg-[#2b2d31] px-1.5 py-0.5 text-white outline-none"
                                        />
                                        <input
                                          type="text"
                                          value={f.value}
                                          onChange={(e) => {
                                            const nextFields = [...fields];
                                            nextFields[fi] = { ...f, value: e.target.value };
                                            const next = [...embedsList];
                                            next[idx] = { ...emb, fields: nextFields };
                                            setEmbeds(next);
                                          }}
                                          placeholder="Field value"
                                          className="flex-1 min-w-[100px] rounded bg-[#2b2d31] px-1.5 py-0.5 text-white outline-none"
                                        />
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const nextFields = [...fields];
                                            nextFields[fi] = { ...f, inline: !f.inline };
                                            const next = [...embedsList];
                                            next[idx] = { ...emb, fields: nextFields };
                                            setEmbeds(next);
                                          }}
                                          className={`rounded px-1.5 py-0.5 ${
                                            f.inline ? 'bg-[#5865f2] text-white' : 'bg-[#2b2d31] text-[#949ba4]'
                                          }`}
                                        >
                                          {t('messages.inline_field')}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const next = [...embedsList];
                                            next[idx] = {
                                              ...emb,
                                              fields: fields.filter((_, j) => j !== fi),
                                            };
                                            setEmbeds(next);
                                          }}
                                          className="text-red-400 p-0.5"
                                        >
                                          <Trash2 className="w-3 h-3" />
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          {emb.thumbnailUrl && (
                            <img
                              src={emb.thumbnailUrl}
                              alt="thumb"
                              className="h-16 w-16 shrink-0 rounded object-cover"
                            />
                          )}
                        </div>

                        {emb.imageUrl && (
                          <img
                            src={emb.imageUrl}
                            alt="banner"
                            className="max-h-52 w-full rounded object-cover"
                          />
                        )}

                        <div
                          onDoubleClick={() => !locked && setInlineId(`${emb.id}_footer`)}
                          className="cursor-text text-[11px] text-[#949ba4]"
                        >
                          {inlineId === `${emb.id}_footer` && !locked ? (
                            <input
                              autoFocus
                              type="text"
                              value={emb.footer || ''}
                              onBlur={() => setInlineId(null)}
                              onChange={(e) => {
                                const next = [...embedsList];
                                next[idx] = { ...emb, footer: e.target.value };
                                setEmbeds(next);
                              }}
                              placeholder="Footer"
                              className="w-full rounded bg-[#1e1f22] border border-[#5865f2] px-2 py-1 text-[11px] text-white outline-none"
                            />
                          ) : (
                            formatText(emb.footer) || (locked ? '' : 'Double-click footer')
                          )}
                        </div>

                        {isEdit && !locked && (
                          <div
                            {...stopInputDrag}
                            className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3 text-xs text-[var(--text-primary)] space-y-2.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span>{t('messages.accent_color')}</span>
                                <ColorPickerPanel
                                  value={emb.color}
                                  defaultColor="#5865f2"
                                  onChange={(color) => {
                                    const next = [...embedsList];
                                    next[idx] = { ...emb, color };
                                    setEmbeds(next);
                                  }}
                                />
                              </div>
                              {fields.length < 25 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const nextField: MessageEmbedField = {
                                      id: uid('fld'),
                                      name: 'Status',
                                      value: '{category}',
                                      inline: true,
                                    };
                                    const next = [...embedsList];
                                    next[idx] = { ...emb, fields: [...fields, nextField] };
                                    setEmbeds(next);
                                  }}
                                  className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px]"
                                >
                                  <Plus className="w-3 h-3" /> {t('messages.add_field')}
                                </button>
                              )}
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <div>
                                <div className="text-[11px] text-[var(--text-muted)] mb-1">
                                  {t('ui.author_name')}
                                </div>
                                <input
                                  type="text"
                                  value={emb.authorName || ''}
                                  placeholder={t('ui.author_name')}
                                  onChange={(e) => {
                                    const next = [...embedsList];
                                    next[idx] = { ...emb, authorName: e.target.value };
                                    setEmbeds(next);
                                  }}
                                  className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-xs outline-none"
                                />
                              </div>
                              <div>
                                <div className="text-[11px] text-[var(--text-muted)] mb-1">
                                  {t('ui.title_url')}
                                </div>
                                <input
                                  type="url"
                                  value={emb.url || ''}
                                  placeholder="https://..."
                                  onChange={(e) => {
                                    const next = [...embedsList];
                                    next[idx] = { ...emb, url: e.target.value };
                                    setEmbeds(next);
                                  }}
                                  className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-xs outline-none"
                                />
                              </div>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <div>
                                <div className="text-[11px] text-[var(--text-muted)] mb-1">
                                  {t('ui.author_icon')}
                                </div>
                                <ImageInput
                                  value={emb.authorIconUrl || ''}
                                  onChange={(authorIconUrl) => {
                                    const next = [...embedsList];
                                    next[idx] = { ...emb, authorIconUrl };
                                    setEmbeds(next);
                                  }}
                                />
                              </div>
                              <div>
                                <div className="text-[11px] text-[var(--text-muted)] mb-1">
                                  {t('ui.footer_icon')}
                                </div>
                                <ImageInput
                                  value={emb.footerIconUrl || ''}
                                  onChange={(footerIconUrl) => {
                                    const next = [...embedsList];
                                    next[idx] = { ...emb, footerIconUrl };
                                    setEmbeds(next);
                                  }}
                                />
                              </div>
                            </div>
                            <label className="inline-flex items-center gap-2 text-[11px] text-[var(--text-secondary)]">
                              <ToggleSwitch
                                checked={Boolean(emb.timestamp)}
                                onChange={(timestamp) => {
                                  const next = [...embedsList];
                                  next[idx] = { ...emb, timestamp };
                                  setEmbeds(next);
                                }}
                              />
                              {t('ui.show_timestamp')}
                            </label>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <div>
                                <div className="text-[11px] text-[var(--text-muted)] mb-1">
                                  {t('ui.thumbnail')}
                                </div>
                                <ImageInput
                                  value={emb.thumbnailUrl || ''}
                                  onChange={(thumbnailUrl) => {
                                    const next = [...embedsList];
                                    next[idx] = { ...emb, thumbnailUrl };
                                    setEmbeds(next);
                                  }}
                                />
                              </div>
                              <div>
                                <div className="text-[11px] text-[var(--text-muted)] mb-1">
                                  {t('ui.banner_image')}
                                </div>
                                <ImageInput
                                  value={emb.imageUrl || ''}
                                  onChange={(imageUrl) => {
                                    const next = [...embedsList];
                                    next[idx] = { ...emb, imageUrl };
                                    setEmbeds(next);
                                  }}
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {!locked && embedsList.length < 10 && (
                    <button
                      type="button"
                      onClick={() =>
                        setEmbeds([
                          ...embedsList,
                          {
                            id: uid('memb'),
                            title: 'Additional Info',
                            description: 'Double-click to edit embed.',
                            color: '#5865f2',
                            fields: [],
                          },
                        ])
                      }
                      className="inline-flex items-center gap-1 rounded bg-[#2b2d31] px-2.5 py-1.5 text-xs text-[#dbdee1] border border-[#3f4147]"
                    >
                      <Plus className="w-3.5 h-3.5" /> {t('messages.add_embed')} ({embedsList.length}/10)
                    </button>
                  )}
                </div>
              )}

              {activeTemplate.mode === 'content' && (
                <div className="group/item relative rounded-lg p-2 -m-2 transition hover:bg-white/[0.03] hover:ring-1 hover:ring-[#5865f2]/60 max-w-2xl">
                  {inlineId === 'content_body' && !locked ? (
                    <textarea
                      autoFocus
                      rows={4}
                      value={activeTemplate.body}
                      onFocus={(e) =>
                        registerFocus(e.currentTarget, (val) => updateActiveTemplate({ body: val }))
                      }
                      onBlur={() => setInlineId(null)}
                      onChange={(e) => updateActiveTemplate({ body: e.target.value })}
                      className="w-full rounded bg-[#1e1f22] border border-[#5865f2] p-2 text-xs text-white outline-none"
                    />
                  ) : (
                    <div
                      onDoubleClick={() => !locked && setInlineId('content_body')}
                      className="cursor-text whitespace-pre-wrap text-sm text-[#dbdee1]"
                    >
                      {formatText(activeTemplate.body) || '...'}
                    </div>
                  )}
                </div>
              )}

              {activeTemplate.mode !== 'v2' && (
                <div className="space-y-2 max-w-2xl">
                  {actionRows.map((row, rowIdx) =>
                    renderActionRowBlock(
                      row,
                      (next) => {
                        const copy = [...actionRows];
                        copy[rowIdx] = next;
                        setLegacyActionRows(copy);
                      },
                      () => setLegacyActionRows(actionRows.filter((_, i) => i !== rowIdx)),
                      false
                    )
                  )}

                  {!locked && actionRows.length < 5 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          setLegacyActionRows([
                            ...actionRows,
                            createV2Child('action_row', 'buttons') as MessageV2ActionRowBlock,
                          ])
                        }
                        className="inline-flex items-center gap-1 rounded bg-[#2b2d31] px-2.5 py-1 text-[11px] text-[#dbdee1] border border-[#3f4147]"
                      >
                        <Plus className="w-3 h-3" /> {t('dash.add_btn_row')}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setLegacyActionRows([
                            ...actionRows,
                            createV2Child('action_row', 'select') as MessageV2ActionRowBlock,
                          ])
                        }
                        className="inline-flex items-center gap-1 rounded bg-[#2b2d31] px-2.5 py-1 text-[11px] text-[#dbdee1] border border-[#3f4147]"
                      >
                        <Plus className="w-3 h-3" /> {t('dash.add_select_row')}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {defaultButtonFallback && actionRows.length === 0 && (
                <div className="pt-1">
                  {inlineId === 'action_btn_label' && !locked ? (
                    <input
                      autoFocus
                      type="text"
                      value={activeTemplate.buttonLabel || ''}
                      onBlur={() => setInlineId(null)}
                      onChange={(e) => updateActiveTemplate({ buttonLabel: e.target.value })}
                      className="rounded bg-[#1e1f22] border border-[#5865f2] px-3 py-1.5 text-xs text-white outline-none"
                    />
                  ) : (
                    <button
                      type="button"
                      onDoubleClick={() => !locked && setInlineId('action_btn_label')}
                      className="inline-flex items-center gap-1.5 rounded bg-[#4e5058] px-3 py-1.5 text-xs font-medium text-white"
                    >
                      <span>{activeTemplate.buttonLabel || 'Open'}</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}