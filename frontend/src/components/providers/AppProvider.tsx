'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BackgroundEffects } from '@/components/layout/BackgroundEffects';
import { COMMANDS_CATALOG, FALLBACK_PLANS } from '@/lib/data/commandsCatalog';
import { AppStore } from '@/lib/client/AppStore';
import { I18nManager, WebTranslationKey } from '@/lib/i18n/I18nManager';
import {
  BackgroundStyle,
  BootstrapPayload,
  SeasonalEffect,
  SupportedLocale,
  ThemeMode,
} from '@/lib/types/domain';

interface AppContextValue {
  store: AppStore;
  bootstrap: BootstrapPayload;
  loading: boolean;
  theme: ThemeMode;
  locale: SupportedLocale;
  compactSidebar: boolean;
  planColors: boolean;
  bgStyle: BackgroundStyle;
  customWallpaper: string;
  wallpaperOpacity: number;
  seasonalEffect: SeasonalEffect;
  setTheme: (theme: ThemeMode) => void;
  setLocale: (locale: SupportedLocale) => void;
  setCompactSidebar: (compact: boolean) => void;
  setPlanColors: (enabled: boolean) => void;
  setBgStyle: (style: BackgroundStyle) => void;
  setCustomWallpaper: (dataUrl: string) => void;
  setWallpaperOpacity: (opacity: number) => void;
  setSeasonalEffect: (effect: SeasonalEffect) => void;
  t: (key: WebTranslationKey, vars?: Record<string, string | number>) => string;
  formatPrice: (usdMonthly: number) => string;
  refreshBootstrap: () => Promise<void>;
}

const initialBootstrap: BootstrapPayload = {
  authenticated: false,
  oauthConfigured: false,
  dbOnline: true,
  isAdmin: false,
  isRoot: false,
  user: null,
  plans: FALLBACK_PLANS,
  guilds: [],
  botEmojis: [],
  commands: COMMANDS_CATALOG,
  botInviteUrl: 'https://discord.com/oauth2/authorize?client_id=1581427919882948780&permissions=8&scope=bot%20applications.commands',
  supportServerUrl: 'https://discord.gg/leonbot',
};

const AppContext = createContext<AppContextValue | null>(null);

function applyThemeAttribute(mode: ThemeMode) {
  if (mode === 'system') {
    const prefersLight =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: light)').matches;
    document.documentElement.setAttribute('data-theme', prefersLight ? 'light' : 'dark');
    return;
  }
  document.documentElement.setAttribute('data-theme', mode);
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const store = useMemo(() => new AppStore(), []);
  const i18n = useMemo(() => new I18nManager(), []);

  const [bootstrap, setBootstrap] = useState<BootstrapPayload>(initialBootstrap);
  const [loading, setLoading] = useState(true);
  const [theme, setThemeState] = useState<ThemeMode>('dark');
  const [locale, setLocaleState] = useState<SupportedLocale>('en');
  const [compactSidebar, setCompactSidebarState] = useState(false);
  const [planColors, setPlanColorsState] = useState(true);
  const [bgStyle, setBgStyleState] = useState<BackgroundStyle>('grid');
  const [customWallpaper, setCustomWallpaperState] = useState('');
  const [wallpaperOpacity, setWallpaperOpacityState] = useState(35);
  const [seasonalEffect, setSeasonalEffectState] = useState<SeasonalEffect>('none');

  useEffect(() => {
    const savedTheme = localStorage.getItem('leon_theme');
    const activeTheme: ThemeMode =
      savedTheme === 'light' ||
      savedTheme === 'graphite' ||
      savedTheme === 'system' ||
      savedTheme === 'dark'
        ? savedTheme
        : 'dark';
    applyThemeAttribute(activeTheme);

    const savedLocale = localStorage.getItem('leon_locale') as SupportedLocale | null;
    const activeLocale: SupportedLocale =
      savedLocale === 'en' || savedLocale === 'pt' || savedLocale === 'es'
        ? savedLocale
        : i18n.detectBrowserLocale();

    const activeCompact = localStorage.getItem('leon_sidebar_compact') === 'true';
    const activePlanColors = localStorage.getItem('leon_plan_colors') !== 'false';
    const savedBg = localStorage.getItem('leon_bg_style') as BackgroundStyle | null;
    const activeBg: BackgroundStyle =
      savedBg === 'dots' ||
      savedBg === 'aurora' ||
      savedBg === 'minimal' ||
      savedBg === 'wallpaper' ||
      savedBg === 'grid'
        ? savedBg
        : 'grid';
    const savedWallpaper = localStorage.getItem('leon_custom_wallpaper') || '';
    const savedOpacity = Number(localStorage.getItem('leon_wallpaper_opacity') || '35');
    const savedSeason = localStorage.getItem('leon_seasonal_effect') as SeasonalEffect | null;
    const activeSeason: SeasonalEffect =
      savedSeason === 'snow' || savedSeason === 'christmas' ? savedSeason : 'none';

    const frame = requestAnimationFrame(() => {
      setThemeState(activeTheme);
      setLocaleState(activeLocale);
      setCompactSidebarState(activeCompact);
      setPlanColorsState(activePlanColors);
      setBgStyleState(activeBg);
      setCustomWallpaperState(savedWallpaper);
      setWallpaperOpacityState(Number.isFinite(savedOpacity) ? savedOpacity : 35);
      setSeasonalEffectState(activeSeason);
    });

    router.prefetch('/');
    router.prefetch('/commands');
    router.prefetch('/login');
    router.prefetch('/dash/servers');
    router.prefetch('/dash/profile');

    store
      .loadBootstrap()
      .then((data) => {
        setBootstrap(data);
      })
      .catch(() => null)
      .finally(() => setLoading(false));

    return () => cancelAnimationFrame(frame);
  }, [i18n, router, store]);

  useEffect(() => {
    if (theme !== 'system') return undefined;
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const onChange = () => applyThemeAttribute('system');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [theme]);

  const setTheme = (next: ThemeMode) => {
    setThemeState(next);
    localStorage.setItem('leon_theme', next);
    applyThemeAttribute(next);
  };

  const setLocale = (next: SupportedLocale) => {
    setLocaleState(next);
    localStorage.setItem('leon_locale', next);
  };

  const setCompactSidebar = (next: boolean) => {
    setCompactSidebarState(next);
    localStorage.setItem('leon_sidebar_compact', String(next));
  };

  const setPlanColors = (next: boolean) => {
    setPlanColorsState(next);
    localStorage.setItem('leon_plan_colors', String(next));
  };

  const setBgStyle = (next: BackgroundStyle) => {
    setBgStyleState(next);
    localStorage.setItem('leon_bg_style', next);
  };

  const setCustomWallpaper = (dataUrl: string) => {
    setCustomWallpaperState(dataUrl);
    if (dataUrl) {
      localStorage.setItem('leon_custom_wallpaper', dataUrl);
      setBgStyle('wallpaper');
    } else {
      localStorage.removeItem('leon_custom_wallpaper');
      if (bgStyle === 'wallpaper') {
        setBgStyle('grid');
      }
    }
  };

  const setWallpaperOpacity = (opacity: number) => {
    setWallpaperOpacityState(opacity);
    localStorage.setItem('leon_wallpaper_opacity', String(opacity));
  };

  const setSeasonalEffect = (effect: SeasonalEffect) => {
    setSeasonalEffectState(effect);
    localStorage.setItem('leon_seasonal_effect', effect);
  };

  const refreshBootstrap = async () => {
    const data = await store.loadBootstrap(true);
    setBootstrap(data);
  };

  const t = (key: WebTranslationKey, vars?: Record<string, string | number>) =>
    i18n.translate(locale, key, vars);

  const formatPrice = (usdMonthly: number) => i18n.formatMonthlyPrice(usdMonthly, locale);

  return (
    <AppContext.Provider
      value={{
        store,
        bootstrap,
        loading,
        theme,
        locale,
        compactSidebar,
        planColors,
        bgStyle,
        customWallpaper,
        wallpaperOpacity,
        seasonalEffect,
        setTheme,
        setLocale,
        setCompactSidebar,
        setPlanColors,
        setBgStyle,
        setCustomWallpaper,
        setWallpaperOpacity,
        setSeasonalEffect,
        t,
        formatPrice,
        refreshBootstrap,
      }}
    >
      <div className="leon-stage">
        <BackgroundEffects
          bgStyle={bgStyle}
          customWallpaper={customWallpaper}
          wallpaperOpacity={wallpaperOpacity}
          seasonalEffect={seasonalEffect}
        />
        <div className="relative z-10 min-h-screen flex flex-col">{children}</div>
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
