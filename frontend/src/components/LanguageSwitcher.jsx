import { useLanguage } from '../context/LanguageContext.jsx';
import { LANGUAGES } from '../i18n/translations.js';

// A tiny EN / मराठी toggle. Renders as a dropdown so it stays compact
// wherever it's placed (top-right of the login card, or in the navbar).
export default function LanguageSwitcher({ className = '', style }) {
  const { language, setLanguage, t } = useLanguage();

  return (
    <select
      className={`language-switcher ${className}`}
      value={language}
      onChange={(e) => setLanguage(e.target.value)}
      aria-label={t('common.language')}
      style={{
        appearance: 'auto',
        border: '1px solid var(--line-soft, #dcdfdb)',
        borderRadius: 8,
        padding: '6px 10px',
        fontSize: 13,
        fontWeight: 600,
        background: '#fff',
        color: '#123f31',
        cursor: 'pointer',
        ...style,
      }}
    >
      {LANGUAGES.map((l) => (
        <option key={l.code} value={l.code}>
          {l.short}
        </option>
      ))}
    </select>
  );
}
