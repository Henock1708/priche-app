import React, { useState } from 'react';
import { t, locale } from '../../i18n';
import { Alert, Image, Pressable, ScrollView, View } from 'react-native';
import { addReceipt, dishesOfVisit, getVisit, playersOf, updateVisit, REMOTE } from '../../api';
import { pickPhoto } from '../../photo';
import { Button, Chip, Chips, Field, Icon, Label, T, Title, pic, dayLabel } from '../../components/ui';
import { useNav } from '../../nav';
import { colors } from '../../theme';

export default function Visit({ id }: { id: string }) {
  const nav = useNav();
  const v = getVisit(id);
  const [juices, setJuices] = useState(v?.juicesSnacksMade || '');
  const [feedback, setFeedback] = useState(v?.clientFeedback || '');
  if (!v) return <T>{t('Visit not found.')}</T>;
  const ps = playersOf(v);
  const list = dishesOfVisit(v.id);

  async function finish() {
    await updateVisit(v!.id, { juicesSnacksMade: juices, clientFeedback: feedback, done: true });
    nav.back();
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 40 }}>
      <Title text={ps.map((p) => p.name).join(t(' and '))} size={30} />
      <Chips>
        <Chip label={v.meal} kind="green" />
        <Chip label={t(v.people > 1 ? '{n} people' : '{n} person', { n: v.people })} kind="line" />
        {v.done ? <Chip label={t('Done')} kind="ok" /> : null}
        {ps.map((p) => <Chip key={p.id} label={t('{name} profile →', { name: p.name })} kind="line" onPress={() => nav.push({ name: 'Player', id: p.id })} />)}
      </Chips>

      <View>
        <Label>{t('DISHES COOKED')}</Label>
        {list.length === 0 ? <T muted style={{ paddingVertical: 10 }}>{t('No dish logged yet.')}</T> : null}
        {list.map((d) => (<React.Fragment key={d.id}>
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderColor: colors.line }}>
            {d.photo ? <Image source={pic(d.photo)} style={{ width: 56, height: 56, borderRadius: 10 }} /> : <View style={{ width: 56, height: 56, borderRadius: 10, backgroundColor: colors.sand }} />}
            <View style={{ flex: 1 }}>
              <T style={{ fontWeight: '500' }}>{d.name}</T>
              <T muted size={12}>{t(d.service)}{d.toEatOn ? ` · ${t('to eat {day}', { day: dayLabel(d.toEatOn) })}` : ''}{d.kcal ? ` · ${d.kcal} kcal` : ''}{d.protein ? ` · ${t('{n}g protein', { n: d.protein })}` : ''}</T>
            </View>
            {d.reviewComment ? <Chip label={t('Comment')} kind="amber" /> : <Chip label={t('Logged')} kind="line" />}
          </View>
          {d.reviewComment ? <T size={13} style={{ marginTop: -4, marginBottom: 6, backgroundColor: colors.sand, padding: 10, borderRadius: 10 }}><T bold size={13}>{t('Nutritionist')}</T> · {d.reviewComment}</T> : null}
        </React.Fragment>))}
        <Pressable accessibilityRole="button" onPress={() => nav.push({ name: 'AddDish', visitId: v.id })} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 12 }}>
          <Icon name="plus" size={20} /><T bold>{t('Add a dish')}</T>
        </Pressable>
      </View>

      <Field label={t('JUICES / SNACKS MADE')} value={juices} onChangeText={setJuices} placeholder={t('Beetroot, apple and ginger juice x4')} />
      <Field label={t('CLIENT FEEDBACK')} value={feedback} onChangeText={setFeedback} multiline placeholder={t('What they liked or didn\'t like')} />

      <Pressable accessibilityRole="button" onPress={async () => { try { const p = REMOTE ? await pickPhoto('camera') : { base64: '', contentType: 'image/jpeg' }; if (p) await addReceipt(v.id, p); } catch (e: any) { Alert.alert(t('Receipt'), t(e.message)); } }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: colors.line, borderRadius: 14, padding: 12 }}>
        <Icon name="receipt" color={colors.muted} />
        <View style={{ flex: 1 }}><T bold size={13}>{t('Grocery receipts')}</T><T muted size={13}>{t(v.receipts.length > 1 ? '{n} receipts uploaded' : '{n} receipt uploaded', { n: v.receipts.length })} · {t('Priche card')}</T></View>
        <T bold size={13}>{t('Add')}</T>
      </Pressable>

      <Button title={v.done ? t('Visit marked as done') : t('Mark visit as done')} icon={<Icon name="check" size={18} color={colors.onDark} width={2.2} />} onPress={finish} disabled={v.done} />
    </ScrollView>
  );
}
