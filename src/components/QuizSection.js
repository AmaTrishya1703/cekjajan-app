// src/components/QuizSection.js
// Kuis gizi dari LiterasiGizi (aiko), dikerjakan langsung di layar hasil penilaian.
//   GET  /open/quizzes        -> daftar soal ({ id, text, options[] })
//   POST /open/quizzes/check  -> { isCorrect, correctIndex, explanation }
// Semua kegagalan jaringan ditampilkan sebagai pesan, aplikasi tidak crash.

import React, { useState } from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import Text from './AppText';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { AikoApi } from '../services/ApiService';

const QUIZ_COUNT = 3;
const GREEN = '#2E9E4F';
const RED = '#D93A3A';

// status: 'loading' | 'ok' | 'error'  (ketersediaan layanan, dari loadRelatedContent)
export default function QuizSection({ status }) {
  const [phase, setPhase] = useState('idle'); // idle | loading | error | empty | playing | done
  const [error, setError] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState(null);
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState(null);
  const [checkError, setCheckError] = useState(null);
  const [score, setScore] = useState(0);

  if (status === 'loading') return <Text style={styles.muted}>Memeriksa kuis...</Text>;
  if (status === 'error') {
    return <Text style={styles.muted}>Kuis gizi belum tersedia saat ini. Coba lagi nanti.</Text>;
  }

  const reset = () => {
    setIndex(0);
    setPicked(null);
    setResult(null);
    setCheckError(null);
    setScore(0);
  };

  const start = async () => {
    reset();
    setPhase('loading');
    const res = await AikoApi.getQuizzes({ grade: 3, limit: QUIZ_COUNT });
    if (!res.ok) {
      setError(res.error && res.error.message);
      setPhase('error');
      return;
    }
    const list = Array.isArray(res.data) ? res.data : [];
    if (list.length === 0) {
      setPhase('empty');
      return;
    }
    setQuestions(list);
    setPhase('playing');
  };

  const choose = async (i) => {
    if (checking || picked !== null) return;
    const q = questions[index];
    setPicked(i);
    setChecking(true);
    setCheckError(null);
    const res = await AikoApi.checkQuizAnswer({ questionId: q.id, chosenIndex: i });
    setChecking(false);
    if (!res.ok) {
      setPicked(null); // boleh coba lagi
      setCheckError(res.error && res.error.message);
      return;
    }
    setResult(res.data);
    if (res.data && res.data.isCorrect) setScore((s) => s + 1);
  };

  const next = () => {
    if (index + 1 >= questions.length) {
      setPhase('done');
      return;
    }
    setIndex((n) => n + 1);
    setPicked(null);
    setResult(null);
    setCheckError(null);
  };

  if (phase === 'idle') {
    return (
      <View style={styles.gap}>
        <Text style={styles.text}>Kuis gizi dari LiterasiGizi tersedia.</Text>
        <Pressable style={styles.button} onPress={start}>
          <Text style={styles.buttonText}>Mulai kuis</Text>
        </Pressable>
      </View>
    );
  }

  if (phase === 'loading') return <Text style={styles.muted}>Memuat soal...</Text>;

  if (phase === 'error') {
    return (
      <View style={styles.gap}>
        <Text style={styles.muted}>Soal belum bisa dimuat. {error}</Text>
        <Pressable style={styles.button} onPress={start}>
          <Text style={styles.buttonText}>Coba lagi</Text>
        </Pressable>
      </View>
    );
  }

  if (phase === 'empty') return <Text style={styles.muted}>Belum ada soal kuis.</Text>;

  if (phase === 'done') {
    return (
      <View style={styles.gap}>
        <Text style={styles.question}>
          Skor kamu: {score} dari {questions.length}
        </Text>
        <Pressable style={styles.button} onPress={start}>
          <Text style={styles.buttonText}>Ulangi kuis</Text>
        </Pressable>
      </View>
    );
  }

  // phase === 'playing'
  const q = questions[index];
  const answered = result !== null;
  return (
    <View style={styles.gap}>
      <Text style={styles.meta}>
        Soal {index + 1} dari {questions.length}
      </Text>
      <Text style={styles.question}>{q.text}</Text>

      {(q.options || []).map((opt, i) => {
        const isCorrect = answered && i === result.correctIndex;
        const isWrongPick = answered && i === picked && !result.isCorrect;
        return (
          <Pressable
            key={`${q.id}-${i}`}
            disabled={answered || checking}
            onPress={() => choose(i)}
            style={[
              styles.option,
              picked === i && !answered && styles.optionPicked,
              isCorrect && { borderColor: GREEN, backgroundColor: '#E8F5EC' },
              isWrongPick && { borderColor: RED, backgroundColor: '#FBE9E9' },
            ]}
          >
            <Text style={styles.optionText}>{opt}</Text>
          </Pressable>
        );
      })}

      {checking && <Text style={styles.muted}>Memeriksa jawaban...</Text>}
      {checkError && (
        <Text style={styles.muted}>Jawaban belum bisa diperiksa. {checkError} Coba pilih lagi.</Text>
      )}

      {answered && (
        <View style={styles.gap}>
          <Text style={[styles.feedback, { color: result.isCorrect ? GREEN : RED }]}>
            {result.isCorrect ? 'Benar!' : 'Belum tepat.'}
          </Text>
          {result.explanation ? <Text style={styles.text}>{result.explanation}</Text> : null}
          <Pressable style={styles.button} onPress={next}>
            <Text style={styles.buttonText}>
              {index + 1 >= questions.length ? 'Lihat skor' : 'Soal berikutnya'}
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  gap: { gap: 10 },
  text: {
    fontSize: typography.caption,
    lineHeight: 20,
    color: colors.textSecondary,
  },
  muted: {
    fontSize: typography.caption,
    color: colors.textSecondary,
  },
  meta: {
    fontSize: typography.caption,
    color: colors.textSecondary,
  },
  question: {
    fontSize: typography.body,
    fontWeight: '600',
    color: colors.text,
  },
  option: {
    padding: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
  },
  optionPicked: {
    borderColor: colors.text,
  },
  optionText: {
    fontSize: typography.body,
    color: colors.text,
  },
  feedback: {
    fontSize: typography.body,
    fontWeight: '700',
  },
  button: {
    alignSelf: 'flex-start',
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 14,
    backgroundColor: colors.text,
  },
  buttonText: {
    fontSize: typography.caption,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});