import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useStore } from '../lib/store';
import { Btn, Chip, Icon, Sheet, T } from '../ui/kit';
import { C, F, S } from '../ui/theme';
import { Pop, Press as Pressable } from '../ui/motion';

const PRESETS = [6, 12, 24, 52, 100];

/** Pick how many books to read this year. */
export default function GoalSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, setGoal } = useStore();
  const year = new Date().getFullYear();
  const current = state.goals[year];
  const [n, setN] = useState(current ?? 24);

  // Opening the sheet starts from the saved goal (adjusted during render, not in an effect).
  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (open) setN(current ?? 24);
  }

  const step = (d: number) => setN((x) => Math.max(1, Math.min(365, x + d)));
  const save = () => {
    setGoal(year, n);
    onClose();
  };

  return (
    <Sheet open={open} onClose={onClose}>
      <View style={{ gap: S(5), paddingBottom: S(2) }}>
        <View style={{ gap: S(1) }}>
          <T v="h2">{year} reading goal</T>
          <T v="label">How many books do you want to finish this year?</T>
        </View>
        <View style={st.stepper}>
          <Pressable onPress={() => step(-1)} style={st.round} accessibilityLabel="One fewer" hitSlop={6}>
            <Icon name="remove" size={24} />
          </Pressable>
          <View style={{ alignItems: 'center', minWidth: 120 }}>
            <Pop on={n}>
              <T style={st.big}>{n}</T>
            </Pop>
            <T v="small">{n === 1 ? 'book' : 'books'}{n >= 12 ? ` · about ${Math.round((n / 12) * 10) / 10} a month` : ''}</T>
          </View>
          <Pressable onPress={() => step(1)} style={st.round} accessibilityLabel="One more" hitSlop={6}>
            <Icon name="add" size={24} />
          </Pressable>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S(2), justifyContent: 'center' }}>
          {PRESETS.map((p) => (
            <Chip key={p} label={String(p)} on={p === n} onPress={() => setN(p)} />
          ))}
        </View>
        <Btn label={current ? 'Update goal' : 'Set goal'} icon="flag" onPress={save} />
        {current ? (
          <Btn label="Remove goal" kind="quiet" small onPress={() => { setGoal(year, null); onClose(); }} />
        ) : null}
      </View>
    </Sheet>
  );
}

const st = StyleSheet.create({
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: S(2) },
  round: { width: 56, height: 56, borderRadius: 28, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' },
  big: { fontFamily: F.display, fontSize: 84, lineHeight: 90, color: C.volt },
});
