/**
 * @format
 */

import { AppRegistry } from 'react-native';
import notifee, { EventType } from 'react-native-notify-kit';
import App from './App';
import { name as appName } from './app.json';
import { notePressed } from './src/notifications';

// Taps on notifications while the app is in the background or closed.
notifee.onBackgroundEvent(async ({ type, detail }) => {
  if (type === EventType.PRESS) {
    notePressed(detail.notification);
  }
});

AppRegistry.registerComponent(appName, () => App);
