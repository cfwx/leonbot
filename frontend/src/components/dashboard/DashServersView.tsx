'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertTriangle, ArrowRight, ExternalLink, Plus } from 'lucide-react';
import { NotificationsMenu } from '@/components/layout/NotificationsMenu';
import { ProfileMenu } from '@/components/layout/ProfileMenu';
import { useApp } from '@/components/providers/AppProvider';

export function DashServersView() {
  const router = useRouter();
  const { bootstrap, loading, t } = useApp();

  useEffect(() => {
    if (!loading && !bootstrap.authenticated) {
      router.replace('/login');
    }
  }, [bootstrap.authenticated, loading, router]);

  if (loading || !bootstrap.authenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center text-xs text-[var(--text-secondary)]">
        ...
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-glass)] backdrop-blur-xl px-4 sm:px-6">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/" prefetch className="flex items-center gap-2.5">
              <img
                src="/brand/leon-avatar.jpg"
                alt="Leon"
                className="h-8 w-8 rounded-xl object-cover ring-1 ring-[var(--border-strong)]"
              />
              <span className="text-sm font-semibold tracking-tight">Leon</span>
            </Link>
            <span className="text-xs text-[var(--text-muted)]">/</span>
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              {t('nav.dashboard')}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/commands"
              prefetch
              className="hidden sm:inline-flex rounded-lg px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              {t('nav.commands')}
            </Link>
            <NotificationsMenu />
            <ProfileMenu />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 space-y-6">
        {!bootstrap.dbOnline && (
          <div className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{t('dash.service_offline')}</span>
          </div>
        )}

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight">{t('dash.pick_server')}</h1>
            <p className="text-xs text-[var(--text-secondary)]">{t('dash.pick_server_desc')}</p>
          </div>
          <a
            href={bootstrap.botInviteUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium hover:border-[var(--accent)] transition"
          >
            <Plus className="w-3.5 h-3.5 text-[var(--accent-light)]" />
            <span>{t('hero.cta_invite')}</span>
          </a>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {bootstrap.guilds.map((g) => (
            <div
              key={g.guildId}
              className="leon-card rounded-2xl p-4 flex flex-col justify-between gap-4 hover:border-[var(--border-strong)] transition"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="relative shrink-0">
                  {g.iconUrl ? (
                    <img
                      src={g.iconUrl}
                      alt={g.name}
                      className="h-11 w-11 rounded-xl object-cover ring-1 ring-[var(--border-subtle)]"
                    />
                  ) : (
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--bg-elevated)] text-sm font-semibold">
                      {g.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <span
                    className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[var(--bg-surface)] ${
                      g.botPresent ? 'bg-[#00bb7f]' : 'bg-zinc-500'
                    }`}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">{g.name}</div>
                  <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
                    <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[var(--accent-light)]">
                      {g.planSlug}
                    </span>
                    <span>{g.botPresent ? 'Online' : 'Invite'}</span>
                  </div>
                </div>
              </div>

              {g.botPresent ? (
                <Link
                  href={`/dash/servers/${g.guildId}`}
                  prefetch
                  className="leon-btn-primary flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition"
                >
                  <span>{t('dash.open_server')}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              ) : (
                <a
                  href={`${bootstrap.botInviteUrl}&guild_id=${g.guildId}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] py-2 text-xs font-medium hover:border-[var(--accent)] transition"
                >
                  <span>{t('dash.invite_bot')}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          ))}
        </div>

        <a
          href={bootstrap.supportServerUrl}
          target="_blank"
          rel="noreferrer"
          className="leon-card flex items-center justify-between gap-4 rounded-2xl p-5 hover:border-[var(--border-strong)] transition"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="relative shrink-0">
              <img
                src="/brand/leon-avatar.jpg"
                alt="Leon"
                className="h-10 w-10 rounded-xl object-cover ring-1 ring-[var(--border-strong)]"
              />
              <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[var(--bg-surface)] bg-[#00bb7f]" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold">{t('nav.support')}</div>
              <div className="text-xs text-[var(--text-secondary)]">
                {t('dash.support_card_desc')}
              </div>
            </div>
          </div>
          <span className="shrink-0 rounded-xl bg-[#009767] px-4 py-2 text-xs font-semibold text-white">
            {t('dash.support_join')}
          </span>
        </a>
      </main>
    </div>
  );
}
