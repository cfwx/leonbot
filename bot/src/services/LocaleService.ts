import type { GuildDocument, SupportedLocale } from '../types/domain.js';
import { enDictionary } from '../i18n/en.js';
import { ptDictionary } from '../i18n/pt.js';
import { esDictionary } from '../i18n/es.js';

type TranslationKey = keyof typeof enDictionary;

export class LocaleService {
  private readonly dictionaries: Record<SupportedLocale, Record<TranslationKey, string>> = {
    en: enDictionary,
    pt: ptDictionary,
    es: esDictionary,
  };

  resolve(rawLocale?: string | null, fallback: SupportedLocale = 'en'): SupportedLocale {
    if (!rawLocale) {
      return fallback;
    }
    const normalized = rawLocale.toLowerCase();
    if (normalized.startsWith('pt')) return 'pt';
    if (normalized.startsWith('es')) return 'es';
    if (normalized.startsWith('en')) return 'en';
    return 'en';
  }

  fromGuildAndUser(
    userLocale?: string | null,
    guildLocale?: string | null,
    guildConfig?: Pick<GuildDocument, 'autoLocale' | 'defaultLocale'>
  ): SupportedLocale {
    if (guildConfig && !guildConfig.autoLocale) {
      return guildConfig.defaultLocale;
    }
    if (userLocale) {
      return this.resolve(userLocale, 'en');
    }
    if (guildLocale) {
      return this.resolve(guildLocale, 'en');
    }
    return guildConfig?.defaultLocale || 'en';
  }

  t(locale: SupportedLocale, key: TranslationKey, vars?: Record<string, string | number>): string {
    const dict = this.dictionaries[locale] || this.dictionaries.en;
    let text: string = dict[key] || this.dictionaries.en[key];
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        text = text.replaceAll(`{${k}}`, String(v));
      }
    }
    return text;
  }
}
