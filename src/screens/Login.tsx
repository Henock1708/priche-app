import React, { useState } from 'react';
import { t, getLang, setLang } from '../i18n';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { choosePassword, signIn } from '../api';
import { Button, Chip, Chips, Field, Label, Logo, T, Title } from '../components/ui';
import { Role } from '../data/types';

// Only the web preview shows the view switcher. Store builds leave EXPO_PUBLIC_PREVIEW unset.
const PREVIEW = process.env.EXPO_PUBLIC_PREVIEW === '1';
import { colors } from '../theme';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [role, setRole] = useState<Role | 'admin'>('chef');
  const [setupToken, setSetupToken] = useState('');
  const [newPass, setNewPass] = useState('');
  const [newPass2, setNewPass2] = useState('');

  async function submit() {
    setError('');
    if (!email.trim() || !password) { setError(t('Enter your email and password.')); return; }
    setBusy(true);
    try { const r = await signIn(email.trim(), password, role); if ('needsNewPassword' in r) { setSetupToken(r.setupToken); setPassword(''); } } catch (e: any) { setError(t(e.message)); } finally { setBusy(false); }
  }

  async function saveNew() {
    setError('');
    if (newPass.length < 8) { setError(t('Use at least 8 characters.')); return; }
    if (newPass !== newPass2) { setError(t('The two passwords are different.')); return; }
    setBusy(true);
    try { await choosePassword(setupToken, newPass); } catch (e: any) { setError(t(e.message)); setSetupToken(''); } finally { setBusy(false); }
  }

  if (setupToken) return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ flex: 1, padding: 24, justifyContent: 'center', gap: 22, maxWidth: 460, width: '100%', alignSelf: 'center' }}>
        <Logo height={40} />
        <Title text={t('Choose |your password.')} size={40} />
        <T muted>{t('Welcome to Priche. Pick a password only you know. You\'ll use it from now on.')}</T>
        <Field label={t('NEW PASSWORD')} value={newPass} onChangeText={setNewPass} placeholder={t('At least 8 characters')} secure />
        <Field label={t('SAME PASSWORD AGAIN')} value={newPass2} onChangeText={setNewPass2} placeholder={t('Type it again')} secure />
        {error ? <T color={colors.amber} size={13}>{error}</T> : null}
        <Button title={busy ? t('Saving…') : t('Save and continue')} onPress={saveNew} disabled={busy} />
      </View>
    </KeyboardAvoidingView>
  );

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ flex: 1, padding: 24, justifyContent: 'center', gap: 22, maxWidth: 460, width: '100%', alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Logo height={40} />
          <Chip label={getLang() === 'fr' ? 'English' : 'Français'} kind="line" onPress={() => setLang(getLang() === 'fr' ? 'en' : 'fr')} />
        </View>
        <Title text={t('A chef |of your own.')} size={40} />
        <T muted>{t('Sign in with the email Priche gave you.')}</T>
        <Field label={t('EMAIL')} value={email} onChangeText={setEmail} keyboardType="email-address" placeholder={t('name@priche.be')} />
        <View style={{ gap: 6 }}>
          <Field label={t('PASSWORD')} value={password} onChangeText={setPassword} placeholder={t('Your password')} secure />
        </View>
        {error ? <T color={colors.amber} size={13}>{error}</T> : null}
        <Button title={busy ? t('Signing in…') : t('Sign in')} onPress={submit} disabled={busy} />
        <T muted size={13} style={{ textAlign: 'center' }}>{t('Forgot your password? Ask the Priche team.')}</T>
        {PREVIEW ? <View style={{ gap: 8, borderTopWidth: 1, borderColor: colors.line, paddingTop: 16 }}>
          <Label>{t('PREVIEW · VIEW AS')}</Label>
          <Chips>
            {([['admin', 'Admin'], ['chef', 'Chef'], ['nutritionist', 'Nutritionist'], ['client', 'Client']] as [Role | 'admin', string][]).map(([r, l]) => (
              <Chip key={r} label={l} kind={role === r ? 'green' : 'line'} onPress={() => setRole(r)} />
            ))}
          </Chips>
          <T muted size={12}>{t('Any email and a 4+ character password work. In the real app, the account decides the view.')}</T>
        </View> : null}
      </View>
    </KeyboardAvoidingView>
  );
}
