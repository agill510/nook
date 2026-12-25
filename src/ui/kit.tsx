import { WEB_APP } from '../lib/env';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View, type StyleProp, type TextProps, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { C, F, R, S } from './theme';
import { interpolate, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { Animated, Press as Pressable, Rise, SPRING, usePresence } from './motion';

export type IconName = ComponentProps<typeof Ionicons>['name'];
export const Icon = ({ name, size = 20, color = C.text }: { name: IconName; size?: number; color?: string }) => (
  <Ionicons name={name} size={size} color={color} />
);

type TProps = TextProps & { v?: 'h1' | 'h2' | 'h3' | 'num' | 'body' | 'label' | 'small'; color?: string };
export function T({ v = 'body', color, style, ...rest }: TProps) {
  return <Text {...rest} style={[t[v], color ? { color } : null, style]} />;
}

const t = StyleSheet.create({
  h1: { fontFamily: F.display, fontSize: 38, lineHeight: 46, color: C.text, letterSpacing: -0.2 },
  h2: { fontFamily: F.display, fontSize: 26, lineHeight: 32, color: C.text },
  h3: { fontFamily: F.displayMed, fontSize: 17, lineHeight: 22, color: C.text },
  num: { fontFamily: F.display, fontSize: 36, lineHeight: 40, color: C.text },
  body: { fontFamily: F.body, fontSize: 16, lineHeight: 22, color: C.text },
  label: { fontFamily: F.bodyMed, fontSize: 14, lineHeight: 18, color: C.muted },
  small: { fontFamily: F.body, fontSize: 13, lineHeight: 17, color: C.muted },
});

export function Card({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  const body = <View style={[k.card, style]}>{children}</View>;
  if (!onPress) return body;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => pressed && { opacity: 0.75 }}>
      {body}
    </Pressable>
  );
}

type BtnProps = {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'ghost' | 'danger' | 'quiet';
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  small?: boolean;
};
export function Btn({ label, onPress, kind = 'primary', icon, style, disabled, small }: BtnProps) {
  const fg = kind === 'primary' ? C.onInk : kind === 'danger' ? C.danger : kind === 'quiet' ? C.muted : C.text;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        k.btn,
        small && k.btnSmall,
        kind === 'primary' && { backgroundColor: C.ink },
        kind === 'ghost' && { backgroundColor: C.surface2 },
        kind === 'danger' && { backgroundColor: '#2A1515' },
        kind === 'quiet' && { backgroundColor: 'transparent' },
        (pressed || disabled) && { opacity: disabled ? 0.4 : 0.8 },
        style,
      ]}>
      {icon ? <Icon name={icon} size={small ? 16 : 19} color={fg} /> : null}
      <Text style={[k.btnText, small && { fontSize: 14 }, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

export function Chip({ label, on, onPress }: { label: string; on?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[k.chip, on && { backgroundColor: C.ink, borderColor: C.ink }]}>
      <Text style={[k.chipText, on && { color: C.onInk }]}>{label}</Text>
    </Pressable>
  );
}

/** A tab's page: small grey kicker over a centred serif title (like a book's title page), then the content. */
export function Screen({ children, title, kicker, right, scroll = true, footer }: { children: ReactNode; title?: string; kicker?: string; right?: ReactNode; scroll?: boolean; footer?: ReactNode }) {
  const insets = useSafeAreaInsets();
  const head = title ? (
    <View style={[k.head, { zIndex: 30, elevation: 30 }]}>
      {kicker ? <T v="label" style={{ textAlign: 'center' }}>{kicker}</T> : null}
      <T v="h1" style={{ textAlign: 'center' }}>{title}</T>
      {right ? <View style={k.headRight}>{right}</View> : null}
    </View>
  ) : null;
  if (!scroll)
    return (
      <View style={{ flex: 1, paddingTop: insets.top + S(WEB_APP ? 5 : 3) }}>
        {head}
        {children}
      </View>
    );
  const body = (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingTop: insets.top + S(WEB_APP ? 5 : 3), paddingBottom: S(30), paddingHorizontal: S(5), gap: S(4) }}
      keyboardShouldPersistTaps="handled">
      {head}
      {children}
    </ScrollView>
  );
  return footer ? (
    <View style={{ flex: 1 }}>
      {body}
      {footer}
    </View>
  ) : (
    body
  );
}

/** Bottom sheet built on Modal so it works the same on iOS, Android and web. */
export function Sheet({ open, onClose, children, full }: { open: boolean; onClose: () => void; children: ReactNode; full?: boolean }) {
  const insets = useSafeAreaInsets();
  const [mounted, p] = usePresence(open);
  const scrim = useAnimatedStyle(() => ({ opacity: p.value }));
  const panel = useAnimatedStyle(() => ({ transform: [{ translateY: interpolate(p.value, [0, 1], [700, 0]) }] }));
  return (
    <Modal visible={mounted} transparent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[k.scrim, scrim]}>
        <Pressable style={{ flex: 1 }} scale={1} onPress={onClose} accessibilityLabel="Close" />
      </Animated.View>
      <Animated.View style={[k.sheet, full && { top: insets.top + S(4) }, { paddingBottom: insets.bottom + S(5) }, panel]}>
        <View style={k.grab} />
        {children}
      </Animated.View>
    </Modal>
  );
}

/** In-app confirm, since alert() is unavailable in some hosts. */
export function Confirm({ open, title, body, yes, no = 'Cancel', onYes, onClose, danger, stack }: { open: boolean; title: string; body?: string; yes: string; no?: string; onYes: () => void; onClose: () => void; danger?: boolean; stack?: boolean }) {
  const [mounted, p] = usePresence(open, 180);
  const scrim = useAnimatedStyle(() => ({ opacity: p.value }));
  const box = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ scale: interpolate(p.value, [0, 1], [0.92, 1]) }, { translateY: interpolate(p.value, [0, 1], [12, 0]) }] }));
  return (
    <Modal visible={mounted} transparent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[k.center, scrim]}>
        <Animated.View style={[k.dialog, box]}>
          <T v="h3">{title}</T>
          {body ? <T v="label" style={{ marginTop: S(2) }}>{body}</T> : null}
          <View style={{ flexDirection: stack ? 'column-reverse' : 'row', gap: S(2), marginTop: S(5) }}>
            <Btn label={no} kind="ghost" onPress={onClose} style={stack ? undefined : { flex: 1 }} />
            <Btn label={yes} kind={danger ? 'danger' : 'primary'} onPress={() => { onClose(); onYes(); }} style={stack ? undefined : { flex: 1 }} />
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

export function Stat({ value, label, accent }: { value: string; label: string; accent?: string }) {
  return (
    <View style={{ flex: 1 }}>
      <T v="num" color={accent}>{value}</T>
      <T v="small">{label}</T>
    </View>
  );
}

export const k = StyleSheet.create({
  card: { backgroundColor: C.surface, borderRadius: R.lg, padding: S(4), borderWidth: 1, borderColor: C.line },
  btn: { minHeight: 52, borderRadius: R.pill, paddingHorizontal: S(5), flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: S(2) },
  btnSmall: { minHeight: 44, paddingHorizontal: S(3), borderRadius: R.pill },
  btnText: { fontFamily: F.bodyBold, fontSize: 16 },
  chip: { paddingHorizontal: S(4), height: 38, borderRadius: R.pill, borderWidth: 1, borderColor: C.line, justifyContent: 'center', backgroundColor: C.surface },
  chipText: { fontFamily: F.bodyMed, fontSize: 14, color: C.text },
  head: { alignItems: 'center', justifyContent: 'center', gap: 2, paddingBottom: S(2), minHeight: 56 },
  headRight: { position: 'absolute', right: 0, top: 0, bottom: S(2), justifyContent: 'center' },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(23,23,26,0.35)' },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, maxHeight: '92%', backgroundColor: C.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: 1, borderColor: C.line, paddingHorizontal: S(5), paddingTop: S(2) },
  grab: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: C.line, marginBottom: S(3) },
  center: { flex: 1, backgroundColor: 'rgba(23,23,26,0.4)', alignItems: 'center', justifyContent: 'center', padding: S(6) },
  dialog: { width: '100%', maxWidth: 380, backgroundColor: C.surface, borderRadius: R.lg, padding: S(5), borderWidth: 1, borderColor: C.line },
  row: { flexDirection: 'row', alignItems: 'center' },
  divider: { height: 1, backgroundColor: C.line },
});

/** Two or three equal options in a pill, e.g. Watched / Watchlist. */
export function Segment<V extends string>({ value, options, onChange }: { value: V; options: { id: V; label: string }[]; onChange: (v: V) => void }) {
  // The black pill glides to the chosen option.
  const [w, setW] = useState(0);
  const idx = Math.max(0, options.findIndex((o) => o.id === value));
  const x = useSharedValue(idx);
  useEffect(() => {
    x.value = withSpring(idx, SPRING);
  }, [idx, x]);
  const itemW = w ? (w - 10) / options.length : 0;
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * itemW }] }));
  return (
    <View style={seg.wrap} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {itemW ? <Animated.View pointerEvents="none" style={[seg.thumb, { width: itemW }, slide]} /> : null}
      {options.map((o) => {
        const on = o.id === value;
        return (
          <Pressable key={o.id} onPress={() => onChange(o.id)} scale={0.97} style={seg.item} accessibilityRole="tab" accessibilityState={{ selected: on }}>
            <Text style={[seg.text, on && { color: C.onInk }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const seg = StyleSheet.create({
  wrap: { flexDirection: 'row', alignSelf: 'stretch', backgroundColor: C.surface, borderRadius: R.pill, padding: 4, borderWidth: 1, borderColor: C.line },
  item: { flex: 1, height: 36, borderRadius: R.pill, alignItems: 'center', justifyContent: 'center' },
  thumb: { position: 'absolute', top: 4, left: 4, bottom: 4, borderRadius: R.pill, backgroundColor: C.ink },
  text: { fontFamily: F.bodyBold, fontSize: 14, color: C.muted },
});

/** Centered empty state with one action. */
export function Empty({ icon, title, body, action, onAction }: { icon: IconName; title: string; body: string; action?: string; onAction?: () => void }) {
  return (
    <Rise style={{ alignItems: 'center', paddingVertical: S(14), paddingHorizontal: S(6), gap: S(2) }}>
      <Icon name={icon} size={34} color={C.faint} />
      <T v="h2" style={{ textAlign: 'center', marginTop: S(2) }}>{title}</T>
      <T v="label" style={{ textAlign: 'center' }}>{body}</T>
      {action && onAction ? <Btn label={action} onPress={onAction} small style={{ marginTop: S(4) }} /> : null}
    </Rise>
  );
}
