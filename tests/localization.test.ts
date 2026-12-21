import { test } from 'node:test'
import assert from 'node:assert/strict'
import { languages, translations } from '../src/i18n'
import { analyze } from '../src/engine'

test('Language order and writing direction', () => {
  assert.deepEqual(languages.map(l => l.code), 'en es fr de ar hi pt zh ja ko ru tr it id nl pl vi fa ur sv'.split(' '))
  assert.deepEqual(languages.filter(l => l.rtl).map(l => l.code), ['ar', 'fa', 'ur'])
  assert.deepEqual(Object.keys(translations).sort(), languages.map(l => l.code).sort())
})

for (const {code, name} of languages) {
  const ui = translations[code]
  test(code + ' has complete interface copy, evidence explanations and intact text', () => {
    assert.ok(!/[?\uFFFD]/.test(name))
    assert.deepEqual(Object.keys(ui).sort(), Object.keys(translations.en).sort())
    assert.deepEqual(Object.keys(ui.rules).sort(), Object.keys(translations.en.rules).sort())
    assert.equal(Object.keys(ui.rules).length, 16)
    assert.equal(ui.headline.split('|').length, 2)
    const reasons = Object.values(ui.rules).map(([, reason]) => reason)
    assert.equal(new Set(reasons).size, 16)
    for (const [key, value] of Object.entries(ui)) {
      if (key === 'rules') continue
      assert.equal(typeof value, 'string')
      assert.ok(value.trim().length > 0 && !/\?{3}|\uFFFD/.test(value), key)
    }
    for (const [title, reason] of Object.values(ui.rules)) {
      assert.ok(title.trim() && reason.trim() && reason !== title)
      assert.doesNotMatch(title + reason, /\?{3}|\uFFFD/)
    }
  })
  test(code + ' example offers distinguish fees and time pressure from ordinary hiring', () => {
    const risk = analyze({ text: ui.exampleRisk })
    const legit = analyze({ text: ui.exampleLegit })
    assert.equal(legit.risk, 'clear', JSON.stringify(legit))
    assert.equal(risk.risk, 'high', JSON.stringify(risk))
    const triggered = risk.findings.map(item => item.id)
    assert.ok(triggered.includes('upfront'), JSON.stringify(triggered))
    for (const { evidence } of risk.findings) {
      assert.ok(evidence.length > 0)
      for (const { field, start, end } of evidence) {
        assert.equal(field, 'text')
        assert.ok(start >= 0 && start < end && end <= ui.exampleRisk.length)
        assert.ok(ui.exampleRisk.slice(start, end).trim())
      }
    }
  })
}
