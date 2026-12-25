import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BOOK_GENRES } from '../lib/genres';
import { useStore } from '../lib/store';
import type { Profile } from '../lib/types';
import { Btn, Chip, Icon, T } from '../ui/kit';
import { Logo } from '../ui/Logo';
import { Pop, Press as Pressable, Rise } from '../ui/motion';
import { PhotoCircle } from '../ui/PhotoPicker';
import { C, F, R, S } from '../ui/theme';

const toggle = <V,>(list: V[] | undefined, v: V) => (list?.includes(v) ? list.filter((x) => x !== v) : [...(list ?? []), v]);
const GOALS = [6, 12, 24, 36, 52];

/** In December the goal is for the year about to start. */
export const goalYear = (d = new Date()) => (d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear());

/** Sign-up after the account: name + photo, age + hometown, favourite genres, then a reading goal. Everything after the name can be skipped. */
export default function Onboarding() {
  const { set } = useStore();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [p, setP] = useState<Profile>({});
  const [goal, setGoal] = useState<number | null>(null);
  const patch = (x: Partial<Profile>) => setP((o) => ({ ...o, ...x }));
  const first = name.trim().split(' ')[0];
  const year = goalYear();

  const steps: { kicker: string; title: string; sub: string; body: ReactNode; ok?: boolean }[] = [
    {
      kicker: 'Almost there',
      title: 'Let’s build your shelf.',
      sub: 'Add your name and a photo for your profile.',
      ok: name.trim().length > 0,
      body: (
        <View style={{ gap: S(6) }}>
          <View style={{ alignItems: 'center' }}>
            <PhotoCircle photo={photo} onChange={setPhoto} size={128} />
          </View>
          <View style={{ gap: S(3) }}>
            <T v="label">What should we call you?</T>
            <TextInput value={name} onChangeText={setName} placeholder="Your first name" placeholderTextColor={C.faint} style={st.input} returnKeyType="next" onSubmitEditing={() => name.trim() && setStep(1)} autoCapitalize="words" />
          </View>
        </View>
      ),
    },
    {
      kicker: first ? `Nice to meet you, ${first}` : 'About you',
      title: 'A little about you.',
      sub: 'Your age and hometown help us suggest books for you.',
      body: (
        <View style={{ gap: S(7) }}>
          <View style={{ gap: S(3) }}>
            <T v="label">How old are you?</T>
            <Stepper value={p.age ?? 21} faded={p.age == null} min={13} max={99} onChange={(age) => patch({ age })} />
            <View style={st.wrapRow}>
              {[18, 21, 25, 30, 40, 50].map((a) => (
                <Chip key={a} label={String(a)} on={p.age === a} onPress={() => patch({ age: a })} />
              ))}
            </View>
          </View>
          <View style={{ gap: S(3) }}>
            <T v="label">Where’s your hometown?</T>
            <TextInput value={p.home ?? ''} onChangeText={(home) => patch({ home })} placeholder="e.g. Fremont, CA" placeholderTextColor={C.faint} style={st.input} autoCapitalize="words" returnKeyType="done" />
          </View>
        </View>
      ),
    },
    {
      kicker: 'Your taste',
      title: 'Which genres do you love?',
      sub: 'Pick as many as you like. We’ll use them to suggest what to read next.',
      body: (
        <View style={st.wrapRow}>
          {BOOK_GENRES.map((g) => (
            <Chip key={g.id} label={g.name} on={p.genres?.includes(g.id)} onPress={() => patch({ genres: toggle(p.genres, g.id) })} />
          ))}
        </View>
      ),
    },
    {
      kicker: `Your ${year} goal`,
      title: `How many books in ${year}?`,
      sub: 'Set a reading goal and we’ll track your pace. You can change it any time.',
      body: (
        <View style={{ gap: S(5) }}>
          <Stepper value={goal ?? 24} faded={goal == null} min={1} max={365} onChange={setGoal} unit />
          <View style={[st.wrapRow, { justifyContent: 'center' }]}>
            {GOALS.map((g) => (
              <Chip key={g} label={String(g)} on={goal === g} onPress={() => setGoal(g)} />
            ))}
          </View>
        </View>
      ),
    },
  ];

  const last = step === steps.length - 1;
  const cur = steps[step];
  const finish = () =>
    set((s) => ({
      ...s,
      onboarded: true,
      name: name.trim(),
      photo,
      profile: { ...p, home: p.home?.trim() || undefined },
      goals: goal ? { ...s.goals, [year]: goal } : s.goals,
    }));
  const next = () => (last ? finish() : setStep(step + 1));

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ flex: 1, paddingTop: insets.top + S(10), paddingBottom: insets.bottom + S(6) }}>
        <View style={[st.pad, st.top]}>
          <Logo size={84} />
          <View style={{ alignItems: 'flex-end', gap: S(2) }}>
            {step > 0 ? (
              <Pressable onPress={next} hitSlop={10} accessibilityRole="button">
                <T v="label" style={{ fontFamily: F.bodyMed, textDecorationLine: 'underline' }}>Skip</T>
              </Pressable>
            ) : null}
            <Dots n={steps.length} at={step} />
          </View>
        </View>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={[st.pad, { paddingTop: S(6), paddingBottom: S(6), gap: S(7) }]} keyboardShouldPersistTaps="handled">
          <Rise key={step} style={{ gap: S(7) }}>
            <View style={{ gap: S(2) }}>
              <T v="label" color={C.volt} style={{ fontFamily: F.bodyBold }}>{cur.kicker}</T>
              <T v="h1" style={{ fontSize: 38, lineHeight: 44 }}>{cur.title}</T>
              <T v="label" style={{ fontSize: 15, lineHeight: 22 }}>{cur.sub}</T>
            </View>
            {cur.body}
          </Rise>
        </ScrollView>
        <View style={[st.pad, { flexDirection: 'row', gap: S(3) }]}>
          {step > 0 ? <Btn label="Back" kind="ghost" onPress={() => setStep(step - 1)} style={{ minWidth: 104 }} /> : null}
          <Btn label={last ? 'Start reading' : 'Continue'} onPress={next} disabled={cur.ok === false} style={{ flex: 1 }} />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

function Dots({ n, at }: { n: number; at: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {Array.from({ length: n }, (_, i) => (
        <View key={i} style={{ width: i === at ? 22 : 8, height: 8, borderRadius: 4, backgroundColor: i <= at ? C.volt : C.line }} />
      ))}
    </View>
  );
}

function Stepper({ value, faded, min, max, onChange, unit }: { value: number; faded?: boolean; min: number; max: number; onChange: (n: number) => void; unit?: boolean }) {
  const bump = (d: number) => onChange(Math.max(min, Math.min(max, value + d)));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <Pressable onPress={() => bump(-1)} style={st.round} accessibilityLabel="Less" hitSlop={6}>
        <Icon name="remove" size={24} />
      </Pressable>
      <View style={{ alignItems: 'center' }}>
        <Pop on={value}>
          <T style={[st.big, faded && { color: C.faint }]}>{value}</T>
        </Pop>
        {unit ? <T v="small">{value === 1 ? 'book' : 'books'}{value >= 12 ? ` · about ${Math.round((value / 12) * 10) / 10} a month` : ''}</T> : null}
      </View>
      <Pressable onPress={() => bump(1)} style={st.round} accessibilityLabel="More" hitSlop={6}>
        <Icon name="add" size={24} />
      </Pressable>
    </View>
  );
}

const st = StyleSheet.create({
  pad: { paddingHorizontal: S(6) },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: S(2) },
  input: { height: 54, borderRadius: R.md, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, paddingHorizontal: S(4), color: C.text, fontFamily: F.body, fontSize: 17 },
  round: { width: 52, height: 52, borderRadius: 26, borderWidth: 1, borderColor: C.line, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center' },
  big: { fontFamily: F.display, fontSize: 64, lineHeight: 72, color: C.text },
});
