// Admin, part 2: billing follow-up, what each chef is owed, one-off missions, and the "More" menu.
import React, { useEffect, useState } from 'react';
import { t, locale } from '../../i18n';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { adminBilling, adminChefPay, openInvoice, adminRemindInvoice, adminSendInvoice, chefChoices, createMission, listPlayers, today } from '../../api';
import { ask } from './Admin3';
import { Billing, BillingInvoice, ChefPay, Meal } from '../../data/types';
import { Button, Card, Chip, Chips, Field, Icon, Label, Note, Section, T, Title } from '../../components/ui';
import { Route, useNav } from '../../nav';
import { colors, radius } from '../../theme';

const fmt = (iso: string, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) => new Date(iso + 'T12:00:00').toLocaleDateString(locale(), o);
const eur = (n: number) => n.toLocaleString(locale(), { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const shift = (month: string, n: number) => { const [y, m] = month.split('-').map(Number); return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7); };
const addDays = (iso: string, n: number) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

function useLoad<X>(load: () => Promise<X>, deps: unknown[]) {
  const [data, setData] = useState<X | null>(null);
  const [error, setError] = useState('');
  const run = async () => { setError(''); try { setData(await load()); } catch (e: any) { setError(t(e.message || 'Something went wrong. Try again.')); } };
  useEffect(() => { setData(null); run(); }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  return { data, error, reload: run };
}
const Wait = ({ error }: { error: string }) => (error ? <Card><T color={colors.amber}>{error}</T></Card> : <ActivityIndicator color={colors.green} style={{ marginTop: 20 }} />);
const arrow = { width: 38, height: 38, borderRadius: 19, borderWidth: 1, borderColor: colors.line, alignItems: 'center' as const, justifyContent: 'center' as const };

function Tile({ label, value, tone }: { label: string; value: string; tone?: 'amber' | 'green' }) {
  return (
    <View style={{ flexGrow: 1, flexBasis: '45%', backgroundColor: tone === 'amber' ? colors.amberSoft : colors.card, borderWidth: 1, borderColor: tone === 'amber' ? colors.amberSoft : colors.line, borderRadius: radius.lg, padding: 14, gap: 2 }}>
      <T bold size={12} color={tone === 'amber' ? colors.amber : colors.muted}>{t(label)}</T>
      <Title text={value} size={28} color={tone === 'amber' ? colors.amber : colors.ink} />
    </View>
  );
}

function InvoiceRow({ i, reload }: { i: BillingInvoice; reload?: () => void }) {
  const [msg, setMsg] = useState('');
  const act = i.status === 'Draft' ? { label: 'Send', run: () => adminSendInvoice(i.id), done: 'Sent. The player gets a notification.', q: 'Send this invoice to the player?' }
    : i.status === 'Overdue' || i.status === 'Sent' ? { label: 'Remind', run: () => adminRemindInvoice(i.id), done: 'Reminder sent to the player.', q: 'Send a payment reminder to the player?' } : null;
  const kind = i.status === 'Overdue' ? 'amber' : i.status === 'Paid' ? 'ok' : 'line';
  const label = { Draft: 'To send', Sent: 'Waiting', Overdue: 'Overdue', Paid: 'Paid' }[i.status];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderColor: colors.line }}>
      <View style={{ flex: 1 }}>
        <T bold>{i.client || i.number}</T>
        <T muted size={12}>{[i.number, i.status === 'Paid' && i.paidOn ? t('paid {day}', { day: fmt(i.paidOn) }) : i.dueDate ? t('due {day}', { day: fmt(i.dueDate) }) : ''].filter(Boolean).join(' · ')}</T>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 4 }}>
        <T bold>{eur(i.amount)}</T>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {act && reload ? <Chip label={act.label} kind="green" onPress={() => ask(t(act.q), `${i.number} · ${i.client} · ${eur(i.amount)}`, () => { act.run().then(() => { setMsg(t(act.done)); reload(); }).catch((e) => setMsg(t(e.message))); })} /> : null}
          <Chip label="PDF" kind="line" onPress={() => openInvoice(i.id).catch((e) => setMsg(t(e.message)))} />
          <Chip label={label} kind={kind} />
        </View>
        {msg ? <T size={11} color={colors.green} bold>{msg}</T> : null}
      </View>
    </View>
  );
}

// ---- Billing
export function AdminBilling() {
  const nav = useNav();
  const { data, error, reload } = useLoad<Billing>(adminBilling, []);
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 40 }} refreshControl={<RefreshControl refreshing={false} onRefresh={reload} />}>
      <Title text={t('Invoices |and payments')} size={32} />
      {!data ? <Wait error={error} /> : <>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          <Tile label="OVERDUE" value={eur(data.totals.overdue)} tone={data.totals.overdue ? 'amber' : undefined} />
          <Tile label="WAITING FOR PAYMENT" value={eur(data.totals.waiting)} />
          <Tile label="TO SEND" value={eur(data.totals.toSend)} />
          <Tile label="PAID THIS MONTH" value={eur(data.totals.paidThisMonth)} />
        </View>
        {data.invoices.overdue.length ? <Section title={t('OVERDUE')}>{data.invoices.overdue.map((i) => <InvoiceRow key={i.id} i={i} reload={reload} />)}</Section> : null}
        {data.invoices.toSend.length ? <Section title={t('DRAFTS TO SEND')}>{data.invoices.toSend.map((i) => <InvoiceRow key={i.id} i={i} reload={reload} />)}</Section> : null}
        {data.invoices.waiting.length ? <Section title={t('SENT, WAITING FOR PAYMENT')}>{data.invoices.waiting.map((i) => <InvoiceRow key={i.id} i={i} reload={reload} />)}</Section> : null}

        <Section title={t('PLANS NOT FULLY INVOICED')}>
          <Chip label="Open the plans to invoice them" kind="green" onPress={() => nav.push({ name: 'AdminPlans' })} />
          {data.plans.length ? data.plans.map((p) => (
            <View key={p.id} style={{ gap: 2, paddingVertical: 8, borderBottomWidth: 1, borderColor: colors.line }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}><T bold style={{ flex: 1 }}>{p.name}</T><T bold color={colors.amber}>{eur(p.left)}</T></View>
              <T muted size={12}>{t(p.billing)} · {t('{a} to invoice, {b} already invoiced', { a: eur(p.due), b: eur(p.invoiced) })}</T>
            </View>
          )) : <T muted>{t('Every plan is invoiced.')}</T>}
        </Section>

        {data.outside.length ? <Section title={t('DAYS COOKED OUTSIDE ANY PLAN')}>
          <T muted size={12}>{t('Nothing will invoice these days. Link them to a plan in Airtable, or create the plan.')}</T>
          {data.outside.map((o) => (
            <View key={o.client} style={{ paddingVertical: 8, borderBottomWidth: 1, borderColor: colors.line, gap: 2 }}>
              <T bold>{o.client}</T>
              <T size={13}>{t(o.days.length > 1 ? '{n} chef visits' : '{n} chef visit', { n: o.days.length })}{o.meals ? ` + ${t(o.meals > 1 ? '{n} fridge meals' : '{n} fridge meal', { n: o.meals })}` : ''}</T>
              {o.days.length ? <T muted size={12}>{o.days.map((d) => fmt(d)).join(', ')}</T> : null}
            </View>
          ))}
        </Section> : null}

        {data.missions.length ? <Section title={t('ONE-OFF MISSIONS (LAST 4 MONTHS)')}>
          {data.missions.map((m) => (
            <View key={m.id} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 }}>
              <T style={{ flex: 1 }}>{fmt(m.date)} · {m.client}{m.city ? ` · ${m.city}` : ''}</T><T bold>{m.price ? eur(m.price) : t('no price')}</T>
            </View>
          ))}
        </Section> : null}
        {data.invoices.paid.length ? <Section title={t('PAID THIS MONTH')}>{data.invoices.paid.map((i) => <InvoiceRow key={i.id} i={i} />)}</Section> : null}
        <T muted size={12}>{t('Create an invoice from its plan (Plans), then send it from here. The PDF is still added in Airtable.')}</T>
      </>}
    </ScrollView>
  );
}

// ---- Chefs' pay per month
export function AdminChefs() {
  const [month, setMonth] = useState(today().slice(0, 7));
  const { data, error } = useLoad<ChefPay>(() => adminChefPay(month), [month]);
  const [open, setOpen] = useState<string | null>(null);
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 40 }}>
      <Title text={t('Chefs, |paid per visit')} size={32} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('Previous month')} onPress={() => setMonth(shift(month, -1))} style={arrow}><Icon name="back" size={18} /></Pressable>
        <T bold>{fmt(month + '-01', { month: 'long', year: 'numeric' })}</T>
        <Pressable accessibilityRole="button" accessibilityLabel={t('Next month')} onPress={() => setMonth(shift(month, 1))} style={arrow}><Icon name="chev" size={18} /></Pressable>
      </View>
      {!data ? <Wait error={error} /> : <>
        {data.total ? <Card dark><T size={13} color={colors.onDarkMuted}>{t('Total to pay the chefs')}</T><Title text={eur(data.total)} size={34} color={colors.onDark} /></Card> : null}
        {!data.chefs.length ? <Card><T muted>{t('No visit done this month yet.')}</T></Card> : null}
        {data.chefs.map((c) => (
          <Card key={c.id} onPress={() => setOpen(open === c.id ? null : c.id)}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View><T bold size={16}>{c.name}</T><T muted size={12}>{t(c.count > 1 ? '{n} visits done' : '{n} visit done', { n: c.count })}{c.rate ? ` · ${eur(c.rate)} ${t('per visit')}` : ''}</T></View>
              {c.total !== undefined ? <Title text={eur(c.total)} size={24} /> : <Chip label="Rate missing" kind="amber" />}
            </View>
            {open === c.id ? c.visits.map((v, i) => <T key={i} size={13}>{fmt(v.date, { weekday: 'short', day: 'numeric', month: 'short' })} · {v.client}{v.city ? ` · ${v.city}` : ''}</T>) : null}
          </Card>
        ))}
        <T muted size={12}>{t('The rate per visit is set on each chef in Airtable (Team > Rate per visit). Only visits already done are counted.')}</T>
      </>}
    </ScrollView>
  );
}

// ---- New one-off mission
export function AdminMission() {
  const nav = useNav();
  const [chefs, setChefs] = useState<{ id: string; name: string }[]>([]);
  useEffect(() => { chefChoices().then(setChefs).catch(() => {}); }, []);
  const [clientId, setClientId] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [city, setCity] = useState('');
  const [dates, setDates] = useState<string[]>([]);
  const [meal, setMeal] = useState<Meal>('Dinner');
  const [time, setTime] = useState('');
  const [people, setPeople] = useState(1);
  const [chefId, setChefId] = useState<string | null>(null);
  const [price, setPrice] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(0);
  const days = Array.from({ length: 42 }, (_, i) => addDays(today(), i));
  const pad = (new Date(days[0] + 'T12:00:00').getDay() + 6) % 7;
  const toggle = (d: string) => setDates((x) => (x.includes(d) ? x.filter((y) => y !== d) : [...x, d].sort()));

  async function save() {
    setBusy(true); setError('');
    try {
      const r = await createMission({ clientId: clientId || undefined, clientName: clientId ? undefined : newName, city, dates, meal, time, people, chefId: chefId || undefined, price: Number(price.replace(',', '.')) || undefined, note });
      setDone(r.created);
    } catch (e: any) { setError(t(e.message)); } finally { setBusy(false); }
  }
  if (done) return (
    <View style={{ flex: 1, padding: 24, justifyContent: 'center', gap: 14 }}>
      <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: colors.greenSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="check" color={colors.green} width={2.4} /></View>
      <Title text={t('Mission |created')} size={34} />
      <T muted>{t(done > 1 ? '{n} days added to the planning. The chef gets a notification.' : '{n} day added to the planning. The chef gets a notification.', { n: done })}</T>
      <Button title="Back" onPress={() => nav.back()} />
    </View>
  );
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Title text={t('New |mission')} size={32} />
      <T muted>{t('A client outside a plan, or a trip: Lisbon, Paris… The days go straight into the planning.')}</T>
      <View style={{ gap: 6 }}>
        <Label>{t('CLIENT')}</Label>
        <Chips>
          <Chip label="New client" kind={!clientId ? 'green' : 'line'} onPress={() => setClientId(null)} />
          {listPlayers().map((p) => <Chip key={p.id} label={p.name} kind={clientId === p.id ? 'green' : 'line'} onPress={() => setClientId(p.id)} />)}
        </Chips>
        {!clientId ? <Field label="NAME OF THE NEW CLIENT" value={newName} onChangeText={setNewName} placeholder={t('Family Dupont')} /> : null}
      </View>
      <Field label="CITY" value={city} onChangeText={setCity} placeholder="Lisbon" />
      <View style={{ gap: 6 }}>
        <Label>{t('DAYS')}{dates.length ? ` · ${dates.length}` : ''}</Label>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {Array.from({ length: 7 }, (_, i) => <View key={i} style={{ width: '14.28%', alignItems: 'center' }}><T muted size={11}>{fmt(`2026-12-${String(7 + i).padStart(2, '0')}`, { weekday: 'narrow' })}</T></View>)}
          {Array.from({ length: pad }, (_, i) => <View key={'p' + i} style={{ width: '14.28%' }} />)}
          {days.map((d) => {
            const on = dates.includes(d);
            return (
              <Pressable key={d} onPress={() => toggle(d)} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })} style={{ width: '14.28%', paddingVertical: 3 }}>
                <View style={{ alignItems: 'center', paddingVertical: 7, marginHorizontal: 2, borderRadius: 10, backgroundColor: on ? colors.green : 'transparent' }}>
                  <T bold={on || d.endsWith('-01')} size={14} color={on ? colors.onDark : colors.ink}>{d.endsWith('-01') ? fmt(d, { day: 'numeric', month: 'short' }) : fmt(d, { day: 'numeric' })}</T>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>
      <View style={{ gap: 6 }}><Label>{t('MEAL')}</Label><Chips>{(['Lunch', 'Dinner'] as Meal[]).map((m) => <Chip key={m} label={m} kind={m === meal ? 'green' : 'line'} onPress={() => setMeal(m)} />)}</Chips></View>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-end' }}>
        <Field grow label="ARRIVAL TIME" value={time} onChangeText={setTime} placeholder="18:30" />
        <View style={{ flex: 1, gap: 6 }}>
          <Label>{t('PEOPLE')}</Label>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: colors.line, borderRadius: radius.sm, paddingHorizontal: 8, height: 46, backgroundColor: colors.card }}>
            <Pressable accessibilityLabel={t('One person less')} onPress={() => setPeople((n) => Math.max(1, n - 1))} hitSlop={8}><T bold size={18}>−</T></Pressable>
            <T bold>{people}</T>
            <Pressable accessibilityLabel={t('One person more')} onPress={() => setPeople((n) => Math.min(30, n + 1))} hitSlop={8}><T bold size={18}>+</T></Pressable>
          </View>
        </View>
      </View>
      <View style={{ gap: 6 }}>
        <Label>{t('CHEF')}</Label>
        <Chips>{chefs.map((c) => <Chip key={c.id} label={c.name} kind={chefId === c.id ? 'green' : 'line'} onPress={() => setChefId(chefId === c.id ? null : c.id)} />)}</Chips>
      </View>
      <Field label="PRICE PER DAY (€)" value={price} onChangeText={setPrice} keyboardType="numeric" placeholder="450" />
      <Field label="INSTRUCTIONS FOR THE CHEF" value={note} onChangeText={setNote} multiline placeholder={t('Villa address, number of guests, allergies…')} />
      {error ? <T color={colors.amber} size={13}>{error}</T> : null}
      <Button title={busy ? 'Saving…' : dates.length ? t(dates.length > 1 ? 'Create the mission · {n} days' : 'Create the mission · {n} day', { n: dates.length }) : 'Pick at least one day'} disabled={busy || !dates.length} onPress={save} />
    </ScrollView>
  );
}

// ---- "More" menu for admins
export function AdminMore() {
  const nav = useNav();
  const items: { route: Route; icon: string; title: string; sub: string }[] = [
    { route: { name: 'AdminNewVisit' }, icon: 'calendar', title: 'Add visits', sub: 'Extra days for a client with a plan' },
    { route: { name: 'AdminMission' }, icon: 'plus', title: 'New one-off mission', sub: 'Client outside a plan, city, days, chef' },
    { route: { name: 'AdminPlans' }, icon: 'book', title: 'Plans', sub: 'Create, extend, invoice. Plans ending soon' },
    { route: { name: 'AdminMessages' }, icon: 'chat', title: 'Messages from nutritionists', sub: 'Answer them from the app' },
    { route: { name: 'AdminTimeOff' }, icon: 'clock', title: 'Chefs availability', sub: 'Holidays and days off' },
    { route: { name: 'AdminAccounts' }, icon: 'users', title: 'App accounts', sub: 'Who can log in, first passwords' },
    { route: { name: 'AdminChefs' }, icon: 'chef', title: "Chefs' pay", sub: 'Visits done per chef and amount for the month' },
    { route: { name: 'Players' }, icon: 'users', title: 'Clients', sub: 'Profiles, allergies, tastes' },
    { route: { name: 'ChefMonth' }, icon: 'calendar', title: 'My visits as a chef', sub: 'For admins who also cook' },
    { route: { name: 'Today' }, icon: 'home', title: 'Day view', sub: 'Every visit of the day, with dishes' },
    { route: { name: 'ChefGuide' }, icon: 'book', title: 'Chef guide', sub: 'What the chefs see: rules, contract, checklist' },
  ];
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 10, paddingBottom: 40 }}>
      <Title text={t('More')} size={32} />
      {items.map((x) => (
        <Card key={x.title} onPress={() => nav.push(x.route)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: colors.greenSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name={x.icon} size={19} color={colors.green} /></View>
          <View style={{ flex: 1 }}><T bold>{t(x.title)}</T><T muted size={12}>{t(x.sub)}</T></View>
          <Icon name="chev" size={18} color={colors.muted} />
        </Card>
      ))}
      <Note title="Airtable" text={t('Everything you change here is saved in Airtable too. Invoice PDFs are still added in Airtable.')} />
    </ScrollView>
  );
}
