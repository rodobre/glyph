import { chromium, webkit } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
for (const channel of ['chrome', 'msedge']) {
  const browser = await chromium.launch({ channel })
  try {
    const page = await browser.newPage()
    console.log(channel, browser.version())
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto(pathToFileURL('dist/index.html').href)
    const field = page.getByRole('textbox', { name: 'Your text' })
    const cdp = await page.context().newCDPSession(page)
    const check = async (expected) => {
      assert.equal(await field.textContent(), expected)
      const tree = await cdp.send('Accessibility.getFullAXTree')
      const ax = tree.nodes.find((n) => n.role.value === 'textbox')
      assert.equal(ax.name.value, 'Your text')
      assert.equal(ax.value?.value ?? '', expected)
      assert(ax.properties.find((p) => p.name === 'editable')?.value.value)
      assert.equal(
        await page.locator('input,textarea,[contenteditable]').count(),
        0,
      )
    }
    const key = (k) => page.keyboard.press(k)
    await key('Tab')
    await page.keyboard.type('abc')
    await check('abc')
    await key('ArrowLeft')
    await key('Shift+ArrowLeft')
    assert.deepEqual(
      await field.evaluate((d) => [
        getSelection().toString(),
        d.editContext.selectionStart,
        d.editContext.selectionEnd,
      ]),
      ['b', 2, 1],
    )
    await page.keyboard.type('x')
    await check('axc')
    await key('Control+z')
    await check('abc')
    await key('Control+a')
    const ime = (text) =>
      cdp.send('Input.imeSetComposition', {
        text,
        selectionStart: text.length,
        selectionEnd: text.length,
      })
    await ime('に')
    await check('に')
    await ime('にほん')
    await check('にほん')
    await cdp.send('Input.insertText', { text: '日本' })
    await check('日本')
    await key('Control+z')
    await check('abc')
    await key('Control+Shift+z')
    await check('日本')
    await key('End')
    await page.keyboard.insertText('👨‍👩‍👧‍👦')
    await key('Backspace')
    await check('日本')
    await key('Tab')
    assert.equal(
      await page.evaluate(() => document.activeElement.textContent),
      'Clear',
    )
    await page.getByText('👩🏽‍💻', { exact: true }).click()
    await check('👩🏽‍💻')
    await page.getByText('Unicode inspector').click()
    assert.equal(await page.locator('.tools span').textContent(), '1 character')
    assert.equal(
      await page.locator('.units code').textContent(),
      'U+1F469 U+1F3FD U+200D U+1F4BB',
    )
    await page.getByText('مرحبا', { exact: true }).first().click()
    await check('مرحبا')
    assert.equal(
      await field.evaluate((d) => getComputedStyle(d).direction),
      'rtl',
    )
    await page.addScriptTag({
      path: createRequire(import.meta.url).resolve('axe-core/axe.min.js'),
    })
    const issues = await page.evaluate(async () =>
      (await axe.run()).violations.map((v) => [
        v.id,
        v.nodes.map((n) => n.target),
      ]),
    )
    assert.deepEqual(issues, [])
    await page.setViewportSize({ width: 320, height: 680 })
    await page.emulateMedia({ forcedColors: 'active' })
    await page.getByRole('button', { name: 'Clear' }).click()
    await check('')
    await page.keyboard.insertText('abcdef'.repeat(30))
    assert(await field.evaluate((d) => d.scrollLeft > 0))
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    )
    await key('Home')
    await key('Shift+End')
    await key('Backspace')
    await check('')
    await ime('한')
    await check('한')
    await ime('')
    await check('')
    assert.deepEqual(errors, [])
    console.log('EditContext passed')
  } finally {
    await browser.close()
  }
}
for (const engine of [webkit, chromium]) {
  const b = await engine.launch(engine === webkit ? {} : { channel: 'chrome' })
  try {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    if (engine === chromium)
      await p.addInitScript(() => {
        delete window.EditContext
      })
    await p.goto(pathToFileURL('dist/index.html').href)
    await p.waitForSelector('iframe', { timeout: 3000 })
    const f = p.frames()[1]
    const field = f.getByRole('textbox', { name: 'Your text' })
    const key = (k) => p.keyboard.press(k)
    const check = async (text) => {
      assert.equal(await field.textContent({ timeout: 2000 }), text)
      for (const frame of p.frames())
        assert.equal(
          await frame.locator('input,textarea,[contenteditable]').count(),
          0,
        )
    }
    console.log(engine.name(), b.version())
    await check('')
    await key('Tab')
    await p.keyboard.type('abc')
    await check('abc')
    await key('Control+a')
    await p.keyboard.insertText('日本語')
    await key('Enter')
    await check('日本語')
    await key('Backspace')
    await check('日本')
    await key('Tab')
    assert.equal(
      await p.evaluate(() => document.activeElement.textContent),
      'Clear',
    )
    await key('Shift+Tab')
    assert(await f.evaluate(() => document.hasFocus()))
    await key('Shift+Tab')
    assert(!(await f.evaluate(() => document.hasFocus())))
    await p.getByText('Bună ziua').click()
    await p.keyboard.type('x')
    await check('Bună ziuax')
    await p.getByRole('button', { name: 'Clear' }).click()
    await check('')
    await field.click()
    await p.keyboard.type('test')
    await check('test')
    await f.evaluate(() => {
      const data = new DataTransfer()
      data.setData('text/plain', 'A\nB')
      data.setData('text/html', '<b>bad</b>')
      document.body.dispatchEvent(
        new ClipboardEvent('paste', {
          bubbles: true,
          cancelable: true,
          clipboardData: data,
        }),
      )
    })
    await check('testAB')
    await key('Control+a')
    await key('Backspace')
    await check('')
    await p.keyboard.type('next')
    await check('next')
    if (engine === chromium) {
      const cdp = await p.context().newCDPSession(p)
      await key('Control+a')
      await cdp.send('Input.imeSetComposition', {
        text: 'にほん',
        selectionStart: 3,
        selectionEnd: 3,
      })
      await check('にほん')
      await cdp.send('Input.insertText', { text: '日本' })
      await check('日本')
    }
    for (const frame of p.frames())
      await frame.addScriptTag({
        path: createRequire(import.meta.url).resolve('axe-core/axe.min.js'),
      })
    const issues = await p.evaluate(async () =>
      (await axe.run()).violations.map((v) => [
        v.id,
        v.nodes.map((n) => n.target),
      ]),
    )
    assert.deepEqual(issues, [])
    assert.deepEqual(errors, [])
    console.log('Document editing passed')
  } finally {
    await b.close()
  }
}
