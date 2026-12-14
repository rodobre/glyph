# Working on Glyph

Glyph explores single-line multilingual text editing, input method editor (IME) composition and accessibility. The web experiment and the native mobile demo have different constraints. See [README.md](README.md) for the folder map and [mobile/README.md](mobile/README.md) for the Expo API.

## Design decisions

- **Web and Electron.** Keep the rendered DOM free of HTML input and textarea elements and the contenteditable attribute, including hidden helpers. A textbox role describes the control to assistive technology. It cannot deliver OS text composition by itself.
- **EditContext.** [TextField.jsx](web/components/TextField.jsx) connects the operating system to one visible text node. The browser supplies composition updates. The editor mirrors text and selection into the DOM, draws a caret and supplies bounds for IME candidate positioning. Preserve selection direction and group a composition into one undo step.
- **Unicode.** DOM ranges and EditContext offsets use UTF-16 units. The visible counter and ordinary deletion operate on grapheme clusters. The [inspector](web/inspect.js) shows why those differ. Test combining marks, emoji sequences and right-to-left text before changing offsets.
- **Browser fallback.** [DocumentField.jsx](web/components/DocumentField.jsx) isolates document.designMode inside a visible iframe so the surrounding page stays read-only. Keep paste plain text and check Tab in both directions. The web iframe is separate from the mobile app.
- **Desktop.** [Electron](desktop/main.cjs) opens the built web page in a sandboxed Chromium renderer. Keep Node integration disabled and context isolation enabled.
- **Mobile.** [GlyphEditor](mobile/src/GlyphEditor.js) uses React Native TextInput with native OS controls. Keep the Expo app free of WebViews and HTML bridges. The OS owns selection and marked text during composition. Treat onChange values as drafts. Calling set starts a fresh edit session and clears selection and undo history.

## Reproduce the checks

Use Node 24 and pnpm 11. The repository root and mobile directory have separate manifests and lockfiles. Run root commands from the repository root with Chrome and Edge installed.

```sh
pnpm install --frozen-lockfile
node node_modules/playwright-core/cli.js install webkit
pnpm exec install-electron
pnpm build
pnpm test
pnpm test:desktop
```

Rebuild after editing web source. Browser and desktop tests read the generated dist/index.html. Run the mobile checks from the mobile directory.

```sh
cd mobile
pnpm install --frozen-lockfile
pnpm run export --max-workers 2
pnpm test
```

Keep generated bundles and dependencies out of Git. The README screenshot lives in [assets/preview.png](assets/preview.png). Refresh it after visible UI changes.

## Validation record

On 2026-12-14, the following checks passed on Windows after the folder reorganization.

| Target | Evidence |
| --- | --- |
| Chrome 159 and Edge 159 | [Web tests](tests/web.js) checked DOM restrictions, exposed textbox name and value, selection replacement, simulated Japanese conversion and Korean cancellation, undo and redo, emoji deletion, Arabic direction, Unicode output and axe scans. The suite also exercised a narrow viewport with forced colors enabled. |
| Playwright WebKit 27.2 and Chrome with EditContext disabled | The fallback accepted text replacement, deletion and plain-text paste. Focus moved out in both directions. Axe reported no violations in the tested states. The Chrome fallback also received simulated Japanese composition. |
| Electron 45.7.0 | [Desktop smoke test](tests/desktop.js) checked typing, simulated composition and commit, accessible value and DOM restrictions. |
| Expo SDK 58 | Metro exported Android and iOS bundles. [Mobile checks](mobile/tests/verify.mjs) scanned source and bundles for selected WebView markers and checked character counts with the system segmenter and fallback. |

## Remaining limitations

- Simulated composition does not exercise an installed IME candidate window. Check conversion, cancellation, reconversion and candidate placement while zooming and scrolling.
- Playwright WebKit on Windows does not verify Safari on macOS or iOS. The fallback can focus the document body while the textbox role sits on a child. Check VoiceOver announcements and keyboard traversal. Positive tabindex order, shadow roots and programmatic paste undo have limited coverage.
- The web field lacks native form submission, autofill and constraint validation. EditContext availability varies by engine.
- Expo exports are JavaScript bundles. Native device builds, software keyboards, dictation, touch selection and screen-reader editing remain unverified.
- Automated accessibility scans and browser tree checks do not establish WCAG conformance. Test the full workflow with NVDA, Narrator, VoiceOver and TalkBack. Record platform, assistive technology version, observed behavior and any regressions when adding validation results.
