import { segments } from './components/TextField.jsx'

// Keep the preview bounded even for a long paste.
export function inspect(value) {
  let count = 0,
    points = 0
  const preview = []
  for (const { segment } of segments.segment(value)) {
    count++
    const codes = []
    for (const character of segment) {
      points++
      if (count <= 12 && codes.length < 8)
        codes.push(
          'U+' +
            character
              .codePointAt(0)
              .toString(16)
              .toUpperCase()
              .padStart(4, '0'),
        )
    }
    if (count <= 12) preview.push({ segment, codes })
  }
  return { count, points, preview }
}
