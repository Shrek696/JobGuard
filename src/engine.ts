import { inspectContacts } from './rules/contact';
import { couldContinue, inspectContent } from './rules/content';
import { normalize, type Span } from './rules/matching';

export type RuleId =
  | 'upfront' | 'earnings' | 'guarantee' | 'agency' | 'crypto' | 'forward' | 'reship'
  | 'tasks' | 'bank' | 'identity' | 'interview' | 'urgency' | 'email' | 'url'
  | 'training' | 'equipment';

export type Evidence = Span & { field: 'text' | 'company' | 'url' };
type Finding = { id: RuleId; evidence: Evidence[] };
type Analysis = { risk: 'high' | 'suspicious' | 'clear' | 'insufficient'; findings: Finding[] };

const weights: Record<RuleId, number> = {
  upfront: 4, earnings: 2, guarantee: 2, agency: 3, crypto: 4, forward: 6, reship: 6,
  tasks: 3, bank: 4, identity: 4, interview: 2, urgency: 2, email: 2, url: 2,
  training: 3, equipment: 3,
};
const paymentRules = new Set<RuleId>(['upfront', 'agency', 'training', 'equipment']);
const linkedRules = new Set<RuleId>(['forward', 'reship', 'tasks']);
const clauseBreak = /[!?。！？۔॥।;；؛\n]+|\.(?=\s|$)/gu;
const fields = { text: 0, company: 1, url: 2 };

export function analyze(input: { text: string; company?: string; url?: string }): Analysis {
  const text = input.text.slice(0, 30_000);
  const normalized = normalize(text);
  const found = new Map<RuleId, Evidence[]>();
  const add = (id: RuleId, evidence: Evidence) => {
    const occurrences = found.get(id) ?? [];
    if (occurrences.length < 6 && !occurrences.some((prior) =>
      prior.field === evidence.field && prior.start === evidence.start && prior.end === evidence.end)) {
      occurrences.push(evidence);
      found.set(id, occurrences);
    }
  };
  const inspect = (start: number, end: number, linked = false) => {
    if (start >= end) return false;
    return inspectContent(normalized.value.slice(start, end), (id, span) => {
      if (linked && !linkedRules.has(id)) return;
      const originalStart = normalized.starts[start + span.start];
      const originalEnd = normalized.ends[start + span.end - 1];
      if (originalStart !== undefined && originalEnd !== undefined) {
        add(id, { field: 'text', start: originalStart, end: originalEnd });
      }
    });
  };

  let start = 0;
  let previous: number | undefined;
  let warningSection = false;
  let warningDocument = false;
  const inspectClause = (end: number, separator: string) => {
    const clause = normalized.value.slice(start, end);
    if (warningDocument || warningSection || !clause.trim()) return;
    let warning = false;
    for (let offset = start; offset < end; offset += 384) {
      warning = inspect(offset, Math.min(end, offset + 512));
      if (offset + 512 >= end || warning) break;
    }
    if (warning) {
      if (start === 0 && separator.includes('\n') && clause.length < 120) warningDocument = true;
      if (clause.trimEnd().endsWith(':')) warningSection = true;
      previous = undefined;
      return;
    }
    if (previous !== undefined && end - previous <= 384 && couldContinue(clause)) {
      inspect(previous, end, true);
    }
    previous = end - start <= 192 && !/\n[^\S\n]*\n/u.test(separator) ? start : undefined;
  };
  for (const boundary of normalized.value.matchAll(clauseBreak)) {
    const end = boundary.index;
    inspectClause(end, boundary[0]);
    if (/\n[^\S\n]*\n/u.test(boundary[0])) warningSection = false;
    start = end + boundary[0].length;
  }
  inspectClause(normalized.value.length, '');
  inspectContacts({ ...input, text: warningDocument ? '' : text }, add);

  const findings = (Object.keys(weights) as RuleId[]).flatMap((id) => {
    const evidence = found.get(id);
    if (!evidence) return [];
    return [{ id, evidence: evidence.sort((a, b) => fields[a.field] - fields[b.field] || a.start - b.start || a.end - b.end) }];
  });
  let score = 0;
  let paymentScore = 0;
  for (const { id } of findings) {
    if (paymentRules.has(id)) paymentScore = Math.max(paymentScore, weights[id]);
    else score += weights[id];
  }
  score += paymentScore;
  if (score >= 6) return { risk: 'high', findings };
  if (findings.length) return { risk: 'suspicious', findings };
  const description = text.split(/\s+/u).filter(word =>
    !/^(?:https?:\/\/|www\.)/iu.test(word) && !(word.includes('@') && word.includes('.'))).join(' ');
  const letters = description.match(/\p{L}/gu)?.length ?? 0;
  return { risk: letters >= 20 ? 'clear' : 'insufficient', findings };
}
