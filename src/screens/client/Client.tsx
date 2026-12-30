import React, { useState } from 'react';
import { t, locale } from '../../i18n';
import { ActivityIndicator, Image, Pressable, ScrollView, TextInput, View, useWindowDimensions } from 'react-native';
import { chefNamesOf, currentUser, dishesOfPlayer, sendReferral, getInvoice, getPlayer, invoicesOf, openInvoice, payInvoice, rateDish, requestDays, savePreferences, setAway, upcomingFor, today, REMOTE } from '../../api';
import { AwayReason, Dish, Meal, Verdict, Visit } from '../../data/types';
import { Button, Card, Chip, Chips, Field, Icon, Label, Note, Section, T, Title, pic, dayLabel } from '../../components/ui';
import { WhatsAppButton } from '../../components/WhatsApp';
import { MatchBadge } from '../../components/Match';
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
      {p.awayFrom && (p.awayUntil || p.awayFrom) >= today() ? (
        <Card onPress={() => nav.push({ name: 'ClientAway' })} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.amberSoft, borderColor: colors.amberSoft }}>
          <Icon name="calendar" color={colors.amber} />
          <View style={{ flex: 1 }}>
            <T bold>{t(REASON[p.awayReason || 'Other'])}</T>
            <T size={13} color={colors.amber}>{t('From {from} to {until}. Priche adapts your visits.', { from: fmt(p.awayFrom), until: fmt(p.awayUntil || p.awayFrom) })}</T>
          </View>
          <Icon name="chev" size={18} color={colors.amber} />
        </Card>
      ) : null}
      {p.nextMatches?.length ? (
        <View style={{ gap: 6 }}>
          <Label>{t('YOUR NEXT MATCHES')}</Label>
          {p.nextMatches.map((m) => (
            <View key={m.date + m.title} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Icon name="ball" size={16} color={colors.green} />
              <T size={14} style={{ flex: 1 }}><T bold size={14}>{fmt(m.date)}{m.time ? ` · ${m.time}` : ''}</T>  {m.title}</T>
            </View>
          ))}
          <T muted size={12}>{t('Your chef plans the day before each match with you.')}</T>
        </View>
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
            <MatchBadge dayBefore={v.dayBefore} matchDay={v.matchDay} />
            {chefNamesOf(v).length && (!v.requestStatus || v.requestStatus === 'Confirmed') ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Icon name="chef" size={15} color={colors.green} /><T size={13} color={colors.green} bold>{t('Your chef: {name}', { name: chefNamesOf(v).join(t(' and ')) })}</T></View>
            ) : null}
            {v.requestNote ? <T size={13}>“{v.requestNote}”</T> : null}
          </Card>
        );
      })}
      <Button title={t('Request days')} onPress={() => nav.push({ name: 'Request' })} icon={<Icon name="plus" size={18} color={colors.onDark} />} />
      <T muted size={12} style={{ textAlign: 'center' }}>{t('Priche checks with your chef, then confirms each day.')}</T>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {!p.awayFrom || (p.awayUntil || p.awayFrom) < today() ? <View style={{ flex: 1 }}><Button title="I'm away" variant="outline" onPress={() => nav.push({ name: 'ClientAway' })} icon={<Icon name="calendar" size={18} />} /></View> : null}
      </View>
      <WhatsAppButton text={t('Hi Priche, it’s {name}. ', { name: p.name.split(' ')[0] })} />
    </ScrollView>
  );
}

export function ClientRequest() {
  const nav = useNav();
  const p = me();
  const wide = false; // the app is a phone-width column, even on a computer: two days per row
  const plan = p.plan;
  const perWeek = plan?.visitsPerWeek;
  const included = plan?.peopleIncluded || 1;
  const extra = plan?.extraPerPerson;
  // From tomorrow, whole weeks (Monday to Sunday), five weeks or to the end of the plan.
  const iso = (x: Date) => x.toISOString().slice(0, 10);
  const add = (d: string, n: number) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return iso(x); };
  const first = add(today(), 1);
  const monday = add(first, -((new Date(first + 'T12:00:00Z').getUTCDay() + 6) % 7));
  const lastWanted = plan?.end && plan.end > add(first, 34) ? (plan.end < add(first, 62) ? plan.end : add(first, 62)) : add(first, 34);
  const weeks: string[][] = [];
  for (let w = monday; w <= lastWanted; w = add(w, 7)) weeks.push(Array.from({ length: 7 }, (_, i) => add(w, i)));
  const matchOn = new Map((p.nextMatches || []).map((m) => [m.date, m]));
  const taken = new Set(upcomingFor(p.id).map((v) => v.date));
  const [picked, setPicked] = useState<Record<string, number>>({});
  const [meal, setMeal] = useState<Meal>('Dinner');
  const [note, setNote] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const n = Object.keys(picked).length;
  const toggle = (d: string) => setPicked((x) => { const y = { ...x }; if (y[d]) delete y[d]; else y[d] = included; return y; });
  const people = (d: string, by: number) => setPicked((x) => ({ ...x, [d]: Math.max(1, Math.min(10, (x[d] || included) + by)) }));

  if (sent) return (
    <View style={{ flex: 1, padding: 24, justifyContent: 'center', gap: 14 }}>
      <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: colors.greenSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="check" color={colors.green} width={2.4} /></View>
      <Title text={t('Request |sent')} size={34} />
      <T muted>{t('We check with your chef and confirm each day in the app. You get a notification as soon as it\'s confirmed.')}</T>
      <Button title={t('Back to my week')} onPress={() => nav.back()} />
    </View>
  );

  const weekTitle = (w: string[]) => {
    const a = new Date(w[0] + 'T12:00:00'), b = new Date(w[6] + 'T12:00:00');
    return a.getMonth() === b.getMonth() ? `${a.getDate()} – ${fmt(w[6], { day: 'numeric', month: 'long' })}` : `${fmt(w[0], { day: 'numeric', month: 'short' })} – ${fmt(w[6], { day: 'numeric', month: 'short' })}`;
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 18, paddingBottom: 30, width: '100%', maxWidth: 1100, alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
        <Title text={t('Plan your |chef days')} size={32} />
        <T muted>{t('Pick the days that suit you around training and matches, set the number of people, then send. Priche confirms each day with your chef.')}</T>
        {perWeek ? (
          <View style={{ flexDirection: 'row', borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.line, paddingVertical: 10 }}>
            <View style={{ flex: 1, alignItems: 'center' }}><T size={30} style={{ fontFamily: fonts.serif }}>{n}</T><T muted size={12}>{t('days chosen')}</T></View>
            <View style={{ flex: 1, alignItems: 'center', borderLeftWidth: 1, borderColor: colors.line }}><T size={30} style={{ fontFamily: fonts.serif }}>{perWeek}</T><T muted size={12}>{t('visits a week in your plan')}</T></View>
            <View style={{ flex: 1, alignItems: 'center', borderLeftWidth: 1, borderColor: colors.line }}><T size={30} style={{ fontFamily: fonts.serif }}>{included}</T><T muted size={12}>{included > 1 ? t('people included') : t('person included')}</T></View>
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
          <Legend bg={colors.green} label={t('chef visit')} />
          <Legend bg={colors.sand} label={t('match day')} />
          <Legend dashed label={t('already planned')} />
        </View>
        {weeks.map((w) => {
          const count = w.filter((d) => picked[d] || taken.has(d)).length;
          if (w[6] < first) return null;
          return (
            <View key={w[0]} style={{ gap: 10 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', borderBottomWidth: 1, borderColor: colors.line, paddingBottom: 8 }}>
                <T size={24} style={{ fontFamily: fonts.serif }}>{weekTitle(w)}</T>
                {perWeek ? <T size={13} color={count > perWeek ? colors.amber : colors.muted}>{t('{n} of {max} visits', { n: count, max: perWeek })}{count > perWeek ? ` · ${t('{n} more than your plan', { n: count - perWeek })}` : ''}</T> : null}
              </View>
              <View style={{ flexDirection: 'row', flexWrap: wide ? 'nowrap' : 'wrap', gap: 6 }}>
                {(wide ? w : w.filter((d) => d >= first)).map((d) => {
                  const m = matchOn.get(d), before = matchOn.get(add(d, 1));
                  const past = d < first, booked = taken.has(d), away = m?.home === false;
                  const on = !!picked[d], ppl = picked[d] || included;
                  const fg = on ? colors.onDark : colors.ink, mut = on ? colors.onDarkMuted : colors.muted;
                  return (
                    <View key={d} style={{ ...(wide ? { flex: 1, minWidth: 0, minHeight: 178 } : { width: '48.6%', minHeight: 118 }), padding: 11, gap: 6, borderRadius: radius.sm, borderWidth: 1, borderStyle: booked ? 'dashed' : 'solid',
                      borderColor: on ? colors.green : m ? colors.sand : colors.line, backgroundColor: on ? colors.green : m ? colors.sand : colors.card, opacity: past ? 0.45 : 1 }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
                        <T size={13} color={mut}>{fmt(d, { weekday: 'short' })}</T>
                        <T size={28} color={fg} style={{ fontFamily: fonts.serif }}>{fmt(d, { day: 'numeric' })}</T>
                      </View>
                      {m ? <T size={13} bold color={fg}>{t('Match day')}</T> : before ? <T size={13} color={fg}>{t('Day before the match')}</T> : null}
                      {m ? <T size={12} color={fg}>{m.title}{m.time ? `\n${m.time}` : ''}{m.home === true ? ` · ${t('home')}` : away ? ` · ${t('away')}` : ''}</T> : null}
                      <View style={{ marginTop: 'auto', gap: 6 }}>
                        {past ? null : booked ? <T size={12} color={mut}>{t('Already planned')}</T> : away ? <T size={12} color={mut}>{t('Away match, no visit')}</T> : (
                          <Pressable onPress={() => toggle(d)} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${t('chef visit')} ${fmt(d)}`}
                            style={{ alignSelf: 'stretch', flexDirection: 'row', justifyContent: 'space-between', gap: 4, paddingVertical: 7, paddingHorizontal: 9, borderWidth: 1, borderRadius: 8, borderColor: on ? colors.onDark : colors.line }}>
                            <T size={wide ? 12 : 13} numberOfLines={1} style={{ flexShrink: 1 }} color={on ? colors.onDark : colors.muted}>{t('chef visit')}</T><T size={13} color={on ? colors.onDark : colors.muted}>{on ? '✓' : '+'}</T>
                          </Pressable>
                        )}
                        {on ? (
                          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                            <T size={11} numberOfLines={2} style={{ flexShrink: 1 }} color={mut}>{wide ? '' : t('people')}{extra && ppl > included ? ` · +${eur((ppl - included) * extra)}` : ''}</T>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                              <Pressable accessibilityLabel={t('One person fewer')} disabled={ppl <= 1} onPress={() => people(d, -1)} style={[miniBtn, { opacity: ppl <= 1 ? 0.35 : 1 }]}><T color={colors.onDark}>−</T></Pressable>
                              <T bold color={colors.onDark}>{ppl}</T>
                              <Pressable accessibilityLabel={t('One person more')} disabled={ppl >= 10} onPress={() => people(d, 1)} style={miniBtn}><T color={colors.onDark}>+</T></Pressable>
                            </View>
                          </View>
                        ) : null}
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          );
        })}
        <View style={{ gap: 6 }}><Label>{t('MEAL')}</Label><Chips>{(['Lunch', 'Dinner'] as Meal[]).map((m) => <Chip key={m} label={t(m)} kind={m === meal ? 'green' : 'line'} onPress={() => setMeal(m)} />)}</Chips></View>
        <View style={{ gap: 6 }}>
          <Label>{t('NOTE FOR PRICHE')}</Label>
          <TextInput accessibilityLabel={t('Note for Priche')} value={note} onChangeText={setNote} multiline placeholder={t('Match on Saturday, my parents are visiting…')} placeholderTextColor={colors.muted}
            style={{ fontFamily: fonts.sans, fontSize: 15, color: colors.ink, padding: 12, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, minHeight: 64, textAlignVertical: 'top' }} />
        </View>
        {extra ? <T muted size={12}>{t('Each visit cooks for up to {n} at no extra cost. Each extra guest is {price} for that visit.', { n: included, price: eur(extra) })}</T> : null}
      </ScrollView>
      <View style={{ padding: 14, borderTopWidth: 1, borderColor: colors.line, backgroundColor: colors.bg }}>
        <Button title={n ? t(n > 1 ? 'Send my plan · {n} days' : 'Send my plan · {n} day', { n }) : t('Pick at least one day')} disabled={!n || busy}
          onPress={async () => { setBusy(true); try { const dates = Object.keys(picked).sort(); await requestDays(p.id, dates, meal, 0, note, picked); setSent(true); } finally { setBusy(false); } }} />
      </View>
    </View>
  );
}
function Legend({ bg, dashed, label }: { bg?: string; dashed?: boolean; label: string }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 13, height: 13, backgroundColor: bg, borderWidth: 1, borderColor: bg || colors.muted, borderStyle: dashed ? 'dashed' : 'solid' }} /><T muted size={12}>{label}</T></View>;
}
const miniBtn = { width: 26, height: 26, borderRadius: 13, borderWidth: 1, borderColor: colors.onDarkMuted, alignItems: 'center' as const, justifyContent: 'center' as const };
const stepBtn = { width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: colors.line, alignItems: 'center' as const, justifyContent: 'center' as const };

export function ClientMeals() {
  const p = me();
  const list = dishesOfPlayer(p.id);
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 40 }}>
      <Title text={t('Your |meals')} size={32} />
      <T muted size={13}>{t('Tell your chef what you loved. It helps them cook what you like.')}</T>
      {p.nutritionistGuidelines ? <Note title={t('From your nutritionist')} text={p.nutritionistGuidelines} /> : null}
      {list.map((d) => (
        <View key={d.id} style={{ flexDirection: 'row', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderColor: colors.line }}>
          {d.photo ? <Image source={pic(d.photo)} style={{ width: 76, height: 76, borderRadius: 12 }} /> : null}
          <View style={{ flex: 1, gap: 3 }}>
            <T style={{ fontWeight: '500' }} size={15}>{d.name}</T>
            <T muted size={12}>{fmt(d.date)} · {t(d.meal)}{d.service === 'Meal prep' ? ` · ${t('in your fridge for {day}', { day: dayLabel(d.toEatOn) })}` : ''}</T>
            <T size={12}>{[d.kcal && `${d.kcal} kcal`, d.protein && `${d.protein} g protein`, d.carbs && `${d.carbs} g carbs`, d.fat && `${d.fat} g fat`].filter(Boolean).join(' · ')}</T>
            <DishFeedback d={d} />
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
  const [pdfMsg, setPdfMsg] = useState('');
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
      <Button title={t('Download the invoice (PDF)')} variant="outline" onPress={() => openInvoice(inv.id).catch((e) => setPdfMsg(t(e.message)))} />
      {pdfMsg ? <T size={12} color={colors.amber}>{pdfMsg}</T> : null}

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
  const nav = useNav();
  const p = me();
  const never = [...p.allergies, ...p.neverOnThePlate];
  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Title text={t('Your |preferences')} size={32} />
        <Chip label="Edit" kind="green" onPress={() => nav.push({ name: 'ClientPrefs' })} />
      </View>
      <Section title={t('NEVER ON THE PLATE')}><Chips>{never.map((a) => <Chip key={a} label={a} kind="amber" />)}</Chips></Section>
      <Section title={t('LOVES')}><Chips>{p.loves.map((l) => <Chip key={l} label={l} />)}</Chips></Section>
      {p.doesntLike.length ? <Section title={t('DOESN\'T LIKE')}><Chips>{p.doesntLike.map((l) => <Chip key={l} label={l} kind="line" />)}</Chips></Section> : null}
      <Section title={t('FAVOURITE DISHES')}><T>{p.favouriteDishes || t('Not filled in yet.')}</T></Section>
      <Section title={t('MATCH-DAY FOOD')}><T>{p.matchDayFood || t('Not filled in yet.')}</T></Section>
      <Section title={t('SPICE LEVEL')}><T>{p.spiceLevel || t('Not filled in yet.')}</T></Section>
      <Section title={t('ABSENCE')}>
        <T>{p.awayFrom && (p.awayUntil || p.awayFrom) >= today() ? `${t(REASON[p.awayReason || 'Other'])} · ${fmt(p.awayFrom)} – ${fmt(p.awayUntil || p.awayFrom)}` : t('Not away.')}</T>
        <Chip label={p.awayFrom && (p.awayUntil || p.awayFrom) >= today() ? 'Change' : "I'm away"} kind="line" onPress={() => nav.push({ name: 'ClientAway' })} />
      </Section>
      <Section title={t('FAMILY ACCESS')}>
        <T>{p.familyName ? t('{name} also uses the app with you.', { name: p.familyName }) : t('Your partner or a relative can have their own login, to follow your visits and meals.')}</T>
        {!p.familyName && !currentUser()?.family ? <T muted size={12}>{t('Ask Priche on WhatsApp with their name and email.')}</T> : null}
      </Section>
      <View style={{ marginTop: 14, gap: 10 }}>
        <Button title="Edit my preferences" onPress={() => nav.push({ name: 'ClientPrefs' })} />
        <Button title="Invite a teammate" variant="outline" onPress={() => nav.push({ name: 'ClientInvite' })} icon={<Icon name="users" size={18} />} />
        <T muted size={13}>{t('Your chef sees your changes straight away.')}</T>
        <WhatsAppButton />
      </View>
    </ScrollView>
  );
}


const REASON: Record<AwayReason, string> = { Holidays: 'On holiday', 'Training camp': 'Training camp', 'National team': 'With the national team', Other: 'Away' };
const VERDICTS: { v: Verdict; label: string }[] = [{ v: 'Loved it', label: 'Loved it' }, { v: 'Good', label: 'Good' }, { v: 'Not for me', label: 'Not for me' }];

// Under each dish: how did you like it? Plus a few words if they want.
function DishFeedback({ d }: { d: Dish }) {
  const [comment, setComment] = useState(d.clientComment || '');
  const [writing, setWriting] = useState(false);
  const [saved, setSaved] = useState(false);
  async function pick(v: Verdict) {
    const next = d.clientVerdict === v ? null : v;
    await rateDish(d.id, next, comment);
    if (next) setWriting(true);
  }
  return (
    <View style={{ gap: 6, marginTop: 6 }}>
      <Chips>
        {VERDICTS.map(({ v, label }) => <Chip key={v} label={label} kind={d.clientVerdict === v ? (v === 'Not for me' ? 'amber' : 'green') : 'line'} onPress={() => pick(v)}
          icon={v === 'Loved it' ? <Icon name="heart" size={14} color={d.clientVerdict === v ? colors.onDark : colors.ink} /> : undefined} />)}
      </Chips>
      {d.clientComment && !writing ? <Pressable onPress={() => setWriting(true)}><T size={13}>“{d.clientComment}”</T></Pressable> : null}
      {writing ? (
        <View style={{ gap: 6 }}>
          <TextInput accessibilityLabel={t('A word for your chef')} value={comment} onChangeText={(x) => { setComment(x); setSaved(false); }} placeholder={t('A word for your chef (optional)')} placeholderTextColor={colors.muted} multiline
            style={{ fontFamily: fonts.sans, fontSize: 14, color: colors.ink, padding: 10, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, minHeight: 44 }} />
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <Chip label={saved ? 'Sent' : 'Send'} kind="green" onPress={async () => { await rateDish(d.id, d.clientVerdict || null, comment); setSaved(true); setWriting(false); }} />
            <Chip label="Cancel" kind="line" onPress={() => setWriting(false)} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

// Edit tastes, allergies and match-day food. The chef sees it right away.
export function ClientPrefs() {
  const nav = useNav();
  const p = me();
  const [allergies, setAllergies] = useState(p.allergies.join(', '));
  const [never, setNever] = useState(p.neverOnThePlate.join(', '));
  const [loves, setLoves] = useState(p.alsoLoves ?? '');
  const [fav, setFav] = useState(p.favouriteDishes || '');
  const [match, setMatch] = useState(p.matchDayFood || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function save() {
    setBusy(true); setError('');
    try {
      await savePreferences(p.id, { allergies: allergies.split(/,|;|\n/).map((x) => x.trim()).filter(Boolean), neverOnThePlate: never, alsoLoves: loves, favouriteDishes: fav, matchDayFood: match });
      nav.back();
    } catch (e: any) { setError(t(e.message)); } finally { setBusy(false); }
  }
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Title text={t('Your |preferences')} size={32} />
      <Note title="Allergies" text={t('An allergy is serious: your chef never cooks with it. Separate them with commas.')} icon={<Icon name="bell" color={colors.amber} />} />
      <Field label="ALLERGIES" value={allergies} onChangeText={setAllergies} placeholder={t('Lactose, nuts')} />
      <Field label="NEVER ON THE PLATE" value={never} onChangeText={setNever} multiline placeholder={t('Mushrooms, olives')} />
      {p.loves.length ? <View style={{ gap: 6 }}><Label>{t('LOVES')}</Label><Chips>{p.loves.filter((l) => !(p.alsoLoves || '').includes(l)).map((l) => <Chip key={l} label={l} />)}</Chips></View> : null}
      <Field label="ALSO LOVES" value={loves} onChangeText={setLoves} multiline placeholder={t('Teriyaki salmon, sweet potato')} />
      <Field label="FAVOURITE DISHES" value={fav} onChangeText={setFav} multiline />
      <Field label="MATCH-DAY FOOD" value={match} onChangeText={setMatch} multiline placeholder={t('Pasta with chicken the night before')} />
      {error ? <T color={colors.amber} size={13}>{error}</T> : null}
      <Button title={busy ? 'Saving…' : 'Save'} onPress={save} disabled={busy} />
    </ScrollView>
  );
}

// Absence mode: holidays, training camp, national team.
export function ClientAway() {
  const nav = useNav();
  const p = me();
  const days = Array.from({ length: 56 }, (_, i) => { const d = new Date(today() + 'T12:00:00'); d.setDate(d.getDate() + i); return d.toISOString().slice(0, 10); });
  const active = !!p.awayFrom && (p.awayUntil || p.awayFrom) >= today();
  const [from, setFrom] = useState<string | null>(active ? p.awayFrom! : null);
  const [until, setUntil] = useState<string | null>(active ? p.awayUntil || p.awayFrom! : null);
  const [reason, setReason] = useState<AwayReason>(p.awayReason || 'Holidays');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  function tap(d: string) {
    if (!from || (from && until)) { setFrom(d); setUntil(null); return; }
    if (d < from) { setFrom(d); return; }
    setUntil(d);
  }
  async function save(clear = false) {
    setBusy(true); setError('');
    try { await setAway(p.id, clear ? null : { from: from!, until: until || from!, reason }); nav.back(); }
    catch (e: any) { setError(t(e.message)); } finally { setBusy(false); }
  }
  const inRange = (d: string) => !!from && d >= from && d <= (until || from);
  const pad = (new Date(days[0] + 'T12:00:00').getDay() + 6) % 7;
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 40 }}>
      <Title text={t("I'm |away")} size={32} />
      <T muted>{t('Tap your first day away, then your last day. Priche adapts your visits and tells your chef.')}</T>
      <View style={{ gap: 6 }}><Label>{t('WHY')}</Label>
        <Chips>{(Object.keys(REASON) as AwayReason[]).map((r) => <Chip key={r} label={REASON[r]} kind={reason === r ? 'green' : 'line'} onPress={() => setReason(r)} />)}</Chips>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {Array.from({ length: 7 }, (_, i) => <View key={i} style={{ width: '14.28%', alignItems: 'center' }}><T muted size={11}>{fmt(`2026-12-${String(7 + i).padStart(2, '0')}`, { weekday: 'narrow' })}</T></View>)}
        {Array.from({ length: pad }, (_, i) => <View key={'p' + i} style={{ width: '14.28%' }} />)}
        {days.map((d) => {
          const on = inRange(d); const edge = d === from || d === until;
          return (
            <Pressable key={d} onPress={() => tap(d)} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })}
              style={{ width: '14.28%', paddingVertical: 3 }}>
              <View style={{ alignItems: 'center', paddingVertical: 7, marginHorizontal: 2, borderRadius: 10, backgroundColor: edge ? colors.green : on ? colors.greenSoft : 'transparent' }}>
                <T bold={edge || d.endsWith('-01')} size={14} color={edge ? colors.onDark : colors.ink}>{d.endsWith('-01') ? fmt(d, { day: 'numeric', month: 'short' }) : fmt(d, { day: 'numeric' })}</T>
              </View>
            </Pressable>
          );
        })}
      </View>
      {from ? <T bold>{t('From {from} to {until}', { from: fmt(from, { weekday: 'long', day: 'numeric', month: 'long' }), until: fmt(until || from, { weekday: 'long', day: 'numeric', month: 'long' }) })}</T> : null}
      {error ? <T color={colors.amber} size={13}>{error}</T> : null}
      <Button title={busy ? 'Saving…' : 'Save my absence'} disabled={!from || busy} onPress={() => save()} />
      {active ? <Button title="I'm back, end my absence" variant="outline" disabled={busy} onPress={() => save(true)} /> : null}
    </ScrollView>
  );
}


// Recommend Priche to a teammate or a friend: Priche calls them.
export function ClientInvite() {
  const nav = useNav();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [club, setClub] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  async function send() {
    setBusy(true); setError('');
    try { await sendReferral({ name, phone, club, note }); setSent(true); } catch (e: any) { setError(t(e.message)); } finally { setBusy(false); }
  }
  if (sent) return (
    <View style={{ flex: 1, padding: 24, justifyContent: 'center', gap: 14 }}>
      <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: colors.greenSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="check" color={colors.green} width={2.4} /></View>
      <Title text={t('Thank |you')} size={34} />
      <T muted>{t('Priche will contact {name} and tell you how it goes.', { name: name.split(' ')[0] })}</T>
      <Button title="Back" onPress={() => nav.back()} />
    </View>
  );
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Title text={t('Invite a |teammate')} size={32} />
      <T muted>{t('A teammate or a friend who would like a chef at home? Leave their details, Priche takes care of the rest.')}</T>
      <Field label="NAME" value={name} onChangeText={setName} placeholder={t('First and last name')} />
      <Field label="PHONE" value={phone} onChangeText={setPhone} placeholder="+32 …" />
      <Field label="CLUB" value={club} onChangeText={setClub} />
      <Field label="NOTE FOR PRICHE" value={note} onChangeText={setNote} multiline placeholder={t('Just signed, lives alone, likes Italian food…')} />
      {error ? <T color={colors.amber} size={13}>{error}</T> : null}
      <Button title={busy ? 'Sending…' : 'Send to Priche'} disabled={busy || !name.trim()} onPress={send} />
    </ScrollView>
  );
}
