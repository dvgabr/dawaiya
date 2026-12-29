import * as FileSystem from 'expo-file-system/legacy';

const FOLDER = 'visits';

/**
 * Copies a picked image into the app's own document directory so the record
 * keeps working after the camera roll entry or the cache is cleared.
 */
export async function persistPhoto(sourceUri: string): Promise<string> {
  const directory = `${FileSystem.documentDirectory ?? ''}${FOLDER}`;
  const info = await FileSystem.getInfoAsync(directory);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(directory, { intermediates: true });
  }
  const extension = sourceUri.split('.').pop()?.split('?')[0] ?? 'jpg';
  const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
  const target = `${directory}/${name}`;
  await FileSystem.copyAsync({ from: sourceUri, to: target });
  return target;
}

export async function removePhotoFile(uri: string): Promise<void> {
  if (!uri.startsWith(FileSystem.documentDirectory ?? '\u0000')) return;
  try {
    await FileSystem.deleteAsync(uri, { idempotent: true });
  } catch {
    // The record is what matters; a missing file is not an error.
  }
}
