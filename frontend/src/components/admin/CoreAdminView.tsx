'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Check,
  Copy,
  Crown,
  ExternalLink,
  Gift,
  Layers,
  Lock,
  Plus,
  RefreshCw,
  Save,
  Search,
  Server,
  Shield,
  ShieldAlert,
  Ticket,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { useApp } from '@/components/providers/AppProvider';
import { SelectDropdown, SelectDropdownOption } from '@/components/ui/SelectDropdown';
import { ToggleSwitch } from '@/components/ui/ToggleSwitch';
import {
  AdminDocument,
  GiftCodeDocument,
  GuildDocument,
  PlanDocument,
  TicketDocument,
  TicketPanelDocument,
  UserDocument,
} from '@/lib/types/domain';

type AdminTab = 'guilds' | 'users' | 'tickets' | 'plans' | 'codes' | 'admins';
const ROOT_DISCORD_ID = '1532952434719064184';

const PLAN_OPTIONS: SelectDropdownOption[] = [
  { value: 'free', label: 'Free', dotColor: '#71717a' },
  { value: 'plus', label: 'Plus', dotColor: '#3b82f6' },
  { value: 'ultra', label: 'Ultra', dotColor: '#f59e0b' },
];

const OVERRIDE_BOOL_OPTIONS: SelectDropdownOption[] = [
  { value: 'default', label: 'Plan default' },
  { value: 'true', label: 'Enabled' },
  { value: 'false', label: 'Disabled' },
];

const GIFT_PLAN_OPTIONS: SelectDropdownOption[] = [
  { value: 'plus', label: 'Plus', dotColor: '#3b82f6' },
  { value: 'ultra', label: 'Ultra', dotColor: '#f59e0b' },
];

function planPillClass(slug?: string): string {
  if (slug === 'ultra') {
    return 'border-amber-400/35 bg-amber-500/15 text-amber-300';
  }
  if (slug === 'plus') {
    return 'border-blue-400/35 bg-blue-500/15 text-blue-300';
  }
  return 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]';
}

function ticketStatusClass(status: string): string {
  if (status === 'open') return 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300';
  if (status === 'locked') return 'border-amber-400/35 bg-amber-500/15 text-amber-300';
  return 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]';
}

export function CoreAdminView() {
  const { store, t, formatPrice } = useApp();
  const [status, setStatus] = useState<'checking' | 'unauthenticated' | 'denied' | 'ready'>('checking');
  const [isRoot, setIsRoot] = useState(false);
  const [tab, setTab] = useState<AdminTab>('guilds');

  const [admins, setAdmins] = useState<AdminDocument[]>([]);
  const [users, setUsers] = useState<UserDocument[]>([]);
  const [plans, setPlans] = useState<PlanDocument[]>([]);
  const [guilds, setGuilds] = useState<GuildDocument[]>([]);
  const [panels, setPanels] = useState<TicketPanelDocument[]>([]);
  const [tickets, setTickets] = useState<TicketDocument[]>([]);
  const [giftCodes, setGiftCodes] = useState<GiftCodeDocument[]>([]);

  const [guildQuery, setGuildQuery] = useState('');
  const [guildPlanFilter, setGuildPlanFilter] = useState<'all' | 'free' | 'plus' | 'ultra'>('all');
  const [userQuery, setUserQuery] = useState('');
  const [ticketQuery, setTicketQuery] = useState('');
  const [ticketStatusFilter, setTicketStatusFilter] = useState<'all' | 'open' | 'locked' | 'closed'>('all');

  const [editingUser, setEditingUser] = useState<UserDocument | null>(null);
  const [editingGuild, setEditingGuild] = useState<GuildDocument | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [newCodePlan, setNewCodePlan] = useState<'plus' | 'ultra'>('plus');
  const [newCodeDays, setNewCodeDays] = useState(30);
  const [newCodeUses, setNewCodeUses] = useState(1);
  const [newCodeQty, setNewCodeQty] = useState(1);
  const [customCodeInput, setCustomCodeInput] = useState('');

  const [newAdminId, setNewAdminId] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [adminError, setAdminError] = useState<string | null>(null);

  const flashSaved = (label: string) => {
    setSavedNotice(label);
    setTimeout(() => setSavedNotice(null), 2000);
  };

  const copyText = (val: string) => {
    navigator.clipboard?.writeText(val).catch(() => null);
    setCopiedId(val);
    setTimeout(() => setCopiedId(null), 1200);
  };

  const loadOverview = useCallback(async () => {
    const data = await store.api.getCoreOverview();
    setIsRoot(data.isRoot);
    setAdmins(data.admins || []);
    setUsers(data.users);
    setPlans(data.plans);
    setGuilds(data.guilds);
    setPanels(data.panels);
    setTickets(data.tickets);
    setGiftCodes(data.giftCodes || []);
  }, [store.api]);

  useEffect(() => {
    store.api
      .getCoreSession()
      .then(async (res) => {
        if (!res.loggedIn) {
          setStatus('unauthenticated');
          return;
        }
        if (!res.authenticated) {
          setStatus('denied');
          return;
        }
        setIsRoot(Boolean(res.isRoot));
        await loadOverview().catch(() => null);
        setStatus('ready');
      })
      .catch(() => setStatus('denied'));
  }, [loadOverview, store.api]);

  const saveUser = async () => {
    if (!editingUser || editingUser.discordId === ROOT_DISCORD_ID) return;
    const updated = await store.api.coreUpdateUser(editingUser.discordId, editingUser);
    setUsers(users.map((u) => (u.discordId === updated.discordId ? updated : u)));
    setEditingUser(null);
    flashSaved('User updated');
  };

  const deleteUser = async (discordId: string) => {
    if (discordId === ROOT_DISCORD_ID) return;
    await store.api.coreDeleteUser(discordId);
    setUsers(users.filter((u) => u.discordId !== discordId));
    if (editingUser?.discordId === discordId) {
      setEditingUser(null);
    }
    flashSaved('User removed');
  };

  const saveGuild = async () => {
    if (!editingGuild) return;
    const updated = await store.api.coreUpdateGuild(editingGuild.guildId, editingGuild);
    setGuilds(
      guilds.map((g) =>
        g.guildId === updated.guildId
          ? { ...updated, iconUrl: editingGuild.iconUrl || updated.iconUrl }
          : g
      )
    );
    setEditingGuild(null);
    flashSaved('Server updated');
  };

  const savePlan = async (plan: PlanDocument) => {
    const updated = await store.api.coreUpdatePlan(plan.slug, plan);
    setPlans(plans.map((p) => (p.slug === updated.slug ? updated : p)));
    flashSaved(`${plan.name} plan saved`);
  };

  const generateCodes = async (e: React.FormEvent) => {
    e.preventDefault();
    const created = await store.api.coreCreateCodes({
      planSlug: newCodePlan,
      durationDays: newCodeDays,
      maxUses: newCodeUses,
      quantity: newCodeQty,
      customCode: customCodeInput.trim() || undefined,
    });
    setGiftCodes([...created, ...giftCodes]);
    setCustomCodeInput('');
    flashSaved('Code(s) generated');
  };

  const removeCode = async (code: string) => {
    await store.api.coreDeleteCode(code);
    setGiftCodes(giftCodes.filter((c) => c.code !== code));
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError(null);
    try {
      const added = await store.api.coreAddAdmin(
        newAdminId.trim(),
        newAdminName.trim() || undefined
      );
      setAdmins([...admins.filter((a) => a.discordId !== added.discordId), added]);
      setNewAdminId('');
      setNewAdminName('');
      await loadOverview().catch(() => null);
      flashSaved('Admin granted');
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Failed to add admin');
    }
  };

  const handleRemoveAdmin = async (discordId: string) => {
    if (discordId === ROOT_DISCORD_ID) return;
    await store.api.coreRemoveAdmin(discordId);
    setAdmins(admins.filter((a) => a.discordId !== discordId));
    flashSaved('Admin revoked');
  };

  const limitNumberFields = [
    'maxPanels',
    'maxContainersPerMessage',
    'maxEmbedsPerMessage',
    'maxSelectOptions',
    'maxButtonsPerPanel',
    'maxOpenTicketsPerUser',
    'saveCooldownSeconds',
    'transcriptRetentionHours',
  ] as const;

  const limitBooleanFields = [
    'allowComponentsV2',
    'allowCategoryMode',
    'allowTranscripts',
    'allowCustomPrefix',
    'allowCustomMessages',
  ] as const;

  const filteredGuilds = guilds.filter((g) => {
    const matchPlan = guildPlanFilter === 'all' || (g.planSlug || 'free') === guildPlanFilter;
    const q = guildQuery.trim().toLowerCase();
    const matchQuery = !q || g.name.toLowerCase().includes(q) || g.guildId.includes(q);
    return matchPlan && matchQuery;
  });

  const filteredUsers = users.filter((u) => {
    const q = userQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      u.username.toLowerCase().includes(q) ||
      (u.globalName || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      u.discordId.includes(q)
    );
  });

  const filteredTickets = tickets.filter((tk) => {
    const matchStatus = ticketStatusFilter === 'all' || tk.status === ticketStatusFilter;
    const q = ticketQuery.trim().toLowerCase();
    const matchQuery =
      !q ||
      tk.ticketId.toLowerCase().includes(q) ||
      tk.openerId.includes(q) ||
      tk.guildId.includes(q) ||
      tk.categoryKey.toLowerCase().includes(q);
    return matchStatus && matchQuery;
  });

  const guildById = new Map(guilds.map((g) => [g.guildId, g]));
  const openTicketsCount = tickets.filter((tk) => tk.status === 'open').length;
  const lockedTicketsCount = tickets.filter((tk) => tk.status === 'locked').length;
  const activeCodesCount = giftCodes.filter((c) => c.active).length;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 space-y-6">
        {status === 'checking' && (
          <div className="leon-card rounded-2xl p-8 text-center text-xs text-[var(--text-secondary)]">
            ...
          </div>
        )}

        {status === 'unauthenticated' && (
          <div className="mx-auto max-w-md pt-10">
            <div className="leon-card rounded-2xl p-6 text-center space-y-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-light)]">
                <Lock className="w-6 h-6" />
              </div>
              <h1 className="text-lg font-semibold">{t('admin.title')}</h1>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {t('admin.login_required')}
              </p>
              <Link
                href="/login"
                className="leon-btn-primary inline-flex rounded-xl px-5 py-2.5 text-xs font-semibold"
              >
                {t('login.allow')}
              </Link>
            </div>
          </div>
        )}

        {status === 'denied' && (
          <div className="mx-auto max-w-md pt-10">
            <div className="leon-card rounded-2xl p-6 text-center space-y-4 border-red-500/30">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-500/15 text-red-400">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <h1 className="text-lg font-semibold">{t('admin.denied_title')}</h1>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {t('admin.denied_desc')}
              </p>
              <Link
                href="/dash/servers"
                className="inline-flex rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-5 py-2 text-xs font-medium"
              >
                {t('nav.dashboard')}
              </Link>
            </div>
          </div>
        )}

        {status === 'ready' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent)]/30 text-[var(--accent-light)]">
                  <Shield className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="text-xl font-bold tracking-tight">{t('admin.title')}</h1>
                    <span className="rounded-md bg-[var(--accent-soft)] border border-[var(--accent)]/30 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[var(--accent-light)]">
                      {isRoot ? 'ROOT' : 'ADMIN'}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)]">{t('admin.login_desc')}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {savedNotice && (
                  <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-300">
                    <Check className="w-3.5 h-3.5" />
                    <span>{savedNotice}</span>
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => loadOverview().catch(() => null)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium hover:border-[var(--border-strong)] transition"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{t('admin.refresh')}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              <div className="leon-card rounded-2xl p-4 flex items-center justify-between">
                <div>
                  <div className="text-[11px] text-[var(--text-muted)]">{t('admin.guilds')}</div>
                  <div className="mt-1 text-xl font-bold">{guilds.length}</div>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--bg-elevated)] text-[var(--accent-light)]">
                  <Server className="w-4 h-4" />
                </div>
              </div>
              <div className="leon-card rounded-2xl p-4 flex items-center justify-between">
                <div>
                  <div className="text-[11px] text-[var(--text-muted)]">{t('admin.users')}</div>
                  <div className="mt-1 text-xl font-bold">{users.length}</div>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--bg-elevated)] text-blue-400">
                  <Users className="w-4 h-4" />
                </div>
              </div>
              <div className="leon-card rounded-2xl p-4 flex items-center justify-between">
                <div>
                  <div className="text-[11px] text-[var(--text-muted)]">{t('dash.tab_panels')}</div>
                  <div className="mt-1 text-xl font-bold">{panels.length}</div>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--bg-elevated)] text-indigo-400">
                  <Layers className="w-4 h-4" />
                </div>
              </div>
              <div className="leon-card rounded-2xl p-4 flex items-center justify-between">
                <div>
                  <div className="text-[11px] text-[var(--text-muted)]">{t('admin.tickets')}</div>
                  <div className="mt-1 text-xl font-bold">
                    {tickets.length}
                    <span className="ml-1.5 text-[11px] font-normal text-emerald-400">
                      ({openTicketsCount}/{lockedTicketsCount})
                    </span>
                  </div>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
                  <Ticket className="w-4 h-4" />
                </div>
              </div>
              <div className="leon-card rounded-2xl p-4 flex items-center justify-between col-span-2 sm:col-span-1">
                <div>
                  <div className="text-[11px] text-[var(--text-muted)]">{t('admin.codes')}</div>
                  <div className="mt-1 text-xl font-bold">
                    {activeCodesCount}
                    <span className="ml-1.5 text-[11px] font-normal text-[var(--text-muted)]">
                      / {giftCodes.length}
                    </span>
                  </div>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-400">
                  <Gift className="w-4 h-4" />
                </div>
              </div>
            </div>

            <div className="leon-card rounded-2xl p-2 flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'guilds', label: `${t('admin.guilds')} (${guilds.length})`, icon: <Server className="w-4 h-4" /> },
                  { id: 'users', label: `${t('admin.users')} (${users.length})`, icon: <Users className="w-4 h-4" /> },
                  { id: 'tickets', label: `${t('admin.tickets')} (${tickets.length})`, icon: <Ticket className="w-4 h-4" /> },
                  { id: 'plans', label: `${t('admin.plans')} (${plans.length})`, icon: <Crown className="w-4 h-4" /> },
                  { id: 'codes', label: `${t('admin.codes')} (${giftCodes.length})`, icon: <Gift className="w-4 h-4" /> },
                  ...(isRoot
                    ? [{ id: 'admins', label: `${t('admin.admins')} (${admins.length})`, icon: <UserPlus className="w-4 h-4" /> }]
                    : []),
                ] as Array<{ id: AdminTab; label: string; icon: React.ReactNode }>
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                    tab === item.id
                      ? 'leon-btn-primary shadow-sm'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </div>

            {tab === 'guilds' && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
                <div className="lg:col-span-7 leon-card rounded-2xl p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="relative flex-1 min-w-[200px]">
                      <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={guildQuery}
                        onChange={(e) => setGuildQuery(e.target.value)}
                        placeholder={t('admin.search_guilds')}
                        className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-8 pr-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                      />
                    </div>
                    <div className="flex items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5 text-[11px]">
                      {(['all', 'free', 'plus', 'ultra'] as const).map((tier) => (
                        <button
                          key={tier}
                          type="button"
                          onClick={() => setGuildPlanFilter(tier)}
                          className={`rounded-lg px-2.5 py-1 uppercase font-semibold transition ${
                            guildPlanFilter === tier
                              ? 'leon-btn-primary'
                              : 'text-[var(--text-secondary)]'
                          }`}
                        >
                          {tier}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    {filteredGuilds.map((g) => {
                      const gPanels = panels.filter((p) => p.guildId === g.guildId).length;
                      const gTickets = tickets.filter((tk) => tk.guildId === g.guildId).length;
                      const isSelected = editingGuild?.guildId === g.guildId;
                      return (
                        <div
                          key={g.guildId}
                          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-xs transition ${
                            isSelected
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 hover:border-[var(--border-strong)]'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {g.iconUrl ? (
                              <img
                                src={g.iconUrl}
                                alt={g.name}
                                className="h-10 w-10 shrink-0 rounded-xl object-cover ring-1 ring-[var(--border-strong)]"
                              />
                            ) : (
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-bold text-[var(--accent-light)]">
                                {g.name.slice(0, 2).toUpperCase()}
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-sm truncate">{g.name}</span>
                                <span
                                  className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold uppercase ${planPillClass(
                                    g.planSlug
                                  )}`}
                                >
                                  {g.planSlug || 'free'}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] text-[var(--text-muted)] mt-0.5">
                                <span>{g.guildId}</span>
                                <button
                                  type="button"
                                  onClick={() => copyText(g.guildId)}
                                  className="hover:text-[var(--text-primary)]"
                                >
                                  {copiedId === g.guildId ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                                </button>
                                <span>·</span>
                                <span>Prefix {g.prefix}</span>
                                <span>·</span>
                                <span>{gPanels} panels</span>
                                <span>·</span>
                                <span>{gTickets} tickets</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <Link
                              href={`/dash/servers/${g.guildId}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] hover:border-[var(--border-strong)]"
                            >
                              <ExternalLink className="w-3 h-3" />
                            </Link>
                            <button
                              type="button"
                              onClick={() =>
                                setEditingGuild(JSON.parse(JSON.stringify(g)) as GuildDocument)
                              }
                              className="leon-btn-primary rounded-lg px-3 py-1.5 text-[11px] font-semibold"
                            >
                              Edit
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="lg:col-span-5">
                  {editingGuild ? (
                    <div className="leon-card rounded-2xl p-5 space-y-4 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {editingGuild.iconUrl ? (
                            <img
                              src={editingGuild.iconUrl}
                              alt={editingGuild.name}
                              className="h-9 w-9 rounded-xl object-cover"
                            />
                          ) : (
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--bg-elevated)] font-bold">
                              {editingGuild.name.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="font-bold text-sm truncate">{editingGuild.name}</div>
                            <div className="font-mono text-[10px] text-[var(--text-muted)]">
                              {editingGuild.guildId}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={saveGuild}
                          className="leon-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-semibold"
                        >
                          <Save className="w-3.5 h-3.5" /> {t('admin.save')}
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-[var(--text-secondary)] block mb-1">{t('admin.server_plan')}</label>
                          <SelectDropdown
                            value={editingGuild.planSlug || 'free'}
                            options={PLAN_OPTIONS}
                            onChange={(val) =>
                              setEditingGuild({
                                ...editingGuild,
                                planSlug: val as GuildDocument['planSlug'],
                              })
                            }
                            className="w-full"
                          />
                        </div>
                        <div>
                          <label className="text-[var(--text-secondary)] block mb-1">{t('admin.prefix')}</label>
                          <input
                            type="text"
                            maxLength={5}
                            value={editingGuild.prefix}
                            onChange={(e) =>
                              setEditingGuild({ ...editingGuild, prefix: e.target.value })
                            }
                            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 font-mono outline-none focus:border-[var(--accent)]"
                          />
                        </div>
                      </div>

                      <div className="border-t border-[var(--border-subtle)] pt-3 space-y-2.5">
                        <div className="font-semibold text-[var(--accent-light)]">
                          {t('admin.limit_overrides')}
                        </div>
                        <div className="grid grid-cols-2 gap-2.5">
                          {limitNumberFields.map((field) => (
                            <div key={field}>
                              <label className="text-[11px] text-[var(--text-secondary)]">
                                {field}
                              </label>
                              <input
                                type="number"
                                placeholder="Plan default"
                                value={editingGuild.limitOverrides?.[field] ?? ''}
                                onChange={(e) => {
                                  const raw = e.target.value;
                                  const nextOverrides = { ...(editingGuild.limitOverrides || {}) };
                                  if (raw === '') {
                                    delete nextOverrides[field];
                                  } else {
                                    (nextOverrides[field] as number) = Number(raw);
                                  }
                                  setEditingGuild({ ...editingGuild, limitOverrides: nextOverrides });
                                }}
                                className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 outline-none focus:border-[var(--accent)]"
                              />
                            </div>
                          ))}
                        </div>
                        <div className="grid grid-cols-1 gap-2 pt-2">
                          {limitBooleanFields.map((field) => {
                            const val = editingGuild.limitOverrides?.[field];
                            const selectVal = val === undefined ? 'default' : val ? 'true' : 'false';
                            return (
                              <div key={field} className="flex items-center justify-between gap-2">
                                <label className="text-[11px] text-[var(--text-secondary)]">
                                  {field}
                                </label>
                                <SelectDropdown
                                  value={selectVal}
                                  options={OVERRIDE_BOOL_OPTIONS}
                                  onChange={(nextVal) => {
                                    const nextOverrides = { ...(editingGuild.limitOverrides || {}) };
                                    if (nextVal === 'default') {
                                      delete nextOverrides[field];
                                    } else {
                                      nextOverrides[field] = nextVal === 'true';
                                    }
                                    setEditingGuild({
                                      ...editingGuild,
                                      limitOverrides: nextOverrides,
                                    });
                                  }}
                                  className="w-36"
                                />
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="leon-card rounded-2xl p-8 text-center text-xs text-[var(--text-secondary)]">
                      Select a server to edit its plan and custom limits.
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab === 'users' && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
                <div className="lg:col-span-7 leon-card rounded-2xl p-4 space-y-3">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={userQuery}
                      onChange={(e) => setUserQuery(e.target.value)}
                      placeholder="Search username, email, or Discord ID..."
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-8 pr-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                    />
                  </div>

                  <div className="space-y-2">
                    {filteredUsers.map((u) => {
                      const isRootUser = u.discordId === ROOT_DISCORD_ID;
                      const isSelected = editingUser?.discordId === u.discordId;
                      return (
                        <div
                          key={u.discordId}
                          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs transition ${
                            isSelected
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 hover:border-[var(--border-strong)]'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={u.avatarUrl || '/brand/leon-avatar.jpg'}
                              alt={u.username}
                              className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-[var(--border-strong)]"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-sm truncate">
                                  {u.globalName || u.username}
                                </span>
                                {isRootUser && (
                                  <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[var(--accent-light)]">
                                    {t('admin.root_badge')}
                                  </span>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)]">
                                <span>@{u.username}</span>
                                <span>·</span>
                                <span className="font-mono">{u.discordId}</span>
                                {u.email && (
                                  <>
                                    <span>·</span>
                                    <span className="text-[var(--text-secondary)]">{u.email}</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            {isRootUser ? (
                              <span className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] text-[var(--text-muted)]">
                                <Lock className="w-3 h-3" /> Protected
                              </span>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setEditingUser(JSON.parse(JSON.stringify(u)) as UserDocument)
                                  }
                                  className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1 hover:border-[var(--accent)]"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteUser(u.discordId)}
                                  className="rounded-lg border border-red-500/40 p-1.5 text-red-400 hover:bg-red-500/15"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="lg:col-span-5">
                  {editingUser ? (
                    <div className="leon-card rounded-2xl p-5 space-y-4 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={editingUser.avatarUrl || '/brand/leon-avatar.jpg'}
                            alt={editingUser.username}
                            className="h-9 w-9 rounded-full object-cover ring-1 ring-[var(--border-strong)]"
                          />
                          <div>
                            <div className="font-bold text-sm">
                              {editingUser.globalName || editingUser.username}
                            </div>
                            <div className="font-mono text-[10px] text-[var(--text-muted)]">
                              {editingUser.discordId}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={saveUser}
                          className="leon-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-semibold"
                        >
                          <Save className="w-3.5 h-3.5" /> {t('admin.save')}
                        </button>
                      </div>

                      <div className="space-y-3">
                        <div>
                          <label className="text-[var(--text-secondary)] block mb-1">{t('admin.display_name')}</label>
                          <input
                            type="text"
                            value={editingUser.globalName || ''}
                            onChange={(e) =>
                              setEditingUser({ ...editingUser, globalName: e.target.value })
                            }
                            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 outline-none focus:border-[var(--accent)]"
                          />
                        </div>
                        <div>
                          <label className="text-[var(--text-secondary)] block mb-1">{t('admin.email')}</label>
                          <input
                            type="text"
                            value={editingUser.email || ''}
                            onChange={(e) =>
                              setEditingUser({ ...editingUser, email: e.target.value })
                            }
                            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 outline-none focus:border-[var(--accent)]"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="leon-card rounded-2xl p-8 text-center text-xs text-[var(--text-secondary)]">
                      Select any editable user row to update their profile.
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab === 'tickets' && (
              <div className="leon-card rounded-2xl p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={ticketQuery}
                      onChange={(e) => setTicketQuery(e.target.value)}
                      placeholder="Search ticket ID, opener ID, or server ID..."
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-8 pr-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                  <div className="flex items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5 text-[11px]">
                    {(['all', 'open', 'locked', 'closed'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setTicketStatusFilter(st)}
                        className={`rounded-lg px-2.5 py-1 uppercase font-semibold transition ${
                          ticketStatusFilter === st
                            ? 'leon-btn-primary'
                            : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  {filteredTickets.map((tk) => {
                    const g = guildById.get(tk.guildId);
                    return (
                      <div
                        key={tk.ticketId}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-3.5 py-2.5 text-xs"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {g?.iconUrl ? (
                            <img
                              src={g.iconUrl}
                              alt={g.name}
                              className="h-9 w-9 shrink-0 rounded-xl object-cover ring-1 ring-[var(--border-strong)]"
                            />
                          ) : (
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-surface)] text-[11px] font-bold">
                              {(g?.name || tk.guildId).slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-semibold text-sm">#{tk.ticketId}</span>
                              <span
                                className={`rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase ${ticketStatusClass(
                                  tk.status
                                )}`}
                              >
                                {tk.status}
                              </span>
                              <span className="text-[11px] text-[var(--text-secondary)] truncate">
                                {g?.name || tk.guildId}
                              </span>
                            </div>
                            <div className="font-mono text-[10px] text-[var(--text-muted)] mt-0.5">
                              Opener {tk.openerId} · {tk.categoryKey} · {tk.deliveryMode}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {tk.transcriptId && (
                            <Link
                              href={`/transcript/${tk.transcriptId}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium hover:border-[var(--accent)]"
                            >
                              <ExternalLink className="w-3 h-3" />
                              <span>Transcript</span>
                            </Link>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {tab === 'plans' && (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-3 items-start">
                {plans.map((plan) => (
                  <div key={plan.slug} className="leon-card rounded-2xl p-5 space-y-4 text-xs">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-base font-bold uppercase">{plan.name}</span>
                        <div className="font-mono text-[11px] text-[var(--text-muted)]">
                          {formatPrice(plan.priceMonthly)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => savePlan(plan)}
                        className="leon-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 font-semibold"
                      >
                        <Save className="w-3.5 h-3.5" /> {t('admin.save')}
                      </button>
                    </div>

                    <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
                      {limitNumberFields.map((field) => (
                        <div key={field} className="flex items-center justify-between gap-2">
                          <span className="text-[var(--text-secondary)]">{field}</span>
                          <input
                            type="number"
                            value={plan.limits[field] as number}
                            onChange={(e) => {
                              const nextPlans = plans.map((p) =>
                                p.slug === plan.slug
                                  ? {
                                      ...p,
                                      limits: {
                                        ...p.limits,
                                        [field]: Number(e.target.value),
                                      },
                                    }
                                  : p
                              );
                              setPlans(nextPlans);
                            }}
                            className="w-24 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-right font-mono outline-none focus:border-[var(--accent)]"
                          />
                        </div>
                      ))}
                    </div>

                    <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-3">
                      {limitBooleanFields.map((field) => (
                        <div key={field} className="flex items-center justify-between gap-2">
                          <span className="text-[var(--text-secondary)]">{field}</span>
                          <ToggleSwitch
                            checked={Boolean(plan.limits[field])}
                            onChange={(val) => {
                              const nextPlans = plans.map((p) =>
                                p.slug === plan.slug
                                  ? {
                                      ...p,
                                      limits: {
                                        ...p.limits,
                                        [field]: val,
                                      },
                                    }
                                  : p
                              );
                              setPlans(nextPlans);
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {tab === 'codes' && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
                <form
                  onSubmit={generateCodes}
                  className="lg:col-span-4 leon-card rounded-2xl p-5 space-y-4 text-xs"
                >
                  <div className="text-sm font-semibold">{t('admin.generate_codes')}</div>

                  <div>
                    <label className="text-[var(--text-secondary)] block mb-1">{t('admin.plan_tier')}</label>
                    <SelectDropdown
                      value={newCodePlan}
                      options={GIFT_PLAN_OPTIONS}
                      onChange={(val) => setNewCodePlan(val as 'plus' | 'ultra')}
                      className="w-full"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-[var(--text-secondary)] block mb-1">
                        {t('admin.days_perm')}
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={newCodeDays}
                        onChange={(e) => setNewCodeDays(Number(e.target.value))}
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 outline-none focus:border-[var(--accent)]"
                      />
                    </div>
                    <div>
                      <label className="text-[var(--text-secondary)] block mb-1">{t('admin.max_uses')}</label>
                      <input
                        type="number"
                        min={1}
                        value={newCodeUses}
                        onChange={(e) => setNewCodeUses(Number(e.target.value))}
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 outline-none focus:border-[var(--accent)]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-[var(--text-secondary)] block mb-1">{t('admin.quantity')}</label>
                      <input
                        type="number"
                        min={1}
                        max={25}
                        value={newCodeQty}
                        onChange={(e) => setNewCodeQty(Number(e.target.value))}
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 outline-none focus:border-[var(--accent)]"
                      />
                    </div>
                    <div>
                      <label className="text-[var(--text-secondary)] block mb-1">
                        Custom (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="LEON-VIP-2026"
                        value={customCodeInput}
                        onChange={(e) => setCustomCodeInput(e.target.value.toUpperCase())}
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono uppercase outline-none focus:border-[var(--accent)]"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="leon-btn-primary w-full inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" /> Generate
                  </button>
                </form>

                <div className="lg:col-span-8 leon-card rounded-2xl p-5 space-y-3 text-xs">
                  <div className="font-semibold text-[var(--text-secondary)]">
                    Active & Redeemed Codes ({giftCodes.length})
                  </div>
                  <div className="space-y-2">
                    {giftCodes.map((gc) => (
                      <div
                        key={gc.code}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-3.5 py-2.5"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-semibold text-sm text-[var(--accent-light)]">
                              {gc.code}
                            </span>
                            <span
                              className={`rounded border px-2 py-0.5 text-[10px] font-bold uppercase ${planPillClass(
                                gc.planSlug
                              )}`}
                            >
                              {gc.planSlug}
                            </span>
                            <span className="text-[11px] text-[var(--text-muted)]">
                              {gc.durationDays === 0 ? 'Permanent' : `${gc.durationDays}d`}
                            </span>
                          </div>
                          <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                            Uses {gc.uses}/{gc.maxUses} · {gc.active ? 'Active' : 'Exhausted'}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => copyText(gc.code)}
                            className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1 hover:border-[var(--accent)]"
                          >
                            {copiedId === gc.code ? 'Copied' : <Copy className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => removeCode(gc.code)}
                            className="rounded-lg border border-red-500/40 p-1.5 text-red-400 hover:bg-red-500/15"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {tab === 'admins' && isRoot && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
                <form
                  onSubmit={handleAddAdmin}
                  className="lg:col-span-4 leon-card rounded-2xl p-5 space-y-4 text-xs"
                >
                  <div className="text-sm font-semibold">{t('admin.add_admin')}</div>
                  {adminError && (
                    <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-red-300">
                      {adminError}
                    </div>
                  )}
                  <div>
                    <label className="text-[var(--text-secondary)] block mb-1">{t('admin.discord_id')}</label>
                    <input
                      type="text"
                      placeholder="1532952434719064184"
                      value={newAdminId}
                      onChange={(e) => setNewAdminId(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                  <div>
                    <label className="text-[var(--text-secondary)] block mb-1">
                      {t('admin.label_optional')}
                    </label>
                    <input
                      type="text"
                      placeholder="Staff name"
                      value={newAdminName}
                      onChange={(e) => setNewAdminName(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="leon-btn-primary w-full inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 font-semibold"
                  >
                    <UserPlus className="w-3.5 h-3.5" /> Add Admin
                  </button>
                </form>

                <div className="lg:col-span-8 leon-card rounded-2xl p-5 space-y-3 text-xs">
                  <div className="font-semibold text-[var(--text-secondary)]">
                    Authorized Discord Admins ({admins.length})
                  </div>
                  <div className="space-y-2">
                    {admins.map((adm) => {
                      const immutable = adm.discordId === ROOT_DISCORD_ID;
                      return (
                        <div
                          key={adm.discordId}
                          className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-4 py-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={adm.avatarUrl || '/brand/leon-avatar.jpg'}
                              alt={adm.username || adm.discordId}
                              className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-[var(--border-strong)]"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-sm truncate">
                                  {adm.username || adm.discordId}
                                </span>
                                <span
                                  className={`rounded border px-2 py-0.5 text-[10px] font-bold uppercase ${
                                    immutable
                                      ? 'border-amber-400/35 bg-amber-500/15 text-amber-300'
                                      : 'border-blue-400/35 bg-blue-500/15 text-blue-300'
                                  }`}
                                >
                                  {immutable ? 'ROOT' : 'ADMIN'}
                                </span>
                              </div>
                              <div className="font-mono text-[10px] text-[var(--text-muted)] mt-0.5">
                                {adm.discordId}
                              </div>
                            </div>
                          </div>
                          {immutable ? (
                            <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                              <Lock className="w-3.5 h-3.5" /> Protected
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleRemoveAdmin(adm.discordId)}
                              className="rounded-lg border border-red-500/40 p-1.5 text-red-400 hover:bg-red-500/15"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}