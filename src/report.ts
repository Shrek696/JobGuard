import type { analyze, RuleId } from './engine'
import type { Copy } from './i18n'
import { el, icon, node } from './ui'

type Result = ReturnType<typeof analyze>
type Input = Record<'text' | 'company' | 'url', string>
type Evidence = Result['findings'][number]['evidence'][number]

// Translate UTF-16 offsets directly to text nodes. No pasted text becomes HTML or a link.
function appendRanges(target: HTMLElement, value: string, start: number, end: number, ranges: Evidence[]) {
  let offset = start
  for (const range of ranges) {
    const from = Math.max(range.start, offset)
    const to = Math.min(range.end, end)
    if (to <= from) continue
    target.append(value.slice(offset, from), node('mark', value.slice(from, to)))
    offset = to
  }
  target.append(value.slice(offset, end))
}

export function renderReview(input: Input, result: Result, copy: Copy) {
  const review = el('review')
  review.replaceChildren()
  const evidence = result.findings.flatMap(item => item.evidence).sort((a, b) => a.start - b.start)
  for (const field of ['text', 'company', 'url'] as const) {
    const value = input[field]
    if (!value.trim()) continue
    const ranges = evidence.filter(item => item.field === field)
    if (field !== 'text') {
      const row = node('div')
      row.className = 'review-field'
      const content = node('bdi')
      appendRanges(content, value, 0, value.length, ranges)
      row.append(node('strong', copy[field]), content)
      review.append(row)
      continue
    }
    const body = node('div')
    body.dir = 'auto'
    const firstBreak = value.indexOf('\n')
    let start = 0
    if (firstBreak > 0 && firstBreak <= 72 && value.slice(firstBreak).trim()) {
      const title = node('strong')
      title.className = 'ad-title'
      appendRanges(title, value, 0, firstBreak, ranges)
      body.append(title)
      start = firstBreak + (value[firstBreak + 1] === '\n' ? 2 : 1)
    }
    // Keep paragraph breaks compact without changing offsets into the original ad.
    for (const gap of value.matchAll(/\n{2,}/g)) {
      if (gap.index < start) continue
      appendRanges(body, value, start, gap.index, ranges)
      const spacer = node('span', gap[0])
      spacer.className = 'paragraph-break'
      body.append(spacer)
      start = gap.index + gap[0].length
    }
    appendRanges(body, value, start, value.length, ranges)
    review.append(body)
  }
  review.classList.toggle('long', input.text.length > 300)
  review.scrollTop = 0
}

function warning(id: RuleId, evidence: Evidence[], input: Input, copy: Copy) {
  const details = node('details')
  const [title, reason] = copy.rules[id]
  const summary = node('summary')
  summary.append(icon(id), node('span', title), icon('down'))
  const explanation = node('div')
  explanation.className = 'explanation'
  explanation.append(node('p', reason))
  const seen = new Set<string>()
  for (const item of evidence) {
    const quote = input[item.field].slice(item.start, item.end)
    if (!quote || seen.has(quote)) continue
    seen.add(quote)
    const sample = node('blockquote')
    if (item.field !== 'text') sample.append(node('strong', copy[item.field] + ' '))
    sample.append(node('bdi', quote))
    explanation.append(sample)
  }
  details.append(summary, explanation)
  details.addEventListener('toggle', () => {
    if (!details.open) return
    const list = el('warnings')
    for (const sibling of list.querySelectorAll('details')) {
      if (sibling !== details) sibling.open = false
    }
    list.scrollTop += details.getBoundingClientRect().top - list.getBoundingClientRect().top
  })
  return details
}

export function renderReport(input: Input, result: Result, copy: Copy) {
  const report = el('report')
  const { risk, findings } = result
  el('empty').hidden = true
  report.hidden = false
  report.dataset.risk = risk
  el('risk-icon').replaceChildren(icon(risk))
  el('risk').textContent = risk === 'clear' ? copy.clearRisk : copy[risk]
  const count = el('count')
  count.hidden = findings.length === 0
  const total = findings.length.toLocaleString(document.documentElement.lang)
  const singular = document.documentElement.lang === 'sv' ? 'varningssignal' : 'warning sign'
  count.textContent = count.hidden ? '' : ['en', 'sv'].includes(document.documentElement.lang)
    ? total + ' ' + (findings.length === 1 ? singular : copy.warningSigns.toLowerCase())
    : copy.warningSigns + ' · ' + total
  const list = el('warnings')
  const fieldOrder = { text: 0, company: 1, url: 2 }
  const ordered = [...findings].sort(({evidence: [a]}, {evidence: [b]}) =>
    fieldOrder[a.field] - fieldOrder[b.field] || a.start - b.start)
  list.replaceChildren(...ordered.map(item => warning(item.id, item.evidence, input, copy)))
  list.hidden = !findings.length
  list.scrollTop = 0
  el('advice').textContent = risk === 'insufficient' ? copy.adviceInsufficient
    : risk === 'clear' ? copy.adviceClear : copy.caution
}
