/** Share Quran ayahs, duas, hadith and other texts through the system share sheet. */
import { tr } from './i18n';
import { Share } from 'react-native';

/** Joins the non-empty parts with blank lines and adds the app footer. */
export function shareText(opts: {
  title?: string;
  arabic?: string;
  urdu?: string;
  english?: string;
  reference?: string;
}) {
  const parts = [
    opts.title && `*${opts.title}*`,
    opts.arabic?.trim(),
    opts.urdu?.trim(),
    opts.english?.trim(),
    opts.reference && `(${opts.reference})`,
    tr('— Shared from Noor ul Quran app'),
  ].filter(Boolean);
  return Share.share({ message: parts.join('\n\n') }).catch(() => undefined);
}
