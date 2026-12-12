import React, { useState } from 'react';
import { t, locale } from '../../i18n';
import { Image, Pressable, ScrollView, TextInput, View } from 'react-native';
import { addNote, allDishes, commentDish, dishesOfPlayer, getPlayer, listNotes, listPlayers, saveGuidelines, toCommentCount } from '../../api';
import { Dish } from '../../data/types';
import { Button, Card, Chip, Chips, Icon, Label, Note, T, Title, pic, dayLabel } from '../../components/ui';
import { useNav } from '../../nav';
import { colors, fonts, radius } from '../../theme';

const day = (iso: string) => new Date(iso + 'T12:00:00').toLocaleDateString(locale(), { weekday: 'short', day: 'numeric', month: 'short' });
const macros = (d: Dish) => [d.kcal && `${d.kcal} kcal`, d.protein && `${t('P')} ${d.protein}`, d.carbs && `${t('C')} ${d.carbs}`, d.fat && `${t('F')} ${d.fat}`].filter(Boolean).join(' · ');

export function NutriPlayers() {
  const nav = useNav();
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 40 }}>
      <Title text={t('Your |clients')} size={34} />
      <T muted>{toCommentCount()} dishes without a comment yet.</T>
      {listPlayers().map((p) => {
        const n = toCommentCount(p.id);
        return (
          <Card key={p.id} onPress={() => nav.push({ name: 'NutriPlayer', id: p.id })} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.sand, alignItems: 'center', justifyContent: 'center' }}>
              <T style={{ fontFamily: fonts.serif, fontSize: 20 }}>{p.name[0]}</T>
            </View>
            <View style={{ flex: 1 }}>
              <T bold>{p.name}</T>
              <T muted size={12}>{p.club}{p.allergies.length ? ` · ${p.allergies.join(', ')}` : ''}</T>
            </View>
            {n ? <Chip label={t(n > 1 ? '{n} new dishes' : '{n} new dish', { n })} kind="amber" /> : <Chip label={t('Up to date')} kind="ok" />}
          </Card>
        );
      })}
    </ScrollView>
  );
}

function ReviewCard({ d, showPlayer }: { d: Dish; showPlayer?: boolean }) {
  const [comment, setComment] = useState(d.reviewComment || '');
  const [editing, setEditing] = useState(false);
  const names = d.playerIds.map((id) => getPlayer(id)?.name).join(t(' and '));
  async function send() { await commentDish(d.id, comment); setEditing(false); }
  return (
    <Card>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        {d.photo ? <Image source={pic(d.photo)} style={{ width: 72, height: 72, borderRadius: 12 }} /> : null}
        <View style={{ flex: 1, gap: 2 }}>
          <T style={{ fontWeight: '500' }} size={15}>{d.name}</T>
          <T muted size={12}>{showPlayer ? `${names} · ` : ''}{day(d.date)} · {t(d.meal)}{d.service === 'Meal prep' ? ` · ${t('meal prep for {day}', { day: dayLabel(d.toEatOn) })}` : ''}</T>
          <T size={12}>{macros(d)}</T>
        </View>
      </View>
      {d.chefNotes ? <T muted size={13}>Chef: {d.chefNotes}</T> : null}
      {d.reviewComment && !editing ? (
        <View style={{ backgroundColor: colors.sand, borderRadius: radius.sm, padding: 10, gap: 4 }}>
          <T size={13}><T bold size={13}>{t('Your comment')}</T> · {d.reviewComment}</T>
          <Pressable accessibilityRole="button" onPress={() => setEditing(true)}><T bold size={13} style={{ textDecorationLine: 'underline' }}>{t('Edit')}</T></Pressable>
        </View>
      ) : editing ? (
        <View style={{ gap: 8 }}>
          <TextInput autoFocus accessibilityLabel={t('Comment for the chef')} placeholder={t('Comment for the chef')} placeholderTextColor={colors.muted} multiline value={comment} onChangeText={setComment}
            style={{ fontFamily: fonts.sans, fontSize: 15, color: colors.ink, padding: 10, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.bg, minHeight: 56, textAlignVertical: 'top' }} />
          <Button title={t('Send to the chef')} onPress={send} disabled={!comment.trim() && !d.reviewComment} />
        </View>
      ) : (
        <Pressable accessibilityRole="button" onPress={() => setEditing(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 }}>
          <Icon name="plus" size={18} /><T bold size={14}>{t('Add a comment')}</T>
        </Pressable>
      )}
    </Card>
  );
}

export function NutriReview() {
  const [filter, setFilter] = useState<'new' | 'all'>('new');
  const list = allDishes().filter((d) => filter === 'all' || !d.reviewComment);
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Title text={t('Dishes |cooked')} size={32} />
      <Chips>
        <Chip label={t('No comment yet ({n})', { n: toCommentCount() })} kind={filter === 'new' ? 'green' : 'line'} onPress={() => setFilter('new')} />
        <Chip label={t('All dishes')} kind={filter === 'all' ? 'green' : 'line'} onPress={() => setFilter('all')} />
      </Chips>
      {list.length === 0 ? <Card><T muted>{t('Nothing new. Dishes appear here as soon as a chef logs them.')}</T></Card> : null}
      {list.map((d) => <ReviewCard key={d.id} d={d} showPlayer />)}
    </ScrollView>
  );
}

export function NutriPlayer({ id }: { id: string }) {
  const p = getPlayer(id);
  const [text, setText] = useState(p?.nutritionistGuidelines || '');
  const [saved, setSaved] = useState(false);
  if (!p) return <T>{t('Player not found.')}</T>;
  const list = dishesOfPlayer(p.id);
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Title text={p.name} size={32} />{p.club ? <Chip label={p.club} kind="line" /> : null}
      </View>
      <Chips>
        {p.allergies.map((a) => <Chip key={a} label={a} kind="amber" />)}
        {p.neverOnThePlate.map((a) => <Chip key={a} label={t('No {x}', { x: t(a).toLowerCase() })} kind="line" />)}
      </Chips>
      <View style={{ gap: 6 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Label>{t('YOUR GUIDELINES FOR THE CHEF')}</Label><T muted size={12}>{saved ? t('Saved · chef notified') : ''}</T></View>
        <TextInput accessibilityLabel={t('Guidelines for the chef')} multiline value={text} onChangeText={(t) => { setText(t); setSaved(false); }}
          style={{ fontFamily: fonts.sans, fontSize: 15, color: colors.ink, padding: 12, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, minHeight: 96, textAlignVertical: 'top' }} />
        <Button title={t('Save and notify the chef')} onPress={async () => { await saveGuidelines(p.id, text); setSaved(true); }} />
      </View>
      {p.matchDayFood ? <Note title={t('Match-day food')} text={p.matchDayFood} /> : null}
      <NoteComposer playerId={p.id} />
      {listNotes(p.id).map((n) => <NoteRow key={n.id} n={n} />)}
      <Label>{t('DISHES COOKED')}</Label>
      {list.length === 0 ? <T muted>{t('No dish logged yet.')}</T> : null}
      {list.map((d) => <ReviewCard key={d.id} d={d} />)}
    </ScrollView>
  );
}

function NoteRow({ n }: { n: ReturnType<typeof listNotes>[number] }) {
  return (
    <View style={{ gap: 4, paddingVertical: 10, borderBottomWidth: 1, borderColor: colors.line }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <T bold size={13}>{n.playerId ? getPlayer(n.playerId)?.name : t('All chefs')}</T><T muted size={12}>{day(n.date)}</T>
      </View>
      <T>{n.text}</T>
    </View>
  );
}

function NoteComposer({ playerId, pickPlayer }: { playerId?: string; pickPlayer?: boolean }) {
  const [text, setText] = useState('');
  const [who, setWho] = useState<string | undefined>(playerId);
  const [sent, setSent] = useState(false);
  return (
    <View style={{ gap: 8 }}>
      <Label>{playerId ? t('NOTE FOR THE CHEF ABOUT THIS CLIENT') : t('NEW NOTE')}</Label>
      {pickPlayer ? (
        <Chips>
          <Chip label={t('All chefs')} kind={!who ? 'green' : 'line'} onPress={() => setWho(undefined)} />
          {listPlayers().map((p) => <Chip key={p.id} label={p.name} kind={who === p.id ? 'green' : 'line'} onPress={() => setWho(p.id)} />)}
        </Chips>
      ) : null}
      <TextInput accessibilityLabel={t('Note')} multiline value={text} onChangeText={(t) => { setText(t); setSent(false); }} placeholder={t('Anything the chefs should know: periods, events, general advice…')} placeholderTextColor={colors.muted}
        style={{ fontFamily: fonts.sans, fontSize: 15, color: colors.ink, padding: 12, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, minHeight: 72, textAlignVertical: 'top' }} />
      <Button title={sent ? t('Sent · chef notified') : t('Send note')} disabled={!text.trim()} onPress={async () => { await addNote(text, who); setText(''); setSent(true); }} />
    </View>
  );
}

export function NutriNotes() {
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Title text={t('Notes |for the chefs')} size={32} />
      <T muted size={13}>{t('General advice for every chef, or a note about one client. Chefs see it on their Today screen.')}</T>
      <NoteComposer pickPlayer />
      <Label>{t('SENT')}</Label>
      {listNotes().map((n) => <NoteRow key={n.id} n={n} />)}
    </ScrollView>
  );
}
