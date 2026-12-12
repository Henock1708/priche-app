import React, { useState } from 'react';
import { t, locale } from '../../i18n';
import { ActivityIndicator, Image, Pressable, ScrollView, TextInput, View } from 'react-native';
import { currentUser, dishesOfPlayer, getInvoice, getPlayer, invoicesOf, payInvoice, requestDays, upcomingFor, today, REMOTE } from '../../api';
import { Meal, Visit } from '../../data/types';
import { Button, Card, Chip, Chips, Icon, Label, Note, Section, T, Title, pic, dayLabel } from '../../components/ui';
import { useNav } from '../../nav';
import { colors, fonts, radius } from '../../theme';

const fmt = (iso: string, o: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }) => new Date(iso + 'T12:00:00').toLocaleDateString(locale(), o);
const eur = (n: number) => n.toLocaleString(locale(), { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const me = () => getPlayer(currentUser()!.playerId!)!;

const STATUS: Record<NonNullable<Visit['requestStatus']>, { label: string; kind: 'ok' | 'amber' | 'line' }> = {
  Confirmed: { label: t('Confirmed'), kind: 'ok' },
  Requested: { label: t('Request sent'), kind: 'amber' },
  'Checking with chef': { label: t('Checking with chef'), kind: 'amber' },
  Declined: { label: t('Not possible'), kind: 'line' },
};

export function ClientHome() {
  const nav = useNav();
  const p = me();
  const list = upcomingFor(p.id);
  const due = invoicesOf(p.id).find((i) => i.status === 'Due');
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 40 }}>
      <Title text={t('Hi {name}, |here\'s your week', { name: p.name.split(' ')[0] })} size={32} />
      {due ? (
        <Card dark onPress={() => nav.push({ name: 'Pay', id: due.id })}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <T size={13} color={colors.onDarkMuted}>{due.period} · {t('due {day}', { day: fmt(due.dueDate) })}</T><Chip label={t('To pay')} kind="amber" />
          </View>
          <Title text={eur(due.amount)} size={34} color={colors.onDark} />
          <T size={13} color={colors.onDark}>{t('Pay now →')}</T>
        </Card>
      ) : null}
      <Label>{t('COMING UP')}</Label>
      {list.map((v) => {
        const s = v.requestStatus ? STATUS[v.requestStatus] : STATUS.Confirmed;
        return (
          <Card key={v.id}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <T bold>{fmt(v.date, { weekday: 'long', day: 'numeric', month: 'long' })}</T><Chip label={s.label} kind={s.kind} />
            </View>
            <T muted size={13}>{t(v.meal)}{v.time && v.requestStatus !== 'Requested' ? ` · ${v.time}` : ''} · {t(v.people > 1 ? '{n} people' : '{n} person', { n: v.people })}{v.extraGuests ? ` (${t('{n} extra', { n: v.extraGuests })})` : ''}</T>
            {v.requestNote ? <T size={13}>“{v.requestNote}”</T> : null}
          </Card>
        );
      })}
      <Button title={t('Request days')} onPress={() => nav.push({ name: 'Request' })} icon={<Icon name="plus" size={18} color={colors.onDark} />} />
      <T muted size={12} style={{ textAlign: 'center' }}>{t('Priche checks with your chef, then confirms each day.')}</T>
    </ScrollView>
  );
}

export function ClientRequest() {
  const nav = useNav();
  const p = me();
  const days = Array.from({ length: 14 }, (_, i) => { const d = new Date(today() + 'T12:00:00'); d.setDate(d.getDate() + 1 + i); return d.toISOString().slice(0, 10); });
  const taken = new Set(upcomingFor(p.id).map((v) => v.date));
  const [picked, setPicked] = useState<string[]>([]);
  const [meal, setMeal] = useState<Meal>('Dinner');
  const [guests, setGuests] = useState(0);
  const [note, setNote] = useState('');
  const [sent, setSent] = useState(false);
  const toggle = (d: string) => setPicked((x) => (x.includes(d) ? x.filter((y) => y !== d) : [...x, d]));

  if (sent) return (
    <View style={{ flex: 1, padding: 24, justifyContent: 'center', gap: 14 }}>
      <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: colors.greenSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="check" color={colors.green} width={2.4} /></View>
      <Title text={t('Request |sent')} size={34} />
      <T muted>{t('We check with your chef and confirm each day in the app. You get a notification as soon as it\'s confirmed.')}</T>
      <Button title={t('Back to my week')} onPress={() => nav.back()} />
    </View>
  );

  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Title text={t('Request |days')} size={32} />
      <Label>{t('PICK YOUR DAYS')}</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {days.map((d) => {
          const on = picked.includes(d); const busy = taken.has(d);
          return (
            <Pressable key={d} disabled={busy} onPress={() => toggle(d)} accessibilityRole="button" accessibilityState={{ selected: on, disabled: busy }}
              style={{ width: '13.5%', alignItems: 'center', paddingVertical: 8, borderRadius: 12, backgroundColor: on ? colors.green : busy ? colors.sand : colors.card, borderWidth: 1, borderColor: on ? colors.green : colors.line, opacity: busy ? 0.6 : 1 }}>
              <T size={11} color={on ? colors.onDarkMuted : colors.muted}>{fmt(d, { weekday: 'short' })}</T>
              <T bold color={on ? colors.onDark : colors.ink}>{fmt(d, { day: 'numeric' })}</T>
              {busy ? <T size={9} color={colors.muted}>{t('booked')}</T> : null}
            </Pressable>
          );
        })}
      </View>
      <View style={{ gap: 6 }}><Label>{t('MEAL')}</Label><Chips>{(['Lunch', 'Dinner'] as Meal[]).map((m) => <Chip key={m} label={m} kind={m === meal ? 'green' : 'line'} onPress={() => setMeal(m)} />)}</Chips></View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, padding: 12, backgroundColor: colors.card }}>
        <View style={{ flex: 1 }}><T bold>{t('Extra guests')}</T><T muted size={12}>{t('Family or friends eating with you. Added to your next invoice.')}</T></View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Pressable accessibilityLabel={t('One guest less')} onPress={() => setGuests((g) => Math.max(0, g - 1))} style={stepBtn}><T bold size={18}>−</T></Pressable>
          <T bold size={16}>{guests}</T>
          <Pressable accessibilityLabel={t('One guest more')} onPress={() => setGuests((g) => Math.min(8, g + 1))} style={stepBtn}><T bold size={18}>+</T></Pressable>
        </View>
      </View>
      <View style={{ gap: 6 }}>
        <Label>{t('NOTE FOR PRICHE')}</Label>
        <TextInput accessibilityLabel={t('Note for Priche')} value={note} onChangeText={setNote} multiline placeholder={t('Match on Saturday, my parents are visiting…')} placeholderTextColor={colors.muted}
          style={{ fontFamily: fonts.sans, fontSize: 15, color: colors.ink, padding: 12, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, minHeight: 64, textAlignVertical: 'top' }} />
      </View>
      <Button title={picked.length ? t(picked.length > 1 ? 'Send request · {n} days' : 'Send request · {n} day', { n: picked.length }) : t('Pick at least one day')} disabled={!picked.length}
        onPress={async () => { await requestDays(p.id, picked.sort(), meal, guests, note); setSent(true); }} />
    </ScrollView>
  );
}
const stepBtn = { width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: colors.line, alignItems: 'center' as const, justifyContent: 'center' as const };

export function ClientMeals() {
  const p = me();
  const list = dishesOfPlayer(p.id);
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 40 }}>
      <Title text={t('Your |meals')} size={32} />
      {p.nutritionistGuidelines ? <Note title={t('From your nutritionist')} text={p.nutritionistGuidelines} /> : null}
      {list.map((d) => (
        <View key={d.id} style={{ flexDirection: 'row', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderColor: colors.line }}>
          {d.photo ? <Image source={pic(d.photo)} style={{ width: 76, height: 76, borderRadius: 12 }} /> : null}
          <View style={{ flex: 1, gap: 3 }}>
            <T style={{ fontWeight: '500' }} size={15}>{d.name}</T>
            <T muted size={12}>{fmt(d.date)} · {t(d.meal)}{d.service === 'Meal prep' ? ` · ${t('in your fridge for {day}', { day: dayLabel(d.toEatOn) })}` : ''}</T>
            <T size={12}>{[d.kcal && `${d.kcal} kcal`, d.protein && `${d.protein} g protein`, d.carbs && `${d.carbs} g carbs`, d.fat && `${d.fat} g fat`].filter(Boolean).join(' · ')}</T>
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

export function ClientPayments() {
  const nav = useNav();
  const p = me();
  const list = invoicesOf(p.id);
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 40 }}>
      <Title text={t('Payments')} size={32} />
      <T muted size={13}>{t('You\'re billed one month ahead. Groceries are always included.')}</T>
      {list.map((i) => (
        <Card key={i.id} onPress={() => nav.push({ name: 'Pay', id: i.id })} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Icon name="receipt" color={i.status === 'Due' ? colors.amber : colors.green} />
          <View style={{ flex: 1 }}>
            <T bold>{i.period}</T>
            <T muted size={12}>{i.status === 'Due' ? t('Due {day}', { day: fmt(i.dueDate) }) : `${t('Paid {day}', { day: fmt(i.paidOn!) })} · ${t(i.method || '')}`}</T>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 4 }}>
            <T bold>{eur(i.amount)}</T>
            <Chip label={i.status === 'Due' ? t('To pay') : t('Paid')} kind={i.status === 'Due' ? 'amber' : 'ok'} />
          </View>
        </Card>
      ))}
      <Note title={t('Paid by your club or agent?')} text={t('Tell Priche and the invoices go straight to them.')} icon={<Icon name="users" color={colors.green} />} />
    </ScrollView>
  );
}

const METHODS = [
  { id: 'card', label: 'Card', sub: 'Visa, Mastercard, Apple Pay, Google Pay' },
  { id: 'bancontact', label: 'Bancontact', sub: 'Belgian bank card or app' },
  { id: 'sepa', label: 'SEPA direct debit', sub: 'Paid automatically each month' },
];

export function Pay({ id }: { id: string }) {
  const nav = useNav();
  const inv = getInvoice(id);
  const [method, setMethod] = useState('card');
  const [busy, setBusy] = useState(false);
  if (!inv) return <T>{t('Invoice not found.')}</T>;
  const label = METHODS.find((m) => m.id === method)!.label;
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 40 }}>
      <Title text={`${inv.period.split(' ')[0]} |${inv.period.split(' ')[1]}`} size={32} />
      <View style={{ borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, paddingHorizontal: 16 }}>
        <Section title={t('INVOICE')}><T>{inv.number}</T></Section>
        <Section title={t('INCLUDED')}><T>{t('{n} chef visits, groceries included', { n: inv.visits })}{inv.extraGuests ? `\n${t(inv.extraGuests > 1 ? '{n} extra guests' : '{n} extra guest', { n: inv.extraGuests })}` : ''}</T></Section>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14 }}>
          <T bold>{t('Total')}</T><Title text={eur(inv.amount)} size={28} />
        </View>
      </View>

      {inv.status === 'Paid' ? (
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: colors.greenSoft, borderRadius: radius.md, padding: 14 }}>
          <Icon name="check" color={colors.green} width={2.4} />
          <T color={colors.green} bold style={{ flex: 1 }}>Paid on {fmt(inv.paidOn!)} · {inv.method}</T>
        </View>
      ) : (
        <>
          <Label>{t('PAY WITH')}</Label>
          {METHODS.map((m) => {
            const on = m.id === method;
            return (
              <Pressable key={m.id} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => setMethod(m.id)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radius.md, borderWidth: on ? 2 : 1, borderColor: on ? colors.green : colors.line, backgroundColor: colors.card }}>
                <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: on ? colors.green : colors.line, alignItems: 'center', justifyContent: 'center' }}>
                  {on ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.green }} /> : null}
                </View>
                <View style={{ flex: 1 }}><T bold>{t(m.label)}</T><T muted size={12}>{t(m.sub)}</T></View>
              </Pressable>
            );
          })}
          <Button title={busy ? t('Processing…') : t('Pay {amount}', { amount: eur(inv.amount) })} disabled={busy} variant="green"
            icon={busy ? <ActivityIndicator color={colors.onDark} /> : undefined}
            onPress={async () => { setBusy(true); await payInvoice(inv.id, label); setBusy(false); }} />
          <T muted size={12} style={{ textAlign: 'center' }}>{REMOTE ? t('You pay on Stripe’s secure page.') : t('Secure payment by Stripe. Preview only: no real payment is made.')}</T>
        </>
      )}
      <Pressable accessibilityRole="button" onPress={() => nav.back()}><T bold style={{ textDecorationLine: 'underline', textAlign: 'center' }}>{t('Back')}</T></Pressable>
    </ScrollView>
  );
}

export function ClientProfile() {
  const p = me();
  const never = [...p.allergies, ...p.neverOnThePlate];
  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
      <Title text={t('Your |preferences')} size={32} />
      <Section title={t('NEVER ON THE PLATE')}><Chips>{never.map((a) => <Chip key={a} label={a} kind="amber" />)}</Chips></Section>
      <Section title={t('LOVES')}><Chips>{p.loves.map((l) => <Chip key={l} label={l} />)}</Chips></Section>
      {p.doesntLike.length ? <Section title={t('DOESN\'T LIKE')}><Chips>{p.doesntLike.map((l) => <Chip key={l} label={l} kind="line" />)}</Chips></Section> : null}
      <Section title={t('FAVOURITE DISHES')}><T>{p.favouriteDishes || t('Not filled in yet.')}</T></Section>
      <Section title={t('MATCH-DAY FOOD')}><T>{p.matchDayFood || t('Not filled in yet.')}</T></Section>
      <Section title={t('SPICE LEVEL')}><T>{p.spiceLevel || t('Not filled in yet.')}</T></Section>
      <T muted size={13} style={{ marginTop: 14 }}>{t('Something changed? Tell Priche and we update it for your chef.')}</T>
    </ScrollView>
  );
}
