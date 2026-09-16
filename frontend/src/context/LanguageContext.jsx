import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { getItem, setItem } from '../services/storage.js';
import { translations, format } from '../i18n/translations.js';

const LanguageContext = createContext(null);

const LANG_KEY = 'dssk_leave_language';
const DEFAULT_LANG = 'en';

// Reads a dot path like 'applyLeave.title' out of a nested object.
function readPath(obj, path) {
  return path.split('.').reduce((acc, part) => (acc == null ? acc : acc[part]), obj);
}

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(DEFAULT_LANG);
  const [loaded, setLoaded] = useState(false);

  // Load any previously-chosen language from persistent storage once, on
  // app start — this is what makes the login page's choice apply across the
  // whole app (and across app restarts) for every role.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const saved = await getItem(LANG_KEY);
        if (active && saved && translations[saved]) {
          setLanguageState(saved);
        }
      } catch {
        // ignore — fall back to default
      } finally {
        if (active) setLoaded(true);
      }
    })();
    return () => { active = false; };
  }, []);

  const setLanguage = useCallback((lang) => {
    if (!translations[lang]) return;
    setLanguageState(lang);
    setItem(LANG_KEY, lang);
  }, []);

  // t('group.key', { placeholder: value }) — falls back to English, then to
  // the raw key, so a missing translation never crashes the UI.
  const t = useCallback((key, vars) => {
    const active = readPath(translations[language], key);
    const fallback = readPath(translations[DEFAULT_LANG], key);
    const raw = active ?? fallback ?? key;
    return format(raw, vars);
  }, [language]);

  const value = useMemo(() => ({ language, setLanguage, t, loaded }), [language, setLanguage, t, loaded]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
}
