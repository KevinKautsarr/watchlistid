import React from 'react';
import { Platform, View } from 'react-native';

/**
 * Enlarges a small button's clickable area on web.
 *
 * react-native-web ignores `hitSlop` for the initial press (the browser only
 * delivers clicks inside the element's own box), so a 24px icon button stays
 * a 24px target on the web. Render this as a child of the touchable: it is an
 * invisible layer that extends `slop` px past every edge, and clicks on it
 * bubble to the touchable. On native it renders nothing — keep passing the
 * same value to `hitSlop` there.
 *
 * The touchable must not set `overflow: 'hidden'`, or the layer is clipped.
 */
export default function WebHitArea({ slop }: { slop: number }) {
  if (Platform.OS !== 'web') return null;
  return (
    <View
      aria-hidden
      style={{ position: 'absolute', top: -slop, bottom: -slop, left: -slop, right: -slop }}
    />
  );
}
