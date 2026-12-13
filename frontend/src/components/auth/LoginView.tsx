'use client';

import React from 'react';
import Link from 'next/link';
import { DiscordMarkIcon } from '@/components/icons/CustomIcons';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { useApp } from '@/components/providers/AppProvider';

export function LoginView({ errorCode }: { errorCode?: string }) {
  const { bootstrap, t } = useApp();

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="mx-auto flex w-full max-w-md flex-1 items-center justify-center px-4 py-12">
        <div className="leon-card w-full rounded-xl p-6 sm:p-7 space-y-5">
          <div className="flex items-center gap-3.5">
            <img
              src="/brand/leon-avatar.jpg"
              alt="Leon"
              className="h-12 w-12 rounded-full object-cover ring-1 ring-[var(--border-strong)]"
            />
            <div>
              <h1 className="text-lg font-semibold">{t('login.title')}</h1>
            </div>
          </div>

          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            {t('login.subtitle')}
          </p>

          {(!bootstrap.oauthConfigured || errorCode) && (
            <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2.5 text-xs text-amber-200">
              {errorCode ? `${errorCode} — ` : ''}
              {t('login.oauth_missing')}
            </div>
          )}

          <div className="flex items-center gap-2.5 pt-1">
            <a
              href="/api/auth/discord"
              className="leon-btn-primary flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition"
            >
              <DiscordMarkIcon className="w-4 h-4" />
              <span>{t('login.allow')}</span>
            </a>
            <Link
              href="/"
              prefetch
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2.5 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"
            >
              {t('login.cancel')}
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
