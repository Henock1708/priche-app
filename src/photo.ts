import * as ImagePicker from 'expo-image-picker';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';

export type Photo = { uri: string; base64: string; contentType: 'image/jpeg' };

// Take or choose a photo, shrink it (1600 px, JPEG) so it uploads fast and stays under Airtable's 5 MB.
export async function pickPhoto(source: 'camera' | 'library'): Promise<Photo | null> {
  const perm = source === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) throw new Error(source === 'camera' ? 'Allow camera access in your phone settings.' : 'Allow photo access in your phone settings.');
  const r = source === 'camera'
    ? await ImagePicker.launchCameraAsync({ quality: 1 })
    : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
  if (r.canceled || !r.assets[0]) return null;
  const out = await manipulateAsync(r.assets[0].uri, [{ resize: { width: 1600 } }], { compress: 0.7, format: SaveFormat.JPEG, base64: true });
  return { uri: out.uri, base64: out.base64 || '', contentType: 'image/jpeg' };
}
