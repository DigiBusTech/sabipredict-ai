'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Locale, TranslationDictionary, SUPPORTED_LANGUAGES, LanguageOption } from './types';
import { translations, en } from './translations';

interface LanguageContextType {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, fallback?: string) => string;
  dictionary: TranslationDictionary;
  supportedLanguages: LanguageOption[];
}

const LanguageContext = createContext<LanguageContextType>({
  locale: 'en',
  setLocale: () => {},
  t: (key: string, fallback?: string) => fallback || key,
  dictionary: en,
  supportedLanguages: SUPPORTED_LANGUAGES,
});

function resolveTranslation(root: TranslationDictionary, key: string): string | undefined {
  let value: unknown = root;
  for (const part of key.split('.')) {
    if (!value || typeof value !== 'object' || !(part in value)) return undefined;
    value = (value as Record<string, unknown>)[part];
  }
  return typeof value === 'string' ? value : undefined;
}

function applyGoogleTranslateCookie(targetLocale: Locale) {
  try {
    if (targetLocale === 'en') {
      document.cookie = 'googtrans=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
      document.cookie = `googtrans=; path=/; domain=${window.location.hostname}; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
    } else {
      const val = `/en/${targetLocale}`;
      document.cookie = `googtrans=${val}; path=/; SameSite=Lax`;
      document.cookie = `googtrans=${val}; path=/; domain=${window.location.hostname}; SameSite=Lax`;
    }

    // Trigger Google Translate <select> combo if already mounted
    const combo = document.querySelector('.goog-te-combo') as HTMLSelectElement | null;
    if (combo) {
      combo.value = targetLocale;
      combo.dispatchEvent(new Event('change'));
    }
  } catch {
    // ignore in restricted environments
  }
}

export function LanguageProvider({
  children,
  initialLocale = 'en',
}: {
  children: React.ReactNode;
  initialLocale?: Locale;
}) {
  const router = useRouter();
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  // Sync preferred locale from localStorage on mount & initialize Google Translate Element for general web translation
  useEffect(() => {
    try {
      const saved = localStorage.getItem('preferred_locale') as Locale | null;
      if (saved && SUPPORTED_LANGUAGES.some((l) => l.code === saved) && saved !== locale) {
        setLocaleState(saved);
        document.cookie = `NEXT_LOCALE=${saved}; path=/; max-age=31536000; SameSite=Lax`;
        document.documentElement.lang = saved;
        applyGoogleTranslateCookie(saved);
      } else {
        applyGoogleTranslateCookie(locale);
      }
    } catch {
      // ignore
    }

    // Load Google Translate widget script once for full-page & dashboard dynamic translation
    const w = window as unknown as {
      googleTranslateElementInit?: () => void;
      google?: { translate?: { TranslateElement?: new (opts: Record<string, unknown>, id: string) => void } };
    };

    if (!document.getElementById('google-translate-script')) {
      w.googleTranslateElementInit = () => {
        if (w.google?.translate?.TranslateElement) {
          new w.google.translate.TranslateElement(
            {
              pageLanguage: 'en',
              includedLanguages: SUPPORTED_LANGUAGES.map((l) => l.code).join(','),
              autoDisplay: false,
            },
            'google_translate_element'
          );
        }
      };

      const script = document.createElement('script');
      script.id = 'google-translate-script';
      script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
      script.async = true;
      document.body.appendChild(script);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setLocale = (newLocale: Locale) => {
    setLocaleState(newLocale);
    try {
      localStorage.setItem('preferred_locale', newLocale);
      document.cookie = `NEXT_LOCALE=${newLocale}; path=/; max-age=31536000; SameSite=Lax`;
      document.documentElement.lang = newLocale;
      applyGoogleTranslateCookie(newLocale);
    } catch {
      // Ignored in restricted iframe/private mode
    }
    router.refresh();
  };

  const dictionary = translations[locale] || en;

  const t = (key: string, fallback?: string): string => {
    return resolveTranslation(dictionary, key) || resolveTranslation(en, key) || fallback || key;
  };

  return (
    <LanguageContext.Provider
      value={{
        locale,
        setLocale,
        t,
        dictionary,
        supportedLanguages: SUPPORTED_LANGUAGES,
      }}
    >
      <div id="google_translate_element" className="hidden" aria-hidden="true" />
      {children}
    </LanguageContext.Provider>
  );
}

export function useTranslation() {
  return useContext(LanguageContext);
}
