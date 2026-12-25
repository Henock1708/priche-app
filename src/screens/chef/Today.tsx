import React, { useState } from 'react';
import { t, locale } from '../../i18n';
import { Pressable, ScrollView, View } from 'react-native';
import { playersOf, visitDates, visitsOn, listPlayers, notesForChef, getPlayer, today } from '../../api';
import { Card, Chip, Chips, Icon, Note, T, Title } from '../../components/ui';
import { useNav } from '../../nav';
import { WhatsAppButton } from '../../components/WhatsApp';
import { PHASE } from '../nutri/Nutri';
import { MatchBadge } from '../../components/Match';
import { colors, fonts } from '../../theme';

// Monday to Sunday of the current week
const weekOf = (iso: string) => { const d = new Date(iso + 'T12:00:00'); const mon = new Date(d); mon.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return Array.from({ length: 7 }, (_, i) => { const x = new Date(mon); x.setDate(mon.getDate() + i); return x.toISOString().slice(0, 10); }); };
const fmt = (iso: string, opts: Intl.DateTimeFormatOptions) => new Date(iso + 'T12:00:00').toLocaleDateString(locale(), opts);

export default function Today() {
  const nav = useNav();
  const TODAY = today();
  const DAYS = weekOf(TODAY);
  const [day, setDay] = useState(TODAY);
  const marks = visitDates();
  const list = visitsOn(day);
  const covering = listPlayers().filter((p) => p.temporaryUntil);

  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 40 }}>
      <Title text={`${day === TODAY ? t('Today') : fmt(day, { weekday: 'long' })}, |${fmt(day, { weekday: 'short', day: 'numeric', month: 'short' })}`} size={34} />
      <View style={{ flexDirection: 'row', gap: 4 }}>
        {DAYS.map((d) => {
          const on = d === day;
          return (
            <Pressable key={d} onPress={() => setDay(d)} accessibilityRole="button" accessibilityLabel={fmt(d, { weekday: 'long', day: 'numeric' })}
              style={{ flex: 1, alignItems: 'center', gap: 3, paddingVertical: 8, borderRadius: 12, backgroundColor: on ? colors.ink : 'transparent' }}>
              <T size={11} color={on ? colors.onDarkMuted : colors.muted}>{fmt(d, { weekday: 'short' })}</T>
              <T size={15} bold color={on ? colors.onDark : colors.ink}>{fmt(d, { day: 'numeric' })}</T>
              <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: marks.has(d) ? (on ? colors.onDark : colors.green) : 'transparent' }} />
            </Pressable>
          );
        })}
      </View>

      {list.length === 0 ? <Card><T muted>{t('No visit this day.')}</T></Card> : null}
      {list.map((v, i) => {
        const ps = playersOf(v);
        const allergies = [...new Set(ps.flatMap((p) => [...p.allergies]))];
        const never = [...new Set(ps.flatMap((p) => p.neverOnThePlate))];
        const dark = i === 0;
        const fg = dark ? colors.onDark : colors.ink;
        const sub = dark ? colors.onDarkMuted : colors.muted;
        return (
          <View key={v.id} style={{ gap: 10 }}>
            <Card dark={dark} onPress={() => nav.push({ name: 'Visit', id: v.id })}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Icon name="clock" size={16} color={fg} /><T bold size={13} color={fg}>{v.time}</T></View>
                {v.done ? <Chip label={t('Done')} kind="ok" /> : <Chip label={t(v.people > 1 ? '{n} people' : '{n} person', { n: v.people })} kind={dark ? 'ok' : 'line'} />}
              </View>
              <Title text={ps.map((p) => p.name).join(t(' and '))} size={26} color={fg} />
              <T size={13} color={sub}>{[t(v.meal), ps[0]?.address].filter(Boolean).join(' · ')}</T>
              <MatchBadge dayBefore={v.dayBefore} matchDay={v.matchDay} dark={dark} />
              {v.instructions ? <T size={13} color={fg} style={{ borderTopWidth: 1, borderColor: dark ? '#3A322B' : colors.line, paddingTop: 9 }}><T bold size={13} color={fg}>{t('From Priche')}</T> · {v.instructions}</T> : null}
            </Card>
            {dark && (allergies.length || never.length || ps.some((p) => p.phase)) ? (
              <Chips>
                {ps.filter((p) => p.phase).map((p) => <Chip key={'ph' + p.id} label={`${p.name.split(' ')[0]} · ${t(PHASE[p.phase!].label)}`} kind={PHASE[p.phase!].kind} />)}
                {allergies.map((a) => <Chip key={a} label={a} kind="amber" />)}
                {never.map((a) => <Chip key={a} label={t('No {x}', { x: t(a).toLowerCase() })} kind="line" />)}
              </Chips>
            ) : null}
            {dark && ps[0]?.nutritionistGuidelines ? <Note title={t('Nutritionist')} text={ps[0].nutritionistGuidelines} /> : null}
          </View>
        );
      })}

      {notesForChef(listPlayers().map((p) => p.id)).slice(0, 3).map((n) => (
        <Note key={n.id} title={`${t('Nutritionist')} · ${n.playerId ? getPlayer(n.playerId)?.name : t('all clients')}`} text={n.text} />
      ))}

      {covering.map((p) => (
        <Pressable key={p.id} onPress={() => nav.push({ name: 'Player', id: p.id })} accessibilityRole="button"
          style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.amber, borderRadius: 14, padding: 12 }}>
          <Icon name="swap" color={colors.amber} />
          <View style={{ flex: 1 }}>
            <T bold size={13}>{t('Covering for {name}', { name: p.coveringFor || '' })}</T>
            <T muted size={13}>{t('{name} until {day}, then access ends', { name: p.name, day: fmt(p.temporaryUntil!, { weekday: 'short', day: 'numeric', month: 'short' }) })}</T>
          </View>
          <Icon name="chev" size={18} color={colors.muted} />
        </Pressable>
      ))}
      <WhatsAppButton />
    </ScrollView>
  );
}
