import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, ChevronDown, Globe } from 'lucide-react-native';
import { getLanguage, LANGUAGES, tr } from '../i18n';
import { useSettings } from '../settings';
import { colors, radius, shadow } from '../theme';

/** Dropdown in the Home header for changing the app language. */
export default function LanguageMenu() {
  const insets = useSafeAreaInsets();
  const { update } = useSettings();
  const [open, setOpen] = useState(false);
  const language = getLanguage();
  const close = () => setOpen(false);

  return (
    <>
      <Pressable
        hitSlop={10}
        style={styles.button}
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={tr('App language')}
      >
        <Globe size={16} color={colors.green} />
        <Text style={styles.code}>{language.toUpperCase()}</Text>
        <ChevronDown size={14} color={colors.green} />
      </Pressable>
      <Modal
        visible={open}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={close}
      >
        <Pressable style={styles.backdrop} onPress={close} />
        <View style={[styles.menu, { top: insets.top + 52 }]}>
          <ScrollView bounces={false}>
            {LANGUAGES.map(l => {
              const on = l.code === language;
              return (
                <Pressable
                  key={l.code}
                  style={[styles.item, on && styles.itemOn]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  onPress={() => {
                    close();
                    update({ language: l.code });
                  }}
                >
                  <Text style={[styles.name, on && styles.nameOn]}>
                    {l.name}
                  </Text>
                  {on && <Check size={18} color={colors.green} />}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.sageLight,
    borderRadius: 16,
    paddingHorizontal: 10,
    height: 32,
  },
  code: { color: colors.green, fontSize: 13, fontWeight: '700' },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  menu: {
    position: 'absolute',
    left: 16,
    width: 220,
    maxHeight: '75%',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    ...shadow,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    minHeight: 48,
  },
  itemOn: { backgroundColor: colors.sageLight },
  name: { color: colors.text, fontSize: 16 },
  nameOn: { color: colors.green, fontWeight: '700' },
});
