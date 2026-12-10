/**
 * Everyday texts: the first two Kalimas, Ayat-e-Kareema and Dua-e-Qunoot.
 * Urdu and English are the app's own translations, except the Qunoot (from
 * Hisn al-Muslim, Darussalam).
 */
import { chapter, duaAudioUrl } from './duas';

export type Essential = {
  key: string;
  title: string;
  titleUr: string;
  ar: string;
  tr: string;
  ur: string;
  en: string;
  /** source or note on when it is recited */
  note?: string;
  /** recitation (streamed) */
  audio?: string;
  /** who recites it, shown on the player */
  reciter?: string;
};

export const KALIMAS: Essential[] = [
  {
    key: 'kalima-1',
    title: 'First Kalima · Tayyab',
    titleUr: 'پہلا کلمہ طیب',
    ar: 'لَا إِلٰهَ إِلَّا اللّٰهُ مُحَمَّدٌ رَّسُوْلُ اللّٰهِ',
    tr: 'Lā ilāha illallāhu Muḥammadur rasūlullāh.',
    ur: 'اللہ کے سوا کوئی معبود نہیں، محمد (ﷺ) اللہ کے رسول ہیں۔',
    en: 'There is no god but Allah; Muhammad is the Messenger of Allah.',
  },
  {
    key: 'kalima-2',
    title: 'Second Kalima · Shahadat',
    titleUr: 'دوسرا کلمہ شہادت',
    ar: 'أَشْهَدُ أَنْ لَّا إِلٰهَ إِلَّا اللّٰهُ وَحْدَهٗ لَا شَرِيْكَ لَهٗ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهٗ وَرَسُوْلُهٗ',
    tr: 'Ash-hadu al-lā ilāha illallāhu waḥdahū lā sharīka lah, wa ash-hadu anna Muḥammadan ʿabduhū wa rasūluh.',
    ur: 'میں گواہی دیتا ہوں کہ اللہ کے سوا کوئی معبود نہیں، وہ اکیلا ہے، اس کا کوئی شریک نہیں، اور میں گواہی دیتا ہوں کہ محمد (ﷺ) اس کے بندے اور رسول ہیں۔',
    en: 'I bear witness that there is no god but Allah, alone, without partner, and I bear witness that Muhammad is His servant and Messenger.',
  },
];

export const AYAT_E_KAREEMA: Essential = {
  key: 'ayat-e-kareema',
  // Al-Anbiya 21:87 is ayah 2570 of the Quran
  audio: 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/2570.mp3',
  reciter: 'Mishary Alafasy',
  title: 'Ayat-e-Kareema',
  titleUr: 'آیتِ کریمہ',
  ar: 'لَا إِلٰهَ إِلَّا أَنْتَ سُبْحٰنَكَ إِنِّيْ كُنْتُ مِنَ الظّٰلِمِيْنَ',
  tr: 'Lā ilāha illā anta subḥānaka innī kuntu minaẓ-ẓālimīn.',
  ur: 'تیرے سوا کوئی معبود نہیں، تو پاک ہے، یقیناً میں ظالموں میں سے ہوں۔',
  en: 'There is no god but You; glory be to You. Indeed, I have been of the wrongdoers.',
  note: 'Surah Al-Anbiya 21:87 — the dua of Prophet Yunus (Jonah) in the belly of the whale. The Prophet ﷺ said: “No Muslim ever calls upon his Lord with it for anything but that He answers him.” (Tirmidhi 3505)',
};

const hisnQunoot = chapter(32).duas[0];

export const QUNOOT: Essential[] = [
  {
    key: 'qunoot-hisn',
    audio: duaAudioUrl(hisnQunoot),
    reciter: 'hisnmuslim.com',
    title: 'Qunoot of Witr (Hisn al-Muslim)',
    titleUr: 'قنوتِ وتر (حصن المسلم)',
    ar: hisnQunoot.ar.replace(/^\(\(|\)\)\.?$/g, '').trim(),
    tr: hisnQunoot.tr.replace(/^\(|\)$/g, '').trim(),
    ur: hisnQunoot.ur.replace(/^“|”$/g, ''),
    // drop the outer brackets and the long explanatory footnote
    en: hisnQunoot.en
      .split(')(')[0]
      .replace(/^\(/, '')
      .replace(/You\.For/, 'You. For'),
    note: 'Taught by the Prophet ﷺ to al-Hasan bin ‘Ali (RA) for Witr (Abu Dawud 1425, Tirmidhi 464). Urdu: Darussalam, Hafiz Salahuddin Yusuf.',
  },
];
