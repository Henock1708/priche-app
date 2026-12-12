import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const BASE = process.env.EXPO_PUBLIC_API_URL || '';
const KEY = 'priche.session';
let token: string | null = null;

// The session token is kept in the phone's secure storage (Keychain on iPhone, Keystore on Android).
export async function setToken(t: string | null) {
  token = t;
  if (Platform.OS === 'web') { try { t ? localStorage.setItem(KEY, t) : localStorage.removeItem(KEY); } catch {} return; }
  if (t) await SecureStore.setItemAsync(KEY, t); else await SecureStore.deleteItemAsync(KEY);
}
export async function getStoredToken() {
  if (Platform.OS === 'web') { try { token = localStorage.getItem(KEY); } catch {} return token; }
  token = await SecureStore.getItemAsync(KEY);
  return token;
}

export class ApiError extends Error { constructor(msg: string, public status: number) { super(msg); } }

export async function http<X = unknown>(method: string, path: string, body?: unknown, auth = true): Promise<X> {
  let res: Response;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(auth && token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch { throw new ApiError('No connection. Check your internet and try again.', 0); }
  const data: any = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error || 'Something went wrong. Try again.', res.status);
  return data as X;
}
