import React, { useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Check } from 'lucide-react-native';
import ScreenHeader from '../components/ScreenHeader';
import { useSettings } from '../settings';
import { colors, radius } from '../theme';

export default function SettingsScreen() {
  const { settings, update } = useSettings();
  const [city, setCity] = useState(settings.city);
  const [country, setCountry] = useState(settings.country);
  const dirty =
    city.trim() !== settings.city || country.trim() !== settings.country;

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Settings" />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.section}>Location (for prayer times)</Text>
        <View style={styles.card}>
          <Text style={styles.label}>City</Text>
          <TextInput style={styles.input} value={city} onChangeText={setCity} />
          <Text style={styles.label}>Country</Text>
          <TextInput
            style={styles.input}
            value={country}
            onChangeText={setCountry}
          />
          <Pressable
            disabled={!dirty || !city.trim() || !country.trim()}
            style={[
              styles.save,
              (!dirty || !city.trim()) && styles.saveDisabled,
            ]}
            onPress={() =>
              update({ city: city.trim(), country: country.trim() })
            }
          >
            <Check size={16} color={colors.white} />
            <Text style={styles.saveText}>Save location</Text>
          </Pressable>
        </View>

        <Text style={styles.section}>Translation</Text>
        <View style={styles.card}>
          <View style={styles.switchRow}>
            <View style={styles.flex}>
              <Text style={styles.rowTitle}>English</Text>
              <Text style={styles.rowSub}>Sahih International</Text>
            </View>
            <Switch
              value={settings.showEnglish}
              onValueChange={v => update({ showEnglish: v })}
              trackColor={{ true: colors.sage, false: colors.border }}
            />
          </View>
          <View style={styles.divider} />
          <View style={styles.switchRow}>
            <View style={styles.flex}>
              <Text style={styles.rowTitle}>اردو · Urdu</Text>
              <Text style={styles.rowSub}>Fateh Muhammad Jalandhry</Text>
            </View>
            <Switch
              value={settings.showUrdu}
              onValueChange={v => update({ showUrdu: v })}
              trackColor={{ true: colors.sage, false: colors.border }}
            />
          </View>
        </View>

        <View style={styles.about}>
          <Image
            source={require('../../assets/images/app-icon.png')}
            style={styles.icon}
          />
          <Text style={styles.appName}>Noor ul Quran</Text>
          <Text style={styles.appTag}>Read · Listen · Reflect</Text>
          <Text style={styles.credits}>
            Quran text, translations and recitation: alquran.cloud. Prayer
            times: aladhan.com.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  content: { padding: 16, paddingBottom: 120, gap: 10 },
  flex: { flex: 1 },
  section: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.muted,
    marginTop: 6,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  label: { fontSize: 12, color: colors.muted, marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    padding: 10,
    color: colors.text,
    marginBottom: 10,
    backgroundColor: colors.cream,
  },
  save: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.green,
    borderRadius: radius.sm,
    paddingVertical: 11,
  },
  saveDisabled: { opacity: 0.4 },
  saveText: { color: colors.white, fontWeight: '700' },
  switchRow: { flexDirection: 'row', alignItems: 'center' },
  rowTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  rowSub: { fontSize: 12, color: colors.muted, marginTop: 2 },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: 12 },
  about: { alignItems: 'center', marginTop: 16, gap: 4 },
  icon: { width: 84, height: 84, borderRadius: 20, marginBottom: 6 },
  appName: { fontSize: 20, fontWeight: '800', color: colors.green },
  appTag: { color: colors.gold, fontWeight: '600' },
  credits: {
    color: colors.muted,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 8,
  },
});
