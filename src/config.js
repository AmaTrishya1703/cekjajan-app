// Alamat backend. Bisa diganti sementara lewat file .env di folder proyek:
//   EXPO_PUBLIC_API_URL=http://192.168.1.10:8080/api
// (HP dan laptop harus satu jaringan; "localhost" tidak bisa dipakai dari HP.)
export const API_BASE_URL =
  process.env.EXPO_PUBLIC_CEKJAJAN_API_URL ||
  process.env.EXPO_PUBLIC_API_URL ||
  'https://mandabita.stei.site/api';

export const REQUEST_TIMEOUT_MS = 15000;

// Berapa hari riwayat dimuat. Backend hanya menyediakan riwayat per tanggal,
// jadi setiap hari = satu permintaan.
export const HISTORY_DAYS = 14;

// true = data contoh di dalam aplikasi (tanpa backend), untuk screenshot/demo.
export const USE_MOCK = process.env.EXPO_PUBLIC_USE_MOCK === 'true';

// Dipakai ApiService.js (ditambahkan saat integrasi API kelompok lain).
export const CEKJAJAN_BASE_URL = API_BASE_URL;
export const JEJAKTUMBUH_BASE_URL =
  process.env.EXPO_PUBLIC_JEJAKTUMBUH_URL || 'https://jejaktumbuh.stei.fun/api';
export const CACHE_TTL_MS = 10 * 60 * 1000; // 10 menit

// LiterasiGizi (kelompok aiko). API key dikirim lewat header X-API-Key.
// Jangan menulis key di kode: isi lewat .env (EXPO_PUBLIC_AIKO_API_KEY), jangan di-commit.
export const AIKO_BASE_URL =
  process.env.EXPO_PUBLIC_AIKO_URL || 'https://aiko.stei.site/api';
export const AIKO_API_KEY = process.env.EXPO_PUBLIC_AIKO_API_KEY;
