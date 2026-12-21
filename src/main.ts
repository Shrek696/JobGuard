import '@fontsource-variable/dm-sans'
import '@fontsource-variable/montserrat'
import '@fontsource-variable/noto-sans-arabic'
import '@fontsource-variable/noto-sans-devanagari'
import './styles.css'
import './results.css'
import { analyze } from './engine'
import { type Copy, languages, translations } from './i18n'
import { renderReport, renderReview } from './report'
import { el, fitLabels, icon, label, node, popup, setupIcons } from './ui'

const root = document.documentElement
const fields = {
  text: el<HTMLTextAreaElement>('text'),
  company: el<HTMLInputElement>('company'),
  url: el<HTMLInputElement>('url'),
}
const limits = { text: 30000, company: 250, url: 2048 }
const search = el<HTMLInputElement>('search')
const modal = el<HTMLDialogElement>('modal')
let copy = translations.en
let result: ReturnType<typeof analyze> | undefined
let revision = 0

setupIcons()

function readInput() {
  return { text: fields.text.value, company: fields.company.value, url: fields.url.value }
}

function reviewMode(on: boolean) {
  el('editor').hidden = on
  el('review').hidden = el('edit').hidden = !on
  if (!on) el('review').replaceChildren()
}

function edit() {
  reviewMode(false)
  fitLabels()
  fields.text.focus()
}

function feedback(message = '') {
  el('feedback').hidden = !message
  el('feedback').textContent = message
}

function invalidate() {
  revision++
  result = undefined
  feedback()
  el('report').hidden = true
  el('empty').hidden = false
  el('warnings').replaceChildren()
  reviewMode(false)
}

function reset() {
  for (const field of Object.values(fields)) field.value = ''
  invalidate()
}

function checkLengths() {
  for (const id of ['text', 'company', 'url'] as const) {
    const field = fields[id]
    if (field.value.length > limits[id]) {
      field.focus()
      const name = id === 'text' ? copy.ad : copy[id]
      feedback(name + ' · ' + field.value.length + ' / ' + limits[id])
      return false
    }
  }
  feedback()
  return true
}

function run() {
  if (!checkLengths()) return
  const input = readInput()
  result = analyze(input)
  const showText = Object.values(input).some(value => value.trim())
  reviewMode(showText)
  if (showText) renderReview(input, result, copy)
  renderReport(input, result, copy)
}

for (const field of Object.values(fields)) {
  field.addEventListener('input', () => {
    invalidate()
    checkLengths()
  })
  field.addEventListener('keydown', event => {
    if (event instanceof KeyboardEvent && (event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault()
      run()
    }
  })
}
el('analyze').addEventListener('click', run)
el('clear').addEventListener('click', () => { reset(); edit() })
el('edit').addEventListener('click', edit)
el('review').addEventListener('click', () => {
  if (window.getSelection()?.isCollapsed) edit()
})
el('review').addEventListener('keydown', event => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    edit()
  }
})
el('paste').addEventListener('click', async () => {
  const request = ++revision
  try {
    const value = await navigator.clipboard.readText()
    if (revision !== request) return
    if (!value) throw new Error()
    fields.text.value = value
    invalidate()
    edit()
    fields.text.setSelectionRange(0, 0)
    fields.text.scrollTop = 0
    checkLengths()
  } catch {
    if (revision !== request) return
    edit()
    fields.text.select()
    feedback(copy.pasteError)
  }
})
// Drop any retained text and evidence even if the host browser uses a back/forward cache.
window.addEventListener('pagehide', reset)
window.addEventListener('pageshow', event => { if (event.persisted) reset() })

const closeExamples = popup('examples', 'example-menu', () => {
  el('example-menu').querySelector('button')?.focus()
})

function examples() {
  const menu = el('example-menu')
  menu.replaceChildren()
  for (const ad of [copy.exampleRisk, copy.exampleLegit]) {
    const button = node('button')
    button.type = 'button'
    button.append(icon('briefcase'), node('span', ad.split('\n')[0]))
    button.addEventListener('click', () => {
      closeExamples()
      reset()
      fields.text.value = ad
      run()
    })
    menu.append(button)
  }
}

function setTheme(theme: string) {
  const dark = theme === 'dark'
  root.dataset.theme = theme
  label('theme', dark ? copy.lightMode : copy.darkMode)
  el('theme').replaceChildren(icon(dark ? 'sun' : 'moon'))
}

el('theme').addEventListener('click', () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'))

const normalize = (value: string) => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
function filterLanguages() {
  const term = normalize(search.value.trim())
  const options = el('options')
  options.replaceChildren()
  for (const lang of languages) {
    if (!normalize([lang.name, lang.english, lang.code].join(' ')).includes(term)) continue
    const option = node('button')
    option.type = 'button'
    const name = node('bdi', lang.name)
    name.lang = lang.code
    option.append(name)
    if (lang.english !== lang.name) option.append(node('bdi', lang.english))
    if (root.lang === lang.code) {
      option.setAttribute('aria-current', 'true')
      option.append(icon('selected'))
    }
    option.addEventListener('click', () => {
      closeLanguages()
      localize(lang)
    })
    options.append(option)
  }
  el('no-languages').hidden = !!options.childElementCount
  options.scrollTop = 0
}

const closeLanguages = popup('language', 'languages', () => {
  search.value = ''
  filterLanguages()
  search.focus()
})
search.addEventListener('input', filterLanguages)
search.addEventListener('keydown', event => {
  if (event.key === 'Enter' && !event.isComposing) {
    event.preventDefault()
    el('options').querySelector('button')?.click()
  }
})

function localize(language: typeof languages[number]) {
  const { code, name, rtl } = language
  root.lang = code
  root.dir = rtl ? 'rtl' : 'ltr'
  copy = translations[code]
  el('current-language').textContent = name
  label('language', copy.language + ' · ' + name)
  document.querySelectorAll<HTMLElement>('[data-copy]').forEach(item => {
    const key = item.dataset.copy as Exclude<keyof Copy, 'rules'>
    item.textContent = copy[key]
  })
  const [main, emphasis] = copy.headline.split('|')
  el('headline').textContent = main
  el('emphasis').textContent = emphasis
  label('help', copy.help)
  label('clear', copy.clear)
  label('close', copy.close)
  label('review', copy.edit)
  label('edit', copy.edit)
  fields.text.placeholder = copy.placeholder
  search.placeholder = copy.search
  label('search', copy.search)
  for (const key of ['company', 'url'] as const) {
    const placeholder = copy[key] + ' (' + copy.optional + ')'
    fields[key].placeholder = placeholder
    fields[key].setAttribute('aria-label', placeholder)
  }
  feedback()
  setTheme(root.dataset.theme!)
  examples()
  if (result) {
    const input = readInput()
    renderReport(input, result, copy)
    if (!el('review').hidden) renderReview(input, result, copy)
  }
  fitLabels()
  document.fonts.ready.then(fitLabels)
}

function openGuide(kind: 'help' | 'paid') {
  el('modal-heading').textContent = copy[kind]
  const body = el('modal-body')
  body.replaceChildren()
  if (kind === 'help') {
    body.append(node('p', copy.helpText), node('strong', 'JobGuard · DuckGuard Security'))
  } else {
    for (const key of ['paidBank', 'paidEvidence', 'paidReport'] as const) {
      const row = node('div')
      row.append(icon(key), node('p', copy[key]))
      body.append(row)
    }
  }
  modal.showModal()
}
el('help').addEventListener('click', () => openGuide('help'))
el('paid').addEventListener('click', () => openGuide('paid'))
el('close').addEventListener('click', () => modal.close())
modal.addEventListener('click', event => { if (event.target === modal) modal.close() })
window.addEventListener('resize', fitLabels)
localize(languages[0])
