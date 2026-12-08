import {
  Platform,
  type ProcessedColorValue,
  requireNativeComponent,
} from 'react-native';

/**
 * Android only: draws a word as one run with colour spans (see
 * TajweedTextView.kt), because RN's nested <Text> makes Android shape each
 * colour piece on its own and the letters lose their joined forms.
 */
const TajweedText =
  Platform.OS === 'android'
    ? requireNativeComponent<{
        text: string;
        spans: number[];
        fontSize: number;
        lineHeight: number;
        /** how far the view reaches past the word on each side */
        overhang: number;
        baseColor: ProcessedColorValue | null | undefined;
        fontFamily: string;
        style?: object;
      }>('TajweedText')
    : null;

export default TajweedText;
