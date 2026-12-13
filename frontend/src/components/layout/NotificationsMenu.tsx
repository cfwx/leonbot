'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Bell, FileText, Gift, X } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';

interface NotificationItem {
  id: string;
  icon: React.ReactNode;
  titleKey: 'notif.n1_title' | 'notif.n2_title';
  descKey: 'notif.n1_desc' | 'notif.n2_desc';
  href?: string;
}

const ITEMS: NotificationItem[] = [
  {
    id: 'checkout_notice',
    icon: <Gift className="w-4 h-4 text-[var(--accent-light)]" />,
    titleKey: 'notif.n1_title',
    descKey: 'notif.n1_desc',
    href: '/dash/profile?tab=redeem',
  },
  {
    id: 'transcript_notice',
    icon: <FileText className="w-4 h-4 text-emerald-400" />,
    titleKey: 'notif.n2_title',
    descKey: 'notif.n2_desc',
  },
];

export function NotificationsMenu() {
  const { t } = useApp();
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [readIds, setReadIds] = useState<string[]>([]);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const rawDismissed = localStorage.getItem('leon_notif_dismissed');
    const rawRead = localStorage.getItem('leon_notif_read');
    const frame = requestAnimationFrame(() => {
      if (rawDismissed) {
        try {
          setDismissed(JSON.parse(rawDismissed) as string[]);
        } catch {
          setDismissed([]);
        }
      }
      if (rawRead) {
        try {
          setReadIds(JSON.parse(rawRead) as string[]);
        } catch {
          setReadIds([]);
        }
      }
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const visible = ITEMS.filter((i) => !dismissed.includes(i.id));
  const unreadCount = visible.filter((i) => !readIds.includes(i.id)).length;

  const markAllRead = () => {
    const next = Array.from(new Set([...readIds, ...ITEMS.map((i) => i.id)]));
    setReadIds(next);
    localStorage.setItem('leon_notif_read', JSON.stringify(next));
  };

  const dismissOne = (id: string) => {
    const next = Array.from(new Set([...dismissed, id]));
    setDismissed(next);
    localStorage.setItem('leon_notif_dismissed', JSON.stringify(next));
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen(!open);
          if (!open) markAllRead();
        }}
        aria-label={t('notif.title')}
        className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[10px] font-bold text-white">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <span>{t('notif.title')}</span>
              {visible.length > 0 && (
                <span className="rounded bg-[var(--accent)] px-1.5 py-0.5 text-[10px] text-white">
                  {visible.length}
                </span>
              )}
            </div>
            {visible.length > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="text-[11px] text-[var(--accent-light)] hover:underline"
              >
                {t('notif.mark_read')}
              </button>
            )}
          </div>

          <div className="p-2.5 space-y-2 max-h-80 overflow-y-auto">
            {visible.length === 0 ? (
              <div className="py-6 text-center text-xs text-[var(--text-muted)]">
                {t('notif.empty')}
              </div>
            ) : (
              visible.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-3 flex items-start gap-3"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)]">
                    {item.icon}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold leading-snug">
                        {t(item.titleKey)}
                      </span>
                      <button
                        type="button"
                        onClick={() => dismissOne(item.id)}
                        className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                      {t(item.descKey)}
                    </p>
                    {item.href && (
                      <Link
                        href={item.href}
                        onClick={() => setOpen(false)}
                        className="inline-block rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium hover:border-[var(--accent)]"
                      >
                        {t('profile.tab_redeem')}
                      </Link>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
