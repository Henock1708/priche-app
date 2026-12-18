// Talking to Priche happens in WhatsApp: this button opens it with Priche's number.
import React from 'react';
import { Alert, Pressable, View } from 'react-native';
import { hasWhatsApp, openWhatsApp } from '../api';
import { t } from '../i18n';
import { colors, radius } from '../theme';
import { Icon, T } from './ui';

export function WhatsAppButton({ text = '', label = 'Message Priche on WhatsApp' }: { text?: string; label?: string }) {
  if (!hasWhatsApp()) return null;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={t(label)} onPress={() => openWhatsApp(text).catch((e) => Alert.alert('WhatsApp', t(e.message)))}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, padding: 12, backgroundColor: colors.card, opacity: pressed ? 0.7 : 1 })}>
      <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: colors.greenSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="chat" size={18} color={colors.green} /></View>
      <View style={{ flex: 1 }}><T bold size={14}>{t(label)}</T><T muted size={12}>{t('Opens WhatsApp')}</T></View>
      <Icon name="chev" size={18} color={colors.muted} />
    </Pressable>
  );
}
