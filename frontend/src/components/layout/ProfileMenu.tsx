'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Crown,
  Gift,
  Globe,
  LayoutGrid,
  LogOut,
  Palette,
  Plus,
  Shield,
  User,
} from 'lucide-react';
import { CountryFlag, LOCALE_META } from '@/components/icons/FlagIcons';
import { useApp } from '@/components/providers/AppProvider';
import { SupportedLocale } from '@/lib/types/domain';

const LOCALES: SupportedLocale[] = ['en', 'pt', 'es'];

export function ProfileMenu() {
  const router = useRouter();
  const {
    bootstrap,
    theme,
    locale,
    setLocale,
    t,
    store,
    refreshBootstrap,
  } = useApp();

  const [open, setOpen] = useState(false);
  const [langExpanded, setLangExpanded] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
        setLangExpanded(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  if (!bootstrap.authenticated || !bootstrap.user) {
    return null;
  }

  const user = bootstrap.user;
  const hasFreeGuild =
    bootstrap.guilds.length === 0 ||
    bootstrap.guilds.some((g) => (g.planSlug || 'free') === 'free');

  const themeLabel =
    theme === 'light'
      ? t('theme.light')
      : theme === 'graphite'
        ? t('theme.graphite')
        : theme === 'system'
          ? t('theme.system')
          : t('theme.dark');

  const handleLogout = async () => {
    setOpen(false);
    await store.api.logout().catch(() => null);
    store.clearBootstrap();
    await refreshBootstrap();
    router.push('/');
  };

  const navigate = (href: string) => {
    setOpen(false);
    setLangExpanded(false);
    router.push(href);
  };

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-label={user.globalName || user.username}
        className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5 hover:border-[var(--border-strong)] transition focus:outline-none"
      >
        <img
          src={user.avatarUrl || '/brand/leon-avatar.jpg'}
          alt={user.username}
          className="h-full w-full rounded-lg object-cover"
        />
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-72 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl overflow-hidden">
          <div className="flex items-start gap-3 px-4 py-3.5 border-b border-[var(--border-subtle)]">
            <img
              src={user.avatarUrl || '/brand/leon-avatar.jpg'}
              alt={user.username}
              className="h-10 w-10 shrink-0 rounded-xl object-cover ring-1 ring-[var(--border-strong)]"
            />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-[var(--text-primary)]">
                {user.globalName || user.username}
              </div>
              <div className="truncate text-xs text-[var(--text-secondary)]">
                {user.email || `@${user.username}`}
              </div>
              {hasFreeGuild && (
                <button
                  type="button"
                  onClick={() => navigate('/dash/profile?tab=plans')}
                  className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-light)] hover:underline"
                >
                  <span>{t('plans.choose_tier')}</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          <div className="p-1.5 space-y-0.5 border-b border-[var(--border-subtle)]">
            <div className="flex items-center justify-between gap-1 rounded-xl px-2.5 py-2 hover:bg-[var(--bg-elevated)] transition">
              <button
                type="button"
                onClick={() => navigate('/dash/servers')}
                className="flex flex-1 items-center gap-2.5 text-left text-xs font-medium text-[var(--text-primary)]"
              >
                <LayoutGrid className="w-4 h-4 text-[var(--text-secondary)]" />
                <span>{t('hero.cta_dashboard')}</span>
              </button>
              <a
                href={bootstrap.botInviteUrl}
                target="_blank"
                rel="noreferrer"
                title={t('hero.cta_invite')}
                className="flex h-6 w-6 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent)]"
              >
                <Plus className="w-3.5 h-3.5" />
              </a>
            </div>

            <button
              type="button"
              onClick={() => navigate('/dash/profile')}
              className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition"
            >
              <User className="w-4 h-4 text-[var(--text-secondary)]" />
              <span>{t('profile.manage_account')}</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/dash/profile?tab=redeem')}
              className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition"
            >
              <Gift className="w-4 h-4 text-[var(--accent-light)]" />
              <span>{t('profile.tab_redeem')}</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/dash/profile?tab=plans')}
              className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition"
            >
              <Crown className="w-4 h-4 text-[var(--text-secondary)]" />
              <span>{t('profile.server_plans_title')}</span>
            </button>

            {bootstrap.isAdmin && (
              <Link
                href="/core/access"
                onClick={() => setOpen(false)}
                className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs font-medium text-[var(--accent-light)] hover:bg-[var(--accent-soft)] transition"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Shield className="w-4 h-4" />
                  <span>{t('admin.title')}</span>
                </span>
                <span className="rounded bg-[var(--accent)] px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
                  {bootstrap.isRoot ? 'ROOT' : 'ADMIN'}
                </span>
              </Link>
            )}
          </div>

          <div className="p-1.5 space-y-0.5 border-b border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => navigate('/dash/profile?tab=prefs')}
              className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition"
            >
              <span className="inline-flex items-center gap-2.5">
                <Palette className="w-4 h-4 text-[var(--text-secondary)]" />
                <span>{t('profile.theme')}</span>
              </span>
              <span className="text-[11px] text-[var(--text-muted)]">{themeLabel}</span>
            </button>

            <div>
              <button
                type="button"
                onClick={() => setLangExpanded(!langExpanded)}
                className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Globe className="w-4 h-4 text-[var(--text-secondary)]" />
                  <span>{t('profile.language_short')}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                  <CountryFlag locale={locale} className="w-4 h-3" />
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${
                      langExpanded ? 'rotate-180' : ''
                    }`}
                  />
                </span>
              </button>

              {langExpanded && (
                <div className="mx-1.5 mt-1 mb-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1 space-y-0.5">
                  {LOCALES.map((loc) => (
                    <button
                      key={loc}
                      type="button"
                      onClick={() => {
                        setLocale(loc);
                        setLangExpanded(false);
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs hover:bg-[var(--bg-surface)] transition"
                    >
                      <div className="flex items-center gap-2">
                        <CountryFlag locale={loc} className="w-4 h-3" />
                        <span>{LOCALE_META[loc].label}</span>
                      </div>
                      {locale === loc && <Check className="w-3.5 h-3.5 text-[var(--accent-light)]" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="p-1.5">
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium text-red-400 hover:bg-red-500/10 transition"
            >
              <span>{t('profile.logout')}</span>
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
