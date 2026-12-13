'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Gift,
  LifeBuoy,
  Lock,
} from 'lucide-react';
import Link from 'next/link';
import { useApp } from '@/components/providers/AppProvider';
import { PlanDocument } from '@/lib/types/domain';

interface PlanCardsGridProps {
  plans: PlanDocument[];
  currentSlug: 'free' | 'plus' | 'ultra';
  guildName: string;
}

function PlanTierEmblem({ slug }: { slug: PlanDocument['slug'] }) {
  if (slug === 'ultra') {
    return (
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-400/35 bg-gradient-to-br from-amber-500/20 via-amber-400/10 to-transparent shadow-[0_0_20px_rgba(245,158,11,0.16)]">
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none">
          <defs>
            <linearGradient id="leonUltraGrad" x1="2" y1="4" x2="22" y2="20" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fde68a" />
              <stop offset="55%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#d97706" />
            </linearGradient>
          </defs>
          <path
            d="M3.5 17.5L2.5 7.5L7.5 11L12 4.5L16.5 11L21.5 7.5L20.5 17.5H3.5Z"
            fill="url(#leonUltraGrad)"
            fillOpacity="0.24"
            stroke="url(#leonUltraGrad)"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M4.5 20H19.5"
            stroke="url(#leonUltraGrad)"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <circle cx="12" cy="12.5" r="1.35" fill="#fde68a" />
        </svg>
      </div>
    );
  }

  if (slug === 'plus') {
    return (
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-blue-400/35 bg-gradient-to-br from-blue-500/20 via-blue-500/10 to-transparent shadow-[0_0_20px_rgba(59,130,246,0.18)]">
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none">
          <defs>
            <linearGradient id="leonPlusGrad" x1="4" y1="2" x2="20" y2="22" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#93c5fd" />
              <stop offset="50%" stopColor="#3b82f6" />
              <stop offset="100%" stopColor="#1d4ed8" />
            </linearGradient>
          </defs>
          <path
            d="M12 2.75L20 7.25V16.75L12 21.25L4 16.75V7.25L12 2.75Z"
            fill="url(#leonPlusGrad)"
            fillOpacity="0.22"
            stroke="url(#leonPlusGrad)"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M12.9 7.2L8.6 13H12L11.1 16.8L15.4 11H12L12.9 7.2Z"
            fill="#93c5fd"
          />
        </svg>
      </div>
    );
  }

  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-zinc-400/25 bg-gradient-to-br from-zinc-400/15 via-zinc-500/5 to-transparent">
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none">
        <path
          d="M12 3.2L19.5 7.5V16.5L12 20.8L4.5 16.5V7.5L12 3.2Z"
          fill="#a1a1aa"
          fillOpacity="0.14"
          stroke="#a1a1aa"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M12 12L19.2 7.8M12 12V20.5M12 12L4.8 7.8"
          stroke="#d4d4d8"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

export function PlanCardsGrid({ plans, currentSlug, guildName }: PlanCardsGridProps) {
  const { bootstrap, t, formatPrice } = useApp();
  const [expandedSlug, setExpandedSlug] = useState<string | null>(null);
  const [checkoutModalPlan, setCheckoutModalPlan] = useState<PlanDocument | null>(null);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3 items-start">
        {plans.map((plan) => {
          const isCurrent = currentSlug === plan.slug;
          const isExpanded = expandedSlug === plan.slug;
          const retentionText = !plan.limits.allowTranscripts
            ? t('plan.transcript_html_only')
            : plan.limits.transcriptRetentionHours === 0
              ? t('plan.transcript_permanent')
              : plan.limits.transcriptRetentionHours >= 720
                ? t('plan.transcript_30d')
                : plan.limits.transcriptRetentionHours >= 168
                  ? t('plan.transcript_7d')
                  : t('plan.transcript_24h');

          return (
            <div
              key={plan.slug}
              className={`leon-card rounded-2xl p-5 flex flex-col justify-between space-y-5 transition ${
                isCurrent ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]/40' : ''
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <PlanTierEmblem slug={plan.slug} />
                    <div>
                      <div className="text-base font-semibold">{plan.name}</div>
                      <div className="text-xs text-[var(--text-muted)]">{guildName}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold">{formatPrice(plan.priceMonthly)}</div>
                  </div>
                </div>

                <ul className="space-y-2 text-xs text-[var(--text-secondary)]">
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 shrink-0 text-[#10b981]" />
                    <span>{plan.limits.maxPanels} {t('plan.panels')}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 shrink-0 text-[#10b981]" />
                    <span>{plan.limits.maxContainersPerMessage} {t('plan.containers')}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 shrink-0 text-[#10b981]" />
                    <span>{plan.limits.maxSelectOptions} {t('plan.selects')}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 shrink-0 text-[#10b981]" />
                    <span>{t('plan.transcripts')} · {retentionText}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    {plan.limits.allowCustomPrefix ? (
                      <Check className="w-3.5 h-3.5 shrink-0 text-[#10b981]" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                    )}
                    <span>{t('plan.custom_prefix')}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    {plan.limits.allowCustomMessages ? (
                      <Check className="w-3.5 h-3.5 shrink-0 text-[#10b981]" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                    )}
                    <span>{t('plan.custom_messages')}</span>
                  </li>
                </ul>

                <button
                  type="button"
                  onClick={() => setExpandedSlug(isExpanded ? null : plan.slug)}
                  className="flex w-full items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition"
                >
                  <span>{isExpanded ? t('plans.hide_more') : t('plans.see_more')}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${
                      isExpanded ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {isExpanded && (
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/80 p-3.5 space-y-2 text-xs text-[var(--text-secondary)]">
                    <div className="flex items-center justify-between">
                      <span>{t('plan.embeds')}</span>
                      <span className="font-mono font-medium text-[var(--text-primary)]">
                        {plan.limits.maxEmbedsPerMessage}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>{t('plan.buttons')}</span>
                      <span className="font-mono font-medium text-[var(--text-primary)]">
                        {plan.limits.maxButtonsPerPanel}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>{t('plan.open_tickets')}</span>
                      <span className="font-mono font-medium text-[var(--text-primary)]">
                        {plan.limits.maxOpenTicketsPerUser}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>{t('plan.cooldown')}</span>
                      <span className="font-mono font-medium text-[var(--text-primary)]">
                        {plan.limits.saveCooldownSeconds}s
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {isCurrent ? (
                <button
                  type="button"
                  disabled
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2.5 text-xs font-medium text-[var(--text-muted)]"
                >
                  {t('dash.current_plan')}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setCheckoutModalPlan(plan)}
                  className="leon-btn-primary w-full rounded-xl py-2.5 text-xs font-semibold transition"
                >
                  {t('dash.buy_plan')}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {checkoutModalPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4">
          <div className="leon-card w-full max-w-md rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold">{t('plans.checkout_title')}</h3>
                <p className="text-xs text-[var(--text-muted)]">
                  {checkoutModalPlan.name} ({formatPrice(checkoutModalPlan.priceMonthly)})
                </p>
              </div>
            </div>

            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {t('plans.checkout_desc')}
            </p>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCheckoutModalPlan(null)}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-medium"
              >
                {t('dash.confirm_send_no')}
              </button>
              <a
                href={bootstrap.supportServerUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-medium hover:border-[var(--accent)]"
              >
                <LifeBuoy className="w-3.5 h-3.5 text-[var(--accent-light)]" />
                <span>{t('nav.support')}</span>
              </a>
              <Link
                href="/dash/profile?tab=redeem"
                onClick={() => setCheckoutModalPlan(null)}
                className="leon-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
              >
                <Gift className="w-3.5 h-3.5" />
                <span>{t('profile.tab_redeem')}</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}