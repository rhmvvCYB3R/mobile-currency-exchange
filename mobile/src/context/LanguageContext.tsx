import React, { createContext, useContext, useEffect, useState } from 'react';
import { LanguageCode, translateError, translations } from '../i18n';
import { TranslationDict } from '../i18n/en';
import { storage } from '../services/storage';

interface LanguageContextValue {
  lang: LanguageCode;
  t: TranslationDict;
  setLanguage: (lang: LanguageCode) => Promise<void>;
  errMsg: (code?: string, fallback?: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<LanguageCode>('en');

  useEffect(() => {
    storage.getLanguage().then((saved) => {
      if (saved) setLang(saved);
    });
  }, []);

  const setLanguage = async (nextLang: LanguageCode) => {
    setLang(nextLang);
    await storage.setLanguage(nextLang);
  };

  return (
    <LanguageContext.Provider
      value={{
        lang,
        t: translations[lang],
        setLanguage,
        errMsg: (code, fallback) => translateError(lang, code, fallback),
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
