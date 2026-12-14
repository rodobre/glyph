import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const read = (file) => readFileSync(file, 'utf8')
for (const file of ['index.js', 'GlyphEditor.js', 'count.mjs']) {
  assert.doesNotMatch(
    read('src/' + file),
    /WebView|editor-html|<iframe|contenteditable/i,
  )
}
const { fileMetadata } = JSON.parse(read('dist/metadata.json'))
for (const os of ['android', 'ios']) {
  const bundle = read('dist/' + fileMetadata[os].bundle)
  assert.doesNotMatch(
    bundle,
    /RNCWebView|ReactNativeWebView|react-native-webview|glyph-change|Text playground<\/title>/,
  )
  console.log(os, 'bundle checked')
}
for (const mode of ['system', 'fallback']) {
  if (mode === 'fallback') Intl.Segmenter = undefined
  const { countCharacters } = await import('../src/count.mjs?' + mode)
  for (const [text, n] of [
    ['', 0],
    ['こんにちは', 5],
    ['한', 1],
    ['e\u0301', 1],
    ['👩🏽‍💻', 1],
    ['🇷🇴', 1],
    ['مرحبا', 5],
  ])
    assert.equal(countCharacters(text), n)
  console.log(mode, 'passed')
}
