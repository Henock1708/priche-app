import React from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, TextProps, View, ViewStyle } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors, fonts, radius } from '../theme';
import { t, locale } from '../i18n';

// Photos are local files in the preview and web addresses from Airtable in the real app.
export const pic = (p: any) => (typeof p === 'string' ? { uri: p } : p);

export const dayLabel = (s?: string) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(s + 'T12:00:00').toLocaleDateString(locale(), { weekday: 'short', day: 'numeric', month: 'short' }) : s || '');

export const logoGreen = require('../../assets/img/logo-green.png');

export function Logo({ height = 24 }: { height?: number }) {
  return <Image source={logoGreen} accessibilityLabel="Priche" style={{ height, width: height * (494 / 191) }} resizeMode="contain" />;
}

// Serif title where the part after "|" is italic: <Title text="Today, |Thu 17 Dec" />
export function Title({ text, size = 32, color = colors.ink }: { text: string; size?: number; color?: string }) {
  const [a, b] = t(text).split('|');
  return (
    <Text accessibilityRole="header" style={{ fontFamily: fonts.serif, fontSize: size, lineHeight: size * 1.08, color }}>
      {a}
      {b ? <Text style={{ fontFamily: fonts.serifItalic }}>{b}</Text> : null}
    </Text>
  );
}

export function T({ style, muted, bold, size = 14, color, ...p }: TextProps & { muted?: boolean; bold?: boolean; size?: number; color?: string }) {
  return <Text {...p} style={[{ fontFamily: bold ? fonts.sansBold : fonts.sans, fontSize: size, lineHeight: size * 1.45, color: color || (muted ? colors.muted : colors.ink) }, style]} />;
}

export function Label({ children }: { children: React.ReactNode }) {
  return <Text style={{ fontFamily: fonts.sansBold, fontSize: 12, letterSpacing: 0.3, color: colors.muted }}>{typeof children === 'string' ? t(children) : children}</Text>;
}

type ChipKind = 'plain' | 'line' | 'green' | 'amber' | 'ok';
export function Chip({ label, kind = 'plain', onPress, icon }: { label: string; kind?: ChipKind; onPress?: () => void; icon?: React.ReactNode }) {
  const st: Record<ChipKind, { bg: string; fg: string; border?: string }> = {
    plain: { bg: colors.sand, fg: colors.ink },
    line: { bg: 'transparent', fg: colors.ink, border: colors.line },
    green: { bg: colors.green, fg: colors.onDark },
    amber: { bg: colors.amberSoft, fg: colors.amber },
    ok: { bg: colors.greenSoft, fg: colors.green },
  };
  const s = st[kind];
  const body = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: s.bg, borderWidth: s.border ? 1 : 0, borderColor: s.border }}>
      {icon}
      <Text style={{ fontFamily: fonts.sansMedium, fontSize: 13, color: s.fg }}>{t(label)}</Text>
    </View>
  );
  return onPress ? <Pressable accessibilityRole="button" onPress={onPress} hitSlop={8}>{body}</Pressable> : body;
}

export function Chips({ children }: { children: React.ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{children}</View>;
}

export function Button({ title, onPress, variant = 'dark', icon, disabled }: { title: string; onPress?: () => void; variant?: 'dark' | 'outline' | 'green'; icon?: React.ReactNode; disabled?: boolean }) {
  const bg = variant === 'dark' ? colors.ink : variant === 'green' ? colors.green : 'transparent';
  const fg = variant === 'outline' ? colors.ink : colors.onDark;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled}
      style={({ pressed }) => [{ height: 50, borderRadius: 25, backgroundColor: bg, borderWidth: variant === 'outline' ? 1 : 0, borderColor: colors.ink, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, opacity: pressed || disabled ? 0.6 : 1 }]}>
      {icon}
      <Text style={{ fontFamily: fonts.sansBold, fontSize: 15, color: fg }}>{t(title)}</Text>
    </Pressable>
  );
}

export function Card({ children, style, dark, onPress }: { children: React.ReactNode; style?: ViewStyle; dark?: boolean; onPress?: () => void }) {
  const base: ViewStyle = { borderRadius: radius.lg, padding: 16, gap: 9, backgroundColor: dark ? colors.ink : colors.card, borderWidth: dark ? 0 : 1, borderColor: colors.line };
  return onPress ? <Pressable accessibilityRole="button" onPress={onPress} style={[base, style]}>{children}</Pressable> : <View style={[base, style]}>{children}</View>;
}

export function Field({ label, value, onChangeText, multiline, placeholder, keyboardType, secure, grow, autoCapitalize }: { grow?: boolean; label: string; value: string; onChangeText: (t: string) => void; multiline?: boolean; placeholder?: string; keyboardType?: 'default' | 'numeric' | 'email-address'; secure?: boolean; autoCapitalize?: 'none' | 'sentences' }) {
  return (
    <View style={{ gap: 6, flex: grow ? 1 : undefined, minWidth: 0 }}>
      <Label>{label}</Label>
      <TextInput accessibilityLabel={t(label)} value={value} onChangeText={onChangeText} multiline={multiline} placeholder={placeholder} placeholderTextColor={colors.muted}
        keyboardType={keyboardType} autoCapitalize={autoCapitalize ?? 'none'} secureTextEntry={secure}
        style={[styles.input, multiline && { height: 72, textAlignVertical: 'top', paddingTop: 10 }]} />
    </View>
  );
}

// Long texts (nutritionist guidelines, notes) show a short preview; tap to read everything.
const PREVIEW_LINES = 3;
const isLong = (text: string) => text.length > 160 || text.split('\n').length > PREVIEW_LINES;

export function Note({ title, text, icon, full }: { title: string; text: string; icon?: React.ReactNode; full?: boolean }) {
  const long = !full && isLong(text);
  const [open, setOpen] = React.useState(false);
  const body = (
    <View style={{ flexDirection: 'row', gap: 10, backgroundColor: colors.sand, borderRadius: radius.md, padding: 12 }}>
      {icon || <Icon name="leaf" color={colors.green} />}
      <View style={{ flex: 1, gap: 6 }}>
        <Text numberOfLines={long && !open ? PREVIEW_LINES : undefined} style={{ fontFamily: fonts.sans, fontSize: 13, lineHeight: 19, color: colors.ink }}>
          <Text style={{ fontFamily: fonts.sansBold }}>{t(title)}</Text> · {long && !open ? text.replace(/\s*\n+\s*/g, ' ') : text}
        </Text>
        {long ? <Text style={{ fontFamily: fonts.sansBold, fontSize: 13, color: colors.green }}>{open ? t('See less') : t('See more')}</Text> : null}
      </View>
    </View>
  );
  if (!long) return body;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${t(title)}, ${open ? t('See less') : t('See more')}`} accessibilityState={{ expanded: open }} onPress={() => setOpen((o) => !o)}>
      {body}
    </Pressable>
  );
}

export function Section({ title, children, right }: { title: string; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <View style={{ gap: 8, paddingVertical: 12, borderBottomWidth: 1, borderColor: colors.line }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Label>{title}</Label>{right}</View>
      {children}
    </View>
  );
}

const paths: Record<string, React.ReactNode> = {
  home: <><Path d="M3 11l9-7 9 7" /><Path d="M5 10v10h14V10" /></>,
  users: <><Circle cx={9} cy={8} r={3.5} /><Path d="M2.5 20c1-3.5 3.5-5 6.5-5s5.5 1.5 6.5 5" /><Circle cx={17} cy={9} r={2.5} /><Path d="M17 14c2.3 0 4 1.2 4.5 4" /></>,
  book: <><Path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z" /><Path d="M4 19V5" /></>,
  receipt: <><Path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" /><Path d="M9 8h6M9 12h6" /></>,
  leaf: <><Path d="M5 19c0-9 6-14 15-14 0 9-5 15-14 15" /><Path d="M5 19l8-8" /></>,
  clock: <><Circle cx={12} cy={12} r={9} /><Path d="M12 7v5l3 2" /></>,
  pin: <><Path d="M12 21s-6-6-6-11a6 6 0 0112 0c0 5-6 11-6 11z" /><Circle cx={12} cy={10} r={2} /></>,
  plus: <Path d="M12 5v14M5 12h14" />,
  check: <Path d="M5 12l5 5 9-10" />,
  chev: <Path d="M9 6l6 6-6 6" />,
  back: <Path d="M15 6l-6 6 6 6" />,
  cam: <><Path d="M4 8h3l2-3h6l2 3h3v11H4z" /><Circle cx={12} cy={13} r={3.5} /></>,
  search: <><Circle cx={11} cy={11} r={7} /><Path d="M20 20l-4-4" /></>,
  swap: <><Path d="M7 4l-3 3 3 3" /><Path d="M4 7h13" /><Path d="M17 20l3-3-3-3" /><Path d="M20 17H7" /></>,
  fridge: <><Rect x={6} y={3} width={12} height={18} rx={2} /><Path d="M6 10h12M9 6v2M9 13v3" /></>,
  chef: <><Path d="M7 14a4 4 0 01-.5-7.9A5 5 0 0112 3a5 5 0 015.5 3.1A4 4 0 0117 14" /><Path d="M7 14v6h10v-6" /><Path d="M7 17h10" /></>,
  bell: <><Path d="M6 16V11a6 6 0 0112 0v5l2 2H4z" /><Path d="M10 20a2 2 0 004 0" /></>,
  chat: <><Path d="M4 5h16v11H9l-5 4z" /></>,
  down: <Path d="M6 9l6 6 6-6" />,
  calendar: <><Rect x={4} y={5} width={16} height={15} rx={2} /><Path d="M4 10h16M9 3v4M15 3v4" /></>,
  chart: <><Path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></>,
  ball: <><Circle cx={12} cy={12} r={9} /><Path d="M12 7l4 3-1.5 4.5h-5L8 10z" /><Path d="M12 3v4M16 10l4.5-1.5M14.5 14.5l3 4M9.5 14.5l-3 4M8 10L3.5 8.5" /></>,
  heart: <Path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z" />,
  out: <><Path d="M15 4h4v16h-4" /><Path d="M10 8l-4 4 4 4M6 12h10" /></>,
};
export function Icon({ name, size = 22, color = colors.ink, width = 1.6 }: { name: keyof typeof paths | string; size?: number; color?: string; width?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {paths[name]}
    </Svg>
  );
}

const styles = StyleSheet.create({
  input: { fontFamily: fonts.sans, fontSize: 16, color: colors.ink, paddingHorizontal: 12, paddingVertical: 10, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card },
});
