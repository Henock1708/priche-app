// "Day before a match" / "Match day", from the club's match calendar.
import React from 'react';
import { View } from 'react-native';
import { MatchRef } from '../data/types';
import { t } from '../i18n';
import { colors, radius } from '../theme';
import { Icon, T } from './ui';

export function MatchBadge({ dayBefore, matchDay, dark }: { dayBefore?: MatchRef; matchDay?: MatchRef; dark?: boolean }) {
  const m = matchDay || dayBefore;
  if (!m) return null;
  const label = matchDay ? t('Match day') : t('Day before a match');
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: dark ? '#3A322B' : colors.greenSoft, borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 7 }}>
      <Icon name="ball" size={16} color={dark ? colors.onDark : colors.green} />
      <T size={13} color={dark ? colors.onDark : colors.green} style={{ flex: 1 }}><T bold size={13} color={dark ? colors.onDark : colors.green}>{label}</T> · {m.title}{m.time ? ` · ${m.time}` : ''}</T>
    </View>
  );
}
