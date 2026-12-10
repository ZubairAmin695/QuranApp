import React from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Bookmark, Trash2 } from 'lucide-react-native';
import { tr } from '../i18n';
import ScreenHeader from '../components/ScreenHeader';
import { useBookmarks } from '../bookmarks';
import type { RootStackParamList } from '../navigation';
import { colors, radius } from '../theme';

export default function BookmarksScreen() {
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { bookmarks, toggle } = useBookmarks();

  return (
    <View style={styles.screen}>
      <ScreenHeader title={tr('Bookmarks')} back />
      {!bookmarks.length ? (
        <View style={styles.center}>
          <Bookmark size={40} color={colors.sage} />
          <Text style={styles.muted}>
            {tr(
              'No bookmarks yet. Tap the bookmark icon on any ayah to save it here.',
            )}
          </Text>
        </View>
      ) : (
        <FlatList
          data={bookmarks}
          contentContainerStyle={styles.list}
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
                  <Trash2 size={18} color={colors.danger} />
                </Pressable>
              </View>
              <Text style={styles.text} numberOfLines={3}>
                {item.text}
              </Text>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 12,
  },
  muted: { color: colors.muted, textAlign: 'center' },
  list: { padding: 16, gap: 10 },
  row: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  ref: { color: colors.gold, fontWeight: '800' },
  text: { color: colors.text, lineHeight: 21 },
});
