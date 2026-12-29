import React, { useEffect, useState } from 'react';
import { t, getLang, setLang, onLang } from './src/i18n';
import { ActivityIndicator, AppState, Pressable, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { InstrumentSerif_400Regular } from '@expo-google-fonts/instrument-serif/400Regular';
import { InstrumentSerif_400Regular_Italic } from '@expo-google-fonts/instrument-serif/400Regular_Italic';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { currentUser, isLoading, ready, refresh, restoreSession, signOut, subscribe } from './src/api';
import { Icon, Logo, T } from './src/components/ui';
import { NavProvider, Route, useNav } from './src/nav';
import { onNotificationTap } from './src/notifications';
import { colors } from './src/theme';
import Login from './src/screens/Login';
import Today from './src/screens/chef/Today';
import Visit from './src/screens/chef/Visit';
import Player, { PlayersList } from './src/screens/chef/Player';
import AddDish from './src/screens/chef/AddDish';
import Recipes, { RecipeDetail } from './src/screens/chef/Recipes';
import Month from './src/screens/chef/Month';
import { AdminOverview, AdminPlanning, AdminRequests, AdminVisit } from './src/screens/admin/Admin';
import { AdminBilling, AdminChefs, AdminMission, AdminMore } from './src/screens/admin/Admin2';
import { AdminAccounts, AdminMessages, AdminNewVisit, AdminPlanNew, AdminPlans, AdminTimeOff } from './src/screens/admin/Admin3';
import Guide from './src/screens/chef/Guide';
import { NutriNotes, NutriPlayer, NutriPlayers, NutriReview, NutriTeam } from './src/screens/nutri/Nutri';
import { ClientAway, ClientInvite, ClientHome, ClientMeals, ClientPayments, ClientPrefs, ClientProfile, ClientRequest, Pay } from './src/screens/client/Client';
import { Role, User } from './src/data/types';

function useStore() {
  const [, set] = useState(0);
  useEffect(() => subscribe(() => set((n) => n + 1)), []);
  useEffect(() => onLang(() => set((n) => n + 1)), []);
}

type Tab = { route: Route; label: string; icon: string };
const TABS: Record<Role | 'admin', Tab[]> = {
  admin: [
    { route: { name: 'AdminPlanning' }, label: 'Planning', icon: 'calendar' },
    { route: { name: 'AdminRequests' }, label: 'Requests', icon: 'bell' },
    { route: { name: 'AdminOverview' }, label: 'Overview', icon: 'chart' },
    { route: { name: 'AdminBilling' }, label: 'Invoices', icon: 'receipt' },
    { route: { name: 'AdminMore' }, label: 'More', icon: 'plus' },
  ],
  chef: [
    { route: { name: 'Today' }, label: 'Today', icon: 'home' },
    { route: { name: 'Players' }, label: 'Players', icon: 'users' },
    { route: { name: 'Recipes' }, label: 'Recipes', icon: 'book' },
    { route: { name: 'ChefMonth' }, label: 'My month', icon: 'calendar' },
    { route: { name: 'ChefGuide' }, label: 'Guide', icon: 'leaf' },
  ],
  nutritionist: [
    { route: { name: 'NutriTeam' }, label: 'Team', icon: 'users' },
    { route: { name: 'NutriReview' }, label: 'Dishes', icon: 'book' },
    { route: { name: 'NutriNotes' }, label: 'Notes', icon: 'leaf' },
  ],
  client: [
    { route: { name: 'ClientHome' }, label: 'My week', icon: 'home' },
    { route: { name: 'ClientMeals' }, label: 'Meals', icon: 'book' },
    { route: { name: 'ClientPayments' }, label: 'Payments', icon: 'receipt' },
    { route: { name: 'ClientProfile' }, label: 'Profile', icon: 'leaf' },
  ],
};
const ROLE_LABEL: Record<Role | 'admin', string> = { admin: 'Admin', chef: 'Chef', nutritionist: 'Nutritionist', client: '' };
const kindOf = (u: User): Role | 'admin' => (u.admin ? 'admin' : u.role);

function Screen({ r }: { r: Route }) {
  switch (r.name) {
    case 'Today': return <Today />;
    case 'Players': return <PlayersList />;
    case 'Recipes': return <Recipes />;
    case 'ChefMonth': return <Month />;
    case 'AdminPlanning': return <AdminPlanning />;
    case 'AdminRequests': return <AdminRequests />;
    case 'AdminOverview': return <AdminOverview />;
    case 'AdminVisit': return <AdminVisit id={r.id} />;
    case 'ClientPrefs': return <ClientPrefs />;
    case 'ClientAway': return <ClientAway />;
    case 'ClientInvite': return <ClientInvite />;
    case 'AdminBilling': return <AdminBilling />;
    case 'AdminChefs': return <AdminChefs />;
    case 'AdminMission': return <AdminMission />;
    case 'AdminMore': return <AdminMore />;
    case 'AdminNewVisit': return <AdminNewVisit />;
    case 'AdminPlans': return <AdminPlans />;
    case 'AdminPlanNew': return <AdminPlanNew />;
    case 'AdminAccounts': return <AdminAccounts />;
    case 'AdminMessages': return <AdminMessages />;
    case 'AdminTimeOff': return <AdminTimeOff />;
    case 'ChefGuide': return <Guide />;
    case 'NutriTeam': return <NutriTeam />;
    case 'Visit': return <Visit id={r.id} />;
    case 'Player': return <Player id={r.id} />;
    case 'AddDish': return <AddDish visitId={r.visitId} recipeId={r.recipeId} />;
    case 'Recipe': return <RecipeDetail id={r.id} />;
    case 'NutriPlayers': return <NutriPlayers />;
    case 'NutriReview': return <NutriReview />;
    case 'NutriPlayer': return <NutriPlayer id={r.id} />;
    case 'NutriNotes': return <NutriNotes />;
    case 'ClientHome': return <ClientHome />;
    case 'ClientMeals': return <ClientMeals />;
    case 'ClientPayments': return <ClientPayments />;
    case 'ClientProfile': return <ClientProfile />;
    case 'Request': return <ClientRequest />;
    case 'Pay': return <Pay id={r.id} />;
  }
}

function Shell() {
  const nav = useNav();
  const user = currentUser()!;
  const tabs = TABS[kindOf(user)];
  const rootTab = tabs.find((x) => x.route.name === nav.route.name);
  // Coming back to the app (e.g. from the Stripe payment page): fresh data.
  useEffect(() => { const sub = AppState.addEventListener('change', (st) => { if (st === 'active') refresh().catch(() => {}); }); return () => sub.remove(); }, []);
  // Tapping a notification opens the matching screen with fresh data.
  useEffect(() => onNotificationTap(async (data) => {
    await refresh().catch(() => {});
    if (data?.screen === 'Visit' && data.id) nav.push({ name: 'Visit', id: data.id });
    else if (data?.screen === 'Player' && data.id) nav.push({ name: 'Player', id: data.id });
    else if (data?.screen === 'Today' && user.admin) nav.tab({ name: 'AdminOverview' });
    else if (data?.screen === 'ClientPayments' || data?.screen === 'ClientHome' || data?.screen === 'Today') nav.tab({ name: data.screen } as Route);
  }), []);
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ height: 52, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        {nav.canGoBack ? (
          <Pressable accessibilityRole="button" accessibilityLabel={t('Back')} onPress={nav.back} hitSlop={10} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
            <Icon name="back" /><T bold>{t('Back')}</T>
          </Pressable>
        ) : <Logo height={22} />}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('Change language')} onPress={() => setLang(getLang() === 'fr' ? 'en' : 'fr')} hitSlop={8}
          style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, borderWidth: 1, borderColor: colors.line }}>
          <T bold size={11}>{getLang() === 'fr' ? 'EN' : 'FR'}</T>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={t('Sign out')} onPress={signOut} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {isLoading() ? <ActivityIndicator size="small" color={colors.green} /> : null}
          <T muted size={13}>{ROLE_LABEL[kindOf(user)] ? t(ROLE_LABEL[kindOf(user)]) + ' ' : ''}{user.name}</T><Icon name="out" size={18} color={colors.muted} />
        </Pressable>
        </View>
      </View>
      <View style={{ flex: 1, width: '100%', maxWidth: 560, alignSelf: 'center' }}>
        {ready() ? <Screen key={JSON.stringify(nav.route)} r={nav.route} /> : <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={colors.green} /></View>}
      </View>
      <SafeAreaView edges={['bottom']} style={{ backgroundColor: colors.card, borderTopWidth: 1, borderColor: colors.line }}>
        <View style={{ flexDirection: 'row', height: 60 }}>
          {tabs.map((tab) => {
            const on = rootTab ? rootTab.route.name === tab.route.name : false;
            return (
              <Pressable key={tab.label} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => { nav.tab(tab.route); refresh().catch(() => {}); }}
                style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 }}>
                <Icon name={tab.icon} color={on ? colors.green : colors.muted} width={on ? 2 : 1.6} />
                <T size={11} bold={on} color={on ? colors.green : colors.muted}>{t(tab.label)}</T>
              </Pressable>
            );
          })}
        </View>
      </SafeAreaView>
    </SafeAreaView>
  );
}

export default function App() {
  useStore();
  const [restored, setRestored] = useState(false);
  useEffect(() => { restoreSession().finally(() => setRestored(true)); }, []);
  const [loaded] = useFonts({ InstrumentSerif_400Regular, InstrumentSerif_400Regular_Italic, Inter_400Regular, Inter_500Medium, Inter_600SemiBold });
  if (!loaded || !restored) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}><ActivityIndicator color={colors.green} /></View>;
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {currentUser() ? <NavProvider key={kindOf(currentUser()!)} start={TABS[kindOf(currentUser()!)][0].route}><Shell /></NavProvider> : <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}><Login /></SafeAreaView>}
    </SafeAreaProvider>
  );
}
