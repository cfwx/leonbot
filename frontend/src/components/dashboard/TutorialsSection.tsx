'use client';

import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen } from 'lucide-react';
import { getGuideSteps } from '@/components/dashboard/FloatingGuideWidget';
import { useApp } from '@/components/providers/AppProvider';

interface TutorialsSectionProps {
  onNavigatePanels: () => void;
  onNavigatePlans: () => void;
}

export function TutorialsSection({
  onNavigatePanels,
  onNavigatePlans,
}: TutorialsSectionProps) {
  const { locale, t } = useApp();
  const [stepIdx, setStepIdx] = useState(0);
  const steps = getGuideSteps(locale);
  const current = steps[stepIdx];

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="leon-card rounded-2xl p-6 flex items-start gap-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-light)]">
          <BookOpen className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-semibold">{t('tutorial.title')}</h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">{t('tutorial.subtitle')}</p>
        </div>
      </div>

      <div className="leon-card rounded-2xl p-6 space-y-6">
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs font-semibold text-[var(--accent-light)]">
            {t('tutorial.step_of', { cur: stepIdx + 1, total: steps.length })}
          </span>
          <div className="flex items-center gap-1.5">
            {steps.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStepIdx(i)}
                className={`h-2 rounded-full transition-all ${
                  i === stepIdx ? 'w-6 bg-[var(--accent)]' : 'w-2 bg-[var(--border-strong)]'
                }`}
              />
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-6 space-y-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
              {current.icon}
            </div>
            <h3 className="text-base font-semibold">{current.title}</h3>
          </div>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{current.body}</p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={stepIdx === 0}
              onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-medium disabled:opacity-40"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{t('tutorial.prev')}</span>
            </button>
            <button
              type="button"
              disabled={stepIdx === steps.length - 1}
              onClick={() => setStepIdx((i) => Math.min(steps.length - 1, i + 1))}
              className="leon-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-40"
            >
              <span>{t('tutorial.next')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onNavigatePanels}
              className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium hover:border-[var(--accent)]"
            >
              {t('dash.tab_panels')}
            </button>
            <button
              type="button"
              onClick={onNavigatePlans}
              className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium hover:border-[var(--accent)]"
            >
              {t('dash.tab_plans')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}