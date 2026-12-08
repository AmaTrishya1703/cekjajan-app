// Mode demo: data contoh di dalam aplikasi, tanpa backend dan tanpa internet.
// Aktifkan dengan EXPO_PUBLIC_USE_MOCK=true di .env (lalu `npx expo start -c`).
import { ApiError } from './client';

const wait = (ms = 250) => new Promise((r) => setTimeout(r, ms));

// Batas harian contoh (garam_g = natrium_mg x 2,5 / 1000, jadi 3 g = 1.200 mg natrium).
const limitsFor = (age) => {
  if (age >= 4 && age <= 6) {
    return {
      gula_g: 35,
      garam_g: 2.25,
      lemak_g: 50,
    };
  }

  if (age >= 7 && age <= 9) {
    return {
      gula_g: 41,
      garam_g: 2.5,
      lemak_g: 55,
    };
  }

  if (age >= 10 && age <= 12) {
    return {
      gula_g: 47.5,
      garam_g: 3.25,
      lemak_g: 65,
    };
  }

  throw new ApiError(
    400,
    'bad_request',
    'Usia anak harus antara 4 sampai 12 tahun.'
  );
};

const LABEL = { A: 'Sangat baik', B: 'Baik', C: 'Hati-hati', D: 'Batasi' };
const SARAN = {
  A: 'Pilihan yang baik.',
  B: 'Pilihan yang cukup baik.',
  C: 'Konsumsi dengan bijak dan pertimbangkan alternatif yang lebih rendah.',
  D: 'Sebaiknya dibatasi.',
};

const catalog = {
  p1: { id: 'p1', nama: 'Biskuit Cokelat', level: 'C', nutrisi: { takaran_saji: 40, satuan_takaran: 'g', gula_g: 12, natrium_mg: 180, lemak_g: 7 } },
  p2: { id: 'p2', nama: 'Susu Cokelat Kotak', level: 'B', nutrisi: { takaran_saji: 200, satuan_takaran: 'ml', gula_g: 9, natrium_mg: 240, lemak_g: 11 } },
  p3: { id: 'p3', nama: 'Yogurt Plain Cup', level: 'A', nutrisi: { takaran_saji: 100, satuan_takaran: 'g', gula_g: 4, natrium_mg: 60, lemak_g: 3 } },
  p4: { id: 'p4', nama: 'Keripik Kentang', level: 'D', nutrisi: { takaran_saji: 30, satuan_takaran: 'g', gula_g: 1, natrium_mg: 200, lemak_g: 10 } },
  p5: { id: 'p5', nama: 'Roti Isi Cokelat', level: 'C', nutrisi: { takaran_saji: 60, satuan_takaran: 'g', gula_g: 11, natrium_mg: 210, lemak_g: 8 } },
};
const barcodes = { '8999999000011': 'p1', '8999999000028': 'p2', '8999999000035': 'p3' };

const ggl = (n, servings = 1) => ({
  gula_g: Number((n.gula_g * servings).toFixed(4)),
  garam_g: Number(
    ((n.natrium_mg * servings) / 400).toFixed(4)
  ),
  lemak_g: Number((n.lemak_g * servings).toFixed(4)),
});

const LEVELS = ['A', 'B', 'C', 'D'];

const PENANDA = {
  A: {
    level: 'A',
    skala: 1,
    ikon: 'sangat_baik',
    label: 'Sangat baik',
    warna: 'hijau_tua',
  },
  B: {
    level: 'B',
    skala: 2,
    ikon: 'baik',
    label: 'Baik',
    warna: 'hijau_muda',
  },
  C: {
    level: 'C',
    skala: 3,
    ikon: 'hati_hati',
    label: 'Hati-hati',
    warna: 'kuning',
  },
  D: {
    level: 'D',
    skala: 4,
    ikon: 'batasi',
    label: 'Batasi',
    warna: 'merah',
  },
};

const levelPerZat = (n) => {
  const factor = 100 / n.takaran_saji;

  const classify = (value, a, b, c) => {
    if (value < a) return 'A';
    if (value < b) return 'B';
    if (value <= c) return 'C';
    return 'D';
  };

  return {
    gula: classify(n.gula_g * factor, 0.5, 6, 12.5),
    garam: classify(n.natrium_mg * factor, 5, 120, 500),
    lemak: classify(n.lemak_g * factor, 0.5, 3, 17),
  };
};

const levelFor = (n) => {
  const perZat = levelPerZat(n);

  return Object.values(perZat).reduce(
    (worst, current) =>
      LEVELS.indexOf(current) > LEVELS.indexOf(worst)
        ? current
        : worst,
    'A'
  );
};

const state = { kids: [], consumptions: [], seq: 100 };

const ago = (days, h, m) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
};

const seed = () => {
  state.kids = [
    { id: 'c1', name: 'Aisyah', age: 8 },
    { id: 'c2', name: 'Raka', age: 5 },
  ];
  const rows = [
    ['p2', 0, 10, 20], ['p1', 0, 8, 45],
    ['p4', 1, 16, 45], ['p5', 1, 13, 30], ['p3', 1, 9, 5],
  ];
  state.consumptions = rows.map(([pid, days, h, m], i) => ({
    id: `k${i}`, child_id: 'c1', product_id: pid, jumlah_sajian: 1, waktu_konsumsi: ago(days, h, m),
  }));
};
seed();

const wibDay = (iso) => new Date(Date.parse(iso) + 7 * 3600 * 1000).toISOString().slice(0, 10);

const toItem = (c) => {
  const p = catalog[c.product_id];

  if (!p) return c;

  return {
    ...c,
    ggl: ggl(p.nutrisi, c.jumlah_sajian),
    produk: {
      id: p.id,
      nama: p.nama,
      nutrisi: p.nutrisi,
    },
    nutri_level: levelFor(p.nutrisi),
  };
};

const assessmentFor = (n, servings, child, produk) => {
  const limits = limitsFor(child.age);

  const perZat = levelPerZat(n);
  const level = levelFor(n);

  const one = ggl(n, 1);

  const worstLabel = LABEL[level];

  const kata = {
    A: 'sangat rendah',
    B: 'rendah',
    C: 'sedang',
    D: 'tinggi',
  };

  const ringkasan =
  `Gula ${kata[perZat.gula]}, ` +
  `garam ${kata[perZat.garam]}, ` +
  `lemak ${kata[perZat.lemak]}. ${SARAN[level]}`;

  return {
    sumber_data: produk ? 'katalog' : 'input_langsung',

    produk,

    nutri_level: level,

    penanda: PENANDA[level],

    penanda_zat: {
      gula: PENANDA[perZat.gula],
      garam: PENANDA[perZat.garam],
      lemak: PENANDA[perZat.lemak],
    },

    ringkasan,

    ggl_per_sajian: one,

    dampak_jatah_harian: {
      gula_g: Number(
        ((one.gula_g * servings / limits.gula_g) * 100).toFixed(1)
      ),
      garam_g: Number(
        ((one.garam_g * servings / limits.garam_g) * 100).toFixed(1)
      ),
      lemak_g: Number(
        ((one.lemak_g * servings / limits.lemak_g) * 100).toFixed(1)
      ),
    },

    disclaimer:
      'Hasil berupa perkiraan, bukan diagnosis atau pengganti saran tenaga kesehatan.',

    dinilai_pada: new Date().toISOString(),
  };
};

// ---------- API palsu (bentuk sama dengan cekjajan.js) ----------

export const apiRegister = async () => { await wait(); return { role: 'orang_tua' }; };

export const apiLogin = async (email) => {
  await wait();
  const nama = email.split('@')[0].replace(/[._]/g, ' ');
  return { token: 'mock-token', user: { nama: nama.charAt(0).toUpperCase() + nama.slice(1), email } };
};

export const apiListChildren = async () => { await wait(100); return [...state.kids]; };

export const apiCreateChild = async (token, name, age) => {
  await wait();
  const kid = { id: `c${++state.seq}`, name, age };
  state.kids.push(kid);
  return kid;
};

export const apiDailyQuota = async (token, childId) => {
  await wait(100);
  const kid = state.kids.find((k) => k.id === childId);
  const batas = limitsFor(kid.age);
  const terpakai = { gula_g: 0, garam_g: 0, lemak_g: 0 };
  const today = wibDay(new Date().toISOString());
  state.consumptions
    .filter((c) => c.child_id === childId && wibDay(c.waktu_konsumsi) === today)
    .forEach((c) => {
      const g = toItem(c).ggl;
      Object.keys(terpakai).forEach((k) => { terpakai[k] += g[k]; });
    });
  return { batas, terpakai };
};

export const apiListConsumptions = async (token, childId, date) => {
  await wait(100);
  return state.consumptions
    .filter((c) => c.child_id === childId && wibDay(c.waktu_konsumsi) === date)
    .map(toItem);
};

export const apiCreateProduct = async (token, product) => {
  await wait();
  const id = `p${++state.seq}`;
  catalog[id] = { id, nama: product.nama, level: 'C', nutrisi: product.nutrisi };
  return { id, nama: product.nama, nutrisi: product.nutrisi };
};

export const apiAssess = async (token, body) => {
  await wait(400);

  const child = state.kids.find(
    (k) => k.id === body.child_id
  );

  if (!child) {
    throw new ApiError(
      404,
      'not_found',
      'Profil anak tidak ditemukan.'
    );
  }

  if (body.barcode) {
    const productId = barcodes[body.barcode];
    const p = catalog[productId];

    if (!p) {
      throw new ApiError(
        404,
        'not_found',
        'Produk dengan barcode ini tidak ditemukan.'
      );
    }

    return assessmentFor(
      p.nutrisi,
      body.jumlah_sajian ?? 1,
      child,
      {
        id: p.id,
        nama: p.nama,
        nutrisi: p.nutrisi,
      }
    );
  }

  if (body.nutrisi) {
    return assessmentFor(
      body.nutrisi,
      body.jumlah_sajian ?? 1,
      child,
      null
    );
  }

  throw new ApiError(
    400,
    'bad_request',
    'Barcode atau nutrisi harus diisi.'
  );
};

export const apiCreateConsumption = async (token, childId, productId, servings) => {
  await wait();
  state.consumptions.push({
    id: `k${++state.seq}`, child_id: childId, product_id: productId,
    jumlah_sajian: servings, waktu_konsumsi: new Date().toISOString(),
  });
  return { ok: true };
};
