'use client';

import React from 'react';
import Link from 'next/link';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { useApp } from '@/components/providers/AppProvider';

export function HomeView() {
  const { bootstrap, t } = useApp();

  const features = [
    { title: t('home.f1_title'), desc: t('home.f1_desc') },
    { title: t('home.f2_title'), desc: t('home.f2_desc') },
    { title: t('home.f3_title'), desc: t('home.f3_desc') },
    { title: t('home.f4_title'), desc: t('home.f4_desc') },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-14 sm:px-6 lg:py-20 space-y-20">
        <section className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-6">
            <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl leading-[1.1]">
              {t('hero.title')}
            </h1>

            <p className="max-w-lg text-[15px] text-[var(--text-secondary)] leading-relaxed">
              {t('hero.subtitle')}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {bootstrap.authenticated ? (
                <Link
                  href="/dash/servers"
                  prefetch
                  className="leon-btn-primary inline-flex items-center rounded-full px-5 py-2.5 text-sm font-semibold transition"
                >
                  {t('hero.cta_dashboard')}
                </Link>
              ) : (
                <Link
                  href="/login"
                  prefetch
                  className="leon-btn-primary inline-flex items-center rounded-full px-5 py-2.5 text-sm font-semibold transition"
                >
                  {t('nav.login')}
                </Link>
              )}

              <a
                href={bootstrap.botInviteUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-medium hover:bg-[var(--bg-elevated)] transition"
              >
                {t('hero.cta_invite')}
              </a>

              <Link
                href="/commands"
                prefetch
                className="inline-flex items-center rounded-full border border-[var(--border-subtle)] px-4 py-2.5 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"
              >
                {t('hero.cta_commands')}
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="leon-card overflow-hidden rounded-xl">
              <img
                src="/brand/leon-banner.jpg"
                alt="Leon"
                className="aspect-[16/9] w-full object-cover"
              />
            </div>
          </div>
        </section>

        <section className="space-y-6">
          <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
            {t('home.features_title')}
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feat, i) => (
              <div
                key={i}
                className="leon-card rounded-xl p-5 space-y-2 transition hover:border-[var(--border-strong)]"
              >
                <h3 className="font-semibold text-sm">{feat.title}</h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{feat.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
