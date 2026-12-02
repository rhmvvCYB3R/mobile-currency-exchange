import { en, TranslationDict } from './en';
import { pl } from './pl';

export type LanguageCode = 'en' | 'pl';

export const translations: Record<LanguageCode, TranslationDict> = {
  en,
  pl,
};

export function translateError(lang: LanguageCode, code?: string, fallbackMessage?: string): string {
  const dict = translations[lang].errors;
  if (code && code in dict) {
    return dict[code as keyof typeof dict];
  }
  return fallbackMessage || dict.UNKNOWN;
}
