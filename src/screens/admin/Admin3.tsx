// Admin, part 3: add visits, plans (with invoices), accounts, replies to nutritionists, chefs' time off.
import React, { useEffect, useState } from 'react';
import { t, locale } from '../../i18n';
import { ActivityIndicator, Alert, Platform, Pressable, RefreshControl, ScrollView, TextInput, View } from 'react-native';
import {
  addTimeOff, adminAccounts, adminAddVisits, adminCreatePlan, adminInvoiceFromPlan, adminMessages, adminMarkMessage, adminPlans, adminReply, adminSendInvoice,
  adminCreateAccount, adminUpdateAccount, adminUpdatePlan, chefChoices, currentUser, listPlayers, removeTimeOff, timeOff, today,
} from '../../api';
import { Accounts, AccountState, AdminMessage, Meal, Plan, PlanInput, TimeOff } from '../../data/types';
import { Button, Card, Chip, Chips, Field, Icon, Label, Note, T, Title } from '../../components/ui';
import { DayPicker } from '../../components/DayPicker';
import { useNav } from '../../nav';
import { colors, fonts, radius } from '../../theme';

const fmt = (iso: string, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) => new Date(iso + 'T12:00:00').toLocaleDateString(locale(), o);
const eur = (n: number) => n.toLocaleString(locale(), { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const addDays = (iso: string, n: number) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const ask = (title: string, text: string, ok: () => void) => {
  if (Platform.OS === 'web') { if (window.confirm(`${title}\n\n${text}`)) ok(); return; }
  Alert.alert(title, text, [{ text: t('Cancel'), style: 'cancel' }, { text: t('Yes'), style: 'destructive', onPress: ok }]);
};
export { ask };

function Done({ title, text }: { title: string; text: string }) {
  const nav = useNav();
  return (
    <View style={{ flex: 1, padding: 24, justifyContent: 'center', gap: 14 }}>
      <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: colors.greenSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="check" color={colors.green} width={2.4} /></View>
      <Title text={title} size={34} />
      <T muted>{text}</T>
      <Button title="Back" onPress={() => nav.back()} />
    </View>
  );
}

function Stepper({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  return (
    <View style={{ flex: 1, gap: 6 }}>
      <Label>{t(label)}</Label>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: colors.line, borderRadius: radius.sm, paddingHorizontal: 10, height: 46, backgroundColor: colors.card }}>
        <Pressable accessibilityLabel={t('One less')} onPress={() => onChange(Math.max(1, value - 1))} hitSlop={8}><T bold size={18}>−</T></Pressable>
        <T bold>{value}</T>
        <Pressable accessibilityLabel={t('One more')} onPress={() => onChange(Math.min(30, value + 1))} hitSlop={8}><T bold size={18}>+</T></Pressable>
      </View>
    </View>
  );
}

// ---- 2. Add visits for clients (inside their plan)
export function AdminNewVisit() {
  const [chefs, setChefs] = useState<{ id: string; name: string }[]>([]);
  const [off, setOff] = useState<TimeOff[]>([]);
  useEffect(() => { chefChoices().then(setChefs).catch(() => {}); timeOff().then(setOff).catch(() => {}); }, []);
  const [clientIds, setClientIds] = useState<string[]>([]);
  const [dates, setDates] = useState<string[]>([]);
  const [kind, setKind] = useState<'visit' | 'meal'>('visit');
  const [meal, setMeal] = useState<Meal>('Dinner');
  const [time, setTime] = useState('');
  const [people, setPeople] = useState(1);
  const [chefId, setChefId] = useState<string | null>(null);
  const [instructions, setInstructions] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(0);
  const offDay = (d: string) => !!chefId && off.some((o) => o.chefId === chefId && d >= o.from && d <= o.until);
  async function save() {
    setBusy(true); setError('');
    try { setDone((await adminAddVisits({ clientIds, dates, meal, time, people, chefId: chefId || undefined, instructions, kind })).created); }
    catch (e: any) { setError(t(e.message)); } finally { setBusy(false); }
  }
  if (done) return <Done title={t('Visits |added')} text={t(done > 1 ? '{n} days added to the planning, inside the client’s plan.' : '{n} day added to the planning, inside the client’s plan.', { n: done })} />;
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Title text={t('Add |visits')} size={32} />
      <T muted>{t('For a client with a plan: the days are linked to the plan and invoiced with it. For a trip or a client without a plan, use a one-off mission.')}</T>
      <View style={{ gap: 6 }}>
        <Label>{t('CLIENT')}</Label>
        <Chips>{listPlayers().map((p) => { const on = clientIds.includes(p.id); return <Chip key={p.id} label={p.name} kind={on ? 'green' : 'line'} onPress={() => { setClientIds(on ? clientIds.filter((x) => x !== p.id) : [...clientIds, p.id]); if (!on) setPeople(Math.max(people, clientIds.length + 1)); }} />; })}</Chips>
        <T muted size={12}>{t('Teammates cooked for together (Leo and Bouke): pick both.')}</T>
      </View>
      <View style={{ gap: 6 }}>
        <Label>{t('WHAT')}</Label>
        <Chips>
          <Chip label="Chef visit" kind={kind === 'visit' ? 'green' : 'line'} onPress={() => setKind('visit')} />
          <Chip label="Fridge meal only" kind={kind === 'meal' ? 'green' : 'line'} onPress={() => setKind('meal')} />
        </Chips>
      </View>
      <View style={{ gap: 6 }}>
        <Label>{t('DAYS')}{dates.length ? ` · ${dates.length}` : ''}</Label>
        <DayPicker start={addDays(today(), -14)} days={70} selected={dates} onToggle={(d) => setDates((x) => (x.includes(d) ? x.filter((y) => y !== d) : [...x, d].sort()))} marked={offDay} />
        {chefId && dates.some(offDay) ? <T size={12} color={colors.amber} bold>{t('The chef is off on some of these days (orange).')}</T> : null}
      </View>
      <View style={{ gap: 6 }}><Label>{t('MEAL')}</Label><Chips>{(['Lunch', 'Dinner'] as Meal[]).map((m) => <Chip key={m} label={m} kind={m === meal ? 'green' : 'line'} onPress={() => setMeal(m)} />)}</Chips></View>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-end' }}>
        {kind === 'visit' ? <Field grow label="ARRIVAL TIME" value={time} onChangeText={setTime} placeholder="18:30" /> : null}
        <Stepper label="PEOPLE" value={people} onChange={setPeople} />
      </View>
      {kind === 'visit' ? <View style={{ gap: 6 }}>
        <Label>{t('CHEF')}</Label>
        <Chips>
          <Chip label="Usual chef" kind={!chefId ? 'green' : 'line'} onPress={() => setChefId(null)} />
          {chefs.map((c) => <Chip key={c.id} label={c.name} kind={chefId === c.id ? 'green' : 'line'} onPress={() => setChefId(c.id)} />)}
        </Chips>
      </View> : null}
      <Field label="INSTRUCTIONS FOR THE CHEF" value={instructions} onChangeText={setInstructions} multiline />
      {error ? <T color={colors.amber} size={13}>{error}</T> : null}
      <Button title={busy ? 'Saving…' : dates.length ? t(dates.length > 1 ? 'Add {n} days' : 'Add {n} day', { n: dates.length }) : 'Pick at least one day'} disabled={busy || !dates.length || !clientIds.length} onPress={save} />
    </ScrollView>
  );
}

// ---- 3 + 4. Plans, with "plan ends soon", extend, end, and invoice from the plan
const STATUS: Record<Plan['status'], { label: string; kind: 'ok' | 'amber' | 'line' | 'green' }> = {
  Upcoming: { label: 'Upcoming', kind: 'line' }, Active: { label: 'Active', kind: 'ok' }, Ended: { label: 'Ended', kind: 'line' }, Cancelled: { label: 'Cancelled', kind: 'line' },
};
function PlanCard({ p, soon, reload }: { p: Plan; soon: boolean; reload: () => void }) {
  const [open, setOpen] = useState(false);
  const [end, setEnd] = useState(p.end || '');
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  async function run(what: string, f: () => Promise<unknown>, done: string) {
    setBusy(what); setMsg('');
    try { await f(); setMsg(t(done)); reload(); } catch (e: any) { setMsg(t(e.message)); } finally { setBusy(''); }
  }
  async function invoice() {
    setBusy('inv'); setMsg('');
    try {
      const r = await adminInvoiceFromPlan(p.id);
      ask(t('Invoice {number} created', { number: r.number }), t('{amount} in draft. Send it to the player now? He gets a notification and can pay in the app.', { amount: eur(r.amount) }),
        () => { adminSendInvoice(r.id).then(() => setMsg(t('Invoice sent.'))).catch((e) => setMsg(t(e.message))); });
      setMsg(t('Invoice {number} created as a draft (see Invoices).', { number: r.number })); reload();
    } catch (e: any) { setMsg(t(e.message)); } finally { setBusy(''); }
  }
  return (
    <Card style={{ gap: 6, borderColor: soon ? colors.amber : colors.line }}>
      <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }} style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
        <T bold size={15} style={{ flex: 1 }}>{p.clients.join(' & ')}</T>
        <Chip label={STATUS[p.status].label} kind={STATUS[p.status].kind} />
      </View>
      <T muted size={13}>{p.start ? fmt(p.start) : '?'} – {p.end ? fmt(p.end, { day: 'numeric', month: 'short', year: 'numeric' }) : '?'} · {t(p.billing)}</T>
      {soon ? <T size={13} bold color={colors.amber}>{p.daysLeft === 0 ? t('Ends today') : t(p.daysLeft === 1 ? 'Ends in {n} day' : 'Ends in {n} days', { n: p.daysLeft || 0 })}</T> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        <Chip label={t('{n} chef visits', { n: p.chefVisits })} kind="line" />
        <Chip label={t('{n} meals', { n: p.meals })} kind="line" />
        {p.left > 0 ? <Chip label={t('{a} to invoice', { a: eur(p.left) })} kind="amber" /> : <Chip label={t('Invoiced')} kind="ok" />}
      </View>
      </Pressable>
      {open ? (
        <View style={{ gap: 10, marginTop: 6 }}>
          <T size={13}>{p.billing === 'Fixed price' ? t('Fixed price: {a}', { a: eur(p.price || 0) }) : t('{v} per chef visit, {m} per meal', { v: eur(p.pricePerVisit || 0), m: eur(p.pricePerMeal || 0) })}
            {p.peopleIncluded ? ` · ${t('{n} people included', { n: p.peopleIncluded })}` : ''}{p.extraPerPerson ? ` · ${t('{a} per extra person', { a: eur(p.extraPerPerson) })}` : ''}</T>
          <T size={13}>{t('{a} to invoice in total, {b} already invoiced', { a: eur(p.due), b: eur(p.invoiced) })}</T>
          {p.left > 0 ? <Button title={busy === 'inv' ? 'Creating…' : t('Create the invoice · {a}', { a: eur(p.left) })} variant="green" disabled={!!busy} onPress={invoice} /> : null}
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
            <Field grow label="LAST DAY" value={end} onChangeText={setEnd} placeholder="2027-01-31" />
            <View style={{ flex: 1 }}><Button title={busy === 'end' ? 'Saving…' : 'Extend'} variant="outline" disabled={!!busy || end === p.end} onPress={() => run('end', () => adminUpdatePlan(p.id, { end }), 'Plan extended.')} /></View>
          </View>
          {p.status !== 'Ended' && p.status !== 'Cancelled' ? <Chip label="Mark as ended" kind="line" onPress={() => ask(t('End this plan?'), p.name, () => run('st', () => adminUpdatePlan(p.id, { status: 'Ended' }), 'Plan ended.'))} /> : null}
          {msg ? <T size={13} color={colors.green} bold>{msg}</T> : null}
        </View>
      ) : null}
    </Card>
  );
}
export function AdminPlans() {
  const nav = useNav();
  const [data, setData] = useState<{ plans: Plan[]; endingSoon: Plan[] } | null>(null);
  const [error, setError] = useState('');
  const [show, setShow] = useState<'current' | 'all'>('current');
  const load = () => adminPlans().then(setData).catch((e) => setError(t(e.message)));
  useEffect(() => { load(); }, []);
  const soonIds = new Set(data?.endingSoon.map((p) => p.id));
  const list = (data?.plans || []).filter((p) => show === 'all' || p.status === 'Active' || p.status === 'Upcoming' || p.left > 0);
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 40 }} refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}>
      <Title text={t('Plans')} size={32} />
      <Button title="New plan" onPress={() => nav.push({ name: 'AdminPlanNew' })} icon={<Icon name="plus" size={18} color={colors.onDark} />} />
      {error ? <Card><T color={colors.amber}>{error}</T></Card> : !data ? <ActivityIndicator color={colors.green} /> : <>
        {data.endingSoon.length ? <Note title="Ending soon" text={t('{n} plan(s) end within 7 days with nothing planned after. Extend them or create the next one.', { n: data.endingSoon.length })} icon={<Icon name="bell" color={colors.amber} />} /> : null}
        <Chips>
          <Chip label="Current and to invoice" kind={show === 'current' ? 'green' : 'line'} onPress={() => setShow('current')} />
          <Chip label="All plans" kind={show === 'all' ? 'green' : 'line'} onPress={() => setShow('all')} />
        </Chips>
        {list.map((p) => <PlanCard key={p.id} p={p} soon={soonIds.has(p.id)} reload={load} />)}
        {!list.length ? <Card><T muted>{t('No plan here.')}</T></Card> : null}
      </>}
    </ScrollView>
  );
}
export function AdminPlanNew() {
  const [clientIds, setClientIds] = useState<string[]>([]);
  const [start, setStart] = useState(today());
  const [end, setEnd] = useState(addDays(today(), 30));
  const [billing, setBilling] = useState<Plan['billing']>('Per visit & meal');
  const [v, setV] = useState<Partial<PlanInput>>({ pricePerVisit: '225', pricePerMeal: '30', peopleIncluded: '1', extraPerPerson: '10', vat: '7' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<{ name: string; linked: number } | null>(null);
  const set = (k: keyof PlanInput) => (x: string) => setV((o) => ({ ...o, [k]: x }));
  async function save() {
    setBusy(true); setError('');
    try { setDone(await adminCreatePlan({ ...v, clientIds, start, end, billing } as PlanInput)); } catch (e: any) { setError(t(e.message)); } finally { setBusy(false); }
  }
  if (done) return <Done title={t('Plan |created')} text={`${done.name}. ${t(done.linked > 1 ? '{n} days already in the planning are now part of it.' : '{n} day already in the planning is now part of it.', { n: done.linked })}`} />;
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Title text={t('New |plan')} size={32} />
      <View style={{ gap: 6 }}>
        <Label>{t('CLIENT')}</Label>
        <Chips>{listPlayers().map((p) => { const on = clientIds.includes(p.id); return <Chip key={p.id} label={p.name} kind={on ? 'green' : 'line'} onPress={() => setClientIds(on ? clientIds.filter((x) => x !== p.id) : [...clientIds, p.id])} />; })}</Chips>
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Field grow label="FIRST DAY" value={start} onChangeText={setStart} placeholder="2027-01-01" />
        <Field grow label="LAST DAY" value={end} onChangeText={setEnd} placeholder="2027-01-31" />
      </View>
      <View style={{ gap: 6 }}><Label>{t('BILLING')}</Label><Chips>
        <Chip label="Per visit & meal" kind={billing === 'Per visit & meal' ? 'green' : 'line'} onPress={() => setBilling('Per visit & meal')} />
        <Chip label="Fixed price" kind={billing === 'Fixed price' ? 'green' : 'line'} onPress={() => setBilling('Fixed price')} />
      </Chips></View>
      {billing === 'Fixed price' ? <Field label="PRICE OF THE PLAN (€, VAT INCL.)" value={v.price || ''} onChangeText={set('price')} keyboardType="numeric" placeholder="3900" /> : (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Field grow label="PER CHEF VISIT (€)" value={v.pricePerVisit || ''} onChangeText={set('pricePerVisit')} keyboardType="numeric" />
          <Field grow label="PER MEAL (€)" value={v.pricePerMeal || ''} onChangeText={set('pricePerMeal')} keyboardType="numeric" />
        </View>
      )}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Field grow label="PEOPLE INCLUDED" value={v.peopleIncluded || ''} onChangeText={set('peopleIncluded')} keyboardType="numeric" />
        <Field grow label="PER EXTRA PERSON (€)" value={v.extraPerPerson || ''} onChangeText={set('extraPerPerson')} keyboardType="numeric" />
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Field grow label="VISITS PER WEEK" value={v.visitsPerWeek || ''} onChangeText={set('visitsPerWeek')} keyboardType="numeric" placeholder="2" />
        <Field grow label="VAT (%)" value={v.vat || ''} onChangeText={set('vat')} keyboardType="numeric" />
      </View>
      <Field label="NOTES" value={v.notes || ''} onChangeText={set('notes')} multiline />
      <T muted size={12}>{t('Days already in the planning for this client and period are added to the plan automatically.')}</T>
      {error ? <T color={colors.amber} size={13}>{error}</T> : null}
      <Button title={busy ? 'Saving…' : 'Create the plan'} disabled={busy || !clientIds.length} onPress={save} />
    </ScrollView>
  );
}

// ---- 5. Accounts: who can log in, first passwords
const STATE: Record<AccountState, { label: string; kind: 'ok' | 'amber' | 'line' }> = {
  active: { label: 'Uses the app', kind: 'ok' }, waiting: { label: 'First login to do', kind: 'amber' }, noPassword: { label: 'No password yet', kind: 'amber' }, off: { label: 'No access', kind: 'line' },
};
function AccountRow({ kind, a, onSaved }: { kind: 'team' | 'client'; a: { id: string; name: string; email: string; state: AccountState; role?: string; family?: string; former?: boolean }; onSaved: (x: Accounts) => void }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState(a.email);
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  async function save(change: Parameters<typeof adminUpdateAccount>[2], done: string) {
    setBusy(true); setMsg('');
    try { onSaved(await adminUpdateAccount(kind, a.id, change)); setMsg(t(done)); setPw(''); } catch (e: any) { setMsg(t(e.message)); } finally { setBusy(false); }
  }
  return (
    <Card style={{ gap: 6 }}>
      {/* only the top line opens and closes the card: tapping a field inside must not close it */}
      <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <View style={{ flex: 1 }}><T bold>{a.name}</T><T muted size={12}>{[a.role && t(a.role), a.email || t('no email'), a.family && t('family: {name}', { name: a.family })].filter(Boolean).join(' · ')}</T></View>
        <Chip label={STATE[a.state].label} kind={STATE[a.state].kind} />
      </Pressable>
      {open ? (
        <View style={{ gap: 10, marginTop: 6 }}>
          <Field label={t('EMAIL')} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
          {email !== a.email ? <Button title={t('Save the email')} variant="outline" disabled={busy} onPress={() => save({ email }, 'Email saved.')} /> : null}
          <Field label={t('FIRST PASSWORD')} value={pw} onChangeText={setPw} autoCapitalize="none" placeholder={t('At least 8 characters')} />
          <T muted size={12}>{t('Give it to them in person or by message. At first login they choose their own; this one stops working.')}</T>
          <Button title={busy ? t('Saving…') : a.state === 'off' ? t('Give access') : t('Set this first password')} variant="green" disabled={busy || pw.length < 8} onPress={() => save({ firstPassword: pw, ...(email !== a.email ? { email } : {}) }, 'Access ready. Send them the app link and this password.')} />
          {a.state !== 'off' ? <Chip label={t('Remove access')} kind="line" onPress={() => ask(t('Remove access?'), a.name, () => save({ appAccess: false }, 'Access removed.'))} /> : null}
          {kind === 'team' ? (a.former
            ? <Chip label={t('Works with Priche again')} kind="line" onPress={() => save({ former: false }, 'Back in the team. Give access again if needed.')} />
            : <Chip label={t('No longer works with Priche')} kind="line" onPress={() => ask(t('No longer works with Priche?'),
                t('{name} loses access to the app and is removed from all players. Past visits and pay stay. You can undo it.', { name: a.name }), () => save({ former: true }, 'Done. Removed from the team.'))} />) : null}
          {msg ? <T size={13} color={colors.green} bold>{msg}</T> : null}
        </View>
      ) : null}
    </Card>
  );
}
function NewAccountForm({ kind, team, onDone }: { kind: 'team' | 'client'; team: Accounts['team']; onDone: (x?: Accounts) => void }) {
  const [role, setRole] = useState<'Chef' | 'Nutritionist' | 'Admin'>('Chef');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [club, setClub] = useState('');
  const [city, setCity] = useState('');
  const [chefs, setChefs] = useState<string[]>([]);
  const [nutris, setNutris] = useState<string[]>([]);
  const [shortJob, setShortJob] = useState(false);
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const flip = (list: string[], set: (x: string[]) => void, id: string) => set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  async function create() {
    setBusy(true); setError('');
    try {
      onDone(await adminCreateAccount(kind === 'team' ? { kind, name, email: email.trim(), role, firstPassword: pw || undefined }
        : { kind, name, email: email.trim(), club, city, chefs, nutritionists: nutris, shortJob, firstPassword: pw || undefined }));
    } catch (e: any) { setError(t(e.message)); } finally { setBusy(false); }
  }
  const now = team.filter((m) => !m.former), cooks = now.filter((m) => m.role === 'Chef' || m.role === 'Admin'), nutriList = now.filter((m) => m.role === 'Nutritionist');
  return (
    <Card style={{ gap: 10, borderColor: colors.green }}>
      <T bold>{kind === 'team' ? t('New team member') : t('New player or client')}</T>
      {kind === 'team' ? (
        <View style={{ gap: 6 }}><Label>{t('ROLE')}</Label>
          <Chips>{(['Chef', 'Nutritionist', 'Admin'] as const).map((r) => <Chip key={r} label={t(r)} kind={r === role ? 'green' : 'line'} onPress={() => setRole(r)} />)}</Chips></View>
      ) : (
        <Chips>
          <Chip label={t('Long term')} kind={!shortJob ? 'green' : 'line'} onPress={() => setShortJob(false)} />
          <Chip label={t('One-off job')} kind={shortJob ? 'green' : 'line'} onPress={() => setShortJob(true)} />
        </Chips>
      )}
      <Field label={t('NAME')} value={name} onChangeText={setName} placeholder={kind === 'team' ? 'Ana Silva' : 'Malik Tillman'} />
      <Field label={t('EMAIL')} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="nom@exemple.com" />
      {kind === 'client' ? <>
        <Field label={t('CLUB')} value={club} onChangeText={setClub} placeholder="KV Mechelen" />
        <Field label={t('CITY')} value={city} onChangeText={setCity} placeholder="Malines" />
        <View style={{ gap: 6 }}><Label>{t('USUAL CHEF')}</Label>
          <Chips>{cooks.map((m) => <Chip key={m.id} label={m.name} kind={chefs.includes(m.id) ? 'green' : 'line'} onPress={() => flip(chefs, setChefs, m.id)} />)}</Chips></View>
        {nutriList.length ? <View style={{ gap: 6 }}><Label>{t('NUTRITIONIST')}</Label>
          <Chips>{nutriList.map((m) => <Chip key={m.id} label={m.name} kind={nutris.includes(m.id) ? 'green' : 'line'} onPress={() => flip(nutris, setNutris, m.id)} />)}</Chips></View> : null}
      </> : null}
      <Field label={t('FIRST PASSWORD')} value={pw} onChangeText={setPw} autoCapitalize="none" placeholder={t('Optional, at least 8 characters')} />
      <T muted size={12}>{t('With a first password, the account can log in right away. Without one, you can give access later from this list.')}</T>
      {error ? <T size={13} color={colors.amber}>{error}</T> : null}
      <Button title={busy ? t('Saving…') : t('Create the account')} variant="green" disabled={busy || !name.trim() || (!!pw && pw.length < 8)} onPress={create} />
      <Chip label={t('Cancel')} kind="line" onPress={() => onDone()} />
    </Card>
  );
}
export function AdminAccounts() {
  const [data, setData] = useState<Accounts | null>(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'team' | 'client'>('team');
  useEffect(() => { adminAccounts().then(setData).catch((e) => setError(t(e.message))); }, []);
  const list = tab === 'team' ? data?.team || [] : data?.clients || [];
  const [adding, setAdding] = useState(false);
  const [made, setMade] = useState('');
  const [showFormer, setShowFormer] = useState(false);
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 10, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Title text={t('App |accounts')} size={32} />
      <Chips>
        <Chip label={t('Team')} kind={tab === 'team' ? 'green' : 'line'} onPress={() => { setTab('team'); setAdding(false); }} />
        <Chip label={t('Clients')} kind={tab === 'client' ? 'green' : 'line'} onPress={() => { setTab('client'); setAdding(false); }} />
      </Chips>
      {data && !adding ? <Button title={tab === 'team' ? t('+ New chef, nutritionist or admin') : t('+ New player')} variant="outline" onPress={() => { setAdding(true); setMade(''); }} /> : null}
      {data && adding ? <NewAccountForm key={tab} kind={tab} team={data.team} onDone={(x) => { setAdding(false); if (x) { setData(x); setMade(t('Account created.')); } }} /> : null}
      {made ? <T size={13} color={colors.green} bold>{made}</T> : null}
      {error ? <Card><T color={colors.amber}>{error}</T></Card> : !data ? <ActivityIndicator color={colors.green} /> : list.filter((a) => !('former' in a && a.former)).map((a) => <AccountRow key={a.id} kind={tab} a={a} onSaved={setData} />)}
      {tab === 'team' && data?.team.some((a) => a.former) ? <>
        <Pressable onPress={() => setShowFormer(!showFormer)} accessibilityRole="button"><Label>{t('NO LONGER WITH PRICHE')} · {data.team.filter((a) => a.former).length} {showFormer ? '▴' : '▾'}</Label></Pressable>
        {showFormer ? data.team.filter((a) => a.former).map((a) => <AccountRow key={a.id} kind="team" a={a} onSaved={setData} />) : null}
      </> : null}
      <T muted size={12}>{t('The app link: https://api.priche.be/app (and the iPhone app once it is published).')}</T>
    </ScrollView>
  );
}

// ---- 6. Messages from nutritionists, answered from the app
function MessageCard({ m, onChange }: { m: AdminMessage; onChange: (x: AdminMessage[]) => void }) {
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function send() {
    setBusy(true); setError('');
    try { onChange(await adminReply(m.id, reply)); setReply(''); } catch (e: any) { setError(t(e.message)); } finally { setBusy(false); }
  }
  return (
    <Card style={{ gap: 8, borderColor: m.status === 'New' ? colors.amber : colors.line }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
        <T bold size={13} style={{ flex: 1 }}>{m.author}{m.player ? ` · ${m.player}` : ''}</T>
        <T muted size={12}>{fmt(m.date)}</T>
      </View>
      {m.topic ? <Chips><Chip label={m.topic} kind={m.status === 'New' ? 'amber' : 'line'} /></Chips> : null}
      <T>{m.text}</T>
      {m.reply ? <View style={{ backgroundColor: colors.greenSoft, borderRadius: radius.sm, padding: 10 }}><T size={13}><T bold size={13}>{t('Priche')}</T> · {m.reply}</T></View> : null}
      <TextInput accessibilityLabel={t('Your answer')} value={reply} onChangeText={setReply} placeholder={m.reply ? t('Write another answer…') : t('Your answer…')} placeholderTextColor={colors.muted} multiline
        style={{ fontFamily: fonts.sans, fontSize: 14, color: colors.ink, padding: 10, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.bg, minHeight: 44 }} />
      {error ? <T size={12} color={colors.amber}>{error}</T> : null}
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <Chip label={busy ? 'Sending…' : 'Send the answer'} kind="green" onPress={reply.trim() && !busy ? send : undefined} />
        {m.status === 'New' ? <Chip label="Mark as handled" kind="line" onPress={() => adminMarkMessage(m.id, 'Handled').then(onChange)} /> : null}
      </View>
    </Card>
  );
}
export function AdminMessages() {
  const [data, setData] = useState<AdminMessage[] | null>(null);
  const [error, setError] = useState('');
  const load = () => adminMessages().then(setData).catch((e) => setError(t(e.message)));
  useEffect(() => { load(); }, []);
  const open = data?.filter((m) => m.status === 'New') || [];
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 40 }} refreshControl={<RefreshControl refreshing={false} onRefresh={load} />} keyboardShouldPersistTaps="handled">
      <Title text={t('Messages from |nutritionists')} size={32} />
      <T muted size={13}>{t('Your answer appears under her message in the app, and she gets a notification.')}</T>
      {error ? <Card><T color={colors.amber}>{error}</T></Card> : !data ? <ActivityIndicator color={colors.green} /> : <>
        <Label>{t('TO HANDLE')} · {open.length}</Label>
        {open.map((m) => <MessageCard key={m.id} m={m} onChange={setData} />)}
        {!open.length ? <Card><T muted>{t('Nothing waiting.')}</T></Card> : null}
        {data.length > open.length ? <Label>{t('HANDLED')}</Label> : null}
        {data.filter((m) => m.status !== 'New').map((m) => <MessageCard key={m.id} m={m} onChange={setData} />)}
      </>}
    </ScrollView>
  );
}

// ---- 7. Chefs' time off (chefs set their own; admins see everyone and can add for a chef)
const REASONS: TimeOff['reason'][] = ['Holidays', 'Not available', 'Sick', 'Other'];
export function TimeOffSection({ admin }: { admin?: boolean }) {
  const [list, setList] = useState<TimeOff[] | null>(null);
  const [chefs, setChefs] = useState<{ id: string; name: string }[]>([]);
  const [adding, setAdding] = useState(false);
  const [dates, setDates] = useState<string[]>([]);
  const [reason, setReason] = useState<TimeOff['reason']>('Holidays');
  const [chefId, setChefId] = useState<string | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { timeOff().then(setList).catch(() => setList([])); if (admin) chefChoices().then(setChefs).catch(() => {}); }, [admin]);
  const from = dates[0], until = dates.length > 1 ? dates[dates.length - 1] : dates[0];
  function tap(d: string) { if (dates.length !== 1 || d < dates[0]) setDates([d]); else setDates([dates[0], d]); }
  async function save() {
    setError('');
    try { setList(await addTimeOff({ from, until, reason, chefId: chefId || undefined })); setAdding(false); setDates([]); } catch (e: any) { setError(t(e.message)); }
  }
  const me = currentUser();
  return (
    <View style={{ gap: 8 }}>
      <Label>{admin ? t('CHEFS DAYS OFF') : t('MY DAYS OFF')}</Label>
      {!list ? <ActivityIndicator color={colors.green} /> : list.length ? list.map((o) => (
        <View key={o.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderColor: colors.line }}>
          <View style={{ flex: 1 }}>
            <T bold>{admin ? `${o.chefName} · ` : ''}{fmt(o.from)}{o.until !== o.from ? ` – ${fmt(o.until)}` : ''}</T>
            <T muted size={12}>{t(o.reason)}{o.note ? ` · ${o.note}` : ''}</T>
          </View>
          {admin || o.chefId === me?.id ? <Chip label="Remove" kind="line" onPress={() => ask(t('Remove this day off?'), `${fmt(o.from)} – ${fmt(o.until)}`, () => removeTimeOff(o.id).then(setList))} /> : null}
        </View>
      )) : <T muted>{admin ? t('No chef is off in the coming days.') : t('No day off planned.')}</T>}
      {adding ? (
        <Card style={{ gap: 10 }}>
          {admin ? <View style={{ gap: 6 }}><Label>{t('CHEF')}</Label><Chips>{chefs.map((c) => <Chip key={c.id} label={c.name} kind={chefId === c.id ? 'green' : 'line'} onPress={() => setChefId(c.id)} />)}</Chips></View> : null}
          <T muted size={12}>{t('Tap the first day, then the last day.')}</T>
          <DayPicker start={today()} days={56} selected={from ? (until && until !== from ? Array.from({ length: Math.round((Date.parse(until) - Date.parse(from)) / 86400_000) + 1 }, (_, i) => addDays(from, i)) : [from]) : []} onToggle={tap} />
          <Chips>{REASONS.map((r) => <Chip key={r} label={r} kind={reason === r ? 'green' : 'line'} onPress={() => setReason(r)} />)}</Chips>
          {error ? <T size={12} color={colors.amber}>{error}</T> : null}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}><Button title="Save" variant="green" disabled={!from || (admin && !chefId)} onPress={save} /></View>
            <View style={{ flex: 1 }}><Button title="Cancel" variant="outline" onPress={() => { setAdding(false); setDates([]); }} /></View>
          </View>
        </Card>
      ) : <Chip label={admin ? 'Add a day off for a chef' : 'I am not available…'} kind="green" onPress={() => setAdding(true)} />}
    </View>
  );
}
export function AdminTimeOff() {
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Title text={t('Chefs |availability')} size={32} />
      <T muted size={13}>{t('Chefs add their days off in the app (My month). The planning shows when a visit falls on one.')}</T>
      <TimeOffSection admin />
    </ScrollView>
  );
}
