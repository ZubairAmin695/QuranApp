import React from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useBookmarks } from '../bookmarks';
import type { RootStackParamList } from '../navigation';
import { colors } from '../theme';

export default function BookmarksScreen() {
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { bookmarks, toggle } = useBookmarks();

  if (!bookmarks.length) {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>
          No bookmarks yet. Tap “☆ Save” on any ayah to add it here.
        </Text>
      </View>
    );
  }

  return (
    <FlatList
      style={styles.list}
      data={bookmarks}
      keyExtractor={b => `${b.surah}:${b.ayah}`}
      renderItem={({ item }) => (
        <Pressable
          style={styles.row}
          onPress={() =>
            nav.navigate('Reader', {
              surah: item.surah,
              title: item.surahName,
              ayah: item.ayah,
            })
          }
        >
          <View style={styles.header}>
            <Text style={styles.ref}>
              {item.surahName} {item.surah}:{item.ayah}
            </Text>
            <Pressable hitSlop={10} onPress={() => toggle(item)}>
              <Text style={styles.remove}>Remove</Text>
            </Pressable>
          </View>
          <Text style={styles.text} numberOfLines={3}>
            {item.text}
          </Text>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: { backgroundColor: colors.background },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: colors.background,
  },
  muted: { color: colors.muted, textAlign: 'center' },
  row: {
    backgroundColor: colors.card,
    padding: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  ref: { color: colors.gold, fontWeight: '700' },
  remove: { color: '#B3261E' },
  text: { color: colors.text, lineHeight: 21 },
});
