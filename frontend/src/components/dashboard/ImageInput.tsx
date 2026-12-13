'use client';

import React, { useRef, useState } from 'react';
import { Link2, Upload, X } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';

interface ImageInputProps {
  value: string;
  placeholder?: string;
  onChange: (nextUrl: string) => void;
}

const MAX_BYTES = 2 * 1024 * 1024;
const ALLOWED_MIME = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);

export function ImageInput({ value, placeholder, onChange }: ImageInputProps) {
  const { t } = useApp();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isDraftData = value.startsWith('data:image/');

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!ALLOWED_MIME.has(file.type)) {
      setError('PNG, JPEG, WEBP, GIF');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('Max 2MB');
      return;
    }

    setReading(true);
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange(reader.result);
      }
      setReading(false);
    };
    reader.onerror = () => {
      setError('Failed to read image');
      setReading(false);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div
      className="space-y-1.5"
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex flex-wrap items-center gap-2">
        {isDraftData ? (
          <div className="flex flex-1 min-w-[180px] items-center justify-between gap-2 rounded-md border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-2.5 py-1 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <img
                src={value}
                alt="Draft preview"
                className="h-6 w-6 rounded object-cover shrink-0 border border-[var(--border-subtle)]"
              />
              <span className="truncate font-medium text-[var(--text-primary)]">
                {t('dash.draft_image_ready')}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onChange('')}
              className="rounded p-0.5 text-[var(--text-secondary)] hover:text-red-400"
              title="Clear"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="relative flex-1 min-w-[180px]">
            <Link2 className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={value}
              onChange={(e) => {
                setError(null);
                onChange(e.target.value);
              }}
              placeholder={placeholder || t('dash.image_link')}
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-8 pr-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
            />
          </div>
        )}

        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={handleFile}
          className="hidden"
        />

        <button
          type="button"
          disabled={reading}
          onClick={() => fileRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-medium hover:border-[var(--accent)] disabled:opacity-50"
        >
          <Upload className="w-3.5 h-3.5" />
          <span>{reading ? '...' : t('dash.image_upload')}</span>
        </button>
      </div>

      {error && <div className="text-[11px] text-red-400">{error}</div>}
    </div>
  );
}
