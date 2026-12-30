import { requireOptionalNativeModule } from 'expo';

/**
 * The on-device text recogniser, reached through the native module it
 * registers rather than through the package's own import.
 *
 * The package calls `requireNativeModule` the moment it is imported, which
 * throws anywhere the native side is not built in - Expo Go, or a build made
 * before the library was installed. Asking for the module optionally means
 * the app starts cleanly everywhere, and the scan entry simply does not
 * appear where there is nothing behind it.
 */
type TextRecognitionNativeModule = {
  recognizeText: (imagePath: string) => Promise<{ text?: string } | null>;
};

const MODULE_NAME = 'RNMLKitTextRecognition';

let cached: TextRecognitionNativeModule | null | undefined;

export function getTextRecognition(): TextRecognitionNativeModule | null {
  if (cached !== undefined) return cached;
  try {
    const found = requireOptionalNativeModule<TextRecognitionNativeModule>(MODULE_NAME);
    cached = found && typeof found.recognizeText === 'function' ? found : null;
  } catch {
    cached = null;
  }
  return cached;
}

/** Whether this build can read a photo on the device. */
export function isTextRecognitionAvailable(): boolean {
  return getTextRecognition() !== null;
}

/**
 * Reads a sheet photo and hands back the text it found. The caller decides
 * what to do with it; nothing is saved here.
 */
export async function readSheetText(imageUri: string): Promise<string> {
  const native = getTextRecognition();
  if (!native) throw new Error('text recognition is not available in this build');
  const result = await native.recognizeText(imageUri);
  return (result?.text ?? '').trim();
}
