import { _electron } from 'playwright-core'
import assert from 'node:assert/strict'
const app = await _electron.launch({
  args: ['desktop/main.cjs', '--glyph-test'],
  timeout: 15000,
})
try {
  const page = await app.firstWindow()
  const field = page.getByRole('textbox', { name: 'Your text' })
  await field.focus({ timeout: 3000 })
  await page.keyboard.type('abc')
  assert.equal(await field.textContent(), 'abc')
  await page.keyboard.press('ControlOrMeta+a')
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Input.imeSetComposition', {
    text: 'にほん',
    selectionStart: 3,
    selectionEnd: 3,
  })
  assert.equal(await field.textContent(), 'にほん')
  await cdp.send('Input.insertText', { text: '日本' })
  assert.equal(await field.textContent(), '日本')
  const ax = (await cdp.send('Accessibility.getFullAXTree')).nodes.find(
    (n) => n.role.value === 'textbox',
  )
  assert.equal(ax.value.value, '日本')
  assert.equal(
    await page.locator('input,textarea,[contenteditable]').count(),
    0,
  )
  console.log(
    'Electron passed',
    await app.evaluate(() => process.versions.electron),
  )
} finally {
  await app.close()
}
