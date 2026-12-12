import React, { useState } from 'react';
import { t, locale } from '../../i18n';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { addDish, getRecipe, getVisit } from '../../api';
import { pickPhoto, Photo } from '../../photo';
import { Meal, Service } from '../../data/types';
import { Button, Chip, Chips, Field, Icon, Label, T, Title, pic } from '../../components/ui';
import { useNav } from '../../nav';
import { colors } from '../../theme';

const MEALS: Meal[] = ['Lunch', 'Dinner', 'Snack'];
const SERVICES: Service[] = ['Served fresh', 'Meal prep'];
const num = (s: string) => (s.trim() ? Number(s.replace(/[^0-9.]/g, '')) : undefined);

export default function AddDish({ visitId, recipeId }: { visitId: string; recipeId?: string }) {
  const nav = useNav();
  const v = getVisit(visitId);
  const r = recipeId ? getRecipe(recipeId) : undefined;
  const [name, setName] = useState(r?.name || '');
  const [meal, setMeal] = useState<Meal>(v?.meal || 'Dinner');
  const [service, setService] = useState<Service>('Served fresh');
  const [toEatOn, setToEatOn] = useState('');
  const [portions, setPortions] = useState(String(v?.people || 1));
  const [kcal, setKcal] = useState(r?.kcal ? String(r.kcal) : '');
  const [prot, setProt] = useState(r?.protein ? String(r.protein) : '');
  const [carbs, setCarbs] = useState(r?.carbs ? String(r.carbs) : '');
  const [fat, setFat] = useState(r?.fat ? String(r.fat) : '');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [busy, setBusy] = useState(false);
  if (!v) return <T>{t('Visit not found.')}</T>;

  async function save() {
    if (!name.trim()) { setError(t('Give the dish a name.')); return; }
    if (service === 'Meal prep' && !toEatOn) { setError(t('Pick the day the meal prep is eaten.')); return; }
    setBusy(true);
    try { await addDish({
      name: name.trim(), date: v!.date, playerIds: v!.playerIds, visitId: v!.id, meal, service,
      toEatOn: service === 'Meal prep' ? toEatOn : undefined, portions: num(portions),
      kcal: num(kcal), protein: num(prot), carbs: num(carbs), fat: num(fat), photo: r?.photo, recipeId: r?.id, chefNotes: notes || undefined,
    }, photo); nav.back(); } catch (e: any) { setError(t(e.message)); } finally { setBusy(false); }
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Title text={t('Add |a dish')} size={30} />
      <Field label={t('DISH')} value={name} onChangeText={(t) => { setName(t); setError(''); }} placeholder={t('Grilled salmon, sweet potato and broccoli')} />
      <Pressable accessibilityRole="button" onPress={() => nav.push({ name: 'Recipes' })}><T bold size={13} style={{ textDecorationLine: 'underline' }}>{t('Pick from the recipe library')}</T></Pressable>
      <View style={{ gap: 6 }}><Label>{t('MEAL')}</Label><Chips>{MEALS.map((m) => <Chip key={m} label={m} kind={m === meal ? 'green' : 'line'} onPress={() => setMeal(m)} />)}</Chips></View>
      <View style={{ gap: 6 }}><Label>{t('SERVICE')}</Label><Chips>{SERVICES.map((s) => <Chip key={s} label={s} kind={s === service ? 'green' : 'line'} onPress={() => { setService(s); setError(''); }}
        icon={s === 'Meal prep' ? <Icon name="fridge" size={14} color={s === service ? colors.onDark : colors.ink} /> : undefined} />)}</Chips></View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Field grow label={t('PORTIONS')} value={portions} onChangeText={setPortions} keyboardType="numeric" />
      </View>
      {service === 'Meal prep' ? (
        <View style={{ gap: 6 }}><Label>{t('TO EAT ON')}</Label><Chips>
          {Array.from({ length: 6 }, (_, i) => { const x = new Date(v.date + 'T12:00:00'); x.setDate(x.getDate() + 1 + i); const iso = x.toISOString().slice(0, 10);
            return <Chip key={iso} label={x.toLocaleDateString(locale(), { weekday: 'short', day: 'numeric' })} kind={toEatOn === iso ? 'green' : 'line'} onPress={() => { setToEatOn(iso); setError(''); }} />; })}
        </Chips></View>
      ) : null}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Field grow label={t('KCAL')} value={kcal} onChangeText={setKcal} keyboardType="numeric" />
        <Field grow label={t('PROT g')} value={prot} onChangeText={setProt} keyboardType="numeric" />
        <Field grow label={t('CARBS g')} value={carbs} onChangeText={setCarbs} keyboardType="numeric" />
        <Field grow label={t('FAT g')} value={fat} onChangeText={setFat} keyboardType="numeric" />
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {photo ? <Image source={{ uri: photo.uri }} style={{ width: 84, height: 84, borderRadius: 12 }} /> : r?.photo ? <Image source={pic(r.photo)} style={{ width: 84, height: 84, borderRadius: 12 }} /> : null}
        <Pressable accessibilityRole="button" accessibilityLabel={t('Add a photo')} onPress={async () => { try { const p = await pickPhoto('camera'); if (p) setPhoto(p); } catch (e: any) { setError(t(e.message)); } }} style={{ width: 84, height: 84, borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.line, alignItems: 'center', justifyContent: 'center', gap: 4 }}>
          <Icon name="cam" /><T size={12}>{t('Photo')}</T>
        </Pressable>
      </View>
      <Field label={t('CHEF NOTES')} value={notes} onChangeText={setNotes} multiline placeholder={t('Adaptations, what was left, ideas for next time')} />
      {error ? <T color={colors.amber} size={13}>{error}</T> : null}
      <Button title={busy ? t('Saving…') : t('Save dish')} onPress={save} disabled={busy} />
    </ScrollView>
  );
}
