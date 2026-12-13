'use client';

import React from 'react';
import Link from 'next/link';
import { useApp } from '@/components/providers/AppProvider';

export function Footer() {
  const { bootstrap, t } = useApp();

  return (
    <footer className="mt-auto border-t border-[var(--border-subtle)] bg-[var(--bg-glass)]">
      <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-center justify-between gap-4 px-4 py-5 sm:px-6 text-xs text-[var(--text-secondary)]">
        <div className="flex items-center gap-2">
          <img
            src="/brand/leon-avatar.jpg"
            alt="Leon"
            className="h-5 w-5 rounded-full object-cover"
          />
          <span className="font-medium text-[var(--text-primary)]">Leon</span>
        </div>
        <div className="flex items-center gap-5">
          <Link href="/" prefetch className="hover:text-[var(--text-primary)]">
            {t('nav.home')}
          </Link>
          <Link href="/commands" prefetch className="hover:text-[var(--text-primary)]">
            {t('nav.commands')}
          </Link>
          <a
            href={bootstrap.supportServerUrl}
            target="_blank"
            rel="noreferrer"
            className="hover:text-[var(--text-primary)]"
          >
            {t('nav.support')}
          </a>
          {bootstrap.authenticated && (
            <Link href="/dash/servers" prefetch className="hover:text-[var(--text-primary)]">
              {t('nav.dashboard')}
            </Link>
          )}
        </div>
      </div>
    </footer>
  );
}
