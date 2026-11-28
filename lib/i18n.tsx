"use client";

import { createContext, useContext, useEffect, useState } from "react";
import en from "@/locales/en.json";
import pt from "@/locales/pt-BR.json";
import type { Locale } from "@/lib/types";

const STORAGE_KEY = "jesus-life-locale";

const dictionaries: Record<Locale, typeof pt> = {
  "pt-BR": pt,
  en,
};

type I18nValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: typeof pt;
};

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("pt-BR");

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "en" || stored === "pt-BR") setLocaleState(stored);
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = (next: Locale) => {
    setLocaleState(next);
    window.localStorage.setItem(STORAGE_KEY, next);
  };

  return (
    <I18nContext.Provider value={{ locale, setLocale, t: dictionaries[locale] }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nValue {
  const value = useContext(I18nContext);
  if (!value) throw new Error("useI18n must be used within I18nProvider");
  return value;
}
