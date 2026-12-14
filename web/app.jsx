import React, { useState, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { TextField, supported } from './components/TextField.jsx'
import { inspect } from './inspect.js'
function Playground() {
  const [value, setValue] = useState(''),
    api = useRef()
  const { count, points, preview } = inspect(value)
  return (
    <main>
      <header>
        <strong>
          <span aria-hidden="true">✳</span> Glyph
        </strong>{' '}
        <span>Text playground</span>
      </header>
      <section>
        <div className="art" aria-hidden="true">
          <i>A</i>
          <i>あ</i>
          <i>한</i>
        </div>
        <div className="eyebrow">MULTILINGUAL TEXT EDITOR</div>
        <h1>Try your keyboard.</h1>
        <p>
          Switch keyboards, try a sample, or explore how Unicode represents
          text.
        </p>
      </section>
      <article aria-label="Editor">
        <div className="meta">
          <span>
            {supported ? 'EditContext available' : 'Document editing'}
          </span>
        </div>
        <TextField
          api={api}
          label="Your text"
          description="Type or paste one line of text. Your text stays on this device."
          onChange={setValue}
        />
        <div className="tools">
          <span>
            {count} character{count === 1 ? '' : 's'}
          </span>
          <button disabled={!value} onClick={() => api.current.set('')}>
            Clear
          </button>
        </div>
      </article>
      <div className="samples">
        <strong>Load sample</strong>
        {[
          ['ja', 'こんにちは'],
          ['ko', '안녕하세요'],
          ['zh-Hans', '你好，世界'],
          ['ro', 'Bună ziua'],
          ['ar', 'مرحبا'],
          ['en', '👩🏽‍💻'],
        ].map(([lang, s]) => (
          <button
            key={lang}
            lang={lang}

            onClick={() => api.current.set(s)}
          >
            {s}
          </button>
        ))}
      </div>
      <details>
        <summary>Unicode inspector</summary>
        <p>
          One visible character can contain several Unicode code points. Try the
          emoji sample to see how they combine.
        </p>
        <p className="metrics">
          {points} code point{points === 1 ? '' : 's'} · {value.length} UTF-16
          unit{value.length === 1 ? '' : 's'}
        </p>
        {count > 0 && (
          <ol className="units">
            {preview.map(({ segment, codes }, i) => (
              <li key={i}>
                <bdi>{segment === ' ' ? '␣' : segment}</bdi>
                <code>{codes.join(' ')}</code>
              </li>
            ))}
          </ol>
        )}
        {count > 12 && <p>Showing the first 12 characters.</p>}
        {preview.some(({ segment }) => [...segment].length > 8) && (
          <p>Only the first eight code points of each character are shown.</p>
        )}
      </details>
      <details>
        <summary>Keyboard shortcuts</summary>
        <p>
          Use Left and Right to move, or hold Shift to select. Home and End jump
          to either end. Tab leaves the field.
        </p>
        <p>
          Use Ctrl (⌘ on Mac) with A to select all, C to copy, X to cut, V to
          paste, Z to undo and Shift + Z to redo.
        </p>
      </details>
    </main>
  )
}
createRoot(document.getElementById('root')).render(<Playground />)
