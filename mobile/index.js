import { registerRootComponent } from 'expo'
import React, { useRef, useState } from 'react'
import {
  ScrollView,
  Text,
  View,
  Pressable,
  StyleSheet,
  StatusBar,
} from 'react-native'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { GlyphEditor } from './GlyphEditor'
import { countCharacters } from './count.mjs'

function Action({ name, disabled = false, lang, onPress }) {
  const [focused, setFocused] = useState(false)
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      accessibilityLanguage={lang}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => [
        s.action,
        (pressed || focused) && s.pressed,
        disabled && s.disabled,
      ]}
    >
      <Text style={s.buttonText}>{name}</Text>
    </Pressable>
  )
}
function App() {
  const editor = useRef(null)
  const [value, setValue] = useState('')
  const count = countCharacters(value)
  return (
    <SafeAreaProvider>
      <SafeAreaView style={s.screen}>
        <StatusBar barStyle="dark-content" />
        <ScrollView
          contentContainerStyle={s.body}
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <Text style={s.brand}>✳ Glyph</Text>
          <Text accessibilityRole="header" style={s.title}>
            Try your keyboard.
          </Text>
          <View style={s.card}>
            <GlyphEditor onChange={setValue} editorRef={editor} />
            <View style={s.tools}>
              <Text style={s.count}>
                {count} {count === 1 ? 'character' : 'characters'}
              </Text>
              <Action
                name="Clear"
                disabled={!value}
                onPress={() => editor.current.set('')}
              />
            </View>
          </View>
          <Text style={s.heading}>Load sample</Text>
          <View style={s.samples}>
            {Object.entries({
              ja: 'こんにちは',
              ko: '안녕하세요',
              zh: '你好，世界',
              ro: 'Bună ziua',
              ar: 'مرحبا',
            }).map(([lang, text]) => (
              <Action
                key={lang}
                lang={lang}
                name={text}
                onPress={() => editor.current.set(text)}
              />
            ))}
          </View>
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  )
}
const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f7f7f2' },
  body: {
    padding: 20,
    gap: 22,
    maxWidth: 700,
    width: '100%',
    alignSelf: 'center',
  },
  brand: { fontWeight: '700', fontSize: 24, color: '#2645cc' },
  title: {
    fontSize: 34,
    fontWeight: '700',
    letterSpacing: -1,
    color: '#182135',
  },
  card: {
    backgroundColor: 'white',
    padding: 18,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#c7ccd5',
  },
  tools: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 20,
    gap: 10,
  },
  count: { fontSize: 16, color: '#495367' },
  heading: { fontSize: 17, fontWeight: '600', color: '#182135' },
  samples: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  action: {
    backgroundColor: 'white',
    minHeight: 48,
    minWidth: 48,
    paddingHorizontal: 14,
    paddingVertical: 10,
    justifyContent: 'center',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#69748a',
  },
  pressed: { backgroundColor: '#e8edff', borderColor: '#2645cc' },
  disabled: { opacity: 0.55 },
  buttonText: { fontSize: 17, color: '#182135' },
})
registerRootComponent(App)
