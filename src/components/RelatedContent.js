// src/components/RelatedContent.js
// Konten terkait di layar hasil penilaian, dari API kelompok lain:
//   - JejakTumbuh : artikel gizi + fasilitas kesehatan anak
//   - LiterasiGizi (aiko) : ketersediaan kuis
// Tiap bagian gagal sendiri-sendiri. Kalau satu API mati, bagian lain tetap tampil.

import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import Text from './AppText';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { JejakTumbuhApi, AikoApi, filterArticlesByCategory } from '../services/ApiService';
import QuizSection from './QuizSection';

const TYPE_LABEL = {
  puskesmas: 'Puskesmas',
  rumah_sakit: 'Rumah sakit',
  dokter_gigi_anak: 'Dokter gigi anak',
  klinik_tumbuh_kembang: 'Klinik tumbuh kembang',
};

const INITIAL = { status: 'loading', data: [], error: null };

const fromResult = (result) =>
  result.ok
    ? { status: 'ok', data: result.data, error: null }
    : { status: 'error', data: [], error: result.error };

function Section({ title, source, children }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {source ? <Text style={styles.source}>{source}</Text> : null}
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

function StatusLine({ state, loadingText, errorText, emptyText }) {
  if (state.status === 'loading') return <Text style={styles.muted}>{loadingText}</Text>;
  if (state.status === 'error') return <Text style={styles.muted}>{errorText}</Text>;
  if (state.data.length === 0) return <Text style={styles.muted}>{emptyText}</Text>;
  return null;
}

export default function RelatedContent() {
  const [articles, setArticles] = useState(INITIAL);
  const [facilities, setFacilities] = useState(INITIAL);
  const [quiz, setQuiz] = useState({ status: 'loading' });
  const [showAllFacilities, setShowAllFacilities] = useState(false);

  useEffect(() => {
    let cancelled = false;

    // Tiap panggilan tidak pernah melempar error (selalu { ok, data, error }),
    // jadi satu layanan mati tidak menggagalkan dua lainnya.
    Promise.all([
      JejakTumbuhApi.getArticles(),
      JejakTumbuhApi.getFacilities(),
      AikoApi.getTopics(),
    ]).then(([articlesRes, facilitiesRes, topicsRes]) => {
      if (cancelled) return;
      setArticles(fromResult(articlesRes));
      setFacilities(fromResult(facilitiesRes));
      setQuiz({ status: topicsRes.ok ? 'ok' : 'error' });
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const giziArticles = filterArticlesByCategory(articles.data, 'gizi').slice(0, 3);
  const facilityList = showAllFacilities ? facilities.data : facilities.data.slice(0, 3);

  return (
    <View>
      <Section title="Artikel gizi untuk orang tua" source="Sumber: JejakTumbuh">
        <StatusLine
          state={{ ...articles, data: giziArticles }}
          loadingText="Memuat artikel..."
          errorText="Artikel belum bisa dimuat. Layanan JejakTumbuh sedang tidak tersedia."
          emptyText="Belum ada artikel gizi."
        />
        {giziArticles.map((a) => (
          <View key={a.id} style={styles.card}>
            <Text style={styles.cardTitle}>{a.title}</Text>
            <Text style={styles.cardText} numberOfLines={3}>
              {a.summary}
            </Text>
          </View>
        ))}
      </Section>

      <Section title="Fasilitas kesehatan anak di Bandung" source="Sumber: JejakTumbuh">
        <StatusLine
          state={facilities}
          loadingText="Memuat fasilitas..."
          errorText="Daftar fasilitas belum bisa dimuat. Layanan JejakTumbuh sedang tidak tersedia."
          emptyText="Belum ada data fasilitas."
        />
        {facilityList.map((f) => (
          <View key={f.id} style={styles.card}>
            <Text style={styles.cardTitle}>{f.name}</Text>
            <Text style={styles.cardMeta}>{TYPE_LABEL[f.type] || f.type}</Text>
            {f.address ? <Text style={styles.cardText}>{f.address}</Text> : null}
            {f.phone ? <Text style={styles.cardText}>Telepon: {f.phone}</Text> : null}
          </View>
        ))}
        {facilities.data.length > 3 && (
          <Pressable onPress={() => setShowAllFacilities((v) => !v)}>
            <Text style={styles.link}>
              {showAllFacilities ? 'Tampilkan lebih sedikit' : `Lihat semua (${facilities.data.length})`}
            </Text>
          </Pressable>
        )}
      </Section>

      <Section title="Belajar gizi lewat kuis" source="Sumber: LiterasiGizi">
        <QuizSection status={quiz.status} />
      </Section>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: typography.subheading,
    fontWeight: '700',
    color: colors.text,
  },
  source: {
    marginTop: 2,
    fontSize: typography.caption,
    color: colors.textSecondary,
  },
  sectionBody: {
    marginTop: 10,
    gap: 10,
  },
  card: {
    padding: 14,
    gap: 4,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
  },
  cardTitle: {
    fontSize: typography.body,
    fontWeight: '600',
    color: colors.text,
  },
  cardMeta: {
    fontSize: typography.caption,
    color: colors.textSecondary,
  },
  cardText: {
    fontSize: typography.caption,
    lineHeight: 20,
    color: colors.textSecondary,
  },
  muted: {
    fontSize: typography.caption,
    color: colors.textSecondary,
  },
  link: {
    fontSize: typography.caption,
    fontWeight: '600',
    color: colors.text,
  },
});
