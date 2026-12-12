import React from 'react';
import { t, locale } from '../../i18n';
import { Pressable, ScrollView, View } from 'react-native';
import { getVisit, playersOf, visitsOn, visitDates } from '../../api';
import { Card, Icon, Note, T, Title } from '../../components/ui';
import { useNav } from '../../nav';
import { colors } from '../../theme';

export default function Receipts() {
  const nav = useNav();
  const dates = [...visitDates()].sort().reverse();
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 40 }}>
      <Title text={t('Grocery |receipts')} size={32} />
      <Note title={t('Priche card')} text={t('Aim for 30 € or less per visit. Upload every receipt the same day.')} icon={<Icon name="receipt" color={colors.green} />} />
      {dates.flatMap((d) => visitsOn(d)).map((v) => (
        <Card key={v.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <T bold size={14}>{new Date(v.date + 'T12:00:00').toLocaleDateString(locale(), { weekday: 'short', day: 'numeric', month: 'short' })} · {playersOf(v).map((p) => p.name).join(', ')}</T>
            <T muted size={12}>{v.receipts.length ? t(v.receipts.length > 1 ? '{n} receipts uploaded' : '{n} receipt uploaded', { n: v.receipts.length }) : t('No receipt yet')}</T>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={t('Add a receipt photo')} onPress={() => nav.push({ name: 'Visit', id: v.id })}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: v.receipts.length ? colors.line : colors.amber }}>
            <Icon name="cam" size={16} color={v.receipts.length ? colors.ink : colors.amber} /><T bold size={13} color={v.receipts.length ? colors.ink : colors.amber}>{t('Add')}</T>
          </Pressable>
        </Card>
      ))}
    </ScrollView>
  );
}
