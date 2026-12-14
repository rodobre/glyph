import React, { useId, useRef, useState, useLayoutEffect } from 'react'
import { Platform, StyleSheet, Text, TextInput, View } from 'react-native'

// Keep marked text, the selection and undo history in the platform editor.
// Only an explicit replacement (Clear or a sample) starts a new edit session.
export function GlyphEditor({
  label = 'Your text',
  initialText = '',
  onChange,
  editorRef,
}) {
  const input = useRef(null)
  const id = useId()
  const [session, setSession] = useState({ key: 0, text: initialText })
  const [focused, setFocused] = useState(false)
  const hint = 'Use your system keyboard or IME.'
  React.useImperativeHandle(
    editorRef,
    () => ({
      focus: () => input.current?.focus(),
      blur: () => input.current?.blur(),
      set(value) {
        const text = value.replace(/[\r\n]/g, '')
        setSession((prev) => ({ key: prev.key + 1, text }))
        onChange?.(text)
      },
    }),
    [onChange],
  )
  useLayoutEffect(() => {
    if (session.key) input.current?.focus()
  }, [session.key])
  return (
    <View>
      <Text nativeID={id} style={styles.label}>
        {label}
      </Text>
      <TextInput
        key={session.key}
        ref={input}
        defaultValue={session.text}
        multiline={false}
        accessibilityLabel={Platform.OS === 'android' ? undefined : label}
        accessibilityLabelledBy={Platform.OS === 'android' ? id : undefined}
        accessibilityHint={hint}
        returnKeyType="done"
        submitBehavior="blurAndSubmit"
        underlineColorAndroid="transparent"
        onChangeText={onChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[styles.field, focused && styles.active]}
      />
      <Text style={styles.hint}>{hint}</Text>
    </View>
  )
}
const styles = StyleSheet.create({
  label: { fontSize: 17, fontWeight: '600', color: '#182135' },
  field: {
    marginVertical: 12,
    borderWidth: 2,
    borderRadius: 12,
    borderColor: '#63718a',
    backgroundColor: 'white',
    color: '#182135',
    fontSize: 23,
    minHeight: 62,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  active: { borderColor: '#2645cc', backgroundColor: '#f4f6ff' },
  hint: { color: '#495367', fontSize: 15 },
})
