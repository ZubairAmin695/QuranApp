/**
 * Quran App — React Native CLI
 * Data: api.alquran.cloud (Uthmani text, Sahih International, Mishary Alafasy audio)
 */
import React from 'react';
import { StatusBar, StyleSheet, Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { BookmarksProvider } from './src/bookmarks';
import type { RootStackParamList, TabParamList } from './src/navigation';
import SurahListScreen from './src/screens/SurahListScreen';
import ReaderScreen from './src/screens/ReaderScreen';
import SearchScreen from './src/screens/SearchScreen';
import BookmarksScreen from './src/screens/BookmarksScreen';
import { colors } from './src/theme';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.primary,
    background: colors.background,
  },
};

const renderTabIcon = (name: keyof TabParamList, color: string) => (
  <TabIcon name={name} color={color} />
);

const tabIcons: Record<keyof TabParamList, string> = {
  Surahs: '📖',
  Search: '🔍',
  Bookmarks: '★',
};

function TabIcon({ name, color }: { name: keyof TabParamList; color: string }) {
  return <Text style={[styles.tabIcon, { color }]}>{tabIcons[name]}</Text>;
}

function Tabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerTintColor: colors.primary,
        tabBarActiveTintColor: colors.primary,
        tabBarIcon: ({ color }) => renderTabIcon(route.name, color),
      })}
    >
      <Tab.Screen
        name="Surahs"
        component={SurahListScreen}
        options={{ title: 'The Holy Quran', tabBarLabel: 'Quran' }}
      />
      <Tab.Screen name="Search" component={SearchScreen} />
      <Tab.Screen name="Bookmarks" component={BookmarksScreen} />
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <BookmarksProvider>
        <NavigationContainer theme={theme}>
          <Stack.Navigator screenOptions={{ headerTintColor: colors.primary }}>
            <Stack.Screen
              name="Tabs"
              component={Tabs}
              options={{ headerShown: false }}
            />
            <Stack.Screen name="Reader" component={ReaderScreen} />
          </Stack.Navigator>
        </NavigationContainer>
      </BookmarksProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({ tabIcon: { fontSize: 18 } });
