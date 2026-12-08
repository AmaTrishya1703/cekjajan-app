// src/services/tests/IntegrationService.test.js
// Tes fungsi integrasi API kelompok lain (JejakTumbuh, LiterasiGizi/aiko, CekJajan).
// fetch di-mock, jadi tes ini tidak memakai internet dan tidak butuh API hidup.

import {
  getArticles,
  getFacilities,
  getAikoTopics,
  getAikoQuizzes,
  quickAssessment,
  loadRelatedContent,
  pickGiziArticles,
} from '../IntegrationService';

// Membuat respons palsu. body berupa teks (sama seperti balasan Cloudflare 502 yang bukan JSON).
const mockRes = (status, body) => ({
  ok: status >= 200 && status < 300,
  status,
  text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
});

beforeEach(() => {
  global.fetch = jest.fn();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('JejakTumbuh', () => {
  test('getArticles: sukses mengembalikan daftar artikel', async () => {
    global.fetch.mockResolvedValue(
      mockRes(200, { items: [{ id: 'a1', title: 'Stunting', category: 'gizi' }] }),
    );
    const result = await getArticles();
    expect(result.ok).toBe(true);
    expect(result.data).toHaveLength(1);
    expect(result.data[0].title).toBe('Stunting');
    expect(global.fetch.mock.calls[0][0]).toContain('/articles');
  });

  test('getArticles: respons tanpa items menghasilkan daftar kosong, bukan error', async () => {
    global.fetch.mockResolvedValue(mockRes(200, { items: [] }));
    const result = await getArticles();
    expect(result).toEqual({ ok: true, data: [] });
  });

  test('getFacilities: sukses mengembalikan daftar fasilitas', async () => {
    global.fetch.mockResolvedValue(
      mockRes(200, { items: [{ id: 'f1', name: 'UPTD Puskesmas Dago', type: 'puskesmas' }] }),
    );
    const result = await getFacilities();
    expect(result.ok).toBe(true);
    expect(result.data[0].name).toBe('UPTD Puskesmas Dago');
    expect(global.fetch.mock.calls[0][0]).toContain('/facilities');
  });

  test('API down: server membalas 502 teks biasa, hasilnya ok:false tanpa melempar error', async () => {
    global.fetch.mockResolvedValue(mockRes(502, 'error code: 502'));
    const result = await getArticles();
    expect(result.ok).toBe(false);
    expect(result.status).toBe(502);
    expect(result.error).toContain('502');
  });

  test('API down: tidak ada koneksi (fetch gagal) menghasilkan pesan tidak dapat terhubung', async () => {
    global.fetch.mockRejectedValue(new TypeError('Network request failed'));
    const result = await getFacilities();
    expect(result.ok).toBe(false);
    expect(result.error).toBe('Tidak dapat terhubung ke layanan');
  });

  test('timeout: permintaan yang menggantung dibatalkan setelah 8 detik', async () => {
    jest.useFakeTimers();
    global.fetch.mockImplementation(
      (url, { signal }) =>
        new Promise((resolve, reject) => {
          signal.addEventListener('abort', () => {
            const err = new Error('aborted');
            err.name = 'AbortError';
            reject(err);
          });
        }),
    );
    const pending = getArticles();
    jest.advanceTimersByTime(8000);
    const result = await pending;
    expect(result.ok).toBe(false);
    expect(result.error).toBe('Layanan tidak merespons (timeout)');
  });
});

describe('LiterasiGizi (aiko)', () => {
  test('getAikoTopics: mengirim header X-API-Key', async () => {
    global.fetch.mockResolvedValue(mockRes(200, [{ id: 't1', name: 'sayur-buah' }]));
    const result = await getAikoTopics();
    expect(result.ok).toBe(true);
    const [url, options] = global.fetch.mock.calls[0];
    expect(url).toContain('/open/topics');
    expect(options.headers).toHaveProperty('X-API-Key');
  });

  test('getAikoQuizzes: mengirim grade dan limit di query string', async () => {
    global.fetch.mockResolvedValue(
      mockRes(200, [{ id: 'q1', text: 'Mana buah?', options: ['Jeruk', 'Soda', 'Permen'] }]),
    );
    const result = await getAikoQuizzes({ grade: 3, limit: 2 });
    expect(result.ok).toBe(true);
    expect(result.data[0].options).toHaveLength(3);
    const url = global.fetch.mock.calls[0][0];
    expect(url).toContain('/open/quizzes');
    expect(url).toContain('grade=3');
    expect(url).toContain('limit=2');
  });

  test('API key salah: 401 dikembalikan sebagai error, tidak melempar', async () => {
    global.fetch.mockResolvedValue(
      mockRes(401, { error: { code: 'UNAUTHORIZED' }, message: 'API key tidak valid' }),
    );
    const result = await getAikoTopics();
    expect(result.ok).toBe(false);
    expect(result.status).toBe(401);
  });
});

describe('CekJajan', () => {
  test('quickAssessment: parameter gizi dikirim lewat query string', async () => {
    global.fetch.mockResolvedValue(mockRes(200, { level: 'B' }));
    await quickAssessment({ takaran_saji: 30, satuan_takaran: 'g', gula_g: 1, natrium_mg: 200, lemak_g: 8 });
    const url = global.fetch.mock.calls[0][0];
    expect(url).toContain('/assessments/quick');
    expect(url).toContain('gula_g=1');
    expect(url).toContain('natrium_mg=200');
  });
});

describe('loadRelatedContent (gabungan)', () => {
  test('satu API mati, dua lainnya tetap tampil', async () => {
    global.fetch.mockImplementation(async (url) => {
      if (url.includes('/articles')) return mockRes(200, { items: [{ id: 'a1', category: 'gizi' }] });
      if (url.includes('/facilities')) return mockRes(502, 'error code: 502');
      return mockRes(200, [{ id: 't1' }]);
    });
    const result = await loadRelatedContent();
    expect(result.articles.ok).toBe(true);
    expect(result.facilities.ok).toBe(false);
    expect(result.topics.ok).toBe(true);
  });

  test('semua API mati: tetap selesai tanpa melempar error', async () => {
    global.fetch.mockRejectedValue(new TypeError('Network request failed'));
    const result = await loadRelatedContent();
    expect(result.articles.ok).toBe(false);
    expect(result.facilities.ok).toBe(false);
    expect(result.topics.ok).toBe(false);
  });
});

describe('pickGiziArticles', () => {
  const articles = [
    { id: 1, category: 'gizi' },
    { id: 2, category: 'gigi' },
    { id: 3, category: 'gizi' },
    { id: 4, category: 'gizi' },
    { id: 5, category: 'gizi' },
  ];

  test('hanya mengambil kategori gizi dan membatasi jumlahnya', () => {
    const picked = pickGiziArticles(articles, 3);
    expect(picked).toHaveLength(3);
    expect(picked.every((a) => a.category === 'gizi')).toBe(true);
  });

  test('input kosong atau undefined menghasilkan array kosong', () => {
    expect(pickGiziArticles(undefined)).toEqual([]);
    expect(pickGiziArticles([])).toEqual([]);
  });
});
