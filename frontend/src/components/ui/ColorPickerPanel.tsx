'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, Palette, RotateCcw } from 'lucide-react';

export interface HsvColor {
  h: number;
  s: number;
  v: number;
}

const PRESET_SWATCHES = [
  '#5865f2',
  '#2563eb',
  '#3b82f6',
  '#06b6d4',
  '#10b981',
  '#248046',
  '#22c55e',
  '#eab308',
  '#f59e0b',
  '#f97316',
  '#ef4444',
  '#f43f5e',
  '#ec4899',
  '#a855f7',
  '#6366f1',
  '#71717a',
];

export class ColorMath {
  static normalizeHex(raw: string, fallback = '#2563eb'): string {
    const cleaned = raw.trim().replace(/^#/, '');
    if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
      return `#${cleaned.toLowerCase()}`;
    }
    if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
      const expanded = cleaned
        .split('')
        .map((c) => `${c}${c}`)
        .join('');
      return `#${expanded.toLowerCase()}`;
    }
    return fallback;
  }

  static hexToHsv(hex: string): HsvColor {
    const safe = ColorMath.normalizeHex(hex).slice(1);
    const r = Number.parseInt(safe.slice(0, 2), 16) / 255;
    const g = Number.parseInt(safe.slice(2, 4), 16) / 255;
    const b = Number.parseInt(safe.slice(4, 6), 16) / 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const delta = max - min;

    let h = 0;
    if (delta !== 0) {
      if (max === r) {
        h = ((g - b) / delta) % 6;
      } else if (max === g) {
        h = (b - r) / delta + 2;
      } else {
        h = (r - g) / delta + 4;
      }
      h *= 60;
      if (h < 0) h += 360;
    }

    const s = max === 0 ? 0 : delta / max;
    const v = max;
    return { h, s: s * 100, v: v * 100 };
  }

  static hsvToHex(h: number, s: number, v: number): string {
    const hue = ((h % 360) + 360) % 360;
    const sat = Math.max(0, Math.min(100, s)) / 100;
    const val = Math.max(0, Math.min(100, v)) / 100;

    const c = val * sat;
    const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
    const m = val - c;

    let r1 = 0;
    let g1 = 0;
    let b1 = 0;

    if (hue < 60) {
      r1 = c;
      g1 = x;
    } else if (hue < 120) {
      r1 = x;
      g1 = c;
    } else if (hue < 180) {
      g1 = c;
      b1 = x;
    } else if (hue < 240) {
      g1 = x;
      b1 = c;
    } else if (hue < 300) {
      r1 = x;
      b1 = c;
    } else {
      r1 = c;
      b1 = x;
    }

    const toHex = (n: number) =>
      Math.round((n + m) * 255)
        .toString(16)
        .padStart(2, '0');
    return `#${toHex(r1)}${toHex(g1)}${toHex(b1)}`;
  }
}

interface ColorPickerPanelProps {
  value?: string;
  onChange: (hex: string) => void;
  disabled?: boolean;
  defaultColor?: string;
}

export function ColorPickerPanel({
  value,
  onChange,
  disabled = false,
  defaultColor = '#2563eb',
}: ColorPickerPanelProps) {
  const safeHex = ColorMath.normalizeHex(value || defaultColor, defaultColor);
  const [open, setOpen] = useState(false);
  const [hexInput, setHexInput] = useState(safeHex);
  const containerRef = useRef<HTMLDivElement>(null);
  const svBoxRef = useRef<HTMLDivElement>(null);
  const hueBarRef = useRef<HTMLDivElement>(null);

  const hsv = ColorMath.hexToHsv(safeHex);
  const huePureHex = ColorMath.hsvToHex(hsv.h, 100, 100);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setHexInput(safeHex));
    return () => cancelAnimationFrame(frame);
  }, [safeHex]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const pickSvAtPointer = (clientX: number, clientY: number) => {
    const rect = svBoxRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const s = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)) * 100;
    const v = (1 - Math.max(0, Math.min(1, (clientY - rect.top) / rect.height))) * 100;
    const nextHex = ColorMath.hsvToHex(hsv.h, s, v);
    setHexInput(nextHex);
    onChange(nextHex);
  };

  const pickHueAtPointer = (clientX: number) => {
    const rect = hueBarRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const h = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)) * 359.9;
    const nextHex = ColorMath.hsvToHex(h, hsv.s, hsv.v);
    setHexInput(nextHex);
    onChange(nextHex);
  };

  return (
    <div
      ref={containerRef}
      onMouseDown={(e) => e.stopPropagation()}
      onDragStart={(e) => e.stopPropagation()}
      className="relative inline-block"
    >
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen(!open)}
        className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-mono text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-45 transition"
      >
        <span
          style={{ backgroundColor: safeHex }}
          className="h-3.5 w-3.5 rounded-full ring-1 ring-white/25 shrink-0"
        />
        <span>{safeHex.toUpperCase()}</span>
        <Palette className="w-3.5 h-3.5 text-[var(--text-muted)]" />
      </button>

      {open && !disabled && (
        <div className="absolute left-0 top-full z-50 mt-2 w-64 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3.5 shadow-2xl space-y-3">
          <div
            ref={svBoxRef}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              pickSvAtPointer(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (e.buttons === 1) {
                pickSvAtPointer(e.clientX, e.clientY);
              }
            }}
            style={{ backgroundColor: huePureHex }}
            className="relative h-36 w-full cursor-crosshair overflow-hidden rounded-lg border border-[var(--border-subtle)] select-none touch-none"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-white to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-black to-transparent" />
            <div
              style={{
                left: `${hsv.s}%`,
                top: `${100 - hsv.v}%`,
                backgroundColor: safeHex,
              }}
              className="pointer-events-none absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow"
            />
          </div>

          <div
            ref={hueBarRef}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              pickHueAtPointer(e.clientX);
            }}
            onPointerMove={(e) => {
              if (e.buttons === 1) {
                pickHueAtPointer(e.clientX);
              }
            }}
            style={{
              background:
                'linear-gradient(to right, #ef4444, #eab308, #22c55e, #06b6d4, #3b82f6, #a855f7, #ec4899, #ef4444)',
            }}
            className="relative h-3 w-full cursor-ew-resize rounded-full border border-[var(--border-subtle)] select-none touch-none"
          >
            <div
              style={{ left: `${(hsv.h / 360) * 100}%` }}
              className="pointer-events-none absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[var(--bg-base)] shadow"
            />
          </div>

          <div className="grid grid-cols-8 gap-1.5">
            {PRESET_SWATCHES.map((swatch) => {
              const selected = safeHex === swatch.toLowerCase();
              return (
                <button
                  key={swatch}
                  type="button"
                  onClick={() => {
                    setHexInput(swatch);
                    onChange(swatch);
                  }}
                  style={{ backgroundColor: swatch }}
                  className={`flex h-5 w-5 items-center justify-center rounded-md transition hover:scale-110 ${
                    selected ? 'ring-2 ring-white ring-offset-1 ring-offset-[var(--bg-surface)]' : ''
                  }`}
                >
                  {selected && <Check className="w-3 h-3 text-white drop-shadow" />}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 pt-1 border-t border-[var(--border-subtle)]">
            <input
              type="text"
              value={hexInput}
              maxLength={7}
              onChange={(e) => {
                const raw = e.target.value;
                setHexInput(raw);
                const cleaned = raw.trim().replace(/^#/, '');
                if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
                  onChange(`#${cleaned.toLowerCase()}`);
                }
              }}
              onBlur={() => setHexInput(safeHex)}
              className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
            />
            <button
              type="button"
              onClick={() => {
                setHexInput(defaultColor);
                onChange(defaultColor);
              }}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}