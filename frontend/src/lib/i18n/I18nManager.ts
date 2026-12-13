import { SupportedLocale } from '../types/domain';
import { enWebDictionary } from './dictionaries/en';
import { ptWebDictionary } from './dictionaries/pt';
import { esWebDictionary } from './dictionaries/es';

export type WebTranslationKey = keyof typeof enWebDictionary;

export class I18nManager {
  private readonly dictionaries: Record<SupportedLocale, Record<WebTranslationKey, string>> = {
    en: enWebDictionary,
    pt: ptWebDictionary,
    es: esWebDictionary,
  };

  detectBrowserLocale(): SupportedLocale {
    if (typeof navigator === 'undefined') {
      return 'en';
    }
    const lang = navigator.language.toLowerCase();
    if (lang.startsWith('pt')) return 'pt';
    if (lang.startsWith('es')) return 'es';
    return 'en';
  }

  translate(
    locale: SupportedLocale,
    key: WebTranslationKey,
    vars?: Record<string, string | number>
  ): string {
    let text: string = this.dictionaries[locale]?.[key] || this.dictionaries.en[key] || key;
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        text = text.replaceAll(`{${k}}`, String(v));
      }
    }
    return text;
  }

  formatMonthlyPrice(brlPrice: number, locale: SupportedLocale): string {
    if (brlPrice <= 0) {
      return this.translate(locale, 'plan.free_price');
    }
    if (locale === 'pt') {
      return `R$ ${brlPrice.toFixed(2).replace('.', ',')}/mês`;
    }
    if (locale === 'es') {
      const eur =
        brlPrice === 9.9 ? '1,89' : brlPrice === 19.9 ? '3,79' : (brlPrice / 5.25).toFixed(2).replace('.', ',');
      return `${eur} €/mes`;
    }
    const usd = brlPrice === 9.9 ? '1.99' : brlPrice === 19.9 ? '3.99' : (brlPrice / 5).toFixed(2);
    return `$${usd}/mo`;
  }
}
