'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Loader2, Smile, X } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { GuildEmojiResource } from '@/lib/types/domain';
import { EmojiHelper } from '@/lib/utils/EmojiHelper';

const STANDARD_EMOJIS = [
  '🎫', '🛠️', '💬', '🛡️', '📌', '⚡', '🚨', '💳',
  '📦', '🎮', '✅', '❌', '🔒', '📝', '👋', '⭐',
];

type EmojiTab = 'bot' | 'server' | 'external';
type BotIconPack = 'normal' | 'white' | 'rainbow' | 'all';

interface EmojiPickerProps {
  value?: string;
  serverEmojis: GuildEmojiResource[];
  onChange: (next?: string) => void;
}

export function EmojiDisplay({ value, size = 20 }: { value?: string; size?: number }) {
  const { bootstrap } = useApp();
  const helper = useMemo(() => new EmojiHelper(), []);
  const url = useMemo(() => {
    const parsed = helper.parse(value);
    if (!parsed) return null;
    if (parsed.name && bootstrap.botEmojis?.length) {
      const liveMatch = bootstrap.botEmojis.find(
        (e) => e.name.toLowerCase() === parsed.name.toLowerCase()
      );
      if (liveMatch) return liveMatch.url;
    }
    return helper.toCdnUrl(value);
  }, [bootstrap.botEmojis, helper, value]);
  if (!value) {
    return null;
  }
  if (url) {
    return (
      <img
        src={url}
        alt={value}
        style={{ width: size, height: size }}
        className="inline-block shrink-0 object-contain"
      />
    );
  }
  return <span className="leading-none">{value}</span>;
}

export function EmojiPicker({ value, serverEmojis, onChange }: EmojiPickerProps) {
  const { bootstrap, t } = useApp();
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<EmojiTab>('bot');
  const [botPack, setBotPack] = useState<BotIconPack>('normal');
  const [search, setSearch] = useState('');
  const [externalInput, setExternalInput] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const helper = useMemo(() => new EmojiHelper(), []);

  const botEmojis = useMemo(() => bootstrap.botEmojis || [], [bootstrap.botEmojis]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const q = search.trim().toLowerCase();
  const packCounts = useMemo(
    () => ({
      normal: botEmojis.filter(
        (e) => !e.name.toLowerCase().endsWith('_white') && !e.name.toLowerCase().endsWith('_rainbow')
      ).length,
      white: botEmojis.filter((e) => e.name.toLowerCase().endsWith('_white')).length,
      rainbow: botEmojis.filter((e) => e.name.toLowerCase().endsWith('_rainbow')).length,
      all: botEmojis.length,
    }),
    [botEmojis]
  );
  const filteredBotByPack = botEmojis.filter((e) => {
    const n = e.name.toLowerCase();
    if (botPack === 'white') return n.endsWith('_white');
    if (botPack === 'rainbow') return n.endsWith('_rainbow');
    if (botPack === 'normal') return !n.endsWith('_white') && !n.endsWith('_rainbow');
    return true;
  });
  const filteredBot = q
    ? filteredBotByPack.filter((e) => e.name.toLowerCase().includes(q))
    : filteredBotByPack;
  const filteredServer = q
    ? serverEmojis.filter((e) => e.name.toLowerCase().includes(q))
    : serverEmojis;

  const verifyExternal = async () => {
    const raw = externalInput.trim();
    if (!raw) return;
    setVerifying(true);
    setVerifyError(null);
    try {
      const res = await fetch('/api/emojis/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: raw }),
      });
      const data = (await res.json()) as {
        exists?: boolean;
        formatted?: string;
        error?: string;
      };
      if (!res.ok || !data.exists || !data.formatted) {
        setVerifyError(data.error || t('emoji.not_found'));
        return;
      }
      onChange(data.formatted);
      setExternalInput('');
      setOpen(false);
    } catch {
      setVerifyError(t('emoji.not_found'));
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div
      ref={boxRef}
      onMouseDown={(e) => e.stopPropagation()}
      onDragStart={(e) => e.stopPropagation()}
      className="relative inline-block"
    >
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex h-8 items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-xs hover:border-[var(--border-strong)]"
      >
        {value ? <EmojiDisplay value={value} size={20} /> : <Smile className="w-4 h-4 text-[var(--text-muted)]" />}
        <span className="text-[11px] text-[var(--text-secondary)]">{t('emoji.btn_label')}</span>
      </button>

      {open && (
        <div className="absolute left-0 z-50 mt-1.5 w-96 max-w-[92vw] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3 shadow-2xl space-y-2.5">
          <div className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setActiveTab('bot')}
              className={`flex-1 rounded-md px-2 py-1 font-medium transition ${
                activeTab === 'bot' ? 'leon-btn-primary' : 'text-[var(--text-secondary)]'
              }`}
            >
              {t('emoji.tab_bot')} ({botEmojis.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('server')}
              className={`flex-1 rounded-md px-2 py-1 font-medium transition ${
                activeTab === 'server' ? 'leon-btn-primary' : 'text-[var(--text-secondary)]'
              }`}
            >
              {t('emoji.tab_server')} ({serverEmojis.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('external')}
              className={`flex-1 rounded-md px-2 py-1 font-medium transition ${
                activeTab === 'external' ? 'leon-btn-primary' : 'text-[var(--text-secondary)]'
              }`}
            >
              {t('emoji.tab_ext')}
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {activeTab !== 'external' && (
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('emoji.search_placeholder')}
                className="flex-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs outline-none focus:border-[var(--accent)]"
              />
            )}
            {value && (
              <button
                type="button"
                onClick={() => {
                  onChange(undefined);
                  setOpen(false);
                }}
                title={t('emoji.clear')}
                className="ml-auto inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] px-2 py-1 text-[11px] text-[var(--text-secondary)] hover:text-red-400"
              >
                <X className="w-3.5 h-3.5" />
                <span>{t('emoji.clear')}</span>
              </button>
            )}
          </div>

          {activeTab === 'bot' && (
            <div className="space-y-2">
              <div className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5 text-[10px]">
                {(['normal', 'white', 'rainbow', 'all'] as const).map((pack) => (
                  <button
                    key={pack}
                    type="button"
                    onClick={() => setBotPack(pack)}
                    className={`flex-1 rounded-md px-2 py-1 font-medium transition ${
                      botPack === pack
                        ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {t(`emoji.pack_${pack}` as Parameters<typeof t>[0])} ({packCounts[pack]})
                  </button>
                ))}
              </div>
              {filteredBot.length > 0 ? (
                <div className="grid max-h-60 grid-cols-6 gap-1.5 overflow-y-auto pr-0.5">
                  {filteredBot.map((emoji) => (
                    <button
                      key={emoji.id}
                      type="button"
                      title={`:${emoji.name}:`}
                      onClick={() => {
                        onChange(helper.formatCustom(emoji.id, emoji.name, emoji.animated));
                        setOpen(false);
                      }}
                      className={`flex h-11 w-11 items-center justify-center rounded-lg border transition ${
                        emoji.name.toLowerCase().endsWith('_white')
                          ? 'border-[#3f4147] bg-[#1e1f22] hover:border-[var(--accent)]'
                          : 'border-transparent hover:border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)]'
                      }`}
                    >
                      <img src={emoji.url} alt={emoji.name} className="h-7 w-7 object-contain" />
                    </button>
                  ))}
                </div>
              ) : (
                <div className="text-[11px] text-[var(--text-muted)] py-4 text-center">
                  {t('emoji.empty_bot')}
                </div>
              )}
            </div>
          )}

          {activeTab === 'server' && (
            <div className="space-y-1">
              {filteredServer.length > 0 ? (
                <div className="grid max-h-60 grid-cols-6 gap-1.5 overflow-y-auto pr-0.5">
                  {filteredServer.map((emoji) => (
                    <button
                      key={emoji.id}
                      type="button"
                      title={`:${emoji.name}:`}
                      onClick={() => {
                        onChange(helper.formatCustom(emoji.id, emoji.name, emoji.animated));
                        setOpen(false);
                      }}
                      className="flex h-11 w-11 items-center justify-center rounded-lg border border-transparent hover:border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)]"
                    >
                      <img src={emoji.url} alt={emoji.name} className="h-7 w-7 object-contain" />
                    </button>
                  ))}
                </div>
              ) : (
                <div className="text-[11px] text-[var(--text-muted)] py-4 text-center">
                  {t('emoji.empty_server')}
                </div>
              )}
            </div>
          )}

          {activeTab === 'external' && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    {t('emoji.external_title')}
                  </span>
                  <span className="text-[9px] text-[var(--accent-light)] font-medium">
                    {t('emoji.external_hint')}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={externalInput}
                    onChange={(e) => {
                      setExternalInput(e.target.value);
                      setVerifyError(null);
                    }}
                    placeholder="ID or <:name:id>"
                    className="flex-1 min-w-0 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 font-mono text-[11px] outline-none focus:border-[var(--accent)]"
                  />
                  <button
                    type="button"
                    disabled={verifying || !externalInput.trim()}
                    onClick={verifyExternal}
                    className="leon-btn-primary inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold disabled:opacity-45"
                  >
                    {verifying ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Check className="w-3 h-3" />
                    )}
                    <span>{t('emoji.verify_btn')}</span>
                  </button>
                </div>
                {verifyError && (
                  <div className="text-[10px] text-red-400">{verifyError}</div>
                )}
              </div>

              <div className="space-y-1 border-t border-[var(--border-subtle)] pt-2">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  {t('emoji.standard_title')}
                </div>
                <div className="grid grid-cols-8 gap-1">
                  {STANDARD_EMOJIS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => {
                        onChange(em);
                        setOpen(false);
                      }}
                      className="flex h-7 w-7 items-center justify-center rounded-md text-sm hover:bg-[var(--bg-elevated)]"
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}