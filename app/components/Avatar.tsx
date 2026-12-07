import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { MEMBER_COLORS } from '../theme';

interface Props {
  name: string;
  size?: number;
  index?: number;
}

export default function Avatar({ name, size = 36, index = 0 }: Props) {
  const letter = (name ?? '?')?.[0]?.toUpperCase?.() ?? '?';
  const bg = MEMBER_COLORS[index % MEMBER_COLORS.length] ?? '#7C3AED';

  return (
    <View style={[styles.circle, { width: size, height: size, borderRadius: size / 2, backgroundColor: bg }]}>
      <Text style={[styles.letter, { fontSize: size * 0.45 }]}>{letter}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { justifyContent: 'center', alignItems: 'center' },
  letter: { color: '#fff', fontWeight: '700' },
});
