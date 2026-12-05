import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft } from 'lucide-react-native';
import { colors } from '../theme';

type Props = {
  title: string;
  back?: boolean;
  right?: React.ReactNode;
};

export default function ScreenHeader({ title, back, right }: Props) {
  const nav = useNavigation();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.wrap, { paddingTop: insets.top + 8 }]}>
      <View style={styles.side}>
        {back && (
          <Pressable hitSlop={12} onPress={() => nav.goBack()}>
            <ChevronLeft size={28} color={colors.text} />
          </Pressable>
        )}
      </View>
      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>
      <View style={[styles.side, styles.right]}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: colors.cream,
  },
  side: { width: 72, flexDirection: 'row' },
  right: { justifyContent: 'flex-end', gap: 14 },
  title: {
    flex: 1,
    textAlign: 'center',
    fontSize: 19,
    fontWeight: '700',
    color: colors.text,
  },
});
