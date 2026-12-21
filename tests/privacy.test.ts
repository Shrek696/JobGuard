import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

function typescript(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return typescript(path)
    return entry.name.endsWith('.ts') ? [path] : []
  })
}

test('Runtime has no persistence or outbound request APIs', () => {
  for (const file of typescript('src')) {
    const code = readFileSync(file, 'utf8')
    assert.doesNotMatch(code, /\b(localStorage|sessionStorage|indexedDB|sendBeacon|XMLHttpRequest|WebSocket|EventSource|caches|serviceWorker)\b|document\.cookie|\bfetch\s*\(/, file)
  }
})

test('Untrusted content stays out of HTML parsers and navigation', () => {
  for (const file of typescript('src')) {
    const code = readFileSync(file, 'utf8')
    assert.doesNotMatch(code, /\b(innerHTML|outerHTML|insertAdjacentHTML|DOMParser|createContextualFragment|eval)\b|document\.write|window\.open|\.(?:href|src)\s*=(?!=)/, file)
  }
  const html = readFileSync('index.html', 'utf8')
  assert.doesNotMatch(html, /<(?:iframe|form|object|a)\b|(?:src|href)=["'](?:https?:)?\/\//i)
  const controls = html.match(/<(?:textarea|input)\b[^>]*>/gi) ?? []
  assert.equal(controls.length, 4)
  for (const control of controls) {
    assert.match(control, /autocomplete="off"/)
    assert.match(control, /spellcheck="false"/)
  }
})
