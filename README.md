# CekJajan (aplikasi mobile)

Aplikasi React Native (Expo) untuk orang tua: pindai barcode jajanan anak, lihat Nutri-Level (A–D) berdasarkan gula, garam, dan lemak, lalu catat konsumsinya terhadap batas harian sesuai usia anak.

Bagian dari Tugas Besar TST × PWAM. Backend: [mandabita-cekjajan](https://github.com/tsabitakhoir/mandabita-cekjajan) (FastAPI).

## Tautan

- Repositori: [ISI URL]
- Video demo: [ISI LINK]
- Unduh APK: [ISI LINK]

## Fitur

- Daftar dan masuk akun orang tua
- Kelola profil anak (nama panggilan dan usia 4–12 tahun)
- Pindai barcode kemasan, atau isi nilai gizi secara manual
- Hasil penilaian Nutri-Level beserta dampaknya terhadap batas harian anak
- Catat konsumsi, lihat ringkasan hari ini dan riwayat

## Teknologi

Expo SDK 58, React Native, React Navigation (native-stack dan bottom-tabs), expo-camera, Nunito (`@expo-google-fonts/nunito`).

## Menjalankan

Prasyarat: Node.js, aplikasi **Expo Go** di HP (SDK 58), HP dan laptop satu jaringan Wi-Fi.

```bash
npm install
cp .env.example .env      # Windows PowerShell: Copy-Item .env.example .env
npx expo start -c
```

Pindai QR yang muncul memakai Expo Go.

## Konfigurasi (`.env`)

Setelah mengubah `.env`, jalankan ulang dengan `npx expo start -c`.

| Variabel | Fungsi |
|---|---|
| `EXPO_PUBLIC_CEKJAJAN_API_URL` | Alamat backend, sudah termasuk `/api`. Bawaan: `https://mandabita.stei.site/api` |
| `EXPO_PUBLIC_USE_MOCK` | `true` = mode demo dengan data contoh di dalam aplikasi, tanpa backend dan tanpa internet |

## Akun demo

**Mode demo (`EXPO_PUBLIC_USE_MOCK=true`):** masuk dengan email dan kata sandi apa saja yang tidak kosong. Anak contoh (Aisyah 8 th dan Raka 5 th) beserta riwayatnya sudah tersedia. Data hanya hidup di memori dan kembali ke awal saat aplikasi ditutup.

Barcode contoh untuk mode demo:

| Barcode | Produk | Level |
|---|---|---|
| `8999999000011` | Biskuit Cokelat | C |
| `8999999000028` | Susu Cokelat Kotak | B |
| `8999999000035` | Yogurt Plain Cup | A |

Barcode lain membuka layar "Produk belum ada di data kami" dan dilanjutkan dengan input manual.

## Struktur singkat

```
App.js                 Pemuat font dan penyedia state
src/api/               client.js (fetch + error), cekjajan.js (endpoint), mock.js (mode demo)
src/context/           AppContext: sesi, anak, jatah harian, riwayat
src/screens/           Login, Register, Home, Scan, Hasil, ManualInput, History, Profile, Kelola/Tambah anak
src/components/        Komponen UI bersama
src/navigation/        Stack utama dan tab bawah
src/theme/             Warna, spasi, tipografi, font
src/services/          ApiService.js (API CekJajan, JejakTumbuh, LiterasiGizi), tests/ (unit test Jest)
```

## Catatan

- Token login disimpan di memori saja, jadi perlu masuk lagi setelah aplikasi ditutup.
- Backend hanya menyediakan riwayat per tanggal, sehingga aplikasi memuat 14 hari terakhir.
- Garam ditampilkan sebagai natrium (mg): `natrium_mg = garam_g × 400`.
- Hasil penilaian bersifat perkiraan dan bukan saran medis.

## Integrasi layanan kelompok lain
 
CekJajan terhubung ke dua layanan kelompok lain. Hasilnya tampil di bawah halaman **Hasil penilaian**.
 
| Layanan | Kelompok | Dipakai untuk | Endpoint |
|---|---|---|---|
| JejakTumbuh | JejakTumbuh | Artikel gizi untuk orang tua dan daftar fasilitas kesehatan anak di Bandung | `GET /articles`, `GET /facilities` (publik) |
| LiterasiGizi | aiko | Kuis gizi interaktif (soal, pemeriksaan jawaban, skor) | `GET /open/quizzes`, `POST /open/quizzes/check`, `GET /open/topics` (header `X-API-Key`) |
 
```
Aplikasi CekJajan (Expo) ──HTTPS──> CekJajan API  (kelompok kami: FastAPI di STB)
                         ──HTTPS──> JejakTumbuh   (artikel, fasilitas)
                         ──HTTPS──> LiterasiGizi  (kuis, X-API-Key)
```
 
Kode integrasi:
 
- `src/services/ApiService.js`: pemanggilan API CekJajan, JejakTumbuh (`JejakTumbuhApi`), dan LiterasiGizi (`AikoApi`), dengan error seragam, timeout, dan cache
- `src/components/RelatedContent.js`: bagian artikel, fasilitas, dan kuis
- `src/components/QuizSection.js`: kuis interaktif
 
Penanganan kondisi: setiap bagian punya status memuat, error, dan kosong sendiri. Jika satu layanan mati, bagian lain tetap tampil dan aplikasi tidak crash. Permintaan dibatalkan otomatis setelah 15 detik, dan data terakhir yang berhasil diambil dipakai sebagai cadangan (cache) bila layanan sedang mati.

### Variabel `.env` tambahan
 
| Variabel | Fungsi |
|---|---|
| `EXPO_PUBLIC_JEJAKTUMBUH_URL` | Alamat API JejakTumbuh, `https://jejaktumbuh.stei.fun/api` |
| `EXPO_PUBLIC_AIKO_URL` | Alamat API LiterasiGizi, `https://aiko.stei.site/api` |
| `EXPO_PUBLIC_AIKO_API_KEY` | API key LiterasiGizi dari kelompok aiko. Jangan di-commit. |
 
Untuk memakai layanan asli, set `EXPO_PUBLIC_USE_MOCK=false` dan masuk dengan akun yang terdaftar di backend.
 
### Akun demo (layanan asli)
 
- Email: `demo.cekjajan@example.com`
- Kata sandi: `1234567890`
 
Contoh uji cepat: masuk, tambahkan profil anak, buka Pindai lalu Input manual, isi Keripik Kentang (30 g, gula 1, natrium 200, lemak 8), tekan Nilai sekarang, lalu gulir ke bawah halaman Hasil.
 
## Pengujian
 
```bash
npm test
```
 
Unit test Jest (fetch ditiru, tidak butuh internet) ada di `src/services/tests/`: 25 tes. `ApiService.test.js` mencakup API CekJajan dan JejakTumbuh. `PartnerApi.test.js` mencakup JejakTumbuh dan LiterasiGizi: respons 502, timeout, API key salah, fallback cache, pemeriksaan jawaban kuis, serta kondisi satu atau semua layanan mati.
 
## Build APK (EAS)
 
```bash
npm install -g eas-cli
eas login
eas init
eas build -p android --profile preview
```
 
Profil `preview` di `eas.json` menghasilkan file `.apk` dengan mode demo dimatikan dan seluruh URL memakai https. API key LiterasiGizi didaftarkan lewat `eas env:create` dengan nama `EXPO_PUBLIC_AIKO_API_KEY`, bukan ditulis di `eas.json`.
 
## Ketergantungan layanan
 
Layanan inti CekJajan berjalan di STB, sehingga STB harus menyala dan terhubung internet saat aplikasi dipakai. Bila JejakTumbuh atau LiterasiGizi tidak aktif, bagian terkait di halaman hasil menampilkan pesan error dan fitur lain tetap berfungsi.
 