import React, { useEffect, useState } from 'react';
import { t, locale } from '../../i18n';
import { ActivityIndicator, Alert, Image, Pressable, RefreshControl, ScrollView, TextInput, View } from 'react-native';
import { addNote, allDishes, commentDish, currentUser, dishesOfPlayer, getPlayer, listNotes, listPlayers, nutriTeam, openReport, saveGuidelines, setPhase, toCommentCount, today } from '../../api';
import { Dish, Phase, TeamRow } from '../../data/types';
import { Button, Card, Chip, Chips, Icon, Label, Note, T, Title, pic, dayLabel } from '../../components/ui';
import { useNav } from '../../nav';
import { colors, fonts, radius } from '../../theme';

const day = (iso: string) => new Date(iso + 'T12:00:00').toLocaleDateString(locale(), { weekday: 'short', day: 'numeric', month: 'short' });
const macros = (d: Dish) => [d.kcal && `${d.kcal} kcal`, d.protein && `${t('P')} ${d.protein}`, d.carbs && `${t('C')} ${d.carbs}`, d.fat && `${t('F')} ${d.fat}`].filter(Boolean).join(' · ');

export const PHASE: Record<Phase, { label: string; kind: 'amber' | 'green' | 'ok' }> = {
  Injury: { label: 'Injury', kind: 'amber' },
  'European week': { label: 'European week', kind: 'green' },
  'Return to training': { label: 'Return to training', kind: 'ok' },
};
const addDays = (iso: string, n: number) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

// The whole team on one screen: phase, visits this week, dishes, what waits for a comment, what the player liked.
export function NutriTeam() {
  const nav = useNav();
  const [rows, setRows] = useState<TeamRow[] | null>(null);
  const [error, setError] = useState('');
  const load = () => nutriTeam().then(setRows).catch((e) => setError(t(e.message)));
  useEffect(() => { load(); }, []);
  const waiting = rows?.reduce((n, r) => n + r.toComment, 0) || 0;
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 40 }} refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}>
      <Title text={t('Your |team')} size={34} />
      {error ? <Card><T color={colors.amber}>{error}</T></Card> : !rows ? <ActivityIndicator color={colors.green} /> : <>
        <T muted>{t(rows.length > 1 ? '{n} players' : '{n} player', { n: rows.length })} · {t(waiting > 1 ? '{n} dishes waiting for your comment' : '{n} dish waiting for your comment', { n: waiting })}</T>
        {rows.map((r) => (
          <Card key={r.id} onPress={() => nav.push({ name: 'NutriPlayer', id: r.id })} style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              {r.lastDish?.photo ? <Image source={pic(r.lastDish.photo)} style={{ width: 48, height: 48, borderRadius: 10 }} /> : (
                <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.sand, alignItems: 'center', justifyContent: 'center' }}><T style={{ fontFamily: fonts.serif, fontSize: 22 }}>{r.name[0]}</T></View>)}
              <View style={{ flex: 1 }}>
                <T bold size={16}>{r.name}</T>
                <T muted size={12}>{r.lastDish ? t('Last: {dish}', { dish: `${r.lastDish.name} · ${day(r.lastDish.date)}` }) : t('No dish yet')}</T>
              </View>
              {r.toComment ? <Chip label={String(r.toComment)} kind="amber" /> : <Icon name="check" size={18} color={colors.green} />}
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {r.phase ? <Chip label={PHASE[r.phase].label} kind={PHASE[r.phase].kind} /> : null}
              {r.nextMatch ? <Chip label={t('Next match: {day} · {title}', { day: day(r.nextMatch.date), title: r.nextMatch.title })} kind="line" /> : null}
              {r.away ? <Chip label={t('Away {from} – {until}', { from: day(r.away.from), until: day(r.away.until) })} kind="amber" /> : null}
              <Chip label={t(r.visitsThisWeek > 1 ? '{n} visits this week' : '{n} visit this week', { n: r.visitsThisWeek })} kind="line" />
              <Chip label={t('{n} dishes in 7 days', { n: r.dishes7 })} kind="line" />
              {r.loved ? <Chip label={t('Loved {n}', { n: r.loved })} kind="ok" /> : null}
              {r.notForMe ? <Chip label={t('Not for him {n}', { n: r.notForMe })} kind="amber" /> : null}
            </View>
          </Card>
        ))}
      </>}
    </ScrollView>
  );
}

function PhasePicker({ playerId }: { playerId: string }) {
  const p = getPlayer(playerId)!;
  const [until, setUntil] = useState(p.phaseUntil || '');
  const [msg, setMsg] = useState('');
  async function pick(ph: Phase | null) {
    if (until && !/^\d{4}-\d{2}-\d{2}$/.test(until)) { setMsg(t('Use a date like 2026-12-31.')); return; }
    try { await setPhase(playerId, ph, until || undefined); setMsg(ph ? t('Saved · chef notified') : t('Saved.')); } catch (e: any) { setMsg(t(e.message)); }
  }
  return (
    <View style={{ gap: 8 }}>
      <Label>{t('PHASE')}</Label>
      <Chips>
        <Chip label="Normal" kind={!p.phase ? 'green' : 'line'} onPress={() => pick(null)} />
        {(Object.keys(PHASE) as Phase[]).map((ph) => <Chip key={ph} label={PHASE[ph].label} kind={p.phase === ph ? 'green' : 'line'} onPress={() => pick(ph)} />)}
      </Chips>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <T muted size={13}>{t('Until')}</T>
        <TextInput accessibilityLabel={t('Until')} value={until} onChangeText={setUntil} placeholder="2026-12-31" placeholderTextColor={colors.muted}
          style={{ flex: 1, fontFamily: fonts.sans, fontSize: 15, color: colors.ink, paddingHorizontal: 10, paddingVertical: 8, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card }} />
      </View>
      {msg ? <T size={12} color={colors.green} bold>{msg}</T> : <T muted size={12}>{t('Chefs see the phase on the player and on their day.')}</T>}
    </View>
  );
}

function ReportButtons({ playerId }: { playerId: string }) {
  const [busy, setBusy] = useState('');
  const t0 = today();
  const periods: { label: string; from: string; to: string }[] = [
    { label: 'Last 7 days', from: addDays(t0, -6), to: t0 },
    { label: 'Last 4 weeks', from: addDays(t0, -27), to: t0 },
    { label: 'This month', from: t0.slice(0, 8) + '01', to: t0 },
  ];
  async function open(x: typeof periods[number]) {
    setBusy(x.label);
    try { await openReport(playerId, x.from, x.to); } catch (e: any) { Alert.alert(t('Report'), t(e.message)); } finally { setBusy(''); }
  }
  return (
    <View style={{ gap: 8 }}>
      <Label>{t('REPORT (PDF)')}</Label>
      <Chips>{periods.map((x) => <Chip key={x.label} label={busy === x.label ? 'Opening…' : x.label} kind="line" onPress={() => open(x)} icon={<Icon name="receipt" size={14} />} />)}</Chips>
      <T muted size={12}>{t('Opens a page with the dishes, photos and comments. Tap “Save as PDF” to keep or share it.')}</T>
    </View>
  );
}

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
      {d.clientVerdict || d.clientComment ? <T size={13}><T bold size={13}>{t('Player')}</T> · {[d.clientVerdict && t(d.clientVerdict), d.clientComment && `“${d.clientComment}”`].filter(Boolean).join(' · ')}</T> : null}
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
      <PhasePicker playerId={p.id} />
      <ReportButtons playerId={p.id} />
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
      {n.reply ? <View style={{ backgroundColor: colors.greenSoft, borderRadius: radius.sm, padding: 10, marginTop: 4 }}><T size={13}><T bold size={13}>{t('Priche')}</T> · {n.reply}</T></View> : null}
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
