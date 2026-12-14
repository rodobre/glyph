import React, { useLayoutEffect, useRef } from 'react'

// A visible, same-origin blank document. Only static styles and plain text enter it.
export function DocumentField({ label, description, api, onChange }) {
  const frame = useRef(),
    callback = useRef(onChange)
  callback.current = onChange
  useLayoutEffect(() => {
    const el = frame.current,
      doc = el.contentDocument
    doc.documentElement.lang = document.documentElement.lang || 'en'

    const css = doc.createElement('style')
    css.textContent = `
     html,body{margin:0;height:100%;overflow:hidden}
     div{box-sizing:border-box;width:100%;height:100%;white-space:pre;overflow:auto hidden;
     padding:12px 16px;font:1.55rem/1.5 "Segoe UI",sans-serif;color:#182135;cursor:text}
   `
    doc.head.append(css)
    const box = doc.createElement('div')
    box.dir = 'auto'
    box.setAttribute('role', 'textbox')

    box.setAttribute('aria-multiline', 'false')
    doc.body.replaceChildren(box)
    doc.designMode = 'on'
    const selection = () => doc.getSelection()
    function moveEnd() {
      selection().collapse(box, box.childNodes.length)
    }
    function sync() {
      const raw = doc.body.textContent
      const value = raw.replace(/[\r\n]/g, '')
      if (
        !doc.body.contains(box) ||
        doc.body.childNodes.length !== 1 ||
        raw !== value
      ) {
        box.textContent = value
        doc.body.replaceChildren(box)
        moveEnd()
      }
      callback.current?.(value)
    }
    function set(value) {
      el.contentWindow.focus()
      box.textContent = value.replace(/[\r\n]/g, '')
      doc.body.replaceChildren(box)
      moveEnd()
      box.scrollLeft = box.scrollWidth
      sync()
    }
    const ac = new AbortController()
    const listen = (type, fn) =>
      doc.addEventListener(type, fn, { signal: ac.signal })
    listen('keydown', (e) => {
      if (e.isComposing || e.keyCode === 229) return
      if (e.key === 'Tab' && !e.altKey && !e.ctrlKey && !e.metaKey) {
        // A designMode document can consume Tab. Return navigation to the outer page.
        const stops = Array.from(
          el.ownerDocument.querySelectorAll(
            'a[href],button,iframe,summary,[tabindex],select,input,textarea',
          ),
        ).filter(
          (n) =>
            n.tabIndex >= 0 &&
            !n.matches(':disabled') &&
            !n.closest('[inert]') &&
            n.getClientRects().length &&
            getComputedStyle(n).visibility === 'visible',
        )
        const next = stops[stops.indexOf(el) + (e.shiftKey ? -1 : 1)]
        if (next) {
          e.preventDefault()
          next.focus()
        } else el.parentElement.focus()
        return
      }
      if (
        e.key === 'Enter' ||
        ((e.ctrlKey || e.metaKey) &&
          ['b', 'i', 'u'].includes(e.key.toLowerCase()))
      )
        e.preventDefault()
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
        e.preventDefault()
        selection().selectAllChildren(box)
      }
    })
    listen('beforeinput', (e) => {
      if (e.isComposing) return
      if (
        /^(format|insertParagraph|insertLineBreak|insertOrderedList|insertUnorderedList|insertFromDrop)/.test(
          e.inputType,
        )
      )
        e.preventDefault()
    })
    listen('drop', (e) => e.preventDefault())
    listen('paste', (e) => {
      e.preventDefault()
      const plain = e.clipboardData
        ?.getData('text/plain')
        .replace(/[\r\n]/g, '')
      if (!plain) return
      const s = selection()
      if (!box.contains(s.anchorNode) || !box.contains(s.focusNode)) moveEnd()
      const range = s.getRangeAt(0)
      range.deleteContents()
      const node = doc.createTextNode(plain)
      range.insertNode(node)
      s.collapse(node, node.length)
      sync()
      const caret = s.getRangeAt(0).getBoundingClientRect()
      if (caret.right > box.clientWidth)
        box.scrollLeft += caret.right - box.clientWidth + 16
    })
    listen('input', sync)
    listen('compositionend', sync)
    moveEnd()
    if (api) api.current = { set }
    return () => {
      ac.abort()
      doc.designMode = 'off'
      css.remove()
      if (api) api.current = null
    }
  }, [api])
  useLayoutEffect(() => {
    const doc = frame.current.contentDocument
    doc.title = label
    const box = doc.body.firstElementChild
    box.setAttribute('aria-label', label)
    if (description) box.setAttribute('aria-description', description)
    else box.removeAttribute('aria-description')
  }, [api, label, description])
  return (
    <>
      <div
        className="label"
        onClick={() => frame.current.contentWindow.focus()}
      >
        {label}
      </div>
      <div className="frame" tabIndex={-1}>
        <iframe className="documentField" title={label} ref={frame} />
      </div>
      <div className="hint">{description}</div>
    </>
  )
}
