// Tes API kelompok lain di ApiService: JejakTumbuh (artikel, fasilitas) dan aiko (topik, kuis).
// fetch ditiru, jadi tes ini tidak memakai internet dan tidak butuh API hidup.

import {
  ApiError,
  JejakTumbuhApi,
  AikoApi,
  filterArticlesByCategory,
  __clearPartnerCache,
} from '../ApiService';

// Respons palsu. Body berupa teks, sama seperti balasan Cloudflare 502 yang bukan JSON.
const res = (status, body) => ({
  ok: status >= 200 && status < 300,
  status,
  text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
});

beforeEach(() => {
  global.fetch = jest.fn();
  __clearPartnerCache();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('JejakTumbuhApi: API mati', () => {
  test('server membalas 502 teks biasa: ok false, tidak melempar error', async () => {
    global.fetch.mockResolvedValue(res(502, 'error code: 502'));
    const result = await JejakTumbuhApi.getFacilities();
    expect(result.ok).toBe(false);
    expect(result.data).toEqual([]);
    expect(result.error).toBeInstanceOf(ApiError);
    expect(result.error.status).toBe(502);
  });

  test('timeout: permintaan yang menggantung dibatalkan', async () => {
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
    const pending = JejakTumbuhApi.getArticles();
    jest.advanceTimersByTime(15000);
    const result = await pending;
    expect(result.ok).toBe(false);
    expect(result.error.type).toBe('timeout');
  });
});

describe('AikoApi', () => {
  test('getTopics mengirim header X-API-Key ke /open/topics', async () => {
    global.fetch.mockResolvedValue(res(200, [{ id: 't1', name: 'sayur-buah' }]));
    const result = await AikoApi.getTopics();
    expect(result.ok).toBe(true);
    expect(result.data).toHaveLength(1);
    const [url, options] = global.fetch.mock.calls[0];
    expect(url).toContain('/open/topics');
    expect(options.headers).toHaveProperty('X-API-Key');
  });

  test('getQuizzes mengirim grade dan limit, dan membaca array soal', async () => {
    global.fetch.mockResolvedValue(
      res(200, [{ id: 'q1', text: 'Mana buah?', options: ['Jeruk', 'Soda', 'Permen'] }]),
    );
    const result = await AikoApi.getQuizzes({ grade: 3, limit: 2 });
    expect(result.ok).toBe(true);
    expect(result.data[0].options).toHaveLength(3);
    const url = global.fetch.mock.calls[0][0];
    expect(url).toContain('/open/quizzes');
    expect(url).toContain('grade=3');
    expect(url).toContain('limit=2');
  });

  test('API key salah: 401 menjadi ok false tanpa melempar error', async () => {
    global.fetch.mockResolvedValue(res(401, { error: { message: 'API key tidak valid.' } }));
    const result = await AikoApi.getTopics();
    expect(result.ok).toBe(false);
    expect(result.error.status).toBe(401);
    expect(result.error.message).toBe('API key tidak valid.');
  });

  test('aiko mati tetapi ada cache: soal terakhir tetap dipakai', async () => {
    global.fetch.mockResolvedValueOnce(res(200, [{ id: 'q1', text: 'Soal', options: ['a', 'b'] }]));
    await AikoApi.getQuizzes({ grade: 3, limit: 1 });
    global.fetch.mockRejectedValueOnce(new TypeError('Network request failed'));
    const result = await AikoApi.getQuizzes({ grade: 3, limit: 1 });
    expect(result).toMatchObject({ ok: true, fromCache: true });
    expect(result.data).toHaveLength(1);
    expect(result.error.type).toBe('network');
  });

  test('checkQuizAnswer mengirim questionId dan chosenIndex (angka) lewat POST', async () => {
    global.fetch.mockResolvedValue(
      res(200, { isCorrect: true, correctIndex: 0, explanation: 'Jeruk adalah buah yang segar.' }),
    );
    const result = await AikoApi.checkQuizAnswer({
      questionId: 'q_sayur-buah-setiap-hari_3',
      chosenIndex: 0,
    });
    expect(result.ok).toBe(true);
    expect(result.data.isCorrect).toBe(true);
    const [url, options] = global.fetch.mock.calls[0];
    expect(url).toContain('/open/quizzes/check');
    expect(options.method).toBe('POST');
    expect(options.headers).toHaveProperty('X-API-Key');
    expect(JSON.parse(options.body)).toEqual({
      questionId: 'q_sayur-buah-setiap-hari_3',
      chosenIndex: 0,
    });
  });

  test('checkQuizAnswer: jawaban salah mengembalikan isCorrect false dan indeks yang benar', async () => {
    global.fetch.mockResolvedValue(
      res(200, { isCorrect: false, correctIndex: 0, explanation: 'Jeruk adalah buah yang segar.' }),
    );
    const result = await AikoApi.checkQuizAnswer({ questionId: 'q1', chosenIndex: 1 });
    expect(result.ok).toBe(true);
    expect(result.data.isCorrect).toBe(false);
    expect(result.data.correctIndex).toBe(0);
  });

  test('checkQuizAnswer: VALIDATION_ERROR menjadi ok false, tidak melempar error', async () => {
    global.fetch.mockResolvedValue(
      res(400, { error: { code: 'VALIDATION_ERROR', message: 'Data pemeriksaan jawaban tidak valid.' } }),
    );
    const result = await AikoApi.checkQuizAnswer({ questionId: 'x', chosenIndex: 'a' });
    expect(result.ok).toBe(false);
    expect(result.error.status).toBe(400);
  });
});

describe('Gabungan layar hasil (satu API mati, yang lain tetap tampil)', () => {
  const load = () =>
    Promise.all([JejakTumbuhApi.getArticles(), JejakTumbuhApi.getFacilities(), AikoApi.getTopics()]);

  test('fasilitas membalas 502: artikel dan topik tetap sukses', async () => {
    global.fetch.mockImplementation(async (url) => {
      if (url.includes('/articles')) return res(200, { items: [{ id: 'a1', category: 'gizi' }] });
      if (url.includes('/facilities')) return res(502, 'error code: 502');
      return res(200, [{ id: 't1' }]);
    });
    const [articles, facilities, topics] = await load();
    expect(articles.ok).toBe(true);
    expect(facilities.ok).toBe(false);
    expect(topics.ok).toBe(true);
  });

  test('semua API mati: tetap selesai tanpa melempar error', async () => {
    global.fetch.mockRejectedValue(new TypeError('Network request failed'));
    const [articles, facilities, topics] = await load();
    expect(articles.ok).toBe(false);
    expect(facilities.ok).toBe(false);
    expect(topics.ok).toBe(false);
  });
});

describe('filterArticlesByCategory', () => {
  const list = [
    { id: 1, category: 'gizi' },
    { id: 2, category: 'gigi' },
    { id: 3, category: 'gizi' },
  ];

  test('hanya mengambil kategori gizi', () => {
    expect(filterArticlesByCategory(list, 'gizi').map((a) => a.id)).toEqual([1, 3]);
  });

  test('tanpa kategori mengembalikan semua artikel', () => {
    expect(filterArticlesByCategory(list)).toHaveLength(3);
  });
});