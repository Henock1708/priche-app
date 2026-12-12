import React, { useState } from 'react';
import { t, locale } from '../../i18n';
import { Image, Pressable, ScrollView, TextInput, View } from 'react-native';
import { getRecipe, listRecipes } from '../../api';
import { Chip, Chips, Icon, Label, T, Title, pic } from '../../components/ui';
import { useNav } from '../../nav';
import { colors, fonts, radius } from '../../theme';

const TAGS = ['Match eve', 'Gluten-free', 'Lactose-free', 'Vegetarian', 'Fish', 'Chicken'];
const macros = (r: { kcal?: number; protein?: number; carbs?: number; fat?: number }) =>
  [r.kcal && `${r.kcal} kcal`, r.protein && `${t('P')} ${r.protein}`, r.carbs && `${t('C')} ${r.carbs}`, r.fat && `${t('F')} ${r.fat}`].filter(Boolean).join(' · ');

export default function Recipes() {
  const nav = useNav();
  const [q, setQ] = useState('');
  const [tag, setTag] = useState<string | undefined>();
  const list = listRecipes(q, tag);
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Title text={t('Recipe |library')} size={32} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: colors.line, borderRadius: 12, paddingHorizontal: 12, backgroundColor: colors.card }}>
        <Icon name="search" size={18} color={colors.muted} />
        <TextInput accessibilityLabel={t('Search recipes')} placeholder={t('Search recipes')} placeholderTextColor={colors.muted} value={q} onChangeText={setQ}
          style={{ flex: 1, fontFamily: fonts.sans, fontSize: 16, paddingVertical: 11, color: colors.ink }} />
      </View>
      <Chips>
        <Chip label={t('All')} kind={!tag ? 'green' : 'line'} onPress={() => setTag(undefined)} />
        {TAGS.map((t) => <Chip key={t} label={t} kind={tag === t ? 'green' : 'line'} onPress={() => setTag(tag === t ? undefined : t)} />)}
      </Chips>
      {list.length === 0 ? <T muted>{t('No recipe matches.')}</T> : null}
      {list.map((r) => (
        <Pressable key={r.id} accessibilityRole="button" onPress={() => nav.push({ name: 'Recipe', id: r.id })}
          style={{ flexDirection: 'row', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderColor: colors.line }}>
          {r.photo ? <Image source={pic(r.photo)} style={{ width: 76, height: 76, borderRadius: 12 }} /> : null}
          <View style={{ flex: 1, gap: 4 }}>
            <T style={{ fontWeight: '500' }} size={15}>{r.name}</T>
            <T muted size={12}>{macros(r)}</T>
            <Chips>{[r.mainProtein, ...r.diets].filter((x) => x && x !== 'None').map((t) => <Chip key={t!} label={t!} kind="line" />)}</Chips>
          </View>
        </Pressable>
      ))}
    </ScrollView>
  );
}

export function RecipeDetail({ id }: { id: string }) {
  const r = getRecipe(id);
  const nav = useNav();
  if (!r) return <T>{t('Recipe not found.')}</T>;
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 40 }}>
      {r.photo ? <Image source={pic(r.photo)} style={{ width: '100%', height: 220, borderRadius: radius.lg }} /> : null}
      <Title text={r.name} size={30} />
      <T muted>{macros(r)}</T>
      <View style={{ gap: 6 }}><Label>{t('INGREDIENTS (1 PERSON)')}</Label><T>{r.ingredients || t('Not filled in yet.')}</T></View>
      <View style={{ gap: 6 }}><Label>{t('METHOD')}</Label><T>{r.method || t('Not filled in yet.')}</T></View>
      <Pressable accessibilityRole="button" onPress={() => nav.back()}><T bold style={{ textDecorationLine: 'underline' }}>{t('Back')}</T></Pressable>
    </ScrollView>
  );
}
