/**
 * Large data shipped with the app as files (assets/offline): the Quran text
 * and translations, and Sahih al-Bukhari one file per book. Kept out of the
 * JS bundle so the APK stores them compressed; read when first needed.
 * Built by scratchpad gen/build_offline.py.
 */
import { Platform } from 'react-native';
import ReactNativeBlobUtil from 'react-native-blob-util';

const path = (file: string) =>
  ReactNativeBlobUtil.fs.asset(
    Platform.OS === 'android' ? file : `offline/${file}`,
  );

const memo = new Map<string, Promise<unknown>>();

export function readOffline<T>(file: string): Promise<T> {
  let p = memo.get(file) as Promise<T> | undefined;
  if (!p) {
    p = ReactNativeBlobUtil.fs
      .readFile(path(file), 'utf8')
      .then(text => JSON.parse(text) as T);
    // don't remember a failure
    p.catch(() => memo.delete(file));
    memo.set(file, p);
  }
  return p;
}
