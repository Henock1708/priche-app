import React, { useState } from 'react';
import { t, locale } from '../../i18n';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { dishesOfVisit, getVisit, playersOf, updateVisit } from '../../api';
import { WhatsAppButton } from '../../components/WhatsApp';
import { MatchBadge } from '../../components/Match';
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
      <MatchBadge dayBefore={v.dayBefore} matchDay={v.matchDay} />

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
          {d.clientVerdict || d.clientComment ? <T size={13} style={{ marginTop: -4, marginBottom: 6, backgroundColor: d.clientVerdict === 'Not for me' ? colors.amberSoft : colors.greenSoft, padding: 10, borderRadius: 10 }}><T bold size={13}>{t('{name} says', { name: ps[0]?.name.split(' ')[0] || t('Client') })}</T> · {[d.clientVerdict && t(d.clientVerdict), d.clientComment && `“${d.clientComment}”`].filter(Boolean).join(' · ')}</T> : null}
          {d.reviewComment ? <T size={13} style={{ marginTop: -4, marginBottom: 6, backgroundColor: colors.sand, padding: 10, borderRadius: 10 }}><T bold size={13}>{t('Nutritionist')}</T> · {d.reviewComment}</T> : null}
        </React.Fragment>))}
        <Pressable accessibilityRole="button" onPress={() => nav.push({ name: 'AddDish', visitId: v.id })} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 12 }}>
          <Icon name="plus" size={20} /><T bold>{t('Add a dish')}</T>
        </Pressable>
      </View>

      <Field label={t('JUICES / SNACKS MADE')} value={juices} onChangeText={setJuices} placeholder={t('Beetroot, apple and ginger juice x4')} />
      <Field label={t('CLIENT FEEDBACK')} value={feedback} onChangeText={setFeedback} multiline placeholder={t('What they liked or didn\'t like')} />

      <WhatsAppButton text={t('About the visit at {name}, {day}: ', { name: ps.map((p) => p.name).join(' & '), day: dayLabel(v.date) })} label="Question? WhatsApp Priche" />


      <Button title={v.done ? t('Visit marked as done') : t('Mark visit as done')} icon={<Icon name="check" size={18} color={colors.onDark} width={2.2} />} onPress={finish} disabled={v.done} />
    </ScrollView>
  );
}
