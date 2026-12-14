import { DocumentField } from './DocumentField.jsx'
import React, { useLayoutEffect, useRef, useId } from 'react'

export const supported =
  typeof EditContext === 'function' && 'editContext' in HTMLElement.prototype
export const segments = new Intl.Segmenter(undefined, {
  granularity: 'grapheme',
})
const clean = (s) => s.replace(/[\r\n]/g, '')
const clamp = (i, n) => Math.max(0, Math.min(i, n))

// The host has one real text node. The OS and DOM both address UTF-16 offsets.
function attach(host, caret, onChange) {
  const node = document.createTextNode('')
  host.replaceChildren(node)
  const ec = (host.editContext = new EditContext())
  const abort = new AbortController()
  const listen = (target, type, fn) =>
    target.addEventListener(type, fn, { signal: abort.signal })
  let text = '',
    a = 0,
    b = 0,
    composition = null,
    formats = []
  const undo = [],
    redo = []
  const snapshot = () => ({ text, a, b })
  const focused = () => document.activeElement === host
  function range(i, j = i) {
    const r = new Range()
    r.setStart(node, i)
    r.setEnd(node, j)
    return r
  }
  function rect(i, j = i) {
    const r = range(i, j).getBoundingClientRect()
    if (r.height) return r
    const box = host.getBoundingClientRect()
    return new DOMRect(box.left + 16, box.top + 12, 1, box.height - 24)
  }
  function geometry() {
    caret.hidden = !focused() || a !== b
    if (!focused()) return
    const box = host.getBoundingClientRect(),
      r = rect(b)
    caret.hidden ||= r.left < box.left || r.left > box.right - 2
    caret.style.left = r.left - box.left + 'px'
    caret.style.top = r.top - box.top + 'px'
    caret.style.height = r.height + 'px'
    ec.updateControlBounds(box)
    ec.updateSelectionBounds(rect(Math.min(a, b), Math.max(a, b)))
  }
  function render(reveal = true) {
    if (node.data !== text) {
      node.data = text
      onChange(text)
    }
    if (focused()) {
      const sel = getSelection()
      if (
        sel.anchorNode !== node ||
        sel.focusNode !== node ||
        sel.anchorOffset !== a ||
        sel.focusOffset !== b
      )
        sel.setBaseAndExtent(node, a, node, b)
      if (reveal) {
        const x = rect(b).left - host.getBoundingClientRect().left
        if (x < 8) host.scrollLeft += x - 12
        else if (x > host.clientWidth - 8)
          host.scrollLeft += x - host.clientWidth + 12
      }
    }
    geometry()
  }
  function select(start, end = start) {
    a = clamp(start, text.length)
    b = clamp(end, text.length)
    if (ec.selectionStart !== a || ec.selectionEnd !== b)
      ec.updateSelection(a, b)
    render()
  }
  function remember(prev) {
    if (prev.text === text) return
    undo.push(prev)
    if (undo.length > 150) undo.shift()
    redo.length = 0
  }
  function restore(state) {
    ec.updateText(0, ec.text.length, state.text)
    text = state.text
    select(state.a, state.b)
  }
  function replace(value, start = Math.min(a, b), end = Math.max(a, b)) {
    const prev = snapshot(),
      s = clean(value),
      pos = start + s.length
    restore({
      text: text.slice(0, start) + s + text.slice(end),
      a: pos,
      b: pos,
    })
    remember(prev)
  }
  function history(back) {
    const from = back ? undo : redo,
      to = back ? redo : undo
    if (from.length) {
      to.push(snapshot())
      restore(from.pop())
    }
  }
  listen(ec, 'textupdate', () => {
    const prev = snapshot()
    text = clean(ec.text)
    a = clean(ec.text.slice(0, ec.selectionStart)).length
    b = clean(ec.text.slice(0, ec.selectionEnd)).length
    if (text !== ec.text) restore(snapshot())
    else render()
    if (!composition) remember(prev)
  })
  listen(ec, 'compositionstart', () => {
    composition = snapshot()
  })
  function clearFormats() {
    for (const key of formats) CSS.highlights.delete(key)
    formats = []
  }
  listen(ec, 'compositionend', () => {
    if (composition) remember(composition)
    composition = null
    clearFormats()
  })
  listen(ec, 'textformatupdate', (e) => {
    clearFormats()
    if (!CSS.highlights) return
    for (const f of e.getTextFormats()) {
      if (f.rangeEnd > text.length || f.underlineStyle === 'none') continue
      const key =
        f.underlineThickness === 'thick' ? 'glyph-active' : 'glyph-ime'
      if (!formats.includes(key)) {
        CSS.highlights.set(key, new Highlight())
        formats.push(key)
      }
      CSS.highlights.get(key).add(range(f.rangeStart, f.rangeEnd))
    }
  })
  listen(ec, 'characterboundsupdate', (e) => {
    const bounds = []
    for (let i = e.rangeStart; i < e.rangeEnd && i < text.length; i++)
      bounds.push(rect(i, i + 1))
    ec.updateCharacterBounds(e.rangeStart, bounds)
  })
  function readSelection() {
    if (!focused() || composition) return
    const s = getSelection()
    if (!host.contains(s.anchorNode) || !host.contains(s.focusNode)) return
    const offset = (n, i) => (n === node ? i : i ? text.length : 0)
    const x = offset(s.anchorNode, s.anchorOffset),
      y = offset(s.focusNode, s.focusOffset)
    if (x !== a || y !== b) select(x, y)
  }
  listen(document, 'selectionchange', readSelection)
  listen(host, 'focus', () => render())
  listen(host, 'blur', geometry)
  listen(host, 'scroll', geometry)
  document.addEventListener('scroll', geometry, {
    capture: true,
    signal: abort.signal,
  })
  const resize = new ResizeObserver(geometry)
  resize.observe(host)
  listen(host, 'keydown', (e) => {
    if (composition || e.isComposing || e.keyCode === 229 || e.altKey) return
    readSelection()
    const mod = e.ctrlKey || e.metaKey,
      k = e.key.toLowerCase()
    if (mod && ['a', 'z', 'y'].includes(k)) {
      e.preventDefault()
      if (k === 'a') select(0, text.length)
      else history(k === 'z' && !e.shiftKey)
    } else if (['home', 'end', 'arrowup', 'arrowdown'].includes(k)) {
      e.preventDefault()
      const i = k === 'home' || k === 'arrowup' ? 0 : text.length
      select(e.shiftKey ? a : i, i)
    } else if (k === 'arrowleft' || k === 'arrowright') {
      e.preventDefault()
      const s = getSelection(),
        before = snapshot()
      s.modify(
        e.shiftKey ? 'extend' : 'move',
        k === 'arrowleft' ? 'left' : 'right',
        mod ? 'word' : 'character',
      )
      if (host.contains(s.focusNode) && host.contains(s.anchorNode))
        readSelection()
      else {
        a = before.a
        b = before.b
        render()
      }
    } else if (k === 'enter') e.preventDefault()
    else if (!mod && (k === 'backspace' || k === 'delete')) {
      e.preventDefault()
      if (a !== b) replace('')
      else if (k === 'backspace' && b)
        replace('', segments.segment(text).containing(b - 1).index, b)
      else if (k === 'delete' && b < text.length) {
        const part = segments.segment(text).containing(b)
        replace('', b, part.index + part.segment.length)
      }
    }
  })
  for (const type of ['copy', 'cut', 'paste'])
    listen(host, type, (e) => {
      if (!e.clipboardData || composition) return
      readSelection()
      e.preventDefault()
      if (type === 'paste') {
        const data = e.clipboardData.getData('text/plain')
        if (data) replace(data)
      } else if (a !== b) {
        e.clipboardData.setData(
          'text/plain',
          text.slice(Math.min(a, b), Math.max(a, b)),
        )
        if (type === 'cut') replace('')
      }
    })
  listen(host, 'dragstart', (e) => e.preventDefault())
  return {
    set(value) {
      host.focus()
      replace(value, 0, text.length)
    },
    destroy() {
      abort.abort()
      resize.disconnect()
      clearFormats()
      host.editContext = null
      node.remove()
    },
  }
}

export function TextField(props) {
  return supported ? <ContextField {...props} /> : <DocumentField {...props} />
}
function ContextField({ label, description, api, onChange }) {
  const host = useRef(),
    caret = useRef(),
    id = useId(),
    callback = useRef(onChange)
  callback.current = onChange
  useLayoutEffect(() => {
    const field = attach(host.current, caret.current, (value) =>
      callback.current?.(value),
    )
    if (api) api.current = field
    return () => {
      field.destroy()
      if (api) api.current = null
    }
  }, [api])
  return (
    <>
      <div id={id} className="label" onClick={() => host.current?.focus()}>
        {label}
      </div>
      <div className="frame">
        <div
          className="field"
          ref={host}
          role="textbox"
          aria-labelledby={id}
          aria-describedby={id + '-hint'}
          aria-multiline="false"

          tabIndex={0}
          dir="auto"
        />
        <span className="caret" hidden ref={caret} aria-hidden="true" />
      </div>
      <div id={id + '-hint'} className="hint">
        {description}
      </div>
    </>
  )
}
