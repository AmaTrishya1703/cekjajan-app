// PENTING: di Expo, process.env.EXPO_PUBLIC_* harus ditulis persis seperti ini (statis).
const URLS = {
  cekjajan: process.env.EXPO_PUBLIC_CEKJAJAN_URL,       // https://mandabita.stei.site/api
  jejaktumbuh: process.env.EXPO_PUBLIC_JEJAKTUMBUH_URL, // https://jejaktumbuh.stei.fun/api
  aiko: process.env.EXPO_PUBLIC_AIKO_URL,               // https://aiko.stei.site/api
};
const AIKO_KEY = process.env.EXPO_PUBLIC_AIKO_API_KEY;  // jangan di-commit

const DEFAULT_TIMEOUT_MS = 8000;

async function request(api, path, { method = 'GET', body, headers = {}, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  const base = URLS[api];
  if (!base) {
    return { ok: false, error: `URL API "${api}" belum diisi di .env` };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${base}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...headers },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    // Cloudflare 502/530 (tunnel mati) membalas teks biasa, bukan JSON.
    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = null;
    }

    if (!res.ok) {
      return { ok: false, status: res.status, error: data?.message || `Layanan tidak tersedia (${res.status})` };
    }
    return { ok: true, status: res.status, data };
  } catch (e) {
    const msg = e?.name === 'AbortError' ? 'Layanan tidak merespons (timeout)' : 'Tidak dapat terhubung ke layanan';
    return { ok: false, error: msg };
  } finally {
    clearTimeout(timer);
  }
}

// Daftar PocketBase membungkus data di { items: [...] }.
const asItems = (result) =>
  result.ok ? { ok: true, data: Array.isArray(result.data?.items) ? result.data.items : [] } : result;

// ---------- CekJajan (kelompok kita) ----------
// params: { takaran_saji, satuan_takaran, gula_g, natrium_mg, lemak_g }
export const quickAssessment = (params) =>
  request('cekjajan', `/assessments/quick?${new URLSearchParams(params).toString()}`);

// ---------- JejakTumbuh (publik) ----------
// Item artikel: { id, title, summary, content, category ('gizi' | 'tumbuh_kembang' | 'gigi'), source }
export const getArticles = async () => asItems(await request('jejaktumbuh', '/articles'));

// Item fasilitas: { id, name, type, address, city, phone, schedule, services }
// type: 'puskesmas' | 'rumah_sakit' | 'dokter_gigi_anak' | 'klinik_tumbuh_kembang'
// Catatan: latitude/longitude masih 0 di data mereka, jangan dipakai untuk peta.
export const getFacilities = async () => asItems(await request('jejaktumbuh', '/facilities'));

// ---------- LiterasiGizi / aiko (pakai API key) ----------
const aikoHeaders = () => (AIKO_KEY ? { 'X-API-Key': AIKO_KEY } : {});

export const getAikoTopics = () => request('aiko', '/open/topics', { headers: aikoHeaders() });

export const getAikoQuizzes = ({ grade = 3, limit = 5 } = {}) =>
  request('aiko', `/open/quizzes?${new URLSearchParams({ grade, limit }).toString()}`, {
    headers: aikoHeaders(),
  });

// TODO: POST /open/quizzes/check dan GET /open/progress/{playerId}
// Tunggu contoh body request dari dokumentasi aiko.

// ---------- Gabungan untuk layar hasil ----------
// Tiap sumber gagal sendiri-sendiri (Promise.all aman karena tidak ada yang melempar).
export async function loadRelatedContent() {
  const [articles, facilities, topics] = await Promise.all([
    getArticles(),
    getFacilities(),
    getAikoTopics(),
  ]);
  return {
    articles,     // { ok, data: [...] } atau { ok:false, error }
    facilities,
    topics,
  };
}

// Artikel yang relevan dengan hasil jajanan: kategori gizi dulu.
export const pickGiziArticles = (articles, max = 3) =>
  (articles || []).filter((a) => a.category === 'gizi').slice(0, max);
