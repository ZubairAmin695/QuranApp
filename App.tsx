/**
 * Noor ul Quran — React Native CLI
 * Data: api.alquran.cloud (Uthmani text, Sahih International, Jalandhry Urdu,
 * Mishary Alafasy audio), api.aladhan.com (prayer times), hisnmuslim.com
 * (duas), fawazahmed0/hadith-api (Sahih al-Bukhari) and QUL (16-line mushaf).
 */
import React, { useCallback, useState } from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { BookmarksProvider } from './src/bookmarks';
import { SettingsProvider } from './src/settings';
import AnimatedSplash from './src/components/AnimatedSplash';
import TabBar from './src/components/TabBar';
import type { RootStackParamList, TabParamList } from './src/navigation';
import HomeScreen from './src/screens/HomeScreen';
import PrayerTimesScreen from './src/screens/PrayerTimesScreen';
import QuranFormatsScreen from './src/screens/QuranFormatsScreen';
import TasbihScreen from './src/screens/TasbihScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import SurahListScreen from './src/screens/SurahListScreen';
import ReaderScreen from './src/screens/ReaderScreen';
import SearchScreen from './src/screens/SearchScreen';
import BookmarksScreen from './src/screens/BookmarksScreen';
import MushafScreen from './src/screens/MushafScreen';
import QiblaScreen from './src/screens/QiblaScreen';
import RamadanScreen from './src/screens/RamadanScreen';
import DuasScreen from './src/screens/DuasScreen';
import DuaCategoryScreen from './src/screens/DuaCategoryScreen';
import DuaChapterScreen from './src/screens/DuaChapterScreen';
import HadithScreen from './src/screens/HadithScreen';
import HadithBookScreen from './src/screens/HadithBookScreen';
import { colors } from './src/theme';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.green,
    background: colors.cream,
    card: colors.cream,
  },
};

const renderTabBar = (props: React.ComponentProps<typeof TabBar>) => (
  <TabBar {...props} />
);

function Tabs() {
  return (
    <Tab.Navigator screenOptions={{ headerShown: false }} tabBar={renderTabBar}>
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Prayers" component={PrayerTimesScreen} />
      <Tab.Screen name="Quran" component={QuranFormatsScreen} />
      <Tab.Screen name="Qibla" component={QiblaScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  );
}

export default function App() {
  const [splashVisible, setSplashVisible] = useState(true);
  const hideSplash = useCallback(() => setSplashVisible(false), []);

  return (
    <SafeAreaProvider>
      <StatusBar barStyle={splashVisible ? 'light-content' : 'dark-content'} />
      <SettingsProvider>
        <BookmarksProvider>
          <NavigationContainer theme={theme}>
            <Stack.Navigator screenOptions={{ headerShown: false }}>
              <Stack.Screen name="Tabs" component={Tabs} />
              <Stack.Screen name="Surahs" component={SurahListScreen} />
              <Stack.Screen name="Reader" component={ReaderScreen} />
              <Stack.Screen name="Search" component={SearchScreen} />
              <Stack.Screen name="Bookmarks" component={BookmarksScreen} />
              <Stack.Screen name="Mushaf" component={MushafScreen} />
              <Stack.Screen name="Tasbih" component={TasbihScreen} />
              <Stack.Screen name="Ramadan" component={RamadanScreen} />
              <Stack.Screen name="Duas" component={DuasScreen} />
              <Stack.Screen name="DuaCategory" component={DuaCategoryScreen} />
              <Stack.Screen name="DuaChapter" component={DuaChapterScreen} />
              <Stack.Screen name="Hadith" component={HadithScreen} />
              <Stack.Screen name="HadithBook" component={HadithBookScreen} />
            </Stack.Navigator>
          </NavigationContainer>
        </BookmarksProvider>
      </SettingsProvider>
      {splashVisible && <AnimatedSplash onFinish={hideSplash} />}
    </SafeAreaProvider>
  );
}
