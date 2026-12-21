import type { RuleId } from './engine';
import { localeData } from './locales';

export interface Copy {
  badge: string;
  headline: string;
  ad: string;
  results: string;
  paste: string;
  clear: string;
  edit: string;
  placeholder: string;
  company: string;
  url: string;
  optional: string;
  examples: string;
  analyze: string;
  privacy: string;
  paid: string;
  search: string;
  noLanguages: string;
  language: string;
  lightMode: string;
  darkMode: string;
  help: string;
  close: string;
  pasteError: string;
  emptyTitle: string;
  emptyHint: string;
  high: string;
  suspicious: string;
  clearRisk: string;
  insufficient: string;
  warningSigns: string;
  caution: string;
  adviceClear: string;
  adviceInsufficient: string;
  helpText: string;
  paidBank: string;
  paidEvidence: string;
  paidReport: string;
  exampleRisk: string;
  exampleLegit: string;
  rules: Record<RuleId, [string, string]>;
}

export const languages: { code: string; name: string; english: string; rtl: boolean }[] = [
  { code: 'en', name: 'English', english: 'English', rtl: false },
  { code: 'es', name: 'Español', english: 'Spanish', rtl: false },
  { code: 'fr', name: 'Français', english: 'French', rtl: false },
  { code: 'de', name: 'Deutsch', english: 'German', rtl: false },
  { code: 'ar', name: 'العربية', english: 'Arabic', rtl: true },
  { code: 'hi', name: 'हिन्दी', english: 'Hindi', rtl: false },
  { code: 'pt', name: 'Português', english: 'Portuguese', rtl: false },
  { code: 'zh', name: '中文', english: 'Chinese', rtl: false },
  { code: 'ja', name: '日本語', english: 'Japanese', rtl: false },
  { code: 'ko', name: '한국어', english: 'Korean', rtl: false },
  { code: 'ru', name: 'Русский', english: 'Russian', rtl: false },
  { code: 'tr', name: 'Türkçe', english: 'Turkish', rtl: false },
  { code: 'it', name: 'Italiano', english: 'Italian', rtl: false },
  { code: 'id', name: 'Bahasa Indonesia', english: 'Indonesian', rtl: false },
  { code: 'nl', name: 'Nederlands', english: 'Dutch', rtl: false },
  { code: 'pl', name: 'Polski', english: 'Polish', rtl: false },
  { code: 'vi', name: 'Tiếng Việt', english: 'Vietnamese', rtl: false },
  { code: 'fa', name: 'فارسی', english: 'Persian', rtl: true },
  { code: 'ur', name: 'اردو', english: 'Urdu', rtl: true },
  { code: 'sv', name: 'Svenska', english: 'Swedish', rtl: false },
];

export const translations: Record<string, Copy> = localeData;
