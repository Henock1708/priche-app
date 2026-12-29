// Admin side (Henock, Hiram): who goes where, client requests, alerts and key figures.
import React, { useCallback, useEffect, useState } from 'react';
import { t, locale } from '../../i18n';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { adminChangeVisit, adminOverview, adminPlanning, adminRequests, adminUpdateVisit, AdminPatch, getVisit, today } from '../../api';
import { ask } from './Admin3';
import { Overview, PlanRow, RequestStatus } from '../../data/types';
import { Button, Card, Chip, Chips, Field, Icon, Label, Note, Section, T, Title } from '../../components/ui';
import { useNav } from '../../nav';
import { MatchBadge } from '../../components/Match';
import { colors, radius } from '../../theme';

const fmt = (iso: string, o: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }) => new Date(iso + 'T12:00:00').toLocaleDateString(locale(), o);
const eur = (n: number) => n.toLocaleString(locale(), { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const addDays = (iso: string, n: number) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const monday = (iso: string) => { const d = new Date(iso + 'T12:00:00'); return addDays(iso, -((d.getDay() + 6) % 7)); };

// Rows and chefs seen last, so the detail screen opens at once.
const rows = new Map<string, PlanRow>();
let chefList: { id: string; name: string }[] = [];
const remember = (list: PlanRow[]) => list.forEach((r) => rows.set(r.id, r));

function useLoad<X>(load: () => Promise<X>, deps: unknown[]) {
  const [data, setData] = useState<X | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const run = useCallback(async () => {
    setBusy(true); setError('');
    try { setData(await load()); } catch (e: any) { setError(t(e.message || 'Something went wrong. Try again.')); } finally { setBusy(false); }
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { run(); }, [run]);
  return { data, error, busy, reload: run };
}

const REQUEST: Record<RequestStatus, { label: string; kind: 'ok' | 'amber' | 'line' }> = {
  Requested: { label: 'New request', kind: 'amber' },
  'Checking with chef': { label: 'Checking with chef', kind: 'amber' },
  Confirmed: { label: 'Confirmed', kind: 'ok' },
  Declined: { label: 'Declined', kind: 'line' },
};
const AWAY: Record<string, string> = { Holidays: 'On holiday', 'Training camp': 'Training camp', 'National team': 'National team', Other: 'Away' };

// One visit, as a compact card: when, who, which chef, where.
function Row({ r, showDate }: { r: PlanRow; showDate?: boolean }) {
  const nav = useNav();
  return (
    <Card onPress={() => nav.push({ name: 'AdminVisit', id: r.id })} style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 }}>
          <Icon name="clock" size={15} color={colors.muted} />
          <T bold size={13}>{[showDate ? fmt(r.date) : '', r.time || t('time to set'), t(r.meal)].filter(Boolean).join(' · ')}</T>
        </View>
        {r.done ? <Chip label="Done" kind="ok" /> : r.requestStatus && r.requestStatus !== 'Confirmed' ? <Chip label={REQUEST[r.requestStatus].label} kind={REQUEST[r.requestStatus].kind} /> : null}
      </View>
      <T bold size={16}>{r.clients.map((c) => c.name).join(t(' and '))}{r.people > r.clients.length ? <T muted size={13}>{'  '}{t('{n} people', { n: r.people })}</T> : null}</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <Icon name="chef" size={15} color={r.chefNames.length ? colors.green : colors.amber} />
          <T size={13} bold color={r.chefNames.length ? colors.green : colors.amber}>{r.chefNames.length ? r.chefNames.join(', ') : t('No chef')}</T>
        </View>
        {r.city ? <T muted size={13}>· {r.city}</T> : null}
        {r.oneOff ? <Chip label="One-off" kind="line" /> : null}
        {r.away ? <Chip label={AWAY[r.away]} kind="amber" /> : null}
        {r.matchDay ? <Chip label="Match day" kind="green" /> : r.dayBefore ? <Chip label="Day before a match" kind="green" /> : null}
        {r.chefOff?.length ? <Chip label={t('{name} is off', { name: r.chefOff.map((o) => o.name).join(', ') })} kind="amber" /> : null}
      </View>
    </Card>
  );
}

function Loading({ busy, error, onRetry }: { busy: boolean; error: string; onRetry: () => void }) {
  if (error) return <Card><T color={colors.amber}>{error}</T><Chip label="Try again" kind="line" onPress={onRetry} /></Card>;
  return busy ? <ActivityIndicator color={colors.green} style={{ marginTop: 20 }} /> : null;
}

// ---- Planning: one week, every chef, filters by chef, city and client
export function AdminPlanning() {
  const [start, setStart] = useState(monday(today()));
  const end = addDays(start, 6);
  const { data, error, busy, reload } = useLoad(() => adminPlanning(start, end), [start]);
  const [chef, setChef] = useState<string | null>(null);
  const [city, setCity] = useState<string | null>(null);
  const [client, setClient] = useState<string | null>(null);
  if (data) { remember(data.visits); chefList = data.chefs; }
  const all = data?.visits || [];
  const cities = [...new Set(all.map((r) => r.city).filter(Boolean) as string[])].sort();
  const clients = [...new Map(all.flatMap((r) => r.clients).map((c) => [c.id, c.name])).entries()].sort((a, b) => a[1].localeCompare(b[1]));
  const chefsHere = (data?.chefs || []).filter((c) => all.some((r) => r.chefIds.includes(c.id)));
  const list = all.filter((r) => (!chef || (chef === 'none' ? !r.chefIds.length : r.chefIds.includes(chef))) && (!city || r.city === city) && (!client || r.clients.some((c) => c.id === client)));
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const filtered = chef || city || client;

  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 40 }} refreshControl={<RefreshControl refreshing={false} onRefresh={reload} />}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <Title text={t('Planning, |all chefs')} size={32} />
        <PlusButton />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('Previous week')} onPress={() => setStart(addDays(start, -7))} hitSlop={10} style={arrow}><Icon name="back" size={18} /></Pressable>
        <Pressable accessibilityRole="button" onPress={() => setStart(monday(today()))}>
          <T bold>{fmt(start, { day: 'numeric', month: 'short' })} – {fmt(end, { day: 'numeric', month: 'short' })}</T>
          {start !== monday(today()) ? <T muted size={11} style={{ textAlign: 'center' }}>{t('Back to this week')}</T> : null}
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={t('Next week')} onPress={() => setStart(addDays(start, 7))} hitSlop={10} style={arrow}><Icon name="chev" size={18} /></Pressable>
      </View>

      <View style={{ gap: 8 }}>
        <Label>{t('CHEF')}</Label>
        <Chips>
          <Chip label="Everyone" kind={!chef ? 'green' : 'line'} onPress={() => setChef(null)} />
          {chefsHere.map((c) => <Chip key={c.id} label={c.name} kind={chef === c.id ? 'green' : 'line'} onPress={() => setChef(chef === c.id ? null : c.id)} />)}
          {all.some((r) => !r.chefIds.length) ? <Chip label="No chef" kind={chef === 'none' ? 'green' : 'amber'} onPress={() => setChef(chef === 'none' ? null : 'none')} /> : null}
        </Chips>
        {cities.length > 1 ? <><Label>{t('CITY')}</Label><Chips>
          <Chip label="All" kind={!city ? 'green' : 'line'} onPress={() => setCity(null)} />
          {cities.map((c) => <Chip key={c} label={c} kind={city === c ? 'green' : 'line'} onPress={() => setCity(city === c ? null : c)} />)}
        </Chips></> : null}
        {clients.length > 1 ? <><Label>{t('CLIENT')}</Label><Chips>
          <Chip label="Everyone" kind={!client ? 'green' : 'line'} onPress={() => setClient(null)} />
          {clients.map(([id, name]) => <Chip key={id} label={name} kind={client === id ? 'green' : 'line'} onPress={() => setClient(client === id ? null : id)} />)}
        </Chips></> : null}
      </View>

      <Loading busy={busy && !data} error={error} onRetry={reload} />
      {data ? <T muted size={13}>{t(list.length > 1 ? '{n} visits this week' : '{n} visit this week', { n: list.length })}{filtered ? ` · ${t('filtered')}` : ''}</T> : null}
      {data ? days.map((d) => {
        const dayRows = list.filter((r) => r.date === d);
        if (!dayRows.length) return null;
        return (
          <View key={d} style={{ gap: 8 }}>
            <T bold size={13} color={d === today() ? colors.green : colors.muted} style={{ marginTop: 6 }}>{fmt(d, { weekday: 'long', day: 'numeric', month: 'long' }).toUpperCase()}{d === today() ? ` · ${t('TODAY')}` : ''}</T>
            {dayRows.map((r) => <Row key={r.id} r={r} />)}
          </View>
        );
      }) : null}
      {data && !list.length ? <Card><T muted>{t('No visit this week.')}</T></Card> : null}
    </ScrollView>
  );
}
const arrow = { width: 38, height: 38, borderRadius: 19, borderWidth: 1, borderColor: colors.line, alignItems: 'center' as const, justifyContent: 'center' as const };

// ---- One visit: choose the chef, set time and city, answer the request
export function AdminVisit({ id }: { id: string }) {
  const nav = useNav();
  const [r, setR] = useState<PlanRow | undefined>(rows.get(id));
  const [time, setTime] = useState(r?.time || '');
  const [city, setCity] = useState(r?.oneOff ? r.city || '' : '');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  if (!r) return <View style={{ padding: 20 }}><T>{t('Visit not found.')}</T></View>;

  async function save(patch: AdminPatch, done?: string) {
    setBusy(true); setMsg('');
    try { const n = await adminUpdateVisit(r!.id, patch); rows.set(n.id, n); setR(n); setMsg(done ? t(done) : t('Saved.')); }
    catch (e: any) { setMsg(t(e.message)); } finally { setBusy(false); }
  }
  const open = r.requestStatus === 'Requested' || r.requestStatus === 'Checking with chef';

  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Title text={`${r.clients.map((c) => c.name).join(t(' and '))}`} size={30} />
      <T muted>{fmt(r.date, { weekday: 'long', day: 'numeric', month: 'long' })} · {t(r.meal)} · {t(r.people > 1 ? '{n} people' : '{n} person', { n: r.people })}</T>
      <Chips>
        {r.requestStatus ? <Chip label={REQUEST[r.requestStatus].label} kind={REQUEST[r.requestStatus].kind} /> : <Chip label="Planned by Priche" kind="line" />}
        {r.done ? <Chip label="Done" kind="ok" /> : null}
        {r.away ? <Chip label={AWAY[r.away]} kind="amber" /> : null}
        {r.dishes ? <Chip label={t(r.dishes > 1 ? '{n} dishes noted' : '{n} dish noted', { n: r.dishes })} kind="ok" /> : r.date < today() ? <Chip label="No dish noted" kind="amber" /> : null}
      </Chips>
      {r.away ? <Note title="Player away" text={t('The player marked this day as away ({reason}). Check with him before the chef goes.', { reason: t(AWAY[r.away]).toLowerCase() })} icon={<Icon name="bell" color={colors.amber} />} /> : null}
      {r.requestNote ? <Note title="Client note" text={r.requestNote} icon={<Icon name="chat" color={colors.green} />} /> : null}
      <MatchBadge dayBefore={r.dayBefore} matchDay={r.matchDay} />
      {r.instructions ? <Note title="Instructions" text={r.instructions} /> : null}

      {open ? (
        <View style={{ gap: 8 }}>
          <Label>{t('ANSWER THE REQUEST')}</Label>
          <Button title="Confirm this day" variant="green" disabled={busy} onPress={() => save({ requestStatus: 'Confirmed' }, 'Confirmed. The client and the chef get a notification.')} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}><Button title="Checking with chef" variant="outline" disabled={busy || r.requestStatus === 'Checking with chef'} onPress={() => save({ requestStatus: 'Checking with chef' })} /></View>
            <View style={{ flex: 1 }}><Button title="Not possible" variant="outline" disabled={busy} onPress={() => save({ requestStatus: 'Declined' }, 'Declined. The client gets a notification.')} /></View>
          </View>
        </View>
      ) : null}

      <View style={{ gap: 8 }}>
        <Label>{t('CHEF')}</Label>
        <Chips>
          <Chip label="Usual chef" kind={!r.chefPicked ? 'green' : 'line'} onPress={() => save({ chefId: null })} />
          {chefList.map((c) => <Chip key={c.id} label={c.name} kind={r.chefPicked && r.chefIds.includes(c.id) ? 'green' : 'line'} onPress={() => save({ chefId: c.id }, t('{name} will cook this visit and gets a notification.', { name: c.name }))} />)}
        </Chips>
        <T muted size={12}>{r.chefPicked ? t('Picked for this visit only.') : r.chefNames.length ? t('Usual chef: {name}.', { name: r.chefNames.join(', ') }) : t('This client has no usual chef. Pick one.')}</T>
      </View>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Field grow label="ARRIVAL TIME" value={time} onChangeText={setTime} placeholder="18:30" />
        <Field grow label="CITY (ONE-OFF)" value={city} onChangeText={setCity} placeholder={r.oneOff ? '' : r.city || 'Lisbon'} />
      </View>
      <Button title={busy ? 'Saving…' : 'Save time and city'} variant="outline" disabled={busy} onPress={() => save({ time, city })} />
      {msg ? <T size={13} color={colors.green} bold>{msg}</T> : null}
      {!r.done ? <MoveCancel id={r.id} date={r.date} onMoved={(date) => setR({ ...r, date })} /> : null}
      {getVisit(r.id) ? <Button title="Open the visit sheet (dishes)" variant="outline" onPress={() => nav.push({ name: 'Visit', id: r.id })} icon={<Icon name="book" size={18} />} /> : null}
      <Pressable accessibilityRole="button" onPress={() => nav.back()}><T bold style={{ textDecorationLine: 'underline', textAlign: 'center' }}>{t('Back')}</T></Pressable>
    </ScrollView>
  );
}

// ---- Requests from players
export function AdminRequests() {
  const { data, error, busy, reload } = useLoad(adminRequests, []);
  const [acting, setActing] = useState('');
  if (data) { remember(data.open); remember(data.answered); }
  async function answer(r: PlanRow, status: RequestStatus) {
    setActing(r.id);
    try { await adminUpdateVisit(r.id, { requestStatus: status }); await reload(); } finally { setActing(''); }
  }
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 40 }} refreshControl={<RefreshControl refreshing={false} onRefresh={reload} />}>
      <Title text={t('Player |requests')} size={32} />
      <Loading busy={busy && !data} error={error} onRetry={reload} />
      {data ? <Label>{t('TO ANSWER')} · {data.open.length}</Label> : null}
      {data && !data.open.length ? <Card><T muted>{t('No request waiting. All good.')}</T></Card> : null}
      {data?.open.map((r) => (
        <View key={r.id} style={{ gap: 8 }}>
          <Row r={r} showDate />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}><Button title="Confirm" variant="green" disabled={!!acting} onPress={() => answer(r, 'Confirmed')} icon={acting === r.id ? <ActivityIndicator color={colors.onDark} /> : undefined} /></View>
            <View style={{ flex: 1 }}><Button title="Not possible" variant="outline" disabled={!!acting} onPress={() => answer(r, 'Declined')} /></View>
          </View>
        </View>
      ))}
      {data?.answered.length ? <Label>{t('ANSWERED, COMING UP')}</Label> : null}
      {data?.answered.map((r) => <Row key={r.id} r={r} showDate />)}
    </ScrollView>
  );
}

// ---- Overview: alerts and key figures
function Tile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <View style={{ flexGrow: 1, flexBasis: '45%', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, padding: 14, gap: 2 }}>
      <Label>{label}</Label>
      <Title text={value} size={30} />
      {sub ? <T muted size={12}>{sub}</T> : null}
    </View>
  );
}
function Alert({ title, help, list }: { title: string; help: string; list: PlanRow[] }) {
  const [open, setOpen] = useState(false);
  if (!list.length) return null;
  return (
    <View style={{ gap: 8 }}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.amberSoft, borderRadius: radius.md, padding: 12 }}>
        <View style={{ minWidth: 26, height: 26, borderRadius: 13, backgroundColor: colors.amber, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }}><T bold size={13} color={colors.onDark}>{list.length}</T></View>
        <View style={{ flex: 1 }}><T bold>{t(title)}</T><T size={12} color={colors.amber}>{t(help)}</T></View>
        <Icon name={open ? 'down' : 'chev'} size={18} color={colors.amber} />
      </Pressable>
      {open ? list.map((r) => <Row key={r.id} r={r} showDate />) : null}
    </View>
  );
}
export function AdminOverview() {
  const nav = useNav();
  const { data, error, busy, reload } = useLoad(adminOverview, []);
  if (data) [data.alerts.noDish, data.alerts.openRequests, data.alerts.awayButVisit, data.alerts.noChef, data.alerts.chefOff || []].forEach(remember);
  const a = data?.alerts;
  const none = a && !a.noDish.length && !a.openRequests.length && !a.awayButVisit.length && !a.noChef.length && !(a.chefOff || []).length && !(a.plansEnding || []).length;
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 40 }} refreshControl={<RefreshControl refreshing={false} onRefresh={reload} />}>
      <Title text={t('Priche |at a glance')} size={32} />
      <Loading busy={busy && !data} error={error} onRetry={reload} />
      {data ? <>
        <Label>{t('ALERTS')}</Label>
        {none ? <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Icon name="check" color={colors.green} width={2.2} /><T>{t('Nothing to check right now.')}</T></Card> : null}
        <Alert title="Requests without an answer" help="Players are waiting for a yes or no." list={a!.openRequests} />
        <Alert title="Visits with no dish noted" help="Last 3 weeks. Ask the chef to add the dishes." list={a!.noDish} />
        <Alert title="Visits while the player is away" help="Holidays, camp or national team. Cancel or move them." list={a!.awayButVisit} />
        <Alert title="Visits with no chef" help="Pick a chef in the planning." list={a!.noChef} />
        <Alert title="Visits on a chef's day off" help="Pick another chef for these days." list={a!.chefOff || []} />
        {a!.plansEnding?.length ? (
          <Pressable accessibilityRole="button" onPress={() => nav.push({ name: 'AdminPlans' })} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.amberSoft, borderRadius: radius.md, padding: 12 }}>
            <View style={{ minWidth: 26, height: 26, borderRadius: 13, backgroundColor: colors.amber, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }}><T bold size={13} color={colors.onDark}>{a!.plansEnding.length}</T></View>
            <View style={{ flex: 1 }}><T bold>{t('Plans ending within 7 days')}</T><T size={12} color={colors.amber}>{a!.plansEnding.map((p) => p.clients.join(' & ')).join(', ')}</T></View>
            <Icon name="chev" size={18} color={colors.amber} />
          </Pressable>
        ) : null}

        <Label>{fmt(data.month + '-01', { month: 'long', year: 'numeric' }).toUpperCase()}</Label>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          <Tile label={t('VISITS DONE')} value={String(data.figures.visitsDone)} sub={t('of {n} planned this month', { n: data.figures.visitsPlanned })} />
          <Tile label={t('ACTIVE PLAYERS')} value={String(data.figures.activePlayers)} />
          <Tile label={t('THIS MONTH')} value={eur(data.figures.revenue)} sub={t('Chef visits, meals and extra guests')} />
          <Tile label={t('OPEN REQUESTS')} value={String(data.figures.openRequests)} />
        </View>
        {data.chefs.length ? <Section title={t('VISITS PER CHEF, THIS MONTH SO FAR')}>
          {data.chefs.map((c) => (
            <View key={c.id} style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T>{c.name}</T><T bold>{c.visits}</T></View>
          ))}
        </Section> : null}
      </> : null}
    </ScrollView>
  );
}

function PlusButton() {
  const nav = useNav();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={t('Add visits')} onPress={() => nav.push({ name: 'AdminNewVisit' })}
      style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name="plus" size={20} color={colors.onDark} />
    </Pressable>
  );
}

function MoveCancel({ id, date, onMoved }: { id: string; date: string; onMoved: (d: string) => void }) {
  const nav = useNav();
  const [to, setTo] = useState(date);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  async function move() {
    setBusy(true); setMsg('');
    try { await adminChangeVisit(id, { date: to }); onMoved(to); setMsg(t('Moved. The chef and the client get a notification.')); } catch (e: any) { setMsg(t(e.message)); } finally { setBusy(false); }
  }
  function cancel() {
    ask(t('Cancel this visit?'), t('The chef and the client get a notification. The day is no longer invoiced.'), async () => {
      setBusy(true);
      try { await adminChangeVisit(id, { status: 'Cancelled' }); rows.delete(id); nav.back(); } catch (e: any) { setMsg(t(e.message)); setBusy(false); }
    });
  }
  return (
    <View style={{ gap: 8 }}>
      <Label>{t('MOVE OR CANCEL')}</Label>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
        <Field grow label="NEW DAY" value={to} onChangeText={setTo} placeholder="2027-01-15" />
        <View style={{ flex: 1 }}><Button title={busy ? 'Saving…' : 'Move'} variant="outline" disabled={busy || to === date || !/^\d{4}-\d{2}-\d{2}$/.test(to)} onPress={move} /></View>
      </View>
      <Chip label="Cancel this visit" kind="amber" onPress={busy ? undefined : cancel} />
      {msg ? <T size={13} color={colors.green} bold>{msg}</T> : null}
    </View>
  );
}
