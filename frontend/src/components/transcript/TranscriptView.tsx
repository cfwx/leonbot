'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Clock,
  Download,
  FileText,
  Hash,
  Paperclip,
  Search,
  ShieldCheck,
  User,
  Users,
} from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { useApp } from '@/components/providers/AppProvider';
import {
  TranscriptAttachment,
  TranscriptDocument,
  TranscriptParticipant,
} from '@/lib/types/domain';

function normalizeAttachment(raw: string | TranscriptAttachment): TranscriptAttachment {
  if (typeof raw === 'string') {
    const clean = raw.split('?')[0];
    const name = clean.split('/').pop() || 'attachment';
    return {
      name,
      url: raw,
      contentType: /\.(png|jpe?g|gif|webp)$/i.test(name) ? 'image/png' : undefined,
    };
  }
  return raw;
}

export function TranscriptView({ transcriptId }: { transcriptId: string }) {
  const { t } = useApp();
  const [data, setData] = useState<TranscriptDocument | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'expired'>('loading');
  const [nowMs, setNowMs] = useState(0);
  const [query, setQuery] = useState('');

  useEffect(() => {
    fetch(`/api/transcripts/${encodeURIComponent(transcriptId)}`)
      .then(async (res) => {
        if (!res.ok) {
          setStatus('expired');
          return;
        }
        const doc = (await res.json()) as TranscriptDocument;
        setNowMs(Date.now());
        setData(doc);
        setStatus('ready');
      })
      .catch(() => setStatus('expired'));
  }, [transcriptId]);

  const participants: TranscriptParticipant[] = useMemo(() => {
    if (!data) return [];
    if (data.participants && data.participants.length > 0) {
      return data.participants;
    }
    const map = new Map<string, TranscriptParticipant>();
    for (const msg of data.messages) {
      const existing = map.get(msg.authorId);
      if (existing) {
        existing.messageCount += 1;
      } else {
        map.set(msg.authorId, {
          id: msg.authorId,
          username: msg.authorName,
          displayName: msg.authorName,
          avatarUrl: msg.authorAvatar,
          isBot: msg.isBot,
          messageCount: 1,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.messageCount - a.messageCount);
  }, [data]);

  const filteredMessages = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    if (!q) return data.messages;
    return data.messages.filter(
      (m) =>
        m.authorName.toLowerCase().includes(q) ||
        m.content.toLowerCase().includes(q)
    );
  }, [data, query]);

  const formatExpiry = (expiresAt: string | Date | null): string => {
    if (!expiresAt) {
      return data?.retentionHours && data.retentionHours >= 168
        ? t('plan.transcript_7d')
        : t('plan.transcript_permanent');
    }
    const diffMs = Math.max(
      0,
      new Date(expiresAt).getTime() - (nowMs || new Date(expiresAt).getTime())
    );
    const hours = Math.floor(diffMs / 3600000);
    const mins = Math.floor((diffMs % 3600000) / 60000);
    if (hours >= 24) {
      const days = Math.floor(hours / 24);
      return `${days}d ${hours % 24}h`;
    }
    return `${hours}h ${mins}m`;
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 space-y-6">
        {status === 'loading' && (
          <div className="leon-card rounded-xl p-10 text-center text-sm text-[var(--text-secondary)]">
            ...
          </div>
        )}

        {status === 'expired' && (
          <div className="leon-card rounded-xl p-10 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent-light)]">
              <Clock className="w-6 h-6" />
            </div>
            <h1 className="text-lg font-semibold">{t('transcript.expired_title')}</h1>
            <p className="mx-auto max-w-md text-xs text-[var(--text-secondary)]">
              {t('transcript.expired_desc')}
            </p>
            <Link
              href="/"
              className="leon-btn-primary inline-flex rounded-lg px-4 py-2 text-xs font-medium"
            >
              {t('nav.home')}
            </Link>
          </div>
        )}

        {status === 'ready' && data && (
          <>
            <div className="leon-card rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  {data.guildIconUrl ? (
                    <img
                      src={data.guildIconUrl}
                      alt={data.guildName}
                      className="h-12 w-12 rounded-xl object-cover ring-1 ring-[var(--border-strong)]"
                    />
                  ) : (
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--bg-elevated)] font-bold text-sm">
                      {data.guildName.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <div className="flex items-center gap-2">
                      <h1 className="text-lg font-semibold">{data.guildName}</h1>
                      <span className="rounded bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--accent-light)]">
                        #{data.ticketId}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[var(--text-secondary)]">
                      <span className="inline-flex items-center gap-1">
                        <Hash className="w-3.5 h-3.5" />
                        {data.channelName}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <User className="w-3.5 h-3.5" />
                        {data.openerName}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                        {data.closedByName}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text-secondary)]">
                    <Clock className="w-3.5 h-3.5 text-[var(--accent)]" />
                    <span>{formatExpiry(data.expiresAt)}</span>
                  </span>
                  <a
                    href={`/api/transcripts/${encodeURIComponent(transcriptId)}/html`}
                    className="leon-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{t('transcript.download_html')}</span>
                  </a>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <aside className="lg:col-span-4 space-y-3">
                <div className="leon-card rounded-xl overflow-hidden">
                  <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 text-xs font-semibold text-[var(--text-secondary)]">
                    <span className="inline-flex items-center gap-2">
                      <Users className="w-4 h-4 text-[var(--accent)]" />
                      <span>{t('transcript.participants')} ({participants.length})</span>
                    </span>
                  </div>
                  <div className="p-3 space-y-2 max-h-[540px] overflow-y-auto">
                    {participants.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={p.avatarUrl || '/brand/leon-avatar.jpg'}
                            alt={p.displayName}
                            className="h-8 w-8 shrink-0 rounded-full object-cover ring-1 ring-[var(--border-subtle)]"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-xs font-semibold">{p.displayName}</span>
                              {p.isBot && (
                                <span className="rounded bg-[#5865f2] px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
                                  APP
                                </span>
                              )}
                            </div>
                            <div className="truncate font-mono text-[10px] text-[var(--text-muted)]">
                              @{p.username} · {p.id}
                            </div>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-full bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                          {p.messageCount}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </aside>

              <section className="lg:col-span-8">
                <div className="leon-card rounded-xl overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-5 py-3">
                    <span className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
                      <FileText className="w-4 h-4 text-[var(--accent)]" />
                      <span>{t('transcript.messages_count', { n: filteredMessages.length })}</span>
                    </span>
                    <div className="relative w-56">
                      <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={t('transcript.search_placeholder')}
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-8 pr-2.5 py-1 text-xs outline-none focus:border-[var(--accent)]"
                      />
                    </div>
                  </div>

                  {filteredMessages.length === 0 ? (
                    <div className="p-8 text-center text-xs text-[var(--text-secondary)]">
                      {t('transcript.empty')}
                    </div>
                  ) : (
                    <div className="divide-y divide-[var(--border-subtle)]/50 bg-[#1e1f22]">
                      {filteredMessages.map((msg) => (
                        <div
                          key={msg.id}
                          className="flex gap-3.5 px-5 py-3.5 hover:bg-white/[0.03] transition"
                        >
                          <img
                            src={msg.authorAvatar || '/brand/leon-avatar.jpg'}
                            alt={msg.authorName}
                            className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-white/10"
                          />
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-semibold text-white">{msg.authorName}</span>
                              {msg.isBot && (
                                <span className="rounded bg-[#5865f2] px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
                                  APP
                                </span>
                              )}
                              <span className="font-mono text-[10px] text-zinc-400">
                                {new Date(msg.createdAt).toLocaleString()}
                              </span>
                            </div>
                            {msg.content && (
                              <div className="whitespace-pre-wrap break-words text-xs leading-relaxed text-zinc-200">
                                {msg.content}
                              </div>
                            )}
                            {msg.attachments && msg.attachments.length > 0 && (
                              <div className="flex flex-wrap gap-2 pt-1.5">
                                {msg.attachments.map((raw, idx) => {
                                  const att = normalizeAttachment(raw);
                                  const isImg =
                                    att.contentType?.startsWith('image/') ||
                                    /\.(png|jpe?g|gif|webp)(\?|$)/i.test(att.url);
                                  if (isImg) {
                                    return (
                                      <a
                                        key={`${msg.id}-att-${idx}`}
                                        href={att.url}
                                        target="_blank"
                                        rel="noreferrer"
                                      >
                                        <img
                                          src={att.url}
                                          alt={att.name}
                                          className="max-h-56 rounded-lg border border-white/10 object-contain"
                                        />
                                      </a>
                                    );
                                  }
                                  return (
                                    <a
                                      key={`${msg.id}-att-${idx}`}
                                      href={att.url}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1 rounded border border-white/15 bg-black/25 px-2.5 py-1 text-[11px] text-blue-400 hover:underline"
                                    >
                                      <Paperclip className="w-3 h-3" />
                                      <span>{att.name}</span>
                                    </a>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            </div>
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}
