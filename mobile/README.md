# Glyph for iOS and Android

This standalone Expo SDK 58 project uses React Native TextInput. The editor uses the operating system text field and its keyboard, selection and accessibility support. It renders no web content. Expo tooling can include DOM packages for other projects. This project excludes both WebView modules from native autolinking.

## Run

Use Node 24 and pnpm 11.25. From this folder run

    pnpm install --frozen-lockfile
    pnpm start

Open with a compatible Expo Go client or development build. To export and check the JS bundles run

    pnpm run export
    node verify.mjs

The exports need the Expo runtime. Device builds require the Android SDK or macOS with Xcode for iOS.

## Integrate

Import GlyphEditor from ./GlyphEditor. The component accepts label, initialText, onChange and editorRef. onChange receives drafts, including intermediate composition. Do not feed draft text back as a replacement. The ref exposes focus(), blur() and set(text). Explicit replacements create a new edit session, discard the previous selection and undo history and request focus.

## Device checks

Test candidate selection, cancellation and reconversion with installed Japanese, Korean and Chinese keyboards. Verify dictation, touch selection, paste, RTL text and external keyboard traversal. With VoiceOver and TalkBack verify the label, value, selection and editing feedback, then repeat at large font sizes and with the keyboard open. Bundle tests do not establish device behavior or accessibility conformance.
