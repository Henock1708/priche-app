// The app talks only to this module.
// - With EXPO_PUBLIC_API_URL set (real app): every call goes to the Priche server, which reads and writes Airtable.
// - Without it (web preview): sample data in memory.
// Screens read from the local store synchronously; loads and changes refresh it and re-render.
import { Linking, Platform } from 'react-native';
import * as mock from '../data/mock';
import { Dish, Invoice, Meal, NutriNote, Player, Recipe, Role, User, Visit } from '../data/types';
import { http, setToken, getStoredToken } from './http';
import { registerPhone, unregisterPhone } from '../notifications';

export const REMOTE = !!process.env.EXPO_PUBLIC_API_URL;

const store = {
  players: REMOTE ? [] as Player[] : mock.players,
  visits: REMOTE ? [] as Visit[] : mock.visits,
  dishes: REMOTE ? [] as Dish[] : mock.dishes,
  recipes: REMOTE ? [] as Recipe[] : mock.recipes,
  notes: REMOTE ? [] as NutriNote[] : mock.notes,
  invoices: REMOTE ? [] as Invoice[] : mock.invoices,
};
const replace = <X,>(a: X[], b: X[]) => { a.splice(0, a.length, ...b); };

let session: User | null = null;
let loading = false;
let loadedOnce = !REMOTE;
export const ready = () => loadedOnce;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
export const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
export const isLoading = () => loading;

export const today = () => (REMOTE ? new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Brussels' }) : mock.TODAY);
const addDays = (iso: string, n: number) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

// ---- loading from the server
async function loadAll() {
  if (!REMOTE || !session) return;
  loading = true; emit();
  try {
    const t = today();
    const [players, visits, dishes, notes] = await Promise.all([
      http<Player[]>('GET', '/v1/clients'),
      http<Visit[]>('GET', `/v1/visits?from=${addDays(t, -14)}&to=${addDays(t, 45)}`),
      http<Dish[]>('GET', '/v1/dishes?days=60'),
      session.role === 'client' ? Promise.resolve([]) : http<NutriNote[]>('GET', '/v1/notes'),
    ]);
    replace(store.players, players); replace(store.visits, visits); replace(store.dishes, dishes); replace(store.notes, notes);
    if (session.role === 'client') replace(store.invoices, await http<Invoice[]>('GET', '/v1/invoices'));
    else replace(store.recipes, await http<Recipe[]>('GET', '/v1/recipes'));
    loadedOnce = true;
  } finally { loading = false; emit(); }
}
export const refresh = loadAll;

// ---- session
export type SignInResult = { user: User } | { needsNewPassword: true; setupToken: string };

// In the web preview the role is picked on the login screen. In the real app the account decides.
export async function signIn(email: string, password: string, previewRole: Role = 'chef'): Promise<SignInResult> {
  if (!REMOTE) {
    if (!email.includes('@') || password.length < 4) throw new Error('Check your email and password.');
    const base = previewRole === 'nutritionist' ? mock.demoNutri : previewRole === 'client' ? mock.demoClient : mock.demoChef;
    session = { ...base, email }; emit();
    return { user: session };
  }
  const r = await http<any>('POST', '/auth/login', { email, password }, false);
  if (r.setupToken) return { needsNewPassword: true, setupToken: r.setupToken };
  await startSession(r.token, r.user);
  return { user: session! };
}

export async function choosePassword(setupToken: string, password: string) {
  const r = await http<any>('POST', '/auth/set-password', { setupToken, password }, false);
  await startSession(r.token, r.user);
}

async function startSession(token: string, u: any) {
  await setToken(token);
  session = { id: u.id, name: u.name, email: u.email, role: u.role, playerId: u.role === 'client' ? u.id : undefined };
  emit();
  await loadAll();
  registerPhone(); // asks permission once, then keeps the phone address up to date
}

// Reopen the app: reuse the saved session if it is still valid.
export async function restoreSession() {
  if (!REMOTE) return;
  const token = await getStoredToken();
  if (!token) return;
  try { await startSession(token, await http<any>('GET', '/v1/me')); } catch { await setToken(null); }
}

export async function signOut() {
  if (REMOTE) await unregisterPhone(); // this phone stops receiving this person's notifications
  session = null; loadedOnce = !REMOTE; if (REMOTE) await setToken(null); emit();
}
export function currentUser() { return session; }

// ---- reads (synchronous, from the store)
export function visitsOn(date: string): Visit[] {
  return store.visits.filter((v) => v.date === date && (!v.requestStatus || v.requestStatus === 'Confirmed')).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
}
export function visitDates(): Set<string> { return new Set(store.visits.filter((v) => !v.requestStatus || v.requestStatus === 'Confirmed').map((v) => v.date)); }
export function getVisit(id: string) { return store.visits.find((v) => v.id === id); }
export function getPlayer(id: string) { return store.players.find((p) => p.id === id); }
export function listPlayers(): Player[] { return store.players; }
export function playersOf(v: Visit): Player[] { return v.playerIds.map(getPlayer).filter(Boolean) as Player[]; }
export function dishesOfVisit(visitId: string): Dish[] { return store.dishes.filter((d) => d.visitId === visitId); }
export function listRecipes(q = '', tag?: string): Recipe[] {
  const s = q.trim().toLowerCase();
  return store.recipes.filter((r) => (!s || r.name.toLowerCase().includes(s)) && (!tag || r.diets.includes(tag) || r.mainProtein === tag));
}
export function getRecipe(id: string) { return store.recipes.find((r) => r.id === id); }
export function allDishes(): Dish[] { return [...store.dishes].sort((a, b) => b.date.localeCompare(a.date)); }
export function dishesOfPlayer(playerId: string): Dish[] { return allDishes().filter((d) => d.playerIds.includes(playerId)); }
export function toCommentCount(playerId?: string) { return store.dishes.filter((d) => !d.reviewComment && (!playerId || d.playerIds.includes(playerId))).length; }
export function listNotes(playerId?: string | null): NutriNote[] {
  return [...store.notes].filter((n) => playerId === undefined || (playerId === null ? !n.playerId : n.playerId === playerId)).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}
export function notesForChef(playerIds: string[]): NutriNote[] { return listNotes().filter((n) => !n.playerId || playerIds.includes(n.playerId)); }
export function upcomingFor(playerId: string): Visit[] {
  const t = today();
  return store.visits.filter((v) => v.playerIds.includes(playerId) && !v.done && v.date >= t && v.requestStatus !== 'Declined').sort((a, b) => a.date.localeCompare(b.date));
}
export function invoicesOf(playerId: string): Invoice[] { return store.invoices.filter((i) => i.playerId === playerId); }
export function getInvoice(id: string) { return store.invoices.find((i) => i.id === id); }

// ---- changes
export async function addDish(d: Omit<Dish, 'id'>, photo?: { base64: string; contentType: string } | null): Promise<void> {
  if (REMOTE) {
    const created = await http<Dish>('POST', '/v1/dishes', { ...d, photo: undefined });
    if (photo) await http('POST', `/v1/dishes/${created.id}/photo`, photo);
    replace(store.dishes, await http<Dish[]>('GET', '/v1/dishes?days=60')); emit(); return;
  }
  store.dishes.push({ ...d, photo: photo ? (photo as any).uri : d.photo, id: 'd' + Date.now() }); emit();
}
export async function updateVisit(id: string, patch: Partial<Visit>) {
  if (REMOTE) { const v = await http<Visit>('PATCH', `/v1/visits/${id}`, patch); Object.assign(getVisit(id) || {}, v); emit(); return; }
  const v = getVisit(id); if (v) Object.assign(v, patch); emit();
}
export async function addReceipt(visitId: string, photo: { base64: string; contentType: string }) {
  if (!REMOTE) { getVisit(visitId)?.receipts.push({ id: 'r' + Date.now(), uri: '', addedAt: today() }); emit(); return; }
  const v = await http<Visit>('POST', `/v1/visits/${visitId}/receipts`, photo); Object.assign(getVisit(visitId) || {}, v); emit();
}
export async function saveChefNotes(playerId: string, notes: string) {
  if (REMOTE) await http('PATCH', `/v1/clients/${playerId}/chef-notes`, { chefNotes: notes });
  const p = getPlayer(playerId); if (p) p.chefNotes = notes; emit();
}
export async function commentDish(id: string, comment: string) {
  if (REMOTE) await http('PATCH', `/v1/dishes/${id}/comment`, { comment });
  const d = store.dishes.find((x) => x.id === id); if (d) d.reviewComment = comment.trim() || undefined; emit();
}
export async function saveGuidelines(playerId: string, text: string) {
  if (REMOTE) await http('PATCH', `/v1/clients/${playerId}/guidelines`, { guidelines: text });
  const p = getPlayer(playerId); if (p) p.nutritionistGuidelines = text; emit();
}
export async function addNote(text: string, playerId?: string) {
  if (REMOTE) { replace(store.notes, await http<NutriNote[]>('POST', '/v1/notes', { text, playerId })); emit(); return; }
  store.notes.push({ id: 'n' + Date.now(), text: text.trim(), playerId, date: today(), author: session?.name || 'Nutritionist' }); emit();
}
export async function requestDays(playerId: string, dates: string[], meal: Meal, extraGuests: number, note: string) {
  if (REMOTE) { await http('POST', '/v1/requests', { dates, meal, extraGuests, note }); await loadAll(); return; }
  dates.forEach((date, i) => store.visits.push({ id: 'req' + Date.now() + i, date, playerIds: [playerId], people: 1 + extraGuests, meal, done: false, receipts: [],
    requestStatus: 'Requested', requestedBy: 'Client (app)', extraGuests, requestNote: note || undefined }));
  emit();
}
// Real app: opens Stripe's secure payment page. Stripe tells the server once paid, and the invoice turns Paid in Airtable.
export async function payInvoice(id: string, method: string) {
  if (REMOTE) {
    const { url } = await http<{ url: string }>('POST', `/v1/invoices/${id}/checkout`);
    if (Platform.OS === 'web') window.location.href = url; else await Linking.openURL(url);
    return;
  }
  await new Promise((r) => setTimeout(r, 900));
  const i = getInvoice(id); if (i) { i.status = 'Paid'; i.paidOn = today(); i.method = method; } emit();
}
