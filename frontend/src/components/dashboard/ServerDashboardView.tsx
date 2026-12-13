'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  Crown,
  Gift,
  LayoutDashboard,
  Layers,
  MessageSquareText,
  PlayCircle,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Settings,
  Ticket,
  Undo2,
} from 'lucide-react';
import { BotSettings } from '@/components/dashboard/BotSettings';
import { CategoryModalEditor } from '@/components/dashboard/CategoryModalEditor';
import { FloatingGuideWidget } from '@/components/dashboard/FloatingGuideWidget';
import { PlanCardsGrid } from '@/components/dashboard/PlanCardsGrid';
import { ServerSelect } from '@/components/dashboard/ServerSelect';
import { TicketCanvasEditor } from '@/components/dashboard/TicketCanvasEditor';
import { TicketControlsEditor } from '@/components/dashboard/TicketControlsEditor';
import { TicketMessagesEditor } from '@/components/dashboard/TicketMessagesEditor';
import { TicketsConfig } from '@/components/dashboard/TicketsConfig';
import { NotificationsMenu } from '@/components/layout/NotificationsMenu';
import { ProfileMenu } from '@/components/layout/ProfileMenu';
import { useApp } from '@/components/providers/AppProvider';
import { CooldownError } from '@/lib/client/ApiClient';
import { DEFAULT_FREE_LIMITS } from '@/lib/services/PlanGuard';
import {
  AuditEventDocument,
  GuildDocument,
  GuildResources,
  ManageableGuildSummary,
  PlanLimits,
  TicketDocument,
  TicketPanelDocument,
} from '@/lib/types/domain';

type ServerTab = 'overview' | 'settings' | 'defaults' | 'panel' | 'plans';
type PanelSubTab = 'canvas' | 'options' | 'actions' | 'routing';
type SidebarDock = 'left' | 'right' | 'top' | 'bottom';

interface DraftSnapshot {
  settings: GuildDocument;
  panels: TicketPanelDocument[];
  deletedPanelIds: string[];
}

function cloneSnapshot(snap: DraftSnapshot): DraftSnapshot {
  return JSON.parse(JSON.stringify(snap)) as DraftSnapshot;
}

function createDefaultPanel(guildId: string, ownerDiscordId: string): TicketPanelDocument {
  return {
    panelId: `p_${Math.random().toString(36).slice(2, 8)}`,
    guildId,
    ownerDiscordId,
    name: 'Support Panel',
    renderMode: 'v2',
    triggerKind: 'buttons',
    contentText: 'Need assistance? Click the button to open a ticket.',
    contentButtonPlacement: 'side',
    contentButtonLabel: 'Open Ticket',
    contentButtonStyle: 'primary',
    contentButtons: [
      { id: 'b1', categoryKey: 'support', label: 'Open Ticket', style: 'primary' },
    ],
    contentSelectPlaceholder: 'Select support topic',
    contentSelectOptions: [
      { id: 'o1', categoryKey: 'support', label: 'General Support', description: 'Questions & help' },
    ],
    embeds: [
      {
        id: 'e1',
        title: 'Support Desk',
        description: 'Pick an option below to start a private ticket.',
        color: '#2563eb',
      },
    ],
    v2Blocks: [
      {
        id: 'ctr_1',
        kind: 'container',
        accentColor: '#2563eb',
        spoiler: false,
        children: [
          {
            id: 'sec_1',
            kind: 'section',
            texts: ['# Support Center', 'Double-click any text on this canvas to edit directly.'],
            accessoryType: 'thumbnail',
            thumbnailUrl: '/brand/leon-avatar.jpg',
          },
          { id: 'sep_1', kind: 'separator', divider: true, spacing: 'small' },
          {
            id: 'row_1',
            kind: 'action_row',
            triggerKind: 'buttons',
            buttons: [
              { id: 'b1', categoryKey: 'support', label: 'Open Ticket', style: 'primary' },
            ],
            selectOptions: [
              { id: 'o1', categoryKey: 'support', label: 'General Support', description: 'Help desk' },
            ],
          },
        ],
      },
    ],
    deliveryMode: 'thread',
    staffRoleIds: [],
    staffUserIds: [],
    autoAddRoleIds: [],
    autoAddUserIds: [],
    excludeAutoAddUserIds: [],
    categories: [
      {
        key: 'support',
        label: 'General Support',
        description: 'Support queue',
        welcomeTitle: 'Support Ticket',
        welcomeMessage: 'Our team will be with you shortly.',
      },
    ],
  };
}

function createDefaultSettings(guild: ManageableGuildSummary, ownerId: string): GuildDocument {
  return {
    guildId: guild.guildId,
    ownerId,
    name: guild.name,
    iconUrl: guild.iconUrl,
    prefix: '!',
    commandMode: 'both',
    defaultLocale: 'en',
    autoLocale: true,
    defaultDeliveryMode: 'thread',
    planSlug: guild.planSlug || 'free',
    staffRoleIds: [],
    staffUserIds: [],
    autoAddRoleIds: [],
    autoAddUserIds: [],
    excludeAutoAddUserIds: [],
  };
}

export function ServerDashboardView({ serverId }: { serverId: string }) {
  const router = useRouter();
  const {
    bootstrap,
    loading,
    compactSidebar,
    planColors,
    store,
    t,
    refreshBootstrap,
  } = useApp();

  const [tab, setTab] = useState<ServerTab>('overview');
  const [panelSubTab, setPanelSubTab] = useState<PanelSubTab>('canvas');
  const [selectedOptionKey, setSelectedOptionKey] = useState<string | undefined>(undefined);
  const [dock, setDock] = useState<SidebarDock>('left');
  const [serverCatOpen, setServerCatOpen] = useState(true);
  const [ticketCatOpen, setTicketCatOpen] = useState(true);
  const [billingCatOpen, setBillingCatOpen] = useState(true);
  const [guideCatOpen, setGuideCatOpen] = useState(true);
  const [guideOpen, setGuideOpen] = useState(false);
  const [ticketsMenuOpen, setTicketsMenuOpen] = useState(false);
  const ticketsMenuRef = useRef<HTMLDivElement | null>(null);

  const [settings, setSettings] = useState<GuildDocument | null>(null);
  const [limits, setLimits] = useState<PlanLimits>(DEFAULT_FREE_LIMITS);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [resources, setResources] = useState<GuildResources>({
    channels: [],
    categories: [],
    roles: [],
    members: [],
    emojis: [],
  });
  const [savedSnapshot, setSavedSnapshot] = useState<DraftSnapshot | null>(null);
  const [draftPanels, setDraftPanels] = useState<TicketPanelDocument[]>([]);
  const [deletedPanelIds, setDeletedPanelIds] = useState<string[]>([]);
  const [historyStack, setHistoryStack] = useState<DraftSnapshot[]>([]);
  const [activePanelIdx, setActivePanelIdx] = useState(0);
  const [tickets, setTickets] = useState<TicketDocument[]>([]);
  const [events, setEvents] = useState<AuditEventDocument[]>([]);
  const [saving, setSaving] = useState(false);
  const [deploying, setDeploying] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [limitNotice, setLimitNotice] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState(false);
  const [pendingNavHref, setPendingNavHref] = useState<string | null>(null);
  const lastEditTsRef = useRef(0);

  useEffect(() => {
    const saved = localStorage.getItem('leon_sidebar_dock') as SidebarDock | null;
    if (saved === 'left' || saved === 'right' || saved === 'top' || saved === 'bottom') {
      const frame = requestAnimationFrame(() => setDock(saved));
      return () => cancelAnimationFrame(frame);
    }
    return undefined;
  }, []);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = setTimeout(() => setCooldownSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(timer);
  }, [cooldownSeconds]);

  useEffect(() => {
    if (!ticketsMenuOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (ticketsMenuRef.current && !ticketsMenuRef.current.contains(e.target as Node)) {
        setTicketsMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setTicketsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [ticketsMenuOpen]);

  useEffect(() => {
    if (!loading && !bootstrap.authenticated) {
      router.replace('/login');
    }
  }, [bootstrap.authenticated, loading, router]);

  useEffect(() => {
    if (!bootstrap.authenticated || !serverId) {
      return;
    }
    const guildSummary = bootstrap.guilds.find((g) => g.guildId === serverId);
    if (!guildSummary) {
      return;
    }

    store
      .loadGuildWorkspace(serverId)
      .then((ws) => {
        const loadedSettings =
          ws.settings || createDefaultSettings(guildSummary, bootstrap.user?.discordId || '');
        const initialPanels =
          ws.panels.length > 0
            ? ws.panels
            : [createDefaultPanel(serverId, bootstrap.user?.discordId || '')];
        const snap: DraftSnapshot = cloneSnapshot({
          settings: loadedSettings,
          panels: initialPanels,
          deletedPanelIds: [],
        });
        setSettings(snap.settings);
        setDraftPanels(cloneSnapshot(snap).panels);
        setDeletedPanelIds([]);
        setSavedSnapshot(cloneSnapshot(snap));
        setHistoryStack([]);
        setLimits(ws.limits);
        setCooldownSeconds(ws.retryAfterSeconds || 0);
        setResources(ws.resources);
        setTickets(ws.tickets);
        setEvents(ws.events);
        setActivePanelIdx(0);
      })
      .catch((err) => {
        setNotice(err instanceof Error ? err.message : 'Failed to load workspace');
      });
  }, [bootstrap.authenticated, bootstrap.guilds, bootstrap.user?.discordId, serverId, store]);

  const hasUnsavedChanges = useMemo(() => {
    if (!savedSnapshot || !settings) return false;
    if (deletedPanelIds.length > 0) return true;
    const currentStr = JSON.stringify({ settings, panels: draftPanels });
    const savedStr = JSON.stringify({
      settings: savedSnapshot.settings,
      panels: savedSnapshot.panels,
    });
    return currentStr !== savedStr;
  }, [deletedPanelIds.length, draftPanels, savedSnapshot, settings]);

  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [hasUnsavedChanges]);

  if (loading || !bootstrap.authenticated || !bootstrap.user) {
    return (
      <div className="flex min-h-screen items-center justify-center text-xs text-[var(--text-secondary)]">
        ...
      </div>
    );
  }

  const activeGuild = bootstrap.guilds.find((g) => g.guildId === serverId);
  if (!activeGuild) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6">
        <p className="text-sm text-[var(--text-secondary)]">Server not found or no access.</p>
        <Link href="/dash/servers" className="leon-btn-primary rounded-lg px-4 py-2 text-xs font-medium">
          {t('dash.all_servers')}
        </Link>
      </div>
    );
  }

  const activePanel = draftPanels[activePanelIdx];
  const serverPlanSlug = settings?.planSlug || activeGuild.planSlug || 'free';
  const planTint =
    planColors && serverPlanSlug === 'ultra'
      ? 'border-t-[#f59e0b]'
      : planColors && serverPlanSlug === 'plus'
        ? 'border-t-[#3b82f6]'
        : 'border-t-[var(--border-strong)]';
  const isHorizontal = dock === 'top' || dock === 'bottom';
  const isCompactSide = !isHorizontal && compactSidebar;

  const commitDraft = (
    nextSettings: GuildDocument,
    nextPanels: TicketPanelDocument[],
    nextDeletedIds: string[] = deletedPanelIds,
    forcePush = false
  ) => {
    if (settings) {
      const now = Date.now();
      const shouldPush = forcePush || now - lastEditTsRef.current > 500 || historyStack.length === 0;
      if (shouldPush) {
        const snapshotBefore = cloneSnapshot({
          settings,
          panels: draftPanels,
          deletedPanelIds,
        });
        setHistoryStack((prev) => [...prev.slice(-49), snapshotBefore]);
      }
      lastEditTsRef.current = now;
    }
    setSettings(nextSettings);
    setDraftPanels(nextPanels);
    setDeletedPanelIds(nextDeletedIds);
  };

  const updateSettingsDraft = (nextSettings: GuildDocument) => {
    commitDraft(nextSettings, draftPanels, deletedPanelIds);
  };

  const updateActivePanel = (nextPanel: TicketPanelDocument) => {
    if (!settings) return;
    const copy = [...draftPanels];
    copy[activePanelIdx] = nextPanel;
    commitDraft(settings, copy, deletedPanelIds);
  };

  const handleUndoOne = () => {
    if (historyStack.length === 0) return;
    const prev = historyStack[historyStack.length - 1];
    setHistoryStack((h) => h.slice(0, -1));
    setSettings(prev.settings);
    setDraftPanels(prev.panels);
    setDeletedPanelIds(prev.deletedPanelIds);
    setActivePanelIdx((idx) => Math.min(idx, Math.max(0, prev.panels.length - 1)));
    setNotice(null);
    setLimitNotice(null);
  };

  const handleResetAll = () => {
    if (!savedSnapshot) return;
    const restored = cloneSnapshot(savedSnapshot);
    setSettings(restored.settings);
    setDraftPanels(restored.panels);
    setDeletedPanelIds([]);
    setHistoryStack([]);
    setActivePanelIdx((idx) => Math.min(idx, Math.max(0, restored.panels.length - 1)));
    setNotice(null);
    setLimitNotice(null);
  };

  const refreshEvents = async () => {
    const latest = await store.api.getGuildEvents(serverId).catch(() => []);
    setEvents(latest);
  };

  const handleSaveAll = async (): Promise<boolean> => {
    if (!settings) return false;
    setSaving(true);
    setNotice(null);
    try {
      const res = await store.api.saveGuildBatch(serverId, {
        settings,
        panels: draftPanels,
        deletedPanelIds,
      });
      const persistedPanels =
        res.panels.length > 0
          ? res.panels
          : [createDefaultPanel(serverId, bootstrap.user?.discordId || '')];
      const nextSnap = cloneSnapshot({
        settings: res.settings || settings,
        panels: persistedPanels,
        deletedPanelIds: [],
      });
      setSettings(nextSnap.settings);
      setDraftPanels(cloneSnapshot(nextSnap).panels);
      setSavedSnapshot(cloneSnapshot(nextSnap));
      setDeletedPanelIds([]);
      setHistoryStack([]);
      setActivePanelIdx((idx) => Math.min(idx, Math.max(0, persistedPanels.length - 1)));
      setCooldownSeconds(res.cooldownSeconds || limits.saveCooldownSeconds || 60);
      store.invalidateGuild(serverId);
      await Promise.all([refreshBootstrap(), refreshEvents()]);
      return true;
    } catch (err) {
      if (err instanceof CooldownError) {
        setCooldownSeconds(err.retryAfterSeconds);
        setNotice(t('dash.cooldown_wait', { s: err.retryAfterSeconds }));
      } else {
        setNotice(err instanceof Error ? err.message : 'Save failed');
      }
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePanel = async () => {
    if (!activePanel || !settings) return;
    setNotice(null);
    const nextDeleted = activePanel.createdAt
      ? [...deletedPanelIds, activePanel.panelId]
      : deletedPanelIds;
    const remaining = draftPanels.filter((_, i) => i !== activePanelIdx);
    const nextList =
      remaining.length > 0
        ? remaining
        : [createDefaultPanel(serverId, bootstrap.user?.discordId || '')];
    commitDraft(settings, nextList, nextDeleted, true);
    setActivePanelIdx(0);
  };

  const handleDeployPanel = async (channelId: string) => {
    if (!activePanel) return;
    setDeploying(true);
    setNotice(null);
    try {
      const res = await store.api.deployPanel(activePanel.panelId, channelId);
      await refreshEvents();
      setNotice(`Sent (${res.messageId})`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Send failed');
    } finally {
      setDeploying(false);
    }
  };

  const handleCreatePanel = () => {
    if (!settings) return;
    if (draftPanels.length >= limits.maxPanels) {
      setLimitNotice(
        t('dash.limit_reached_emoji', {
          limit: `${draftPanels.length}/${limits.maxPanels} ${t('plan.panels')}`,
        })
      );
      return;
    }
    setLimitNotice(null);
    const created = createDefaultPanel(serverId, bootstrap.user?.discordId || '');
    created.name = `Panel #${draftPanels.length + 1}`;
    const nextList = [...draftPanels, created];
    commitDraft(settings, nextList, deletedPanelIds, true);
    setActivePanelIdx(nextList.length - 1);
    setTab('panel');
    setPanelSubTab('canvas');
  };

  const navigateWithGuard = (href: string) => {
    if (hasUnsavedChanges) {
      setPendingNavHref(href);
      return;
    }
    router.push(href);
  };

  const sidebarBorder =
    dock === 'right'
      ? 'lg:border-l'
      : dock === 'top'
        ? 'border-b'
        : dock === 'bottom'
          ? 'border-t'
          : 'lg:border-r';

  const isTicketsTabActive = tab === 'panel' || tab === 'defaults';

  const ticketsPopoverNode = (
    <div
      className={`absolute z-50 w-64 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 p-2 backdrop-blur-2xl shadow-[0_20px_50px_rgba(0,0,0,0.68)] ${
        dock === 'bottom'
          ? 'bottom-full mb-2.5 left-1/2 -translate-x-1/2'
          : 'top-full mt-2 left-0'
      }`}
    >
      <button
        type="button"
        onClick={() => {
          setTab('defaults');
          setTicketsMenuOpen(false);
        }}
        className={`flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium transition ${
          tab === 'defaults'
            ? 'leon-nav-active'
            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
        }`}
      >
        <MessageSquareText className="w-3.5 h-3.5 shrink-0" />
        <span className="truncate">{t('dash.tab_defaults')}</span>
      </button>

      <div className="my-1.5 h-px bg-[var(--border-subtle)]" />

      <div className="max-h-56 overflow-y-auto space-y-0.5">
        {draftPanels.map((p, idx) => {
          const active = tab === 'panel' && activePanelIdx === idx;
          return (
            <button
              key={p.panelId}
              type="button"
              onClick={() => {
                setActivePanelIdx(idx);
                setTab('panel');
                setTicketsMenuOpen(false);
              }}
              className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs font-medium transition ${
                active
                  ? 'leon-nav-active'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{p.name}</span>
              </span>
              {active && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-light)]" />}
            </button>
          );
        })}
      </div>

      <div className="my-1.5 h-px bg-[var(--border-subtle)]" />

      <button
        type="button"
        onClick={() => {
          handleCreatePanel();
          setTicketsMenuOpen(false);
        }}
        className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium text-[var(--accent-light)] hover:bg-[var(--bg-elevated)] transition"
      >
        <Plus className="w-3.5 h-3.5 shrink-0" />
        <span className="truncate">{t('dash.new_panel')}</span>
      </button>
    </div>
  );

  const renderBottomTooltip = (text: string, hideOnDesktop = false) => (
    <span
      className={`pointer-events-none absolute bottom-full left-1/2 z-50 mb-2.5 -translate-x-1/2 whitespace-nowrap rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] shadow-2xl opacity-0 transition-opacity duration-150 group-hover:opacity-100 ${
        hideOnDesktop ? 'md:hidden' : ''
      }`}
    >
      {text}
    </span>
  );

  const renderCompactTooltip = (text: string) => {
    if (!isCompactSide) return null;
    return (
      <span
        className={`pointer-events-none absolute top-1/2 z-50 -translate-y-1/2 whitespace-nowrap rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] shadow-2xl opacity-0 transition-opacity duration-150 group-hover:opacity-100 ${
          dock === 'right' ? 'right-full mr-2.5' : 'left-full ml-2.5'
        }`}
      >
        {text}
      </span>
    );
  };

  const sidebarNode = isHorizontal ? (
    dock === 'top' ? (
      <nav className="sticky top-14 z-30 w-full border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)]/95 backdrop-blur-xl">
        <div className="mx-auto flex h-[52px] max-w-[1440px] flex-nowrap items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigateWithGuard('/dash/servers')}
              title={t('dash.all_servers')}
              aria-label={t('dash.all_servers')}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <ServerSelect
              guilds={bootstrap.guilds.filter((g) => g.botPresent)}
              value={serverId}
              openDirection="down"
              compact
              onChange={(nextId) => navigateWithGuard(`/dash/servers/${nextId}`)}
              className="w-44 shrink-0"
            />
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 p-1">
            <button
              type="button"
              onClick={() => {
                setTab('overview');
                setTicketsMenuOpen(false);
              }}
              title={t('dash.tab_overview')}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 lg:px-3 text-xs font-medium whitespace-nowrap transition ${
                tab === 'overview'
                  ? 'leon-nav-active'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden md:inline">{t('dash.tab_overview')}</span>
            </button>

            <div ref={ticketsMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setTicketsMenuOpen((v) => !v)}
                title={t('dash.cat_tickets')}
                className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 lg:px-3 text-xs font-medium whitespace-nowrap transition ${
                  isTicketsTabActive || ticketsMenuOpen
                    ? 'leon-nav-active'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Ticket className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden md:inline">{t('dash.cat_tickets')}</span>
                <span className="hidden sm:inline rounded-md bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-muted)]">
                  {draftPanels.length}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                    ticketsMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {ticketsMenuOpen && ticketsPopoverNode}
            </div>

            <button
              type="button"
              onClick={() => {
                setTab('settings');
                setTicketsMenuOpen(false);
              }}
              title={t('dash.tab_settings')}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 lg:px-3 text-xs font-medium whitespace-nowrap transition ${
                tab === 'settings'
                  ? 'leon-nav-active'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Settings className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden md:inline">{t('dash.tab_settings')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setTab('plans');
                setTicketsMenuOpen(false);
              }}
              title={t('dash.tab_plans')}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 lg:px-3 text-xs font-medium whitespace-nowrap transition ${
                tab === 'plans'
                  ? 'leon-nav-active'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Crown className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden md:inline">{t('dash.tab_plans')}</span>
              <span className="hidden xl:inline rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[9px] font-semibold uppercase text-[var(--accent-light)]">
                {serverPlanSlug}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setGuideOpen((v) => !v);
                setTicketsMenuOpen(false);
              }}
              title={t('tutorial.title')}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 lg:px-3 text-xs font-medium whitespace-nowrap transition ${
                guideOpen
                  ? 'leon-nav-active'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden lg:inline">{t('tutorial.title')}</span>
            </button>
          </div>

          <div className="hidden md:flex items-center gap-2 shrink-0">
            <a
              href={bootstrap.supportServerUrl}
              target="_blank"
              rel="noreferrer"
              title={t('nav.support')}
              className="inline-flex h-9 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition whitespace-nowrap"
            >
              <div className="relative shrink-0">
                <img
                  src="/brand/leon-avatar.jpg"
                  alt="Leon"
                  className="h-5 w-5 rounded-md object-cover ring-1 ring-[var(--border-strong)]"
                />
                <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full border border-[var(--bg-elevated)] bg-[#00bb7f]" />
              </div>
              <span className="hidden xl:inline">{t('nav.support')}</span>
            </a>
          </div>
        </div>
      </nav>
    ) : (
      <nav className="fixed bottom-4 left-1/2 z-40 -translate-x-1/2 max-w-[96vw]">
        <div className="flex flex-nowrap items-center gap-1 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-sidebar)]/92 px-2 py-1.5 backdrop-blur-2xl shadow-[0_22px_55px_rgba(0,0,0,0.75)] ring-1 ring-white/[0.06]">
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => navigateWithGuard('/dash/servers')}
              title={t('dash.all_servers')}
              aria-label={t('dash.all_servers')}
              className="group relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition"
            >
              <ArrowLeft className="w-4 h-4" />
              {renderBottomTooltip(t('dash.all_servers'))}
            </button>
            <ServerSelect
              guilds={bootstrap.guilds.filter((g) => g.botPresent)}
              value={serverId}
              openDirection="up"
              compact
              onChange={(nextId) => navigateWithGuard(`/dash/servers/${nextId}`)}
              className="w-40 shrink-0"
            />
          </div>

          <span className="mx-1 h-6 w-px shrink-0 bg-[var(--border-subtle)]" />

          <div className="flex flex-nowrap items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setTab('overview');
                setTicketsMenuOpen(false);
              }}
              title={t('dash.tab_overview')}
              className={`group relative inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 lg:px-3 text-xs font-medium whitespace-nowrap transition ${
                tab === 'overview'
                  ? 'leon-nav-active'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
              }`}
            >
              <LayoutDashboard className="w-4 h-4 shrink-0" />
              <span className="hidden md:inline">{t('dash.tab_overview')}</span>
              {renderBottomTooltip(t('dash.tab_overview'), true)}
            </button>

            <div ref={ticketsMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setTicketsMenuOpen((v) => !v)}
                title={t('dash.cat_tickets')}
                className={`group relative inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 lg:px-3 text-xs font-medium whitespace-nowrap transition ${
                  isTicketsTabActive || ticketsMenuOpen
                    ? 'leon-nav-active'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Ticket className="w-4 h-4 shrink-0" />
                <span className="hidden md:inline">{t('dash.cat_tickets')}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                    ticketsMenuOpen ? 'rotate-0' : 'rotate-180'
                  }`}
                />
                {renderBottomTooltip(t('dash.cat_tickets'), true)}
              </button>
              {ticketsMenuOpen && ticketsPopoverNode}
            </div>

            <button
              type="button"
              onClick={() => {
                setTab('settings');
                setTicketsMenuOpen(false);
              }}
              title={t('dash.tab_settings')}
              className={`group relative inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 lg:px-3 text-xs font-medium whitespace-nowrap transition ${
                tab === 'settings'
                  ? 'leon-nav-active'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Settings className="w-4 h-4 shrink-0" />
              <span className="hidden md:inline">{t('dash.tab_settings')}</span>
              {renderBottomTooltip(t('dash.tab_settings'), true)}
            </button>

            <button
              type="button"
              onClick={() => {
                setTab('plans');
                setTicketsMenuOpen(false);
              }}
              title={t('dash.tab_plans')}
              className={`group relative inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 lg:px-3 text-xs font-medium whitespace-nowrap transition ${
                tab === 'plans'
                  ? 'leon-nav-active'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Crown className="w-4 h-4 shrink-0" />
              <span className="hidden md:inline">{t('dash.tab_plans')}</span>
              {renderBottomTooltip(t('dash.tab_plans'), true)}
            </button>

            <button
              type="button"
              onClick={() => {
                setGuideOpen((v) => !v);
                setTicketsMenuOpen(false);
              }}
              title={t('tutorial.title')}
              className={`group relative inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 lg:px-3 text-xs font-medium whitespace-nowrap transition ${
                guideOpen
                  ? 'leon-nav-active'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
              }`}
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              <span className="hidden md:inline">{t('tutorial.title')}</span>
              {renderBottomTooltip(t('tutorial.title'), true)}
            </button>
          </div>

          <span className="mx-1 h-6 w-px shrink-0 bg-[var(--border-subtle)]" />

          <a
            href={bootstrap.supportServerUrl}
            target="_blank"
            rel="noreferrer"
            title={t('nav.support')}
            aria-label={t('nav.support')}
            className="group relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)] transition"
          >
            <div className="relative">
              <img
                src="/brand/leon-avatar.jpg"
                alt="Leon"
                className="h-6 w-6 rounded-lg object-cover ring-1 ring-[var(--border-strong)]"
              />
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[var(--bg-elevated)] bg-[#00bb7f]" />
            </div>
            {renderBottomTooltip(t('nav.support'))}
          </a>
        </div>
      </nav>
    )
  ) : (
    <aside
      className={`relative z-30 overflow-visible border-[var(--border-subtle)] bg-[var(--bg-sidebar)] flex flex-col justify-between gap-4 shrink-0 ${sidebarBorder} ${
        isCompactSide ? 'w-full lg:w-[70px] p-2.5 items-center' : 'w-full lg:w-64 p-4'
      }`}
    >
      <div className={`flex flex-col gap-4 ${isCompactSide ? 'items-center w-full' : ''}`}>
        <button
          type="button"
          title={t('dash.all_servers')}
          onClick={() => navigateWithGuard('/dash/servers')}
          className={`group relative inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] px-1 ${
            isCompactSide ? 'justify-center py-1' : ''
          }`}
        >
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
          {!isCompactSide && <span>{t('dash.all_servers')}</span>}
          {renderCompactTooltip(t('dash.all_servers'))}
        </button>

        {isCompactSide ? (
          <button
            type="button"
            onClick={() => navigateWithGuard('/dash/servers')}
            title={activeGuild.name}
            className="group relative shrink-0"
          >
            {activeGuild.iconUrl ? (
              <img
                src={activeGuild.iconUrl}
                alt={activeGuild.name}
                className="h-9 w-9 rounded-xl object-cover ring-1 ring-[var(--border-strong)]"
              />
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-xs font-bold text-[var(--accent-light)]">
                {activeGuild.name.slice(0, 2).toUpperCase()}
              </div>
            )}
            {renderCompactTooltip(activeGuild.name)}
          </button>
        ) : (
          <ServerSelect
            guilds={bootstrap.guilds.filter((g) => g.botPresent)}
            value={serverId}
            onChange={(nextId) => navigateWithGuard(`/dash/servers/${nextId}`)}
          />
        )}

        <div className={`flex flex-col gap-3 ${isCompactSide ? 'w-full items-center' : ''}`}>
          <div className={`space-y-1 ${isCompactSide ? 'w-full flex flex-col items-center' : ''}`}>
            {!isCompactSide && (
              <button
                type="button"
                onClick={() => setServerCatOpen(!serverCatOpen)}
                className="flex w-full items-center justify-between px-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]"
              >
                <span>{t('dash.cat_server')}</span>
                <ChevronDown className={`w-3.5 h-3.5 transition ${serverCatOpen ? '' : '-rotate-90'}`} />
              </button>
            )}
            {(serverCatOpen || isCompactSide) && (
              <div className={`flex flex-col gap-1 ${isCompactSide ? 'w-full items-center' : ''}`}>
                <button
                  type="button"
                  title={t('dash.tab_overview')}
                  onClick={() => setTab('overview')}
                  className={`group relative flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                    isCompactSide ? 'justify-center w-10 h-9 p-0' : ''
                  } ${
                    tab === 'overview'
                      ? 'leon-nav-active'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  <LayoutDashboard className="w-4 h-4 shrink-0" />
                  {!isCompactSide && <span>{t('dash.tab_overview')}</span>}
                  {renderCompactTooltip(t('dash.tab_overview'))}
                </button>
                <button
                  type="button"
                  title={t('dash.tab_settings')}
                  onClick={() => setTab('settings')}
                  className={`group relative flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                    isCompactSide ? 'justify-center w-10 h-9 p-0' : ''
                  } ${
                    tab === 'settings'
                      ? 'leon-nav-active'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  <Settings className="w-4 h-4 shrink-0" />
                  {!isCompactSide && <span>{t('dash.tab_settings')}</span>}
                  {renderCompactTooltip(t('dash.tab_settings'))}
                </button>
              </div>
            )}
          </div>

          <div className={`space-y-1 ${isCompactSide ? 'w-full flex flex-col items-center' : ''}`}>
            {!isCompactSide && (
              <button
                type="button"
                onClick={() => setTicketCatOpen(!ticketCatOpen)}
                className="flex w-full items-center justify-between px-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]"
              >
                <span>{t('dash.cat_tickets')}</span>
                <ChevronDown className={`w-3.5 h-3.5 transition ${ticketCatOpen ? '' : '-rotate-90'}`} />
              </button>
            )}
            {(ticketCatOpen || isCompactSide) && (
              <div className={`flex flex-col gap-1 ${isCompactSide ? 'w-full items-center' : ''}`}>
                <button
                  type="button"
                  title={t('dash.new_panel')}
                  onClick={handleCreatePanel}
                  className={`group relative flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--accent-light)] hover:bg-[var(--bg-elevated)] ${
                    isCompactSide ? 'justify-center w-10 h-9 p-0' : ''
                  }`}
                >
                  <Plus className="w-4 h-4 shrink-0" />
                  {!isCompactSide && <span>{t('dash.new_panel')}</span>}
                  {renderCompactTooltip(t('dash.new_panel'))}
                </button>

                <button
                  type="button"
                  title={t('dash.tab_defaults')}
                  onClick={() => setTab('defaults')}
                  className={`group relative flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                    isCompactSide ? 'justify-center w-10 h-9 p-0' : ''
                  } ${
                    tab === 'defaults'
                      ? 'leon-nav-active'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  <MessageSquareText className="w-4 h-4 shrink-0" />
                  {!isCompactSide && <span className="truncate">{t('dash.tab_defaults')}</span>}
                  {renderCompactTooltip(t('dash.tab_defaults'))}
                </button>

                <div
                  className={
                    isCompactSide
                      ? 'flex flex-col items-center gap-1 w-full'
                      : 'ml-3 border-l border-[var(--border-subtle)] pl-2.5 space-y-0.5'
                  }
                >
                  {draftPanels.map((p, idx) => (
                    <button
                      key={p.panelId}
                      type="button"
                      title={p.name}
                      onClick={() => {
                        setActivePanelIdx(idx);
                        setTab('panel');
                      }}
                      className={`group relative flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium transition ${
                        isCompactSide ? 'justify-center w-10 h-9 p-0' : 'w-full'
                      } ${
                        tab === 'panel' && activePanelIdx === idx
                          ? 'leon-nav-active'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
                      }`}
                    >
                      {isCompactSide ? (
                        <Layers className="w-4 h-4 shrink-0" />
                      ) : (
                        <>
                          <ChevronRight className="w-3.5 h-3.5 shrink-0 text-[var(--text-muted)]" />
                          <span className="truncate">{p.name}</span>
                        </>
                      )}
                      {renderCompactTooltip(p.name)}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className={`space-y-1 ${isCompactSide ? 'w-full flex flex-col items-center' : ''}`}>
            {!isCompactSide && (
              <button
                type="button"
                onClick={() => setBillingCatOpen(!billingCatOpen)}
                className="flex w-full items-center justify-between px-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]"
              >
                <span>{t('dash.cat_billing')}</span>
                <ChevronDown className={`w-3.5 h-3.5 transition ${billingCatOpen ? '' : '-rotate-90'}`} />
              </button>
            )}
            {(billingCatOpen || isCompactSide) && (
              <div className={`flex flex-col gap-1 ${isCompactSide ? 'w-full items-center' : ''}`}>
                <button
                  type="button"
                  title={t('dash.tab_plans')}
                  onClick={() => setTab('plans')}
                  className={`group relative flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                    isCompactSide ? 'justify-center w-10 h-9 p-0' : ''
                  } ${
                    tab === 'plans'
                      ? 'leon-nav-active'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Crown className="w-4 h-4 shrink-0" />
                    {!isCompactSide && <span>{t('dash.tab_plans')}</span>}
                  </span>
                  {!isCompactSide && (
                    <span className="uppercase text-[10px] font-semibold text-[var(--accent-light)]">
                      {serverPlanSlug}
                    </span>
                  )}
                  {renderCompactTooltip(t('dash.tab_plans'))}
                </button>
                <button
                  type="button"
                  onClick={() => navigateWithGuard('/dash/profile?tab=redeem')}
                  title={t('profile.tab_redeem')}
                  className={`group relative flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] transition ${
                    isCompactSide ? 'justify-center w-10 h-9 p-0' : ''
                  }`}
                >
                  <Gift className="w-4 h-4 shrink-0 text-[var(--accent-light)]" />
                  {!isCompactSide && <span>{t('profile.tab_redeem')}</span>}
                  {renderCompactTooltip(t('profile.tab_redeem'))}
                </button>
              </div>
            )}
          </div>

          <div className={`space-y-1 ${isCompactSide ? 'w-full flex flex-col items-center' : ''}`}>
            {!isCompactSide && (
              <button
                type="button"
                onClick={() => setGuideCatOpen(!guideCatOpen)}
                className="flex w-full items-center justify-between px-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]"
              >
                <span>{t('dash.cat_guides')}</span>
                <ChevronDown className={`w-3.5 h-3.5 transition ${guideCatOpen ? '' : '-rotate-90'}`} />
              </button>
            )}
            {(guideCatOpen || isCompactSide) && (
              <div className={`flex flex-col gap-1 ${isCompactSide ? 'w-full items-center' : ''}`}>
                <button
                  type="button"
                  title={t('tutorial.title')}
                  onClick={() => setGuideOpen((v) => !v)}
                  className={`group relative flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                    isCompactSide ? 'justify-center w-10 h-9 p-0' : ''
                  } ${
                    guideOpen
                      ? 'leon-nav-active'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  <BookOpen className="w-4 h-4 shrink-0" />
                  {!isCompactSide && <span>{t('tutorial.title')}</span>}
                  {renderCompactTooltip(t('tutorial.title'))}
                </button>

                <button
                  type="button"
                  disabled
                  title={`${t('tutorial.soon_nav')} (${t('tutorial.soon_badge')})`}
                  className={`group relative flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs text-[var(--text-muted)] opacity-60 cursor-not-allowed ${
                    isCompactSide ? 'justify-center w-10 h-9 p-0' : ''
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <PlayCircle className="w-4 h-4 shrink-0" />
                    {!isCompactSide && <span>{t('tutorial.soon_nav')}</span>}
                  </span>
                  {!isCompactSide && (
                    <span className="rounded border border-[var(--border-subtle)] px-1.5 py-0.5 text-[9px] font-semibold uppercase">
                      {t('tutorial.soon_badge')}
                    </span>
                  )}
                  {renderCompactTooltip(`${t('tutorial.soon_nav')} (${t('tutorial.soon_badge')})`)}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className={`border-t border-[var(--border-subtle)] pt-3 ${isCompactSide ? 'w-full flex justify-center' : ''}`}>
        <a
          href={bootstrap.supportServerUrl}
          target="_blank"
          rel="noreferrer"
          title={t('nav.support')}
          className={`group relative flex items-center justify-between gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5 hover:border-[var(--border-strong)] transition ${
            isCompactSide ? 'justify-center p-1.5 w-10 h-10' : ''
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative shrink-0">
              <img
                src="/brand/leon-avatar.jpg"
                alt="Leon"
                className="h-7 w-7 rounded-lg object-cover ring-1 ring-[var(--border-strong)]"
              />
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[var(--bg-elevated)] bg-[#00bb7f]" />
            </div>
            {!isCompactSide && (
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-[var(--text-primary)]">
                  {t('nav.support')}
                </div>
                <div className="truncate text-[10px] text-[var(--text-muted)]">
                  {t('dash.support_card_desc')}
                </div>
              </div>
            )}
          </div>
          {!isCompactSide && (
            <span className="shrink-0 rounded-md bg-[#009767] px-2 py-1 text-[10px] font-semibold text-white group-hover:bg-[#00bb7f] transition">
              {t('dash.support_join')}
            </span>
          )}
          {renderCompactTooltip(t('nav.support'))}
        </a>
      </div>
    </aside>
  );

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-glass)] backdrop-blur-xl px-4 sm:px-6">
        <div className="flex h-14 w-full items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => navigateWithGuard('/')}
              className="flex items-center gap-2.5 shrink-0"
            >
              <img
                src="/brand/leon-avatar.jpg"
                alt="Leon"
                className="h-8 w-8 rounded-xl object-cover ring-1 ring-[var(--border-strong)]"
              />
              <span className="text-sm font-semibold tracking-tight">Leon</span>
            </button>
            <span className="text-xs text-[var(--text-muted)]">/</span>
            <span className="text-xs font-medium truncate max-w-[160px] text-[var(--text-secondary)]">
              {activeGuild.name}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigateWithGuard('/commands')}
              className="hidden sm:inline-flex rounded-lg px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              {t('nav.commands')}
            </button>
            {serverPlanSlug === 'free' && (
              <button
                type="button"
                onClick={() => setTab('plans')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium hover:border-[var(--accent)]"
              >
                <Crown className="w-3.5 h-3.5 text-[var(--accent-light)]" />
                <span>{t('dash.buy_plan')}</span>
              </button>
            )}
            <NotificationsMenu />
            <ProfileMenu />
          </div>
        </div>
      </header>

      <div
        className={`flex flex-1 w-full min-h-[calc(100vh-3.5rem)] ${
          dock === 'right'
            ? 'flex-col lg:flex-row-reverse'
            : isHorizontal
              ? 'flex-col'
              : 'flex-col lg:flex-row'
        }`}
      >
        {sidebarNode}

        <main className="min-w-0 flex-1 px-4 py-7 pb-28 sm:px-8 lg:px-10 space-y-5">
          {notice && (
            <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2.5 text-xs">
              {notice}
            </div>
          )}

          {limitNotice && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
              <span>{limitNotice}</span>
              <button
                type="button"
                onClick={() => {
                  setLimitNotice(null);
                  setTab('plans');
                }}
                className="font-semibold underline"
              >
                {t('dash.buy_plan')}
              </button>
            </div>
          )}

          {tab === 'overview' && (
            <div className="max-w-5xl space-y-6">
              <div className={`leon-card rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5 border-t-2 ${planTint}`}>
                <div className="flex items-center gap-4">
                  <div className="relative shrink-0">
                    {activeGuild.iconUrl ? (
                      <img
                        src={activeGuild.iconUrl}
                        alt={activeGuild.name}
                        className="h-[72px] w-[72px] rounded-2xl object-cover ring-1 ring-[var(--border-strong)]"
                      />
                    ) : (
                      <div className="flex h-[72px] w-[72px] items-center justify-center rounded-2xl bg-[var(--bg-elevated)] text-xl font-bold">
                        {activeGuild.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <span className="absolute -bottom-1 -right-1 h-4 w-4 rounded-full border-2 border-[var(--bg-surface)] bg-[#00bb7f]" />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <h1 className="text-xl font-semibold">{activeGuild.name}</h1>
                      <span className="rounded bg-[var(--accent-soft)] border border-[var(--accent)]/40 px-2 py-0.5 text-[10px] font-semibold uppercase text-[var(--accent-light)]">
                        {serverPlanSlug}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                      <span>{t('dash.server_prefix')}</span>
                      <span className="rounded bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[var(--text-primary)]">
                        {settings?.prefix || '!'}
                      </span>
                      <span className="rounded bg-[var(--bg-elevated)] px-2 py-0.5 font-mono uppercase text-[10px]">
                        {settings?.commandMode || 'both'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 pt-0.5">
                      <span className="font-mono text-xs text-[var(--text-muted)]">{activeGuild.guildId}</span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(activeGuild.guildId).catch(() => null);
                          setCopiedId(true);
                          setTimeout(() => setCopiedId(false), 1500);
                        }}
                        className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px]"
                      >
                        {copiedId ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedId ? 'OK' : 'ID'}</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setTab('panel');
                      setPanelSubTab('canvas');
                    }}
                    className="leon-btn-primary rounded-xl px-4 py-2 text-xs font-semibold"
                  >
                    {t('dash.tab_panels')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('settings')}
                    className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-medium hover:border-[var(--accent)]"
                  >
                    {t('dash.tab_settings')}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="leon-card rounded-2xl p-4 flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-medium text-[var(--text-secondary)]">
                      {t('dash.overview_panels')}
                    </div>
                    <div className="mt-1 text-xl font-semibold">
                      {draftPanels.length} <span className="text-xs font-normal text-[var(--text-muted)]">/ {limits.maxPanels}</span>
                    </div>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-light)]">
                    <Layers className="w-5 h-5" />
                  </div>
                </div>

                <div className="leon-card rounded-2xl p-4 flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-medium text-[var(--text-secondary)]">
                      {t('dash.overview_open_tickets')}
                    </div>
                    <div className="mt-1 text-xl font-semibold">
                      {tickets.filter((tk) => tk.status === 'open').length}
                      <span className="ml-2 text-xs font-normal text-[var(--text-muted)]">
                        ({tickets.length})
                      </span>
                    </div>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-[#00bb7f]">
                    <Ticket className="w-5 h-5" />
                  </div>
                </div>

                <div className="leon-card rounded-2xl p-4 flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-medium text-[var(--text-secondary)]">
                      {t('dash.overview_transcripts')}
                    </div>
                    <div className="mt-1 text-sm font-semibold">
                      {!limits.allowTranscripts
                        ? t('plan.transcript_html_only')
                        : limits.transcriptRetentionHours === 0
                          ? t('plan.transcript_permanent')
                          : limits.transcriptRetentionHours >= 720
                            ? t('plan.transcript_30d')
                            : limits.transcriptRetentionHours >= 168
                              ? t('plan.transcript_7d')
                              : t('plan.transcript_24h')}
                    </div>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--bg-elevated)] text-[var(--accent-light)] border border-[var(--border-subtle)]">
                    <Clock className="w-5 h-5" />
                  </div>
                </div>
              </div>

              <div className="leon-card rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <Activity className="w-4 h-4 text-[var(--accent)]" />
                    <span>{t('dash.recent_events')}</span>
                  </div>
                  <button
                    type="button"
                    onClick={refreshEvents}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>

                {events.length === 0 ? (
                  <div className="py-6 text-center text-xs text-[var(--text-secondary)]">
                    {t('dash.no_events')}
                  </div>
                ) : (
                  <div className="divide-y divide-[var(--border-subtle)]">
                    {events.slice(0, 10).map((ev) => (
                      <div key={ev.eventId} className="flex items-center justify-between gap-4 py-3 text-xs">
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--accent-light)]">
                              {ev.type.replaceAll('_', ' ')}
                            </span>
                            <span className="font-medium truncate">{ev.summary}</span>
                          </div>
                          <div className="text-[11px] text-[var(--text-muted)]">
                            {ev.actorName} ({ev.actorId})
                          </div>
                        </div>
                        <span className="shrink-0 font-mono text-[11px] text-[var(--text-muted)]">
                          {new Date(ev.createdAt).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'defaults' && settings && (
            <div className="space-y-8">
              <TicketControlsEditor
                value={settings.ticketControls}
                serverEmojis={resources.emojis}
                cooldownSeconds={cooldownSeconds}
                saving={saving}
                canUseAutoFill={limits.allowCustomMessages}
                onOpenPlans={() => setTab('plans')}
                onChange={(ticketControls) => updateSettingsDraft({ ...settings, ticketControls })}
                onSave={async () => {
                  await handleSaveAll();
                }}
              />

              <TicketMessagesEditor
                serverName={activeGuild.name}
                serverEmojis={resources.emojis}
                value={settings.ticketMessages}
                limits={limits}
                cooldownSeconds={cooldownSeconds}
                onChange={(ticketMessages) => updateSettingsDraft({ ...settings, ticketMessages })}
                onSave={async () => {
                  await handleSaveAll();
                }}
                onOpenPlans={() => setTab('plans')}
                saving={saving}
              />
            </div>
          )}

          {tab === 'panel' && activePanel && settings && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border-subtle)] pb-3">
                {(
                  [
                    { id: 'canvas', label: t('dash.panel_canvas_sub') },
                    { id: 'options', label: t('dash.panel_options_sub') },
                    { id: 'actions', label: t('dash.panel_actions_sub') },
                    { id: 'routing', label: t('dash.tab_tickets') },
                  ] as Array<{ id: PanelSubTab; label: string }>
                ).map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setPanelSubTab(sub.id)}
                    className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                      panelSubTab === sub.id
                        ? 'leon-btn-primary'
                        : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>

              {panelSubTab === 'canvas' && (
                <TicketCanvasEditor
                  panel={activePanel}
                  limits={limits}
                  resources={resources}
                  dirty={hasUnsavedChanges}
                  cooldownSeconds={cooldownSeconds}
                  onChange={updateActivePanel}
                  onSave={handleSaveAll}
                  onDiscard={handleResetAll}
                  onDeploy={handleDeployPanel}
                  onDelete={handleDeletePanel}
                  onOpenPlans={() => setTab('plans')}
                  onConfigureCategory={(catKey) => {
                    setSelectedOptionKey(catKey);
                    setPanelSubTab('options');
                  }}
                  saving={saving}
                  deploying={deploying}
                />
              )}

              {panelSubTab === 'options' && (
                <CategoryModalEditor
                  key={`${activePanel.panelId}_${selectedOptionKey || ''}`}
                  panel={activePanel}
                  resources={resources}
                  limits={limits}
                  serverName={activeGuild.name}
                  initialCategoryKey={selectedOptionKey}
                  cooldownSeconds={cooldownSeconds}
                  saving={saving}
                  onOpenPlans={() => setTab('plans')}
                  onSave={async () => {
                    await handleSaveAll();
                  }}
                  onChange={updateActivePanel}
                />
              )}

              {panelSubTab === 'actions' && (
                <div className="space-y-8">
                  <TicketControlsEditor
                    value={activePanel.ticketControls || settings.ticketControls}
                    serverEmojis={resources.emojis}
                    cooldownSeconds={cooldownSeconds}
                    saving={saving}
                    canUseAutoFill={limits.allowCustomMessages}
                    onOpenPlans={() => setTab('plans')}
                    isPanelScope
                    useOverride={Boolean(activePanel.useCustomControls)}
                    onToggleOverride={(useCustomControls) =>
                      updateActivePanel({ ...activePanel, useCustomControls })
                    }
                    onChange={(ticketControls) =>
                      updateActivePanel({ ...activePanel, ticketControls })
                    }
                    onSave={async () => {
                      await handleSaveAll();
                    }}
                  />

                  <TicketMessagesEditor
                    serverName={activeGuild.name}
                    serverEmojis={resources.emojis}
                    value={activePanel.ticketMessages || settings.ticketMessages}
                    limits={limits}
                    cooldownSeconds={cooldownSeconds}
                    isPanelScope
                    useOverride={Boolean(activePanel.useCustomMessages)}
                    onToggleOverride={(useCustomMessages) =>
                      updateActivePanel({ ...activePanel, useCustomMessages })
                    }
                    onChange={(ticketMessages) =>
                      updateActivePanel({ ...activePanel, ticketMessages })
                    }
                    onSave={async () => {
                      await handleSaveAll();
                    }}
                    onOpenPlans={() => setTab('plans')}
                    saving={saving}
                  />
                </div>
              )}

              {panelSubTab === 'routing' && (
                <TicketsConfig
                  panel={activePanel}
                  settings={settings}
                  resources={resources}
                  tickets={tickets}
                  onChangePanel={updateActivePanel}
                  onChangeSettings={updateSettingsDraft}
                  onSave={async () => {
                    await handleSaveAll();
                  }}
                  saving={saving}
                />
              )}
            </div>
          )}

          {tab === 'settings' && settings && (
            <BotSettings
              settings={settings}
              limits={limits}
              cooldownSeconds={cooldownSeconds}
              onChange={updateSettingsDraft}
              onSave={async () => {
                await handleSaveAll();
              }}
              onOpenPlans={() => setTab('plans')}
              saving={saving}
            />
          )}

          {tab === 'plans' && (
            <div className="space-y-6 max-w-5xl">
              <div className="space-y-1">
                <h2 className="text-xl font-semibold">{t('dash.tab_plans')}</h2>
                <p className="text-xs text-[var(--text-secondary)]">{activeGuild.name}</p>
              </div>
              <PlanCardsGrid
                plans={bootstrap.plans}
                currentSlug={serverPlanSlug}
                guildName={activeGuild.name}
              />
            </div>
          )}
        </main>
      </div>

      {hasUnsavedChanges && (
        <div
          className={`fixed left-1/2 -translate-x-1/2 z-40 w-[calc(100vw-2rem)] max-w-2xl ${
            dock === 'bottom' ? 'bottom-20' : 'bottom-4'
          }`}
        >
          <div className="leon-card flex flex-wrap items-center justify-between gap-3 rounded-2xl border-[var(--accent)]/45 bg-[var(--bg-surface)]/95 backdrop-blur-xl px-4 py-2.5 shadow-2xl">
            <div className="flex items-center gap-2 text-xs font-medium">
              <span className="h-2 w-2 rounded-full bg-[var(--accent)] animate-pulse" />
              <span>{t('dash.unsaved_notice')}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={historyStack.length === 0}
                onClick={handleUndoOne}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium hover:border-[var(--border-strong)] disabled:opacity-40"
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span>{t('dash.undo_step')}</span>
              </button>

              <button
                type="button"
                onClick={handleResetAll}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium hover:border-red-500/40 hover:text-red-300"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t('dash.reset_all')}</span>
              </button>

              <button
                type="button"
                disabled={saving || cooldownSeconds > 0}
                onClick={() => {
                  handleSaveAll().catch(() => null);
                }}
                className="leon-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-semibold disabled:opacity-45"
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
            </div>
          </div>
        </div>
      )}

      <FloatingGuideWidget
        open={guideOpen}
        onToggle={setGuideOpen}
        hasUnsavedDock={hasUnsavedChanges}
        onNavigatePanels={() => {
          setTab('panel');
          setPanelSubTab('canvas');
        }}
        onNavigatePlans={() => setTab('plans')}
      />

      {pendingNavHref && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4">
          <div className="leon-card w-full max-w-md rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-semibold">{t('dash.unsaved_modal_title')}</h3>
            </div>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              {t('dash.unsaved_modal_body')}
            </p>
            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingNavHref(null)}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-medium"
              >
                {t('dash.stay_here')}
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = pendingNavHref;
                  handleResetAll();
                  setPendingNavHref(null);
                  router.push(target);
                }}
                className="rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2 text-xs font-medium text-red-300 hover:bg-red-500/20"
              >
                {t('dash.discard_and_leave')}
              </button>
              <button
                type="button"
                disabled={saving || cooldownSeconds > 0}
                onClick={async () => {
                  const target = pendingNavHref;
                  const ok = await handleSaveAll();
                  if (ok) {
                    setPendingNavHref(null);
                    router.push(target);
                  }
                }}
                className="leon-btn-primary rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-45"
              >
                {cooldownSeconds > 0
                  ? t('dash.cooldown_wait', { s: cooldownSeconds })
                  : saving
                    ? '...'
                    : t('dash.save_and_leave')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}