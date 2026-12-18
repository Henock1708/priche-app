import React, { useState } from 'react';
import { t, locale } from '../../i18n';
import { ScrollView, TextInput, View } from 'react-native';
import { getPlayer, listNotes, listPlayers, saveChefNotes } from '../../api';
import { Card, Chip, Chips, Icon, Note, Section, T, Title } from '../../components/ui';
import { useNav } from '../../nav';
import { PHASE } from '../nutri/Nutri';
import { colors, fonts, radius } from '../../theme';

export function PlayersList() {
  const nav = useNav();
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 40 }}>
      <Title text={t('Your |players')} size={34} />
      {listPlayers().map((p) => (
        <Card key={p.id} onPress={() => nav.push({ name: 'Player', id: p.id })} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.sand, alignItems: 'center', justifyContent: 'center' }}>
            <T style={{ fontFamily: fonts.serif, fontSize: 20 }}>{p.name[0]}</T>
          </View>
          <View style={{ flex: 1 }}>
            <T bold>{p.name}</T>
            <T muted size={12}>{p.club}{p.allergies.length ? ` · ${p.allergies.join(', ')}` : ''}</T>
          </View>
          {p.temporaryUntil ? <Chip label={t('Covering')} kind="amber" /> : <Icon name="chev" size={18} color={colors.muted} />}
        </Card>
      ))}
    </ScrollView>
  );
}

const Txt = ({ v }: { v?: string }) => (v ? <T>{v}</T> : <T muted>{t('Not filled in yet.')}</T>);

export default function Player({ id }: { id: string }) {
  const p = getPlayer(id);
  const [notes, setNotes] = useState(p?.chefNotes || '');
  const [saved, setSaved] = useState(false);
  if (!p) return <T>{t('Player not found.')}</T>;
  const never = [...p.allergies.map((a) => ({ a, k: 'amber' as const })), ...p.neverOnThePlate.map((a) => ({ a, k: 'line' as const }))];

  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <Title text={p.name} size={32} />
        {p.club ? <Chip label={p.club} kind="line" /> : null}
      </View>
      {p.phase ? <View style={{ marginBottom: 8 }}><Chips><Chip label={PHASE[p.phase].label} kind={PHASE[p.phase].kind} />{p.phaseUntil ? <Chip label={t('until {day}', { day: new Date(p.phaseUntil + 'T12:00:00').toLocaleDateString(locale(), { day: 'numeric', month: 'short' }) })} kind="line" /> : null}</Chips></View> : null}
      {p.nutritionistGuidelines ? <Note title={t('Nutritionist')} text={p.nutritionistGuidelines} /> : null}
      {listNotes(p.id).map((n) => <View key={n.id} style={{ marginTop: 8 }}><Note title={t('Nutritionist note')} text={n.text} /></View>)}
      <Section title={t('ALLERGIES AND NEVER ON THE PLATE')}>
        {never.length ? <Chips>{never.map(({ a, k }) => <Chip key={a} label={a} kind={k} />)}</Chips> : <T muted>{t('None.')}</T>}
      </Section>
      <Section title={t('LOVES')}><Chips>{p.loves.map((l) => <Chip key={l} label={l} />)}{p.spiceLevel ? <Chip label={t('Spice: {x}', { x: t(p.spiceLevel) })} /> : null}</Chips></Section>
      {p.doesntLike.length ? <Section title={t('DOESN\'T LIKE')}><Chips>{p.doesntLike.map((l) => <Chip key={l} label={l} kind="line" />)}</Chips></Section> : null}
      <Section title={t('FAVOURITE DISHES')}><Txt v={p.favouriteDishes} /></Section>
      <Section title={t('MATCH-DAY FOOD')}><Txt v={p.matchDayFood} /></Section>
      <Section title={t('JUICES AND SNACKS')}><Txt v={p.juicesAndSnacks} /></Section>
      <Section title={t('KITCHEN')}><Txt v={p.kitchen} /></Section>
      <Section title={t('YOUR NOTES')} right={<T muted size={12}>{saved ? t('Saved') : t('Only you edit this')}</T>}>
        <TextInput accessibilityLabel={t('Your notes on this player')} multiline value={notes}
          onChangeText={(t) => { setNotes(t); setSaved(false); }}
          onBlur={async () => { await saveChefNotes(p.id, notes); setSaved(true); }}
          style={{ fontFamily: fonts.sans, fontSize: 15, color: colors.ink, padding: 12, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, minHeight: 64, textAlignVertical: 'top' }} />
      </Section>
    </ScrollView>
  );
}
