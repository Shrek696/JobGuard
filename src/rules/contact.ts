import type { Evidence, RuleId } from '../engine';
import { find, normalize, scan } from './matching';

const emailPattern = /(?<![\p{L}\p{N}._%+-])[a-z0-9][a-z0-9._%+-]{0,63}@(?:[\p{L}\p{N}][\p{L}\p{N}-]{0,62}\.){1,12}[\p{L}][\p{L}\p{N}-]{1,62}(?![\p{L}\p{N}-])/giu;
const urlPattern = /(?<![\p{L}\p{N}@._/-])(?:(?:[a-z][a-z0-9+.-]{0,27}:\/\/|(?:javascript|vbscript|data|file):)[^\s<>"'\u0000-\u001f]{1,2048}|(?:[\p{L}\p{N}][\p{L}\p{N}-]{0,62}\.){1,12}[\p{L}][\p{L}\p{N}-]{1,62}(?::[0-9]{1,5})?(?:[/?#][^\s<>"'\u0000-\u001f]{0,2048})?)(?![\p{L}\p{N}-])/giu;
const freeMail = new Set([
  'gmail.com', 'googlemail.com', 'outlook.com', 'hotmail.com', 'live.com', 'msn.com',
  'yahoo.com', 'yahoo.co.uk', 'ymail.com', 'aol.com', 'icloud.com', 'me.com',
  'proton.me', 'protonmail.com', 'pm.me', 'gmx.net', 'web.de', 'mail.ru', 'yandex.ru',
  'qq.com', '163.com', '126.com', 'naver.com', 'daum.net', 'orange.fr', 'uol.com.br',
]);
const shorteners = new Set([
  'bit.ly', 'tinyurl.com', 't.co', 'cutt.ly', 'rebrand.ly', 'ow.ly', 'rb.gy',
  'is.gd', 'shorturl.at', 'buff.ly', 'lnkd.in', 'tiny.cc', 'goo.gl', 't.ly',
]);
const hiringLocalPart = /(?:^|[.\-_])(?:hr|jobs?|careers?|hiring|recruit(?:ment|ing|er)?|talent|recrutement|reclutamiento|recrutamento|rekrutacja|rekrytering|personal)(?:$|[.\-_+])/i;
const hostedApplication = /(?:^|\.)(?:greenhouse\.io|lever\.co|myworkdayjobs\.com|workday\.com|ashbyhq\.com|indeed\.com|smartrecruiters\.com|teamtailor\.com|workable\.com|bamboohr\.com|jobvite\.com|successfactors\.com|icims\.com)$/i;
const closePunctuation = /[.,;:!?\])}。！？、，؛]+$/u;

function parseAddress(candidate: string): URL | undefined {
  try {
    const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(candidate)
      || /^(?:javascript|vbscript|data|file|mailto|about|blob):/i.test(candidate);
    return new URL(hasScheme ? candidate : `https://${candidate}`);
  } catch {
    return undefined;
  }
}

function isWithin(host: string, domain: string): boolean {
  return host === domain || host.endsWith(`.${domain}`);
}

function isMixedScript(host: string): boolean {
  if (!host) return false;
  return host.split('.').some((label) => /[a-z]/i.test(label)
    && /[\p{Script=Cyrillic}\p{Script=Greek}]/u.test(label));
}

// Check spelling and structure only. These heuristics do not establish ownership.
function disguisedHost(host: string, brand: string): boolean {
  const labels = host.split('.');
  const suffixLength = /^(?:co|com|net|org|ac)$/u.test(labels.at(-2) ?? '') && labels.at(-1)?.length === 2 ? 2 : 1;
  const root = labels.at(-1 - suffixLength) ?? '';
  const subdomains = labels.slice(0, -1 - suffixLength);
  if (subdomains.slice(1).some(label => /^(?:com|net|org|edu|gov)$/u.test(label))) return true;
  if (!brand) return false;
  const name = root.replace(/-/g, '');
  if (name === brand) return false;
  if (subdomains.some(label => label.replace(/-/g, '') === brand)) return true;
  // Restrict digit substitutions to the claimed name to avoid flagging ordinary numbered sites.
  const comparable = name.replace(/0/g, 'o').replace(/3/g, 'e').replace(/5/g, 's');
  return comparable === brand || comparable.replace(/1/g, 'i') === brand
    || comparable.replace(/1/g, 'l') === brand;
}

function suspiciousAddress(candidate: string, brand: string, domain: string): boolean {
  const parsed = parseAddress(candidate);
  if (!parsed) return false;
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return true;
  if (parsed.username || parsed.password || candidate.includes('\\')) return true;
  const host = parsed.hostname.replace(/\.$/, '');
  if (shorteners.has(host.replace(/^www\./, ''))) return true;
  if (/^\d{1,3}(?:\.\d{1,3}){3}$|^\[/u.test(host)) return true;

  const rawHost = candidate.replace(/^https?:\/\//i, '').split(/[/?#:]/u)[0] ?? '';
  if (isMixedScript(rawHost)) return true;
  if (hostedApplication.test(host) || (domain && isWithin(host, domain))) return false;
  return disguisedHost(host, brand);
}

export function inspectContacts(
  input: { text: string; company?: string; url?: string },
  emit: (id: RuleId, evidence: Evidence) => void,
): void {
  const company = (input.company ?? '').slice(0, 512);
  const declaredSite = find(urlPattern, company)[0]?.value;
  const domain = declaredSite
    ? parseAddress(declaredSite.replace(closePunctuation, ''))?.hostname.replace(/^www\./, '') ?? ''
    : '';
  const brandSource = declaredSite ? company.slice(0, company.indexOf(declaredSite)) : company;
  const brand = normalize(brandSource).value.replace(/\b(?:inc|corp|ltd|llc|ab|gmbh|limited|b\.v|s\.a)\b/g, '')
    .replace(/[^a-z0-9]/g, '');
  const claimed = brand || domain.split('.')[0];
  const safeBrand = claimed.length >= 4 ? claimed : '';
  const pasted = input.text;
  const explicit = (input.url ?? '').slice(0, 2048).trim();
  if (explicit && suspiciousAddress(explicit, safeBrand, domain)) {
    const start = input.url?.indexOf(explicit) ?? 0;
    emit('url', { field: 'url', start, end: start + explicit.length });
  }

  for (const match of find(urlPattern, pasted)) {
    const value = match.value.replace(closePunctuation, '');
    if (suspiciousAddress(value, safeBrand, domain)) {
      emit('url', { field: 'text', start: match.start, end: match.start + value.length });
    }
  }
  const hasRecruitmentContext = Boolean(company) || pasted.length > 0;
  for (const [field, value] of [['text', pasted], ['company', company]] as const) {
    for (const mail of find(emailPattern, value)) {
      const [local = '', host = ''] = mail.value.toLowerCase().split('@');
      const nearby = normalize(value.slice(Math.max(0, mail.start - 110), mail.end + 45)).value;
      const context = scan(nearby, ['contact', 'warning']);
      if (context.get('warning')?.length) continue;
      const recruiter = context.get('contact')?.length || (hasRecruitmentContext && hiringLocalPart.test(local));
      const mismatchedDomain = domain && !isWithin(host, domain) && !hostedApplication.test(host);
      const misleading = isMixedScript(host) || (!hostedApplication.test(host) && disguisedHost(host, safeBrand));
      if (recruiter && (freeMail.has(host) || mismatchedDomain || misleading)) {
        emit('email', { field, start: mail.start, end: mail.end });
      }
    }
  }
}
