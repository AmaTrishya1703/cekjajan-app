import React, { useCallback, useMemo, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  View,
  StyleSheet,
} from 'react-native';
import Text from '../components/AppText';

import ScreenContainer from '../components/ScreenContainer';
import Chip from '../components/Chip';
import ProductCard from '../components/ProductCard';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { useApp } from '../context/AppContext';
import { NUTRIENTS, formatAmount, topNutrient } from '../data/nutrition';
import { dayLabel, daysAgo, formatTime } from '../utils/date';

const FILTERS = [
  { key: 'all', label: 'Semua' },
  { key: 'today', label: 'Hari ini' },
  { key: 'week', label: '7 hari' },
];

const matchesFilter = (entry, filter) => {
  if (filter === 'today') return daysAgo(entry.at) === 0;
  if (filter === 'week') return daysAgo(entry.at) < 7;
  return true;
};

const localDateKey = (timestamp) => {
  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const createGroupedEntry = (entries) => {
  const latest = entries[0];

  const totalGgl = entries.reduce(
    (total, entry) => ({
      gula_g: total.gula_g + (Number(entry.ggl?.gula_g) || 0),
      garam_g: total.garam_g + (Number(entry.ggl?.garam_g) || 0),
      lemak_g: total.lemak_g + (Number(entry.ggl?.lemak_g) || 0),
    }),
    { gula_g: 0, garam_g: 0, lemak_g: 0 },
  );

  return {
    ...latest,
    servings: entries.reduce(
      (total, entry) => total + (Number(entry.servings) || 0),
      0,
    ),
    ggl: totalGgl,
  };
};

export default function HistoryScreen({ navigation }) {
  const { activeChild, quota, history, entryInfo, refreshIfStale } = useApp();
  const [filter, setFilter] = useState('all');

  useFocusEffect(
    useCallback(() => {
      refreshIfStale();
    }, [refreshIfStale]),
  );

  const groups = useMemo(() => {
    const days = [];

    history
      .filter((entry) => matchesFilter(entry, filter))
      .forEach((entry) => {
        const key = localDateKey(entry.at);
        let day = days.find((item) => item.key === key);

        if (!day) {
          day = {
            key,
            label: dayLabel(entry.at),
            items: [],
          };
          days.push(day);
        }

        // Produk tanpa productId tidak digabung agar data berbeda
        // tidak keliru dianggap sebagai produk yang sama.
        const info = entryInfo(entry);

        const normalizedName = info.name
          ?.trim()
          .replace(/\s+/g, ' ')
          .toLowerCase();

        const existing =
          normalizedName && normalizedName !== 'jajanan'
            ? day.items.find(
                (item) => item.normalizedName === normalizedName,
              )
            : null;

        if (existing) {
          existing.entries.push(entry);
        } else {
          day.items.push({
            productId: entry.productId,
            normalizedName:
              normalizedName && normalizedName !== 'jajanan'
                ? normalizedName
                : null,
            entries: [entry],
          });
        }
      });

    return days.map((day) => ({
      ...day,
      items: day.items.map((item) => ({
        ...item,
        groupedEntry: createGroupedEntry(item.entries),
      })),
    }));
  }, [history, filter]);

  const subtitleFor = (item) => {
    const entry = item.groupedEntry;
    const n = quota?.batas
      ? topNutrient(entry.ggl, quota.batas)
      : NUTRIENTS[0];

    const times = item.entries
      .map((e) => formatTime(e.at))
      .join(', ');

    const count = item.entries.length > 1
      ? ` · x${item.entries.length}`
      : '';

    const servings = entry.servings !== 1
      ? ` · ${entry.servings} sajian`
      : '';

    return `${times} · ${n.short} ${formatAmount(n, entry.ggl[n.key])}${count}${servings}`;
  };

  return (
    <ScreenContainer scroll edges={['top']}>
      <Text style={styles.title}>Riwayat</Text>
      <Text style={styles.subtitle}>
        {activeChild
          ? `Jajanan yang pernah dipindai untuk ${activeChild.name}.`
          : 'Pilih profil anak untuk melihat riwayat.'}
      </Text>

      <View style={styles.chips}>
        {FILTERS.map((f) => (
          <Chip
            key={f.key}
            label={f.label}
            selected={filter === f.key}
            onPress={() => setFilter(f.key)}
          />
        ))}
      </View>

      {groups.length === 0 ? (
        <Text style={styles.empty}>Belum ada jajanan yang dipindai.</Text>
      ) : (
        groups.map((group) => (
          <View key={group.key} style={styles.group}>
            <Text style={styles.groupLabel}>{group.label}</Text>

            <View style={styles.list}>
              {group.items.map((item) => {
                const info = entryInfo(item.groupedEntry);

                return (
                  <ProductCard
                    key={`${group.key}-${item.entries[0].id}`}
                    name={info.name}
                    level={info.level}
                    subtitle={subtitleFor(item)}
                    onPress={() =>
                      navigation.navigate('Hasil', {
                        entry: item.groupedEntry,
                      })
                    }
                  />
                );
              })}
            </View>
          </View>
        ))
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: typography.title,
    fontWeight: '700',
    color: colors.text,
  },

  subtitle: {
    marginTop: 2,
    fontSize: typography.body,
    color: colors.textSecondary,
  },

  chips: {
    marginTop: 16,
    flexDirection: 'row',
    gap: 8,
  },

  group: {
    marginTop: 16,
    gap: 8,
  },

  groupLabel: {
    fontSize: typography.caption,
    color: colors.textSecondary,
  },

  list: {
    gap: 8,
  },

  empty: {
    marginTop: 32,
    textAlign: 'center',
    fontSize: typography.body,
    color: colors.textSecondary,
  },
});
