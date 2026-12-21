// Run against the local production preview using playwright-cli run-code --filename=tests/desktop.js
async (page) => {
  const assert = (condition, detail) => { if (!condition) throw new Error(detail) }
  const locator = selector => page.locator(selector)
  const click = selector => locator(selector).click()
  const risk = () => locator('#report').getAttribute('data-risk')
  const languages = 'en es fr de ar hi pt zh ja ko ru tr it id nl pl vi fa ur sv'.split(' ')
  const requests = []
  const errors = []
  const onRequest = request => requests.push(request.resourceType())
  const onError = error => errors.push(error.message)
  await page.setViewportSize({width:1672, height:941})
  await page.reload({waitUntil:'networkidle'})
  await page.evaluate(() => document.fonts.ready)
  page.on('request', onRequest)
  page.on('pageerror', onError)

  try {
    assert(await locator('html').getAttribute('lang') === 'en', 'English default')
    assert(await locator('#empty').isVisible(), 'Empty state')
    await click('#analyze')
    assert(await risk() === 'insufficient', 'No content')
    await click('#clear')
    await click('#theme')
    assert(await locator('html').getAttribute('data-theme') === 'light', 'Light mode')
    await click('#theme')
    await click('#help')
    assert(await locator('dialog').isVisible(), 'Help')
    await page.keyboard.press('Escape')
    await click('#paid')
    assert(await locator('#modal-body p').count() === 3, 'Payment guidance')
    await click('#close')
    await click('#language')
    await locator('#search').fill('zzzz')
    assert(await locator('#no-languages').isVisible(), 'Empty search')
    await locator('#search').fill('swedish')
    await page.keyboard.press('Enter')
    assert(await locator('html').getAttribute('lang') === 'sv', 'English search term')
    const issues = []
    for (const [index, code] of languages.entries()) {
      await click('#language')
      await locator('#options button').nth(index).click()
      const dir = ['ar', 'fa', 'ur'].includes(code) ? 'rtl' : 'ltr'
      assert(await locator('html').getAttribute('lang') === code, code + ' selection')
      assert(await locator('html').getAttribute('dir') === dir, code + ' direction')
      await click('#clear')
      await click('#examples')
      await locator('#example-menu button').first().click()
      assert(await risk() === 'high', code + ' risk')
      assert(await locator('#review mark').count() > 0, code + ' evidence')
      await page.evaluate(() => document.fonts.ready)
      const badSizes = await page.evaluate(() => {
        const items = ['#ad-label', '#results-label', '#analyze', '#examples', '#paste',
          '.card-header', '.ad-actions', '#report', '.intro', '#summary', '#paid', 'body']
        return items.filter(selector => {
          const e = document.querySelector(selector)
          return e && e.scrollWidth > e.clientWidth + 3
        })
      })
      if (badSizes.length) issues.push(code + ' overflow ' + badSizes.join(','))
      await locator('summary').first().click()
      assert(await locator('details[open] blockquote').count() >= 1, code + ' expandable quote')
      await click('#examples')
      await locator('#example-menu button').last().click()
      assert(await risk() === 'clear', code + ' ordinary hiring')
      assert(await locator('details').count() === 0, code + ' stale warnings')
    }
    await click('#clear')
    await click('#language')
    await locator('#search').fill('English')
    await page.keyboard.press('Enter')
    const text = '<img src="https://jobguard-test.invalid/check">\nPay a registration fee to start.\nمرحبا हिन्दी test Åäö'
    await locator('#text').fill(text)
    await locator('#company').fill('<strong>Example</strong>')
    await locator('#url').fill('https://careers.example.org@jobguard-test.invalid/')
    await click('#analyze')
    assert(await locator('#review img, #review a, #review script, #warnings a, #warnings img').count() === 0, 'Unsafe markup')
    assert((await locator('#review').textContent()).includes('<img'), 'Input preserved as text')
    assert((await locator('#review').textContent()).includes('<strong>Example</strong>'), 'Company preserved as text')
    assert(await locator('#review .review-field mark').count() > 0, 'URL evidence')
    await click('#edit')
    assert(await locator('#text').inputValue() === text, 'Edit original')
    await locator('#text').fill('just editing')
    assert(await locator('#empty').isVisible(), 'Stale analysis after edit')
    await click('#clear')
    for (const selector of ['#text','#url','#company']) assert(await locator(selector).inputValue() === '', 'Reset ' + selector)
    await locator('#text').fill('a'.repeat(30001))
    await click('#analyze')
    assert(await locator('#feedback').isVisible() && await locator('#report').isHidden(), 'Long input rejected')
    await click('#clear')
    const storage = await page.evaluate(async () => [
      localStorage.length, sessionStorage.length, document.cookie.length,
      (await indexedDB.databases()).length, (await caches.keys()).length, (await navigator.serviceWorker.getRegistrations()).length
    ])
    assert(storage.every(x=>x===0), 'Storage ' + JSON.stringify(storage))
    assert(!requests.length, 'Unexpected requests ' + requests.join(','))
    assert(!errors.length, 'Uncaught errors ' + errors.join(','))
    assert(!issues.length, issues.join(' | '))
    return {languages:languages.length, exampleChecks:40, requestsDuringUse:requests.length, storage, errors, issues}
  } finally {
    page.off('request',onRequest)
    page.off('pageerror',onError)
  }
}
