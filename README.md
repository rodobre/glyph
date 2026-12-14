# Glyph

Glyph is a single-line text editing playground for React, Electron and Expo. The web experiment asks how much of a text field you can build without an HTML `input`, `textarea` or `contenteditable`. The mobile app uses native text controls and runs without a WebView.

![Glyph showing Japanese, Romanian and emoji in a single text field](assets/preview.png)

## Try it locally

Use Node.js 24 and pnpm 11. From the repository root run

```sh
pnpm install --frozen-lockfile
pnpm build
```

Open the generated `dist/index.html` in your browser. The demo works offline. Load the emoji sample and expand **Unicode inspector**. The 👩🏽‍💻 sequence counts as one grapheme, four Unicode code points and seven UTF-16 units. Try Arabic to check right-to-left editing, or switch to a Japanese input method and convert a word.

## Project layout

See [AGENTS.md](AGENTS.md) for design decisions, validation results and known limitations.

| Folder | Contents |
| --- | --- |
| [web/](web/) | React demo, editor components, Unicode inspector and styles |
| [desktop/](desktop/) | Electron main process |
| [mobile/](mobile/) | Standalone Expo app with its own source and tests |
| [assets/](assets/) | README preview image |
| [scripts/](scripts/) | Offline web build |
| [tests/](tests/) | Browser and Electron checks |

## How it works

| Target | Editing path | Entry point |
| --- | --- | --- |
| Browsers with EditContext | The OS handles IME composition. React hosts the visible DOM text, selection and custom caret. | [TextField.jsx](web/components/TextField.jsx) |
| Other modern browsers | A visible iframe isolates a document with designMode enabled. | [DocumentField.jsx](web/components/DocumentField.jsx) |
| Electron | A sandboxed Chromium window loads the locally built demo. | [main.cjs](desktop/main.cjs) |
| Expo for iOS and Android | React Native TextInput uses the platform keyboard and selection system. | [mobile/src/GlyphEditor.js](mobile/src/GlyphEditor.js) |

### React usage

```jsx
import React, { useRef } from 'react'
import { TextField } from './web/components/TextField.jsx'
import './web/style.css'

export function Example({ onChange }) {
  const api = useRef(null)
  return <>
    <TextField api={api} label="Message" description="Enter a single line." onChange={onChange} />
    <button onClick={() => api.current.set('')}>Clear</button>
  </>
}
```

The field owns its current text and selection. The callback receives the full string and may include intermediate composition updates. The web demo has no native form submission, autofill or constraint validation. The stylesheet includes page styles as well as editor styles.

### Desktop and mobile

For Electron, build the web demo first, then run `pnpm exec install-electron` and `pnpm desktop`. For Expo, follow the [mobile setup guide](mobile/README.md). The mobile project has its own dependencies and lockfile.

## Verification

The web suite expects installed Chrome and Edge plus Playwright WebKit. Run these commands after the web build and Electron setup.

```sh
node node_modules/playwright-core/cli.js install webkit
pnpm test
pnpm test:desktop
```

The tests cover simulated IME input in Chromium, the accessibility tree, selection, clipboard handling, grapheme deletion, undo and redo, keyboard focus, narrow layouts, Unicode inspection and axe scans. The fallback runs in WebKit and in Chromium with EditContext disabled. The Expo checks inspect both exported bundles and exercise grapheme counting.

## Accessibility and compatibility

[EditContext](https://www.w3.org/TR/edit-context/#accessibility) is a working draft. Glyph mirrors its text and selection in the DOM for assistive technologies. The fallback iframe adds a focus boundary. Its document body can receive focus while the textbox role is on a child. Undo may omit programmatic paste and sample replacement in that path.

Automated tests do not establish [WCAG conformance](https://www.w3.org/TR/WCAG22/#conformance-reqs). Playwright WebKit coverage leaves Safari on Apple devices unverified. Before production use, check the following in the complete user flow.

- Verify typing echo, caret movement, selection and focus exit with NVDA, Narrator, VoiceOver and TalkBack.
- Test real IME candidate positioning, conversion and cancellation while scrolling or zooming.
- Check keyboard activation, touch selection, dictation and mixed-direction text on each device.
- Inspect focus and caret visibility in high contrast themes, at 400% zoom and with enlarged text spacing.
