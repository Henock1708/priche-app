// English first, French second. The phone's language decides; the header button switches.
import { getLocales } from 'expo-localization';
import { fr } from './i18n.fr';

export type Lang = 'en' | 'fr';
const detect = (): Lang => {
  try {
    if (typeof window !== 'undefined' && window.location?.search?.includes('lang=fr')) return 'fr';
    return getLocales()[0]?.languageCode === 'fr' ? 'fr' : 'en';
  } catch { return 'en'; }
};
let lang: Lang = detect();
const listeners = new Set<() => void>();
export const getLang = () => lang;
export const setLang = (l: Lang) => { lang = l; listeners.forEach((f) => f()); };
export const onLang = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
export const locale = () => (lang === 'fr' ? 'fr-BE' : 'en-GB');

// t('Sign in') → 'Se connecter' in French. Unknown texts stay in English.
// {name} placeholders: t('Hi {name}', { name: 'Leo' })
export function t(s: string, vars?: Record<string, string | number>): string {
  let out = lang === 'fr' ? fr[s] ?? s : s;
  if (vars) for (const [k, v] of Object.entries(vars)) out = out.split(`{${k}}`).join(String(v));
  return out;
}
