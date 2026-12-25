import { Image } from 'expo-image';
import { useState } from 'react';
import { View } from 'react-native';

import { authorPhotoUrl } from '../lib/openlib';
import { T } from './kit';
import { C, F } from './theme';

/** Round author photo from Open Library, or the author's initials when there isn't one. */
export function AuthorPhoto({ id, name, size = 36 }: { id?: string; name: string; size?: number }) {
  const uri = authorPhotoUrl(id, size > 60 ? 'L' : 'M');
  const [failed, setFailed] = useState<string | null>(null);
  const initials = name
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w))
    .map((w) => w[0].toUpperCase())
    .slice(0, 2)
    .join('');
  const round = { width: size, height: size, borderRadius: size / 2 };
  if (uri && failed !== uri)
    return <Image source={{ uri }} style={[round, { backgroundColor: C.surface2 }]} contentFit="cover" transition={150} onError={() => setFailed(uri)} accessibilityLabel={`Photo of ${name}`} />;
  return (
    <View style={[round, { backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' }]} accessibilityLabel={name}>
      <T style={{ fontFamily: F.display, fontSize: size * 0.38, lineHeight: size * 0.46, color: C.muted }}>{initials}</T>
    </View>
  );
}
