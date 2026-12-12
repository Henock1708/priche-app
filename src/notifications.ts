// Phone notifications: ask permission after login, send this phone's address to the Priche server,
// and open the right screen when a notification is tapped. Does nothing on the web.
import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { http } from './api/http';
import { getLang } from './i18n';

let myToken: string | null = null;

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

export async function registerPhone() {
  if (Platform.OS === 'web' || !Device.isDevice) return;
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', { name: 'Priche', importance: Notifications.AndroidImportance.HIGH });
    }
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
    if (status !== 'granted') return;
    const projectId = (Constants.expoConfig?.extra as any)?.eas?.projectId;
    myToken = (await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined)).data;
    await http('POST', '/v1/devices', { token: myToken, lang: getLang() });
  } catch (e) {
    console.warn('notifications', e); // never block the app for this
  }
}

export async function unregisterPhone() {
  if (!myToken) return;
  try { await http('POST', '/v1/devices/remove', { token: myToken }); } catch {}
  myToken = null;
}

// Screen to open when a notification is tapped: { screen: 'Visit', id: 'rec…' }
export function onNotificationTap(open: (data: Record<string, string>) => void) {
  if (Platform.OS === 'web') return () => {};
  Notifications.getLastNotificationResponseAsync().then((r) => r && open(r.notification.request.content.data as any)).catch(() => {});
  const sub = Notifications.addNotificationResponseReceivedListener((r) => open(r.notification.request.content.data as any));
  return () => sub.remove();
}
