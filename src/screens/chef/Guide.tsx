// Welcome guide for chefs: the Priche rules, the contract to accept, the checklist of a visit.
import React, { useEffect, useState } from 'react';
import { t, locale } from '../../i18n';
import { ActivityIndicator, Alert, Pressable, ScrollView, View } from 'react-native';
import { acceptContract, chefGuide, currentUser, openUrl } from '../../api';
import { ChefGuide } from '../../data/types';
import { Button, Card, Icon, Label, T, Title } from '../../components/ui';
import { WhatsAppButton } from '../../components/WhatsApp';
import { colors, radius } from '../../theme';

const RULES = [
  'Be on time. Late or unable to come? Tell Priche on WhatsApp as soon as you know.',
  "Before cooking, read the player's allergies and what is never on the plate. An allergy is never negotiable.",
  "Follow the nutritionist's guidelines and Priche's instructions for the day.",
  'Fresh food only, never frozen.',
  'Groceries: pay with the Priche Revolut card, about 30 € per day at most. Receipts stay in Revolut Business.',
  'After each visit, add every dish in the app with a photo, then mark the visit as done.',
  'Leave the kitchen clean. Label meal preps in the fridge with the day to eat them.',
  'Always work through Priche: no private arrangement with a client.',
  'Be discreet: no photos or information about players on social media without Priche’s approval.',
];
const CHECKLIST: { title: string; items: string[] }[] = [
  { title: 'BEFORE', items: ['Check your visits of the day and the time', "Read allergies, guidelines and Priche's instructions", 'Shop with the Priche card'] },
  { title: 'AT THE PLAYER’S', items: ['Cook the meal of the day', 'Pack and label the meal preps for the fridge', 'Clean the kitchen'] },
  { title: 'AFTER', items: ['Add each dish in the app with a photo', 'Note what the player liked', 'Mark the visit as done'] },
];

export default function Guide() {
  const [g, setG] = useState<ChefGuide | null>(null);
  const [busy, setBusy] = useState(false);
  const [ticks, setTicks] = useState<Record<string, boolean>>({});
  useEffect(() => { chefGuide().then(setG).catch(() => setG({})); }, []);
  const me = currentUser();
  const accepted = g?.acceptedOn ? new Date(g.acceptedOn).toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' }) : '';

  async function accept() {
    setBusy(true);
    try { const when = await acceptContract(); setG((x) => ({ ...x, acceptedOn: when })); }
    catch (e: any) { Alert.alert(t('Contract'), t(e.message)); } finally { setBusy(false); }
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 40 }}>
      <Title text={t('Welcome to |Priche')} size={34} />
      <T muted>{t('Everything you need to cook for our players. Read it once, come back when you need it.')}</T>

      <Label>{t('YOUR CONTRACT')}</Label>
      {!g ? <ActivityIndicator color={colors.green} /> : g.contract ? (
        <Card>
          <Pressable accessibilityRole="link" onPress={() => openUrl(g.contract!.url)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Icon name="receipt" color={colors.green} />
            <View style={{ flex: 1 }}><T bold>{g.contract.name}</T><T muted size={12}>{t('Tap to read it')}</T></View>
            <Icon name="chev" size={18} color={colors.muted} />
          </Pressable>
          {accepted ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.greenSoft, borderRadius: radius.sm, padding: 10 }}>
              <Icon name="check" size={18} color={colors.green} width={2.2} /><T size={13} color={colors.green} bold>{t('Accepted on {day}', { day: accepted })}</T>
            </View>
          ) : me?.admin ? <T muted size={12}>{t('Chefs accept it here. You see it as an admin.')}</T> : (
            <Button title={busy ? 'Saving…' : 'I have read it and I accept'} variant="green" disabled={busy} onPress={accept} />
          )}
        </Card>
      ) : <Card><T muted>{t('Priche will add your contract here soon.')}</T></Card>}

      <Label>{t('THE PRICHE RULES')}</Label>
      <View style={{ gap: 10 }}>
        {RULES.map((r, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}><T bold size={12} color={colors.onDark}>{i + 1}</T></View>
            <T style={{ flex: 1 }}>{t(r)}</T>
          </View>
        ))}
      </View>

      <Label>{t('CHECKLIST OF A VISIT')}</Label>
      {CHECKLIST.map((c) => (
        <Card key={c.title} style={{ gap: 4 }}>
          <T bold size={12} color={colors.muted}>{t(c.title)}</T>
          {c.items.map((it) => {
            const on = !!ticks[it];
            return (
              <Pressable key={it} accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={() => setTicks((x) => ({ ...x, [it]: !on }))} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }}>
                <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: on ? colors.green : colors.line, backgroundColor: on ? colors.green : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                  {on ? <Icon name="check" size={14} color={colors.onDark} width={2.6} /> : null}
                </View>
                <T style={{ flex: 1, textDecorationLine: on ? 'line-through' : 'none' }} color={on ? colors.muted : colors.ink}>{t(it)}</T>
              </Pressable>
            );
          })}
        </Card>
      ))}
      <WhatsAppButton label="A question? WhatsApp Priche" />
    </ScrollView>
  );
}
