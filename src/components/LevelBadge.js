
import React from 'react';
import {
  View,
  Image,
  StyleSheet,
} from 'react-native';
import Text from './AppText';

import { colors } from '../theme/colors';

const LEVEL_STYLE = {
  A: { bg: colors.levelA, fg: colors.surface },
  B: { bg: colors.levelB, fg: colors.text },
  C: { bg: colors.levelC, fg: colors.text },
  D: { bg: colors.levelD, fg: colors.surface },
};

const LEVEL_IMAGE = {
  A: require('../../assets/levels/level-a.png'),
  B: require('../../assets/levels/level-b.png'),
  C: require('../../assets/levels/level-c.png'),
  D: require('../../assets/levels/level-d.png'),
};

const SIZE = {
  sm: { box: 44, radius: 14, font: 20 },
  lg: { box: 72, radius: 20, font: 40 },
};

export default function LevelBadge({ level, size = 'sm' }) {
  const tone = LEVEL_STYLE[level];
  const dim = SIZE[size] ?? SIZE.sm;

  // Karakter untuk ukuran besar
  if (size === 'lg' && LEVEL_IMAGE[level]) {
    return (
      <View style={styles.characterContainer}>
        <Image
          source={LEVEL_IMAGE[level]}
          style={styles.character}
          resizeMode="contain"
        />
      </View>
    );
  }

  // Badge huruf untuk ukuran kecil atau level tidak diketahui
  return (
    <View
      style={[
        styles.badge,
        {
          width: dim.box,
          height: dim.box,
          borderRadius: dim.radius,
          backgroundColor: tone?.bg ?? colors.border,
        },
      ]}
    >
      <Text
        style={[
          styles.text,
          {
            fontSize: dim.font,
            color: tone?.fg ?? colors.textSecondary,
          },
        ]}
      >
        {tone ? level : '?'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    justifyContent: 'center',
    alignItems: 'center',
  },

  text: {
    fontWeight: '700',
  },

  characterContainer: {
    width: 136,
    height: 176,
    justifyContent: 'center',
    alignItems: 'center',
  },

  character: {
    width: '100%',
    height: '100%',
  },
});
