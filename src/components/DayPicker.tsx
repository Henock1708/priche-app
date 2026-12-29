// A small month-style grid of days. Tap to pick one or several days.
import React from 'react';
import { Pressable, View } from 'react-native';
import { locale, t } from '../i18n';
import { colors } from '../theme';
import { T } from './ui';

const fmt = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(iso + 'T12:00:00').toLocaleDateString(locale(), o);
const addDays = (iso: string, n: number) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

export function DayPicker({ start, days = 42, selected, onToggle, marked }: { start: string; days?: number; selected: string[]; onToggle: (d: string) => void; marked?: (d: string) => boolean }) {
  const list = Array.from({ length: days }, (_, i) => addDays(start, i));
  const pad = (new Date(list[0] + 'T12:00:00').getDay() + 6) % 7;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
      {Array.from({ length: 7 }, (_, i) => <View key={i} style={{ width: '14.28%', alignItems: 'center' }}><T muted size={11}>{fmt(`2026-12-${String(7 + i).padStart(2, '0')}`, { weekday: 'narrow' })}</T></View>)}
      {Array.from({ length: pad }, (_, i) => <View key={'p' + i} style={{ width: '14.28%' }} />)}
      {list.map((d) => {
        const on = selected.includes(d);
        const mark = marked?.(d);
        return (
          <Pressable key={d} onPress={() => onToggle(d)} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={fmt(d, { weekday: 'long', day: 'numeric', month: 'long' }) + (mark ? `, ${t('chef off')}` : '')} style={{ width: '14.28%', paddingVertical: 3 }}>
            <View style={{ alignItems: 'center', paddingVertical: 7, marginHorizontal: 2, borderRadius: 10, backgroundColor: on ? colors.green : 'transparent', borderWidth: mark && !on ? 1 : 0, borderColor: colors.amber }}>
              <T bold={on || d.endsWith('-01')} size={14} color={on ? colors.onDark : mark ? colors.amber : colors.ink}>{d.endsWith('-01') ? fmt(d, { day: 'numeric', month: 'short' }) : fmt(d, { day: 'numeric' })}</T>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
