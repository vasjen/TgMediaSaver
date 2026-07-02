import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import en, { TranslationKey } from './en';
import ru from './ru';

export type Lang = 'en' | 'ru';
export type Theme = 'dark' | 'light';

const TRANSLATIONS: Record<Lang, TranslationKey> = { en, ru };

type I18nContextType = {
  lang: Lang;
  setLang: (l: Lang) => void;
  theme: Theme;
  setTheme: (t: Theme) => void;
  t: TranslationKey;
};

const I18nContext = createContext<I18nContextType>({
  lang: 'en',
  setLang: () => {},
  theme: 'dark',
  setTheme: () => {},
  t: en,
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    return (localStorage.getItem('app_lang') as Lang) || 'en';
  });
  const [theme, setThemeState] = useState<Theme>(() => {
    return (localStorage.getItem('app_theme') as Theme) || 'dark';
  });

  const setLang = (l: Lang) => {
    setLangState(l);
    localStorage.setItem('app_lang', l);
  };

  const setTheme = (t: Theme) => {
    setThemeState(t);
    localStorage.setItem('app_theme', t);
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  return (
    <I18nContext.Provider value={{ lang, setLang, theme, setTheme, t: TRANSLATIONS[lang] }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}
