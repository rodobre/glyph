import Graphemer from 'graphemer'
const fallback =
  typeof Intl.Segmenter === 'function'
    ? null
    : new (Graphemer.default ?? Graphemer)()
const segmenter = fallback
  ? null
  : new Intl.Segmenter(undefined, { granularity: 'grapheme' })
export function countCharacters(text) {
  return segmenter
    ? Array.from(segmenter.segment(text)).length
    : fallback.countGraphemes(text)
}
