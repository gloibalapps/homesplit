import React, { useState, useRef, useEffect } from 'react';
import { View, Text, TextInput, StyleSheet, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import GradientButton from '../components/GradientButton';
import { theme } from '../theme';

export default function NameScreen() {
  const [name, setName] = useState('');
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    setTimeout(() => inputRef?.current?.focus?.(), 400);
  }, []);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <View style={[styles.container, { paddingTop: (insets?.top ?? 0) + 12, paddingBottom: (insets?.bottom ?? 0) + 20 }]}>
        <Pressable onPress={() => router.back()} style={styles.back} accessibilityLabel="Go back">
          <MaterialCommunityIcons name="arrow-left" size={24} color={theme.colors.textPrimary} />
        </Pressable>
        <View style={styles.content}>
          <Text style={styles.heading}>What's your name?</Text>
          <TextInput
            ref={inputRef}
            value={name}
            onChangeText={setName}
            placeholder="Enter your name"
            placeholderTextColor={theme.colors.textMuted}
            style={styles.input}
            maxLength={30}
            autoCapitalize="words"
          />
        </View>
        <GradientButton
          title="Continue"
          disabled={(name?.trim?.()?.length ?? 0) < 2}
          onPress={() => router.push({ pathname: '/onboarding/household', params: { userName: name?.trim?.() ?? '' } })}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background, paddingHorizontal: 20 },
  back: { padding: 8, alignSelf: 'flex-start', minWidth: 44, minHeight: 44, justifyContent: 'center' },
  content: { flex: 1, justifyContent: 'center' },
  heading: { color: theme.colors.textPrimary, fontSize: 28, fontWeight: '800', marginBottom: 24 },
  input: {
    backgroundColor: theme.colors.inputBg, borderWidth: 1, borderColor: theme.colors.inputBorder,
    borderRadius: 14, padding: 16, fontSize: 18, color: theme.colors.textPrimary,
  },
});
