'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Check, ChevronDown, Contrast, Monitor, Moon, Sun } from 'lucide-react';
import { CountryFlag, LOCALE_META } from '@/components/icons/FlagIcons';
import { NotificationsMenu } from '@/components/layout/NotificationsMenu';
import { ProfileMenu } from '@/components/layout/ProfileMenu';
import { useApp } from '@/components/providers/AppProvider';
import { SupportedLocale, ThemeMode } from '@/lib/types/domain';

const LOCALES: SupportedLocale[] = ['en', 'pt', 'es'];

export function Navbar() {
  const pathname = usePathname();
  const { bootstrap, theme, setTheme, locale, setLocale, t } = useApp();
  const [langOpen, setLangOpen] = useState(false);
  const langRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const navLinks = [
    { href: '/', label: t('nav.home') },
    { href: '/commands', label: t('nav.commands') },
    ...(bootstrap.authenticated ? [{ href: '/dash/servers', label: t('nav.dashboard') }] : []),
  ];

  const themeOptions: Array<{ id: ThemeMode; label: string; icon: React.ReactNode }> = [
    { id: 'light', label: t('theme.light'), icon: <Sun className="w-3.5 h-3.5" /> },
    { id: 'dark', label: t('theme.dark'), icon: <Moon className="w-3.5 h-3.5" /> },
    { id: 'graphite', label: t('theme.graphite'), icon: <Contrast className="w-3.5 h-3.5" /> },
    { id: 'system', label: t('theme.system'), icon: <Monitor className="w-3.5 h-3.5" /> },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-glass)] backdrop-blur-xl">
      <div className="mx-auto grid h-16 max-w-6xl grid-cols-2 md:grid-cols-3 items-center px-4 sm:px-6">
        <Link href="/" prefetch className="flex items-center gap-3 justify-self-start">
          <img
            src="/brand/leon-avatar.jpg"
            alt="Leon"
            className="h-9 w-9 rounded-xl object-cover ring-1 ring-[var(--border-strong)]"
          />
          <span className="text-base font-semibold tracking-tight">Leon</span>
        </Link>

        <nav className="hidden md:flex items-center justify-center gap-1 text-sm">
          {navLinks.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch
                className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-strong)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <a
            href={bootstrap.supportServerUrl}
            target="_blank"
            rel="noreferrer"
            className="rounded-lg px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            {t('nav.support')}
          </a>
        </nav>

        <div className="flex items-center gap-2 justify-self-end">
          {bootstrap.authenticated && bootstrap.user ? (
            <>
              <NotificationsMenu />
              <ProfileMenu />
            </>
          ) : (
            <>
              <div className="hidden sm:flex items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5">
                {themeOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTheme(opt.id)}
                    title={opt.label}
                    aria-label={opt.label}
                    className={`rounded-lg p-1.5 transition ${
                      theme === opt.id
                        ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-sm'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {opt.icon}
                  </button>
                ))}
              </div>

              <div ref={langRef} className="relative">
                <button
                  type="button"
                  onClick={() => setLangOpen(!langOpen)}
                  className="flex h-9 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] transition"
                >
                  <CountryFlag locale={locale} className="w-5 h-3.5" />
                  <span className="hidden lg:inline">{LOCALE_META[locale].label}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                </button>

                {langOpen && (
                  <div className="absolute right-0 mt-1.5 w-44 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-1 shadow-2xl">
                    {LOCALES.map((loc) => (
                      <button
                        key={loc}
                        type="button"
                        onClick={() => {
                          setLocale(loc);
                          setLangOpen(false);
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs hover:bg-[var(--bg-elevated)] transition"
                      >
                        <div className="flex items-center gap-2">
                          <CountryFlag locale={loc} className="w-5 h-3.5" />
                          <span>{LOCALE_META[loc].label}</span>
                        </div>
                        {locale === loc && <Check className="w-3.5 h-3.5 text-[var(--accent)]" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <Link
                href="/login"
                prefetch
                className="rounded-xl px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"
              >
                {t('nav.login')}
              </Link>

              <a
                href={bootstrap.botInviteUrl}
                target="_blank"
                rel="noreferrer"
                className="leon-btn-primary hidden sm:inline-flex h-9 items-center rounded-full px-4 text-xs font-semibold transition"
              >
                {t('hero.cta_invite')}
              </a>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
