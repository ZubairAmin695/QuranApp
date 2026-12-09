/**
 * Everyday texts taught to every Muslim child in South Asia: the six Kalimas,
 * Ayat-e-Kareema and Dua-e-Qunoot. Urdu and English are the app's own
 * translations, except the second Qunoot (from Hisn al-Muslim, Darussalam).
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
  {
    key: 'kalima-3',
    title: 'Third Kalima · Tamjeed',
    titleUr: 'تیسرا کلمہ تمجید',
    ar: 'سُبْحَانَ اللّٰهِ وَالْحَمْدُ لِلّٰهِ وَلَا إِلٰهَ إِلَّا اللّٰهُ وَاللّٰهُ أَكْبَرُ وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللّٰهِ الْعَلِيِّ الْعَظِيْمِ',
    tr: 'Subḥānallāhi wal-ḥamdu lillāhi wa lā ilāha illallāhu wallāhu akbar, wa lā ḥawla wa lā quwwata illā billāhil-ʿaliyyil-ʿaẓīm.',
    ur: 'اللہ پاک ہے، اور سب تعریفیں اللہ ہی کے لیے ہیں، اور اللہ کے سوا کوئی معبود نہیں، اور اللہ سب سے بڑا ہے۔ گناہوں سے بچنے کی طاقت اور نیکی کرنے کی قوت نہیں مگر اللہ کی مدد سے، جو بلند و برتر اور عظمت والا ہے۔',
    en: 'Glory be to Allah, all praise is for Allah, there is no god but Allah, and Allah is the Greatest. There is no power and no strength except with Allah, the Most High, the Most Great.',
  },
  {
    key: 'kalima-4',
    title: 'Fourth Kalima · Tauheed',
    titleUr: 'چوتھا کلمہ توحید',
    ar: 'لَا إِلٰهَ إِلَّا اللّٰهُ وَحْدَهٗ لَا شَرِيْكَ لَهٗ لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ يُحْيِيْ وَيُمِيْتُ وَهُوَ حَيٌّ لَّا يَمُوْتُ أَبَدًا أَبَدًا ذُو الْجَلَالِ وَالْإِكْرَامِ بِيَدِهِ الْخَيْرُ وَهُوَ عَلٰى كُلِّ شَيْءٍ قَدِيْرٌ',
    tr: 'Lā ilāha illallāhu waḥdahū lā sharīka lahū, lahul-mulku wa lahul-ḥamdu, yuḥyī wa yumītu, wa huwa ḥayyul lā yamūtu abadan abadā, dhul-jalāli wal-ikrām, biyadihil-khayr, wa huwa ʿalā kulli shay’in qadīr.',
    ur: 'اللہ کے سوا کوئی معبود نہیں، وہ اکیلا ہے، اس کا کوئی شریک نہیں، اسی کی بادشاہی ہے اور اسی کے لیے سب تعریف ہے۔ وہی زندہ کرتا ہے اور وہی مارتا ہے، اور وہ ہمیشہ زندہ ہے، اسے کبھی موت نہیں آئے گی، وہ بڑے جلال اور عزت والا ہے۔ اسی کے ہاتھ میں ہر بھلائی ہے اور وہ ہر چیز پر قادر ہے۔',
    en: 'There is no god but Allah, alone, without partner. His is the dominion and His is the praise. He gives life and causes death, and He is Ever-Living and will never die. Possessor of majesty and honour; in His hand is all good, and He has power over all things.',
  },
  {
    key: 'kalima-5',
    title: 'Fifth Kalima · Astaghfar',
    titleUr: 'پانچواں کلمہ استغفار',
    ar: 'أَسْتَغْفِرُ اللّٰهَ رَبِّيْ مِنْ كُلِّ ذَنْبٍ أَذْنَبْتُهٗ عَمَدًا أَوْ خَطَأً سِرًّا أَوْ عَلَانِيَةً وَّأَتُوْبُ إِلَيْهِ مِنَ الذَّنْبِ الَّذِيْ أَعْلَمُ وَمِنَ الذَّنْبِ الَّذِيْ لَا أَعْلَمُ إِنَّكَ أَنْتَ عَلَّامُ الْغُيُوْبِ وَسَتَّارُ الْعُيُوْبِ وَغَفَّارُ الذُّنُوْبِ وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللّٰهِ الْعَلِيِّ الْعَظِيْمِ',
    tr: 'Astaghfirullāha rabbī min kulli dhambin adhnabtuhū ʿamadan aw khaṭa’an sirran aw ʿalāniyatan wa atūbu ilayhi minadh-dhambil-ladhī aʿlamu wa minadh-dhambil-ladhī lā aʿlamu, innaka anta ʿallāmul-ghuyūbi wa sattārul-ʿuyūbi wa ghaffārudh-dhunūb, wa lā ḥawla wa lā quwwata illā billāhil-ʿaliyyil-ʿaẓīm.',
    ur: 'میں اللہ سے معافی مانگتا ہوں جو میرا رب ہے، ہر اس گناہ کی جو میں نے کیا، جان بوجھ کر یا بھول کر، چھپ کر یا کھلم کھلا، اور میں اس کی طرف توبہ کرتا ہوں اس گناہ سے جسے میں جانتا ہوں اور اس گناہ سے جسے میں نہیں جانتا۔ (اے اللہ!) بے شک تو غیب کی باتوں کو خوب جاننے والا، عیبوں کو چھپانے والا اور گناہوں کو بخشنے والا ہے۔ اور گناہوں سے بچنے کی طاقت اور نیکی کرنے کی قوت نہیں مگر اللہ کی مدد سے، جو بلند و برتر اور عظمت والا ہے۔',
    en: 'I seek forgiveness from Allah, my Lord, for every sin I have committed, deliberately or by mistake, secretly or openly, and I turn to Him in repentance from the sin I know and from the sin I do not know. Truly You are the Knower of the unseen, the Concealer of faults and the Forgiver of sins. There is no power and no strength except with Allah, the Most High, the Most Great.',
  },
  {
    key: 'kalima-6',
    title: 'Sixth Kalima · Radd-e-Kufr',
    titleUr: 'چھٹا کلمہ ردِّ کفر',
    ar: 'اَللّٰهُمَّ إِنِّيْ أَعُوْذُ بِكَ مِنْ أَنْ أُشْرِكَ بِكَ شَيْئًا وَّأَنَا أَعْلَمُ بِهٖ وَأَسْتَغْفِرُكَ لِمَا لَا أَعْلَمُ بِهٖ تُبْتُ عَنْهُ وَتَبَرَّأْتُ مِنَ الْكُفْرِ وَالشِّرْكِ وَالْكِذْبِ وَالْغِيْبَةِ وَالْبِدْعَةِ وَالنَّمِيْمَةِ وَالْفَوَاحِشِ وَالْبُهْتَانِ وَالْمَعَاصِيْ كُلِّهَا وَأَسْلَمْتُ وَأَقُوْلُ لَا إِلٰهَ إِلَّا اللّٰهُ مُحَمَّدٌ رَّسُوْلُ اللّٰهِ',
    tr: 'Allāhumma innī aʿūdhu bika min an ushrika bika shay’an wa ana aʿlamu bih, wa astaghfiruka limā lā aʿlamu bih, tubtu ʿanhu wa tabarra’tu minal-kufri wash-shirki wal-kidhbi wal-ghībati wal-bidʿati wan-namīmati wal-fawāḥishi wal-buhtāni wal-maʿāṣī kullihā, wa aslamtu wa aqūlu lā ilāha illallāhu Muḥammadur rasūlullāh.',
    ur: 'اے اللہ! میں تیری پناہ مانگتا ہوں اس بات سے کہ میں جان بوجھ کر کسی چیز کو تیرا شریک ٹھہراؤں، اور میں تجھ سے معافی مانگتا ہوں اس (گناہ) کی جسے میں نہیں جانتا۔ میں نے اس سے توبہ کی، اور میں کفر، شرک، جھوٹ، غیبت، بدعت، چغلی، بے حیائی کے کاموں، بہتان اور ہر قسم کی نافرمانی سے بیزار ہوا، اور میں اسلام لایا، اور میں کہتا ہوں: اللہ کے سوا کوئی معبود نہیں، محمد (ﷺ) اللہ کے رسول ہیں۔',
    en: 'O Allah, I seek refuge in You from knowingly associating anything with You, and I seek Your forgiveness for what I do not know. I repent from it, and I disown disbelief, polytheism, lying, backbiting, innovation, tale-bearing, indecency, slander and all sins. I submit, and I say: there is no god but Allah; Muhammad is the Messenger of Allah.',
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
    key: 'qunoot-hanafi',
    title: 'Dua-e-Qunoot',
    titleUr: 'دعائے قنوت',
    ar: 'اَللّٰهُمَّ إِنَّا نَسْتَعِيْنُكَ وَنَسْتَغْفِرُكَ وَنُؤْمِنُ بِكَ وَنَتَوَكَّلُ عَلَيْكَ وَنُثْنِيْ عَلَيْكَ الْخَيْرَ وَنَشْكُرُكَ وَلَا نَكْفُرُكَ وَنَخْلَعُ وَنَتْرُكُ مَنْ يَّفْجُرُكَ، اَللّٰهُمَّ إِيَّاكَ نَعْبُدُ وَلَكَ نُصَلِّيْ وَنَسْجُدُ وَإِلَيْكَ نَسْعٰى وَنَحْفِدُ وَنَرْجُوْ رَحْمَتَكَ وَنَخْشٰى عَذَابَكَ إِنَّ عَذَابَكَ بِالْكُفَّارِ مُلْحِقٌ',
    tr: 'Allāhumma innā nastaʿīnuka wa nastaghfiruka wa nu’minu bika wa natawakkalu ʿalayka wa nuthnī ʿalaykal-khayr, wa nashkuruka wa lā nakfuruk, wa nakhlaʿu wa natruku man yafjuruk. Allāhumma iyyāka naʿbudu wa laka nuṣallī wa nasjudu wa ilayka nasʿā wa naḥfidu wa narjū raḥmataka wa nakhshā ʿadhābaka inna ʿadhābaka bil-kuffāri mulḥiq.',
    ur: 'اے اللہ! ہم تجھ ہی سے مدد مانگتے ہیں اور تجھ ہی سے معافی چاہتے ہیں، اور تجھ پر ایمان رکھتے ہیں اور تجھ ہی پر بھروسا کرتے ہیں، اور تیری بہترین تعریف کرتے ہیں، اور تیرا شکر ادا کرتے ہیں اور تیری ناشکری نہیں کرتے، اور جو تیری نافرمانی کرے ہم اس سے الگ ہوتے اور اسے چھوڑ دیتے ہیں۔ اے اللہ! ہم تیری ہی عبادت کرتے ہیں، اور تیرے ہی لیے نماز پڑھتے اور سجدہ کرتے ہیں، اور تیری ہی طرف دوڑتے اور جلدی کرتے ہیں، اور تیری رحمت کی امید رکھتے ہیں اور تیرے عذاب سے ڈرتے ہیں، بے شک تیرا عذاب کافروں کو پہنچنے والا ہے۔',
    en: 'O Allah, we seek Your help and ask Your forgiveness; we believe in You and rely on You; we praise You in the best way, we thank You and are not ungrateful to You; and we cast off and leave whoever disobeys You. O Allah, You alone we worship; to You we pray and prostrate; towards You we hasten and strive; we hope for Your mercy and fear Your punishment. Surely Your punishment will overtake the disbelievers.',
    note: 'Recited in the third rak‘ah of Witr (Hanafi): after the recitation, say Allahu Akbar raising the hands, then read the Qunoot before going into ruku‘. Reported from ‘Umar (RA) (Musannaf Ibn Abi Shaybah, Sunan al-Bayhaqi).',
  },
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
