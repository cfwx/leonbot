'use client';

import React from 'react';
import { BackgroundStyle, SeasonalEffect } from '@/lib/types/domain';

interface BackgroundEffectsProps {
  bgStyle: BackgroundStyle;
  customWallpaper: string;
  wallpaperOpacity: number;
  seasonalEffect: SeasonalEffect;
}

const SNOW_FLAKES = Array.from({ length: 28 }, (_, i) => ({
  id: i,
  left: `${(i * 3.6 + (i % 3) * 1.4) % 98}%`,
  size: 2 + (i % 3) * 1.5,
  duration: `${8 + (i % 6) * 2.2}s`,
  delay: `-${(i * 1.3) % 9}s`,
  opacity: 0.25 + (i % 4) * 0.14,
}));

const GARLAND_LIGHTS = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  color: i % 3 === 0 ? '#ef4444' : i % 3 === 1 ? '#10b981' : '#f59e0b',
  delay: `${(i * 0.25) % 2}s`,
}));

export function BackgroundEffects({
  bgStyle,
  customWallpaper,
  wallpaperOpacity,
  seasonalEffect,
}: BackgroundEffectsProps) {
  return (
    <>
      {bgStyle === 'wallpaper' && customWallpaper ? (
        <div className="pointer-events-none fixed inset-0 z-0">
          <div
            style={{
              backgroundImage: `url(${customWallpaper})`,
              opacity: Math.max(0.1, Math.min(0.85, wallpaperOpacity / 100)),
            }}
            className="absolute inset-0 bg-cover bg-center"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/45 to-black/70" />
        </div>
      ) : bgStyle === 'aurora' ? (
        <div className="leon-aurora-backdrop" />
      ) : bgStyle === 'dots' ? (
        <>
          <div className="leon-night-backdrop" />
          <div className="leon-dots-backdrop" />
        </>
      ) : bgStyle === 'minimal' ? (
        <div className="leon-night-backdrop" />
      ) : (
        <>
          <div className="leon-night-backdrop" />
          <div className="leon-grid-backdrop" />
        </>
      )}

      {(seasonalEffect === 'snow' || seasonalEffect === 'christmas') && (
        <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
          {SNOW_FLAKES.map((flake) => (
            <span
              key={flake.id}
              style={{
                left: flake.left,
                width: `${flake.size}px`,
                height: `${flake.size}px`,
                opacity: flake.opacity,
                animationDuration: flake.duration,
                animationDelay: flake.delay,
              }}
              className="leon-snowflake"
            />
          ))}
        </div>
      )}

      {seasonalEffect === 'christmas' && (
        <div className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-between px-4 sm:px-10">
          {GARLAND_LIGHTS.map((light) => (
            <span
              key={light.id}
              style={{
                backgroundColor: light.color,
                boxShadow: `0 0 8px ${light.color}`,
                animationDelay: light.delay,
              }}
              className="leon-garland-dot"
            />
          ))}
        </div>
      )}
    </>
  );
}
