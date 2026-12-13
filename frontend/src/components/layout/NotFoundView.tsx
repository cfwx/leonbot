'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Compass, Home, LifeBuoy, Server } from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { useApp } from '@/components/providers/AppProvider';

export function NotFoundView() {
  const { bootstrap, t } = useApp();

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="mx-auto flex w-full max-w-3xl flex-1 items-center justify-center px-4 py-16 sm:px-6">
        <div className="leon-card w-full rounded-2xl p-8 sm:p-12 text-center space-y-6">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)]">
            <img
              src="/brand/leon-avatar.jpg"
              alt="Leon"
              className="h-12 w-12 rounded-xl object-cover"
            />
          </div>

          <div className="space-y-2">
            <div className="font-mono text-5xl font-bold tracking-tight text-[var(--accent-light)] sm:text-6xl">
              404
            </div>
            <h1 className="text-xl font-semibold sm:text-2xl">{t('notfound.title')}</h1>
            <p className="mx-auto max-w-md text-xs text-[var(--text-secondary)] leading-relaxed">
              {t('notfound.desc')}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <Link
              href="/"
              className="leon-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition"
            >
              <Home className="w-3.5 h-3.5" />
              <span>{t('nav.home')}</span>
            </Link>
            {bootstrap.authenticated && (
              <Link
                href="/dash/servers"
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-medium hover:border-[var(--accent)] transition"
              >
                <Server className="w-3.5 h-3.5" />
                <span>{t('nav.dashboard')}</span>
              </Link>
            )}
            <Link
              href="/commands"
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-medium hover:border-[var(--border-strong)] transition"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>{t('nav.commands')}</span>
            </Link>
            <a
              href={bootstrap.supportServerUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-medium hover:border-[var(--border-strong)] transition"
            >
              <LifeBuoy className="w-3.5 h-3.5 text-[var(--accent-light)]" />
              <span>{t('nav.support')}</span>
            </a>
          </div>

          <div className="pt-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <ArrowLeft className="w-3 h-3" />
              <span>Leon</span>
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
