import { build } from 'esbuild'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
const js = (
  await build({
    entryPoints: ['web/app.jsx'],
    bundle: true,
    minify: true,
    write: false,
    legalComments: 'inline',
  })
).outputFiles[0].text
mkdirSync('dist', { recursive: true })
writeFileSync(
  'dist/index.html',
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Glyph · Text playground</title><style>${readFileSync('web/style.css')}</style><body><div id="root"></div><script>${js.replace(/<\/script/gi, '<\\/script')}</script></body></html>`,
)
