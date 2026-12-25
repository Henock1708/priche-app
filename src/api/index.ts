// The app talks only to this module.
// - With EXPO_PUBLIC_API_URL set (real app): every call goes to the Priche server, which reads and writes Airtable.
// - Without it (web preview): sample data in memory.
// Screens read from the local store synchronously; loads and changes refresh it and re-render.
import { Linking, Platform } from 'react-native';
import * as mock from '../data/mock';
import { AwayReason, Billing, ChefGuide, ChefMonth, ChefPay, MissionInput, Phase, TeamRow, Dish, Invoice, Meal, NutriNote, Overview, Planning, PlanRow, Player, Recipe, Role, User, Verdict, Visit } from '../data/types';
import { http, setToken, getStoredToken } from './http';
import { registerPhone, unregisterPhone } from '../notifications';
import { getLang } from '../i18n';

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
    config = await http<typeof config>('GET', '/v1/config').catch(() => config);
    if (session.role === 'client') {
      replace(store.invoices, await http<Invoice[]>('GET', '/v1/invoices'));
      // Back from the Stripe page: confirm the payment at once (web: ?paid=<id>; phone: the invoice just opened for payment).
      const back = Platform.OS === 'web' && typeof location !== 'undefined' ? new URLSearchParams(location.search).get('paid') : null;
      if (back && Platform.OS === 'web') history.replaceState(null, '', location.pathname);
      for (const id of new Set([back, pendingPay].filter(Boolean) as string[])) {
        const i = getInvoice(id);
        if (i && i.status !== 'Paid') {
          const fresh = await http<Invoice | undefined>('POST', `/v1/invoices/${id}/confirm`).catch(() => undefined);
          if (fresh) Object.assign(i, fresh);
          if (fresh?.status === 'Paid' && id === pendingPay) pendingPay = null;
        } else if (id === pendingPay) pendingPay = null;
      }
    }
    else replace(store.recipes, await http<Recipe[]>('GET', '/v1/recipes'));
    loadedOnce = true;
  } finally { loading = false; emit(); }
}
export const refresh = loadAll;

// ---- session
export type SignInResult = { user: User } | { needsNewPassword: true; setupToken: string };

// In the web preview the role is picked on the login screen. In the real app the account decides.
export async function signIn(email: string, password: string, previewRole: Role | 'admin' = 'chef'): Promise<SignInResult> {
  if (!REMOTE) {
    if (!email.includes('@') || password.length < 4) throw new Error('Check your email and password.');
    const base = previewRole === 'admin' ? mock.demoAdmin : previewRole === 'nutritionist' ? mock.demoNutri : previewRole === 'client' ? mock.demoClient : mock.demoChef;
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
  session = { id: u.id, name: u.name, email: u.email, role: u.role, admin: !!u.admin, family: !!u.family, playerId: u.role === 'client' ? u.id : undefined };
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
// Who comes: from the server, or in the preview the chef picked / the usual chef.
export function chefNamesOf(v: Visit): string[] {
  if (v.chefNames) return v.chefNames;
  if (REMOTE) return [];
  const ids = v.chefIds?.length ? v.chefIds : [...new Set(v.playerIds.map((p) => mock.usualChef[p]).filter(Boolean))];
  return ids.map((id) => mock.chefs.find((c) => c.id === id)?.name).filter(Boolean) as string[];
}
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
let pendingPay: string | null = null;
export async function payInvoice(id: string, method: string) {
  if (REMOTE) {
    const { url } = await http<{ url: string }>('POST', `/v1/invoices/${id}/checkout`);
    pendingPay = id;
    if (Platform.OS === 'web') window.location.href = url; else await Linking.openURL(url);
    return;
  }
  await new Promise((r) => setTimeout(r, 900));
  const i = getInvoice(id); if (i) { i.status = 'Paid'; i.paidOn = today(); i.method = method; } emit();
}


// ---- WhatsApp with Priche (no chat inside the app: it opens WhatsApp)
let config: { whatsapp?: string } = REMOTE ? {} : { whatsapp: '32470000000' };
export const hasWhatsApp = () => !!config.whatsapp;
export async function openWhatsApp(text = '') {
  if (!config.whatsapp) throw new Error('WhatsApp is not set up yet. Ask the Priche team.');
  const url = `https://wa.me/${config.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
  if (Platform.OS === 'web') window.open(url, '_blank'); else await Linking.openURL(url);
}

// ---- client: feedback on a dish, own preferences, absence mode
export async function rateDish(id: string, verdict: Verdict | null, comment: string) {
  if (REMOTE) { const d = await http<Dish>('PATCH', `/v1/dishes/${id}/verdict`, { verdict, comment }); Object.assign(store.dishes.find((x) => x.id === id) || {}, d); emit(); return; }
  const d = store.dishes.find((x) => x.id === id); if (d) { d.clientVerdict = verdict || undefined; d.clientComment = comment.trim() || undefined; } emit();
}
export type Prefs = { allergies: string[]; neverOnThePlate: string; alsoLoves: string; favouriteDishes: string; matchDayFood: string };
export async function savePreferences(playerId: string, p: Prefs) {
  if (REMOTE) { await http('PATCH', '/v1/me/preferences', p); await loadAll(); return; }
  const x = getPlayer(playerId); if (!x) return;
  const lines = (v: string) => v.split(/\n|,|;/).map((y) => y.trim()).filter(Boolean);
  Object.assign(x, { allergies: p.allergies, neverOnThePlate: lines(p.neverOnThePlate), alsoLoves: p.alsoLoves, favouriteDishes: p.favouriteDishes || undefined, matchDayFood: p.matchDayFood || undefined });
  emit();
}
export async function setAway(playerId: string, away: { from: string; until: string; reason: AwayReason } | null) {
  if (REMOTE) { await http('PATCH', '/v1/me/away', away || {}); await loadAll(); return; }
  const x = getPlayer(playerId); if (x) Object.assign(x, { awayFrom: away?.from, awayUntil: away?.until, awayReason: away?.reason }); emit();
}

// ---- chef: visits of the month, for their invoice
export async function chefMonth(month: string): Promise<ChefMonth> {
  if (REMOTE) return http<ChefMonth>('GET', `/v1/chef/month?month=${month}`);
  const visits = store.visits.filter((v) => v.date.startsWith(month) && (!v.requestStatus || v.requestStatus === 'Confirmed') && (v.chefIds?.length ? v.chefIds.includes(session!.id) : v.playerIds.some((p) => mock.usualChef[p] === session!.id)))
    .sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')))
    .map((v) => ({ id: v.id, date: v.date, time: v.time, meal: v.meal, people: v.people, clients: playersOf(v).map((p) => p.name), city: v.city || playersOf(v)[0]?.city, done: v.done, past: v.date <= today() }));
  return { month, visits, total: visits.length, done: visits.filter((v) => v.past).length, people: visits.reduce((n, v) => n + v.people, 0) };
}

// ---- admin side (Team role Admin)
const fromServer = <X,>(path: string) => http<X>('GET', path);
function mockRow(v: Visit): PlanRow {
  const ps = playersOf(v);
  const chefIds = v.chefIds?.length ? v.chefIds : [...new Set(ps.map((p) => mock.usualChef[p.id]).filter(Boolean))];
  const away = ps.map((p) => (p.awayFrom && v.date >= p.awayFrom && v.date <= (p.awayUntil || p.awayFrom) ? p.awayReason : undefined)).find(Boolean);
  return {
    id: v.id, date: v.date, time: v.time, meal: v.meal, people: v.people, clients: ps.map((p) => ({ id: p.id, name: p.name })),
    chefIds, chefNames: chefIds.map((id) => mock.chefs.find((c) => c.id === id)?.name || '?'), chefPicked: !!v.chefIds?.length,
    city: v.city || ps[0]?.city, oneOff: !!v.city, requestStatus: v.requestStatus, requestedBy: v.requestedBy, requestNote: v.requestNote, instructions: v.instructions,
    done: v.done, away, dishes: dishesOfVisit(v.id).length, amount: v.requestStatus && v.requestStatus !== 'Confirmed' ? 0 : 225 + 30 + Math.max(0, (v.extraGuests || 0)) * 30,
  };
}
const byTime = (a: PlanRow, b: PlanRow) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || ''));
const isOpen = (r: PlanRow) => r.requestStatus === 'Requested' || r.requestStatus === 'Checking with chef';
const confirmed = (r: PlanRow) => !r.requestStatus || r.requestStatus === 'Confirmed';

export async function adminPlanning(from: string, to: string): Promise<Planning> {
  if (REMOTE) return fromServer<Planning>(`/v1/admin/planning?from=${from}&to=${to}`);
  return { visits: store.visits.filter((v) => v.date >= from && v.date <= to).map(mockRow).sort(byTime), chefs: mock.chefs };
}
export async function adminRequests(): Promise<{ open: PlanRow[]; answered: PlanRow[] }> {
  if (REMOTE) return fromServer('/v1/admin/requests');
  const rows = store.visits.filter((v) => v.requestStatus).map(mockRow).sort(byTime);
  return { open: rows.filter(isOpen), answered: rows.filter((r) => !isOpen(r) && r.date >= today()) };
}
export async function adminOverview(): Promise<Overview> {
  if (REMOTE) return fromServer<Overview>('/v1/admin/overview');
  const t = today(); const month = t.slice(0, 7);
  const rows = store.visits.map(mockRow);
  const inMonth = rows.filter((r) => r.date.startsWith(month) && confirmed(r));
  const perChef = new Map<string, number>();
  inMonth.filter((r) => r.date <= t).forEach((r) => r.chefIds.forEach((id) => perChef.set(id, (perChef.get(id) || 0) + 1)));
  return {
    month,
    figures: { visitsDone: inMonth.filter((r) => r.date <= t).length, visitsPlanned: inMonth.length, activePlayers: store.players.length, revenue: inMonth.reduce((n, r) => n + r.amount, 0), openRequests: rows.filter(isOpen).length },
    chefs: [...perChef].map(([id, visits]) => ({ id, name: mock.chefs.find((c) => c.id === id)?.name || '?', visits })).sort((a, b) => b.visits - a.visits),
    alerts: {
      noDish: rows.filter((r) => r.date < t && r.dishes === 0 && confirmed(r)),
      openRequests: rows.filter(isOpen),
      awayButVisit: rows.filter((r) => r.date >= t && r.away && confirmed(r)),
      noChef: rows.filter((r) => r.date >= t && !r.chefIds.length && confirmed(r)),
    },
  };
}
export type AdminPatch = { chefId?: string | null; requestStatus?: PlanRow['requestStatus']; time?: string; city?: string };
export async function adminUpdateVisit(id: string, patch: AdminPatch): Promise<PlanRow> {
  if (REMOTE) { const r = await http<PlanRow>('PATCH', `/v1/admin/visits/${id}`, patch); loadAll().catch(() => {}); return r; }
  const v = getVisit(id)!;
  if (patch.chefId !== undefined) v.chefIds = patch.chefId ? [patch.chefId] : [];
  if (patch.requestStatus) v.requestStatus = patch.requestStatus;
  if (patch.time !== undefined) v.time = patch.time || undefined;
  if (patch.city !== undefined) v.city = patch.city || undefined;
  emit();
  return mockRow(v);
}


// ---- wave 2: billing, chefs' pay, missions (admin)
export async function adminBilling(): Promise<Billing> {
  if (REMOTE) return fromServer<Billing>('/v1/admin/billing');
  const inv = (n: string, client: string, amount: number, status: any, dueDate: string, paidOn?: string) => ({ id: n, number: n, client, subject: '', dueDate, amount, status, paidOn });
  return {
    totals: { toSend: 2420, waiting: 1980, overdue: 880, paidThisMonth: 3900 },
    invoices: {
      toSend: [inv('2026-151', 'Leo H. & Bouke B.', 2420, 'Draft', '2026-12-28')],
      waiting: [inv('2026-150', 'Leo H.', 1980, 'Sent', '2026-12-28')],
      overdue: [inv('2026-146', 'Jordan K.', 880, 'Overdue', '2026-12-10')],
      paid: [inv('2026-140', 'Malik T.', 3900, 'Paid', '2026-11-19', '2026-12-02')],
    },
    plans: [{ id: 'pl1', name: 'Leo H. & Bouke B. · 2 Nov – 6 Dec', client: 'Leo H. & Bouke B.', start: '2026-11-02', end: '2026-12-06', billing: 'Per visit & meal', due: 2420, invoiced: 0, left: 2420 }],
    outside: [{ client: 'Leo H. & Bouke B.', days: ['2026-12-09', '2026-12-12', '2026-12-15'], meals: 4 }],
    missions: [{ id: 'v8', date: '2026-12-29', client: 'Jordan K.', city: 'Lisbon', price: 450 }],
  };
}
export async function adminChefPay(month: string): Promise<ChefPay> {
  if (REMOTE) return fromServer<ChefPay>(`/v1/admin/chefs?month=${month}`);
  const rows = store.visits.filter((v) => v.date.startsWith(month) && v.date <= today() && (!v.requestStatus || v.requestStatus === 'Confirmed')).map(mockRow);
  const per = new Map<string, { date: string; client: string; city?: string }[]>();
  rows.forEach((r) => r.chefIds.forEach((id) => per.set(id, [...(per.get(id) || []), { date: r.date, client: r.clients.map((c) => c.name).join(' & '), city: r.city }])));
  const rates: Record<string, number> = { u1: 120, u5: 110 };
  const chefs = [...per].map(([id, visits]) => ({ id, name: mock.chefs.find((c) => c.id === id)?.name || '?', count: visits.length, rate: rates[id], total: rates[id] * visits.length, visits }));
  return { month, chefs, total: chefs.reduce((n, c) => n + (c.total || 0), 0) };
}
export async function createMission(m: MissionInput) {
  if (REMOTE) { const r = await http<{ created: number }>('POST', '/v1/admin/missions', m); await loadAll(); return r; }
  m.dates.forEach((date, i) => store.visits.push({ id: 'mis' + Date.now() + i, date, time: m.time, playerIds: [m.clientId || 'p3'], people: m.people, meal: m.meal, done: false, receipts: [], city: m.city, chefIds: m.chefId ? [m.chefId] : [], instructions: m.note }));
  emit(); return { created: m.dates.length };
}
export async function chefChoices(): Promise<{ id: string; name: string }[]> {
  if (!REMOTE) return mock.chefs;
  return (await adminPlanning(today(), today())).chefs;
}

// ---- nutritionists: team view, phase, report
export async function nutriTeam(): Promise<TeamRow[]> {
  if (REMOTE) return fromServer<TeamRow[]>('/v1/nutri/team');
  return store.players.filter((p) => p.club !== 'Private client').map((p) => {
    const ds = dishesOfPlayer(p.id);
    return { id: p.id, name: p.name, club: p.club, phase: p.phase, phaseUntil: p.phaseUntil, visitsThisWeek: store.visits.filter((v) => v.playerIds.includes(p.id) && v.date >= '2026-12-14' && v.date <= '2026-12-20').length,
      nextVisit: upcomingFor(p.id)[0]?.date, dishes7: ds.length, toComment: ds.filter((d) => !d.reviewComment).length, loved: ds.filter((d) => d.clientVerdict === 'Loved it').length,
      notForMe: ds.filter((d) => d.clientVerdict === 'Not for me').length, lastDish: ds[0] ? { name: ds[0].name, date: ds[0].date, photo: ds[0].photo } : undefined };
  });
}
export async function setPhase(playerId: string, phase: Phase | null, until?: string) {
  if (REMOTE) await http('PATCH', `/v1/clients/${playerId}/phase`, { phase, until });
  const p = getPlayer(playerId); if (p) { p.phase = phase || undefined; p.phaseUntil = phase ? until : undefined; } emit();
}
export async function openReport(playerId: string, from: string, to: string) {
  if (!REMOTE) throw new Error('The report opens in the real app, with the real dishes.');
  const { url } = await http<{ url: string }>('POST', `/v1/reports/${playerId}`, { from, to });
  const full = `${url}?lang=${getLang()}`;
  if (Platform.OS === 'web') window.open(full, '_blank'); else await Linking.openURL(full);
}

// ---- clients: invite a teammate
export async function sendReferral(r: { name: string; phone: string; club: string; note: string }) {
  if (REMOTE) await http('POST', '/v1/referrals', r);
  else await new Promise((x) => setTimeout(x, 400));
}

// ---- chefs: guide and contract
export async function chefGuide(): Promise<ChefGuide> {
  if (REMOTE) return fromServer<ChefGuide>('/v1/chef/guide');
  return { contract: { url: 'https://priche.be', name: 'Priche chef agreement.pdf' } };
}
export async function acceptContract(): Promise<string> {
  if (REMOTE) return (await http<{ acceptedOn: string }>('POST', '/v1/chef/guide/accept')).acceptedOn;
  return new Date().toISOString();
}
export async function openUrl(url: string) { if (Platform.OS === 'web') window.open(url, '_blank'); else await Linking.openURL(url); }
