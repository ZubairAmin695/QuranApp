import React from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ChevronRight } from 'lucide-react-native';
import { tr } from '../i18n';
import ScreenHeader from '../components/ScreenHeader';
import { category, chapter } from '../duas';
import type { RootStackParamList } from '../navigation';
import { colors, radius } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'DuaCategory'>;

export default function DuaCategoryScreen({ route, navigation }: Props) {
  const cat = category(route.params.key);
  const chapters = cat.chapters.map(chapter);
  return (
    <View style={styles.screen}>
      <ScreenHeader title={tr(cat.title)} back />
      <FlatList
        data={chapters}
        keyExtractor={c => String(c.id)}
        contentContainerStyle={styles.list}
        renderItem={({ item, index }) => (
          <Pressable
            style={styles.row}
            onPress={() => navigation.navigate('DuaChapter', { id: item.id })}
          >
            <View style={styles.num}>
              <Text style={styles.numText}>{index + 1}</Text>
            </View>
            <View style={styles.flex}>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.ar}>{item.titleAr}</Text>
              <Text style={styles.ur}>{item.titleUr}</Text>
              <Text style={styles.count}>
                {item.duas.length === 1
                  ? tr('1 dua')
                  : tr('{n} duas', { n: item.duas.length })}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.muted} />
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  list: { padding: 16, gap: 10 },
  flex: { flex: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#F2ECDF',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  num: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.sage,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numText: { color: colors.white, fontWeight: '800', fontSize: 12 },
  title: { fontWeight: '700', color: colors.text, fontSize: 15 },
  ar: { color: colors.gold, fontSize: 16, textAlign: 'right', marginTop: 4 },
  ur: {
    color: colors.green,
    fontSize: 15,
    lineHeight: 26,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  count: { color: colors.muted, fontSize: 12, marginTop: 2 },
});
