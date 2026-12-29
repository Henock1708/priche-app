// The chef's visits of the month, to write their invoice. Groceries stay in Revolut Business.
import React, { useEffect, useState } from 'react';
import { t, locale } from '../../i18n';
import { ActivityIndicator, Alert, Pressable, ScrollView, View } from 'react-native';
import { chefMonth, currentUser, hasWhatsApp, openWhatsApp, today } from '../../api';
import { ChefMonth } from '../../data/types';
import { Button, Card, Chip, Icon, Label, Note, T, Title } from '../../components/ui';
import { colors, radius } from '../../theme';
import { TimeOffSection } from '../admin/Admin3';

const shift = (month: string, n: number) => { const [y, m] = month.split('-').map(Number); const d = new Date(Date.UTC(y, m - 1 + n, 1)); return d.toISOString().slice(0, 7); };
const fmt = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(iso + 'T12:00:00').toLocaleDateString(locale(), o);

export default function Month() {
  const [month, setMonth] = useState(today().slice(0, 7));
  const [data, setData] = useState<ChefMonth | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true; setData(null); setError('');
    chefMonth(month).then((d) => live && setData(d)).catch((e) => live && setError(t(e.message)));
    return () => { live = false; };
  }, [month]);
  const label = fmt(month + '-01', { month: 'long', year: 'numeric' });

  function sendRecap() {
    if (!data) return;
    const lines = data.visits.filter((v) => v.past).map((v) => `${fmt(v.date, { day: '2-digit', month: '2-digit' })} · ${v.clients.join(' & ')}${v.city ? ` (${v.city})` : ''} · ${t(v.meal)}`);
    const text = `${t('My Priche visits, {month}', { month: label })}: ${data.done}\n${lines.join('\n')}\n${currentUser()?.name || ''}`;
    openWhatsApp(text).catch((e) => Alert.alert('WhatsApp', t(e.message)));
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 40 }}>
      <Title text={t('My |month')} size={32} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('Previous month')} onPress={() => setMonth(shift(month, -1))} hitSlop={10} style={arrow}><Icon name="back" size={18} /></Pressable>
        <T bold>{label}</T>
        <Pressable accessibilityRole="button" accessibilityLabel={t('Next month')} onPress={() => setMonth(shift(month, 1))} hitSlop={10} style={arrow}><Icon name="chev" size={18} /></Pressable>
      </View>
      {error ? <Card><T color={colors.amber}>{error}</T></Card> : null}
      {!data && !error ? <ActivityIndicator color={colors.green} style={{ marginTop: 20 }} /> : null}
      {data ? <>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={tile}><Label>{t('VISITS DONE')}</Label><Title text={String(data.done)} size={34} /></View>
          <View style={tile}><Label>{t('PLANNED IN TOTAL')}</Label><Title text={String(data.total)} size={34} /></View>
        </View>
        <Note title="For your invoice" text={t('Count the visits done. Grocery receipts stay in Revolut Business, no need to add them here.')} icon={<Icon name="receipt" color={colors.green} />} />
        {data.visits.length === 0 ? <Card><T muted>{t('No visit this month.')}</T></Card> : null}
        {data.visits.map((v) => (
          <View key={v.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderColor: colors.line, opacity: v.past ? 1 : 0.55 }}>
            <View style={{ width: 46, alignItems: 'center' }}>
              <T size={11} muted>{fmt(v.date, { weekday: 'short' })}</T>
              <T bold size={18}>{fmt(v.date, { day: 'numeric' })}</T>
            </View>
            <View style={{ flex: 1 }}>
              <T bold>{v.clients.join(t(' and '))}</T>
              <T muted size={12}>{[v.time, t(v.meal), t(v.people > 1 ? '{n} people' : '{n} person', { n: v.people }), v.city].filter(Boolean).join(' · ')}</T>
            </View>
            {v.past ? <Chip label="Done" kind="ok" /> : <Chip label="Coming" kind="line" />}
          </View>
        ))}
        <View style={{ marginTop: 10 }}><TimeOffSection /></View>
        {hasWhatsApp() && data.done ? <Button title="Send my recap to Priche" variant="outline" onPress={sendRecap} icon={<Icon name="chat" size={18} />} /> : null}
      </> : null}
    </ScrollView>
  );
}
const arrow = { width: 38, height: 38, borderRadius: 19, borderWidth: 1, borderColor: colors.line, alignItems: 'center' as const, justifyContent: 'center' as const };
const tile = { flex: 1, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, padding: 14, gap: 2 };
