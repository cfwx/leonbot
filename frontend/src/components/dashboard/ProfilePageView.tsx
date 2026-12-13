'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Copy,
  Crown,
  Eye,
  EyeOff,
  Gift,
  ImagePlus,
  LayoutGrid,
  LogOut,
  Shield,
  Sliders,
  Snowflake,
  Sparkles,
  Trash2,
  Trees,
  User,
} from 'lucide-react';
import { PlanCardsGrid } from '@/components/dashboard/PlanCardsGrid';
import { ServerSelect } from '@/components/dashboard/ServerSelect';
import { NotificationsMenu } from '@/components/layout/NotificationsMenu';
import { ProfileMenu } from '@/components/layout/ProfileMenu';
import { useApp } from '@/components/providers/AppProvider';
import { LanguageSelect } from '@/components/ui/LanguageSelect';
import { ToggleSwitch } from '@/components/ui/ToggleSwitch';
import { BackgroundStyle, SeasonalEffect, ThemeMode } from '@/lib/types/domain';

type SidebarDock = 'left' | 'right' | 'top' | 'bottom';
type AccountTab = 'overview' | 'prefs' | 'plans' | 'redeem';

function maskEmail(email?: string): string {
  if (!email) return '-';
  const [user, domain] = email.split('@');
  if (!domain) return email;
  return `${user[0] || '*'}•••@${domain}`;
}

export function ProfilePageView() {
  const router = useRouter();
  const {
    bootstrap,
    loading,
    theme,
    setTheme,
    locale,
    setLocale,
    compactSidebar,
    setCompactSidebar,
    planColors,
    setPlanColors,
    bgStyle,
    setBgStyle,
    customWallpaper,
    setCustomWallpaper,
    wallpaperOpacity,
    setWallpaperOpacity,
    seasonalEffect,
    setSeasonalEffect,
    t,
    store,
    refreshBootstrap,
  } = useApp();

  const [tab, setTab] = useState<AccountTab>('overview');
  const [dock, setDock] = useState<SidebarDock>('left');
  const [copiedId, setCopiedId] = useState(false);
  const [showEmail, setShowEmail] = useState(false);
  const [selectedGuildId, setSelectedGuildId] = useState('');
  const [wallpaperError, setWallpaperError] = useState<string | null>(null);
  const wallpaperInputRef = useRef<HTMLInputElement | null>(null);

  const [giftCode, setGiftCode] = useState('');
  const [hideCode, setHideCode] = useState(false);
  const [redeemGuildId, setRedeemGuildId] = useState('');
  const [redeeming, setRedeeming] = useState(false);
  const [redeemMsg, setRedeemMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem('leon_sidebar_dock') as SidebarDock | null;
    const params = new URLSearchParams(window.location.search);
    const qTab = params.get('tab');

    const frame = requestAnimationFrame(() => {
      if (saved === 'left' || saved === 'right' || saved === 'top' || saved === 'bottom') {
        setDock(saved);
      }
      if (qTab === 'overview' || qTab === 'prefs' || qTab === 'plans' || qTab === 'redeem') {
        setTab(qTab);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!loading && !bootstrap.authenticated) {
      router.replace('/login');
    }
  }, [bootstrap.authenticated, loading, router]);

  if (loading || !bootstrap.authenticated || !bootstrap.user) {
    return (
      <div className="flex min-h-screen items-center justify-center text-xs text-[var(--text-secondary)]">
        ...
      </div>
    );
  }

  const user = bootstrap.user;
  const activeGuildId = selectedGuildId || bootstrap.guilds[0]?.guildId || '';
  const activeGuild = bootstrap.guilds.find((g) => g.guildId === activeGuildId);
  const targetRedeemGuildId = redeemGuildId || bootstrap.guilds[0]?.guildId || '';

  const changeDock = (next: SidebarDock) => {
    setDock(next);
    localStorage.setItem('leon_sidebar_dock', next);
  };

  const handleLogout = async () => {
    await store.api.logout().catch(() => null);
    store.clearBootstrap();
    await refreshBootstrap();
    router.push('/');
  };

  const handleWallpaperPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      setWallpaperError('Max 3MB');
      return;
    }
    setWallpaperError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCustomWallpaper(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!giftCode.trim() || !targetRedeemGuildId) return;
    setRedeeming(true);
    setRedeemMsg(null);
    try {
      const res = await store.api.redeemCode(giftCode.trim(), targetRedeemGuildId);
      setRedeemMsg({
        ok: true,
        text: t('redeem.success', {
          code: res.code,
          plan: res.planSlug.toUpperCase(),
          server: res.guildName,
        }),
      });
      setGiftCode('');
      await refreshBootstrap();
    } catch {
      setRedeemMsg({ ok: false, text: t('redeem.error_invalid') });
    } finally {
      setRedeeming(false);
    }
  };

  const accountTabs: Array<{ id: AccountTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: t('profile.tab_overview'), icon: <User className="w-3.5 h-3.5" /> },
    { id: 'prefs', label: t('profile.tab_prefs'), icon: <Sliders className="w-3.5 h-3.5" /> },
    { id: 'plans', label: t('profile.tab_plans'), icon: <Crown className="w-3.5 h-3.5" /> },
    { id: 'redeem', label: t('profile.tab_redeem'), icon: <Gift className="w-3.5 h-3.5" /> },
  ];

  const themeCards: Array<{
    id: ThemeMode;
    label: string;
    bg: string;
    side: string;
    card: string;
  }> = [
    { id: 'light', label: t('theme.light'), bg: '#f1f5f9', side: '#e2e8f0', card: '#ffffff' },
    { id: 'dark', label: t('theme.dark'), bg: '#090b10', side: '#11141c', card: '#171b26' },
    { id: 'graphite', label: t('theme.graphite'), bg: '#161922', side: '#1e222e', card: '#262b3a' },
    { id: 'system', label: t('theme.system'), bg: 'split', side: '#11141c', card: '#171b26' },
  ];

  const dockCards: Array<{ id: SidebarDock; label: string }> = [
    { id: 'left', label: t('dash.dock_left') },
    { id: 'right', label: t('dash.dock_right') },
    { id: 'top', label: t('dash.dock_top') },
    { id: 'bottom', label: t('dash.dock_bottom') },
  ];

  const bgChoices: Array<{ id: BackgroundStyle; label: string }> = [
    { id: 'grid', label: t('bg.grid') },
    { id: 'dots', label: t('bg.dots') },
    { id: 'aurora', label: t('bg.aurora') },
    { id: 'minimal', label: t('bg.minimal') },
    { id: 'wallpaper', label: t('bg.wallpaper') },
  ];

  const seasonalChoices: Array<{
    id: SeasonalEffect;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'none', label: t('bg.season_none'), icon: null },
    { id: 'snow', label: t('bg.season_snow'), icon: <Snowflake className="w-3.5 h-3.5" /> },
    { id: 'christmas', label: t('bg.season_christmas'), icon: <Trees className="w-3.5 h-3.5 text-emerald-400" /> },
  ];

  const faqs = [
    { q: t('redeem.faq1_q'), a: t('redeem.faq1_a') },
    { q: t('redeem.faq2_q'), a: t('redeem.faq2_a') },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-glass)] backdrop-blur-xl px-4 sm:px-6">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link href="/" prefetch className="flex items-center gap-2.5 shrink-0">
              <img
                src="/brand/leon-avatar.jpg"
                alt="Leon"
                className="h-8 w-8 rounded-xl object-cover ring-1 ring-[var(--border-strong)]"
              />
              <span className="text-sm font-semibold tracking-tight">Leon</span>
            </Link>
            <span className="text-xs text-[var(--text-muted)]">/</span>
            <Link
              href="/dash/servers"
              prefetch
              className="hidden sm:inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{t('dash.all_servers')}</span>
            </Link>

            <nav className="hidden md:flex items-center gap-1 ml-2">
              {accountTabs.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    tab === item.id
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-strong)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <NotificationsMenu />
            <ProfileMenu />
          </div>
        </div>

        <div className="flex md:hidden items-center gap-1 overflow-x-auto pb-2">
          {accountTabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
                tab === item.id
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-strong)]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 space-y-6">
        {tab === 'overview' && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">{t('profile.tab_overview')}</h1>
              <p className="text-xs text-[var(--text-secondary)] mt-1">{t('profile.subtitle')}</p>
            </div>

            <div className="leon-card rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div className="flex items-center gap-4">
                <img
                  src={user.avatarUrl || '/brand/leon-avatar.jpg'}
                  alt={user.username}
                  className="h-[68px] w-[68px] shrink-0 rounded-2xl object-cover ring-1 ring-[var(--border-strong)]"
                />
                <div className="space-y-1">
                  <h2 className="text-lg font-semibold">{user.globalName || user.username}</h2>
                  <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                    <span>@{user.username}</span>
                    <span>·</span>
                    <span>{showEmail ? user.email || '-' : maskEmail(user.email)}</span>
                    {user.email && (
                      <button
                        type="button"
                        onClick={() => setShowEmail(!showEmail)}
                        className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      >
                        {showEmail ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <span className="font-mono text-xs text-[var(--text-muted)]">{user.discordId}</span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(user.discordId).catch(() => null);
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

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2 text-xs font-medium text-red-400 hover:bg-red-500/20 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{t('profile.logout')}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="leon-card rounded-2xl p-5 flex items-center justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    <LayoutGrid className="w-3.5 h-3.5" />
                    <span>{t('profile.server_plans_title')}</span>
                  </div>
                  <div className="text-base font-semibold">
                    {bootstrap.guilds.length} {t('admin.guilds')}
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('plans')}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-light)] hover:underline"
                  >
                    <span>{t('profile.tab_plans')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--accent-light)]">
                  <Crown className="w-5 h-5" />
                </div>
              </div>

              <div className="leon-card rounded-2xl p-5 flex items-center justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    <Shield className="w-3.5 h-3.5" />
                    <span>{t('redeem.card_title')}</span>
                  </div>
                  <div className="text-base font-semibold">{t('profile.tab_redeem')}</div>
                  <button
                    type="button"
                    onClick={() => setTab('redeem')}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-light)] hover:underline"
                  >
                    <span>{t('redeem.submit')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--accent-light)]">
                  <Gift className="w-5 h-5" />
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'prefs' && (
          <div className="space-y-5">
            <div className="leon-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-sm font-semibold">{t('profile.language')}</div>
                <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                  {t('profile.language_desc')}
                </div>
              </div>
              <LanguageSelect value={locale} onChange={setLocale} className="w-56" />
            </div>

            <div className="leon-card rounded-2xl p-5 space-y-4">
              <div>
                <div className="text-sm font-semibold">{t('profile.theme')}</div>
                <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                  {t('profile.theme_desc')}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {themeCards.map((card) => {
                  const active = theme === card.id;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => setTheme(card.id)}
                      className={`group rounded-xl border p-2.5 text-left transition ${
                        active
                          ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]'
                          : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <div className="h-20 w-full overflow-hidden rounded-lg border border-black/15 relative">
                        {card.bg === 'split' ? (
                          <div className="grid h-full w-full grid-cols-2">
                            <div className="bg-[#f1f5f9] p-2 space-y-1.5">
                              <div className="h-2 w-8 rounded bg-slate-300" />
                              <div className="h-7 rounded bg-white border border-slate-200" />
                            </div>
                            <div className="bg-[#090b10] p-2 space-y-1.5">
                              <div className="h-2 w-8 rounded bg-slate-700" />
                              <div className="h-7 rounded bg-[#171b26]" />
                            </div>
                          </div>
                        ) : (
                          <div
                            style={{ backgroundColor: card.bg }}
                            className="flex h-full w-full gap-1.5 p-2"
                          >
                            <div
                              style={{ backgroundColor: card.side }}
                              className="h-full w-5 rounded p-1 space-y-1"
                            >
                              <div className="h-1.5 w-full rounded bg-blue-500" />
                              <div className="h-1 w-full rounded bg-slate-500/40" />
                              <div className="h-1 w-full rounded bg-slate-500/40" />
                            </div>
                            <div className="flex-1 space-y-1.5">
                              <div
                                style={{ backgroundColor: card.card }}
                                className="h-3 rounded"
                              />
                              <div className="grid grid-cols-2 gap-1.5">
                                <div
                                  style={{ backgroundColor: card.card }}
                                  className="h-8 rounded"
                                />
                                <div
                                  style={{ backgroundColor: card.card }}
                                  className="h-8 rounded"
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                      <div className="mt-2 text-center text-xs font-medium">{card.label}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="leon-card rounded-2xl p-5 space-y-4">
              <div>
                <div className="text-sm font-semibold">{t('bg.title')}</div>
                <div className="text-xs text-[var(--text-secondary)] mt-0.5">{t('bg.desc')}</div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5 text-xs">
                {bgChoices.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setBgStyle(opt.id)}
                    className={`rounded-xl border px-3 py-2.5 font-medium transition ${
                      bgStyle === opt.id
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {bgStyle === 'wallpaper' && (
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-4 space-y-3 text-xs">
                  <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
                    {t('bg.wallpaper_notice')}
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      ref={wallpaperInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={handleWallpaperPick}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => wallpaperInputRef.current?.click()}
                      className="leon-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-medium"
                    >
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>{t('bg.wallpaper_upload')}</span>
                    </button>

                    {customWallpaper && (
                      <button
                        type="button"
                        onClick={() => setCustomWallpaper('')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{t('bg.wallpaper_clear')}</span>
                      </button>
                    )}

                    <div className="flex items-center gap-2 ml-auto">
                      <span className="text-[var(--text-secondary)]">{t('bg.wallpaper_opacity')}</span>
                      <input
                        type="range"
                        min={15}
                        max={80}
                        value={wallpaperOpacity}
                        onChange={(e) => setWallpaperOpacity(Number(e.target.value))}
                        className="accent-[var(--accent)]"
                      />
                    </div>
                  </div>
                  {wallpaperError && <div className="text-red-400">{wallpaperError}</div>}
                </div>
              )}

              <div className="border-t border-[var(--border-subtle)] pt-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <span className="font-medium text-[var(--text-secondary)]">{t('bg.seasonal')}</span>
                <div className="flex flex-wrap gap-2">
                  {seasonalChoices.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSeasonalEffect(s.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-medium transition ${
                        seasonalEffect === s.id
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 text-[var(--text-secondary)]'
                      }`}
                    >
                      {s.icon}
                      <span>{s.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="leon-card rounded-2xl p-5 space-y-5">
              <div>
                <div className="text-sm font-semibold">{t('profile.interface_title')}</div>
                <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                  {t('profile.interface_desc')}
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="text-xs font-medium text-[var(--text-secondary)]">
                  {t('dash.dock_position')}
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {dockCards.map((d) => {
                    const active = dock === d.id;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => changeDock(d.id)}
                        className={`rounded-xl border p-2.5 text-left transition ${
                          active
                            ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]'
                            : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <div className="h-20 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] p-1.5 flex gap-1.5 flex-col">
                          {d.id === 'top' && (
                            <div className="h-2.5 w-full rounded bg-[var(--bg-elevated)] flex items-center gap-1 px-1">
                              <span className="h-1 w-3 rounded bg-blue-500" />
                              <span className="h-1 w-3 rounded bg-zinc-500/40" />
                            </div>
                          )}
                          <div
                            className={`flex flex-1 gap-1.5 ${
                              d.id === 'right' ? 'flex-row-reverse' : 'flex-row'
                            }`}
                          >
                            {(d.id === 'left' || d.id === 'right') && (
                              <div className="w-5 rounded bg-[var(--bg-elevated)] p-1 space-y-1">
                                <div className="h-1 w-full rounded bg-blue-500" />
                                <div className="h-1 w-full rounded bg-zinc-500/40" />
                                <div className="h-1 w-full rounded bg-zinc-500/40" />
                              </div>
                            )}
                            <div className="flex-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)]" />
                          </div>
                          {d.id === 'bottom' && (
                            <div className="h-2.5 w-full rounded bg-[var(--bg-elevated)] flex items-center gap-1 px-1">
                              <span className="h-1 w-3 rounded bg-blue-500" />
                              <span className="h-1 w-3 rounded bg-zinc-500/40" />
                            </div>
                          )}
                        </div>
                        <div className="mt-2 text-center text-xs font-medium">{d.label}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4 text-xs">
                <div className="flex items-center justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 px-4 py-3">
                  <div>
                    <div className="font-medium">{t('profile.compact_sidebar')}</div>
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      {t('profile.compact_sidebar_desc')}
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={compactSidebar}
                    onChange={setCompactSidebar}
                    ariaLabel={t('profile.compact_sidebar')}
                  />
                </div>

                <div className="flex items-center justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 px-4 py-3">
                  <div>
                    <div className="font-medium">{t('profile.plan_colors')}</div>
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      {t('profile.plan_colors_desc')}
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={planColors}
                    onChange={setPlanColors}
                    ariaLabel={t('profile.plan_colors')}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'plans' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">{t('profile.server_plans_title')}</h2>
              <div className="flex flex-wrap items-center gap-2">
                {bootstrap.guilds.length > 0 && (
                  <ServerSelect
                    guilds={bootstrap.guilds}
                    value={activeGuildId}
                    onChange={setSelectedGuildId}
                    className="w-72"
                  />
                )}
                <button
                  type="button"
                  onClick={() => setTab('redeem')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-medium hover:border-[var(--accent)]"
                >
                  <Gift className="w-3.5 h-3.5 text-[var(--accent-light)]" />
                  <span>{t('profile.tab_redeem')}</span>
                </button>
              </div>
            </div>

            <PlanCardsGrid
              plans={bootstrap.plans}
              currentSlug={activeGuild?.planSlug || 'free'}
              guildName={activeGuild?.name || 'Leon Server'}
            />
          </div>
        )}

        {tab === 'redeem' && (
          <div className="space-y-8">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">{t('redeem.title')}</h1>
              <p className="text-xs text-[var(--text-secondary)] mt-1">{t('redeem.subtitle')}</p>
            </div>

            <div className="leon-card rounded-2xl p-6 space-y-5">
              <div>
                <h2 className="text-sm font-semibold">{t('redeem.card_title')}</h2>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  {t('redeem.card_warning')}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
                <form onSubmit={handleRedeem} className="lg:col-span-7 space-y-4">
                  <div className="relative">
                    <input
                      type={hideCode ? 'password' : 'text'}
                      value={giftCode}
                      onChange={(e) => setGiftCode(e.target.value.toUpperCase())}
                      placeholder={t('redeem.input_placeholder')}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2.5 pr-10 font-mono text-sm uppercase outline-none focus:border-[var(--accent)]"
                    />
                    <button
                      type="button"
                      onClick={() => setHideCode(!hideCode)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    >
                      {hideCode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  {bootstrap.guilds.length > 0 && (
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                        {t('redeem.target_server')}
                      </label>
                      <ServerSelect
                        guilds={bootstrap.guilds}
                        value={targetRedeemGuildId}
                        onChange={setRedeemGuildId}
                      />
                    </div>
                  )}

                  {redeemMsg && (
                    <div
                      className={`rounded-lg border px-3 py-2 text-xs ${
                        redeemMsg.ok
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                          : 'border-red-500/40 bg-red-500/10 text-red-300'
                      }`}
                    >
                      {redeemMsg.text}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={redeeming || !giftCode.trim() || !targetRedeemGuildId}
                    className="leon-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold disabled:opacity-45 transition"
                  >
                    <Gift className="w-4 h-4" />
                    <span>{redeeming ? '...' : t('redeem.submit')}</span>
                  </button>
                </form>

                <div className="lg:col-span-5">
                  <div className="relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-base)] p-6 space-y-5">
                    <div className="absolute inset-x-0 top-10 h-px bg-gradient-to-r from-transparent via-[var(--accent)] to-transparent opacity-60" />
                    <div className="flex items-center justify-between">
                      <img
                        src="/brand/leon-avatar.jpg"
                        alt="Leon"
                        className="h-7 w-7 rounded-lg object-cover ring-1 ring-[var(--border-strong)]"
                      />
                      <Sparkles className="w-5 h-5 text-[var(--accent-light)]" />
                    </div>
                    <div className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2 font-mono text-xs text-[var(--text-muted)] tracking-widest text-center">
                      {giftCode || 'LEON-••••-••••'}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <h2 className="text-sm font-semibold">{t('redeem.how_title')}</h2>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  {t('redeem.how_subtitle')}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {[
                  { n: '01', title: t('redeem.step1_title'), desc: t('redeem.step1_desc') },
                  { n: '02', title: t('redeem.step2_title'), desc: t('redeem.step2_desc') },
                  { n: '03', title: t('redeem.step3_title'), desc: t('redeem.step3_desc') },
                ].map((st) => (
                  <div key={st.n} className="leon-card rounded-2xl p-5 space-y-3">
                    <span className="font-mono text-xs font-bold text-[var(--accent-light)]">
                      {st.n}
                    </span>
                    <div className="text-sm font-semibold">{st.title}</div>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{st.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <h2 className="text-sm font-semibold">{t('redeem.faq_title')}</h2>
              <div className="space-y-2">
                {faqs.map((item, idx) => (
                  <div key={idx} className="leon-card rounded-xl overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                      className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-medium"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-[var(--text-muted)] transition ${
                          openFaq === idx ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {openFaq === idx && (
                      <div className="border-t border-[var(--border-subtle)] px-4 py-3 text-xs text-[var(--text-secondary)]">
                        {item.a}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
