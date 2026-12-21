import {
  createElement, ArrowRight, BadgeAlert, Banknote, Bitcoin, BriefcaseBusiness, Building2,
  Check, ChevronDown, CircleCheck, CircleHelp, Clipboard, Clock3, CreditCard,
  FileBadge, FileQuestionMark, Globe, GraduationCap, IdCard, Info, KeyRound, Laptop,
  Lightbulb, Link2, ListChecks, LockKeyhole, MailWarning, Moon, Package, Pencil,
  Search, Scan, ScanLine, Shield, ShieldAlert, ShieldCheck, Sun, Trash2, TrendingUp,
  UserRoundX, X, Landmark, Files, Flag, Repeat2,
} from 'lucide'
import type { RuleId } from './engine'

export const el = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T

export function node<K extends keyof HTMLElementTagNameMap>(tag: K, value?: string) {
  const element = document.createElement(tag)
  if (value) element.textContent = value
  return element
}

const icons = {
  arrow: ArrowRight, check: CircleCheck, selected: Check, trash: Trash2, down: ChevronDown,
  globe: Globe, help: CircleHelp, sun: Sun, moon: Moon, briefcase: BriefcaseBusiness,
  shield: ShieldCheck, paste: Clipboard, company: Building2, link: Link2, edit: Pencil,
  bulb: Lightbulb, scan: ScanLine, scanFrame: Scan, info: Info, lock: LockKeyhole,
  close: X, search: Search, high: ShieldAlert, suspicious: BadgeAlert, clear: Shield,
  insufficient: FileQuestionMark, paidBank: Landmark, paidEvidence: Files, paidReport: Flag,
  upfront: CreditCard, earnings: Banknote, guarantee: TrendingUp, agency: FileBadge, crypto: Bitcoin,
  forward: Repeat2, reship: Package, tasks: ListChecks, bank: KeyRound, identity: IdCard,
  interview: UserRoundX, urgency: Clock3, email: MailWarning, url: Link2, training: GraduationCap,
  equipment: Laptop,
} satisfies Record<RuleId | string, typeof Shield>

export function icon(name: keyof typeof icons) {
  return createElement(icons[name], { 'aria-hidden': 'true', 'data-icon': name })
}

export function setupIcons() {
  document.querySelectorAll('i[data-icon]').forEach(item => {
    item.replaceWith(icon(item.getAttribute('data-icon') as keyof typeof icons))
  })
}

export function label(id: string, value: string) {
  el(id).setAttribute('aria-label', value)
  el(id).title = value
}

// Keep translated headings and actions on one line at desktop sizes.
export function fitLabels() {
  const labels = document.querySelectorAll<HTMLElement>('[data-fit], h1, .card-header h2, #analyze span, #examples span, .field input, #paste span')
  for (const item of labels) item.style.removeProperty('font-size')
  for (const item of labels) {
    if (!item.clientWidth) continue
    const style = getComputedStyle(item)
    const span = node('span', item instanceof HTMLInputElement ? item.placeholder : item.textContent ?? '')
    span.className = 'measure'
    span.style.font = style.font
    span.style.letterSpacing = style.letterSpacing
    document.body.append(span)
    const natural = span.getBoundingClientRect().width
    span.remove()
    if (natural > item.clientWidth + 1) {
      item.style.fontSize = Math.max(12, parseFloat(style.fontSize) * item.clientWidth / natural * 0.985) + 'px'
    }
  }
}

export function popup(buttonId: string, panelId: string, onOpen?: () => void) {
  const button = el(buttonId)
  const panel = el(panelId)
  function show(visible: boolean) {
    button.setAttribute('aria-expanded', String(visible))
    panel.hidden = !visible
    if (visible) onOpen?.()
  }
  button.addEventListener('click', () => show(!!panel.hidden))
  document.addEventListener('click', event => {
    if (!button.parentElement!.contains(event.target as Node)) show(false)
  })
  document.addEventListener('focusin', event => {
    if (!button.parentElement!.contains(event.target as Node)) show(false)
  })
  button.parentElement!.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.hidden) {
      event.preventDefault()
      show(false)
      button.focus()
    } else if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
      event.preventDefault()
      if (panel.hidden) show(true)
      const options = Array.from(panel.querySelectorAll<HTMLElement>('input,button'))
      const active = options.indexOf(document.activeElement as HTMLElement)
      const delta = event.key === 'ArrowDown' ? 1 : -1
      options[(active + delta + options.length) % options.length]?.focus()
    }
  })
  return () => {
    show(false)
    button.focus()
  }
}
