// jest.setup.js: nilai env palsu untuk tes (fetch di-mock, jadi tidak ada request sungguhan).
process.env.EXPO_PUBLIC_CEKJAJAN_URL = 'https://cekjajan.test/api';
process.env.EXPO_PUBLIC_JEJAKTUMBUH_URL = 'https://jejaktumbuh.test/api';
process.env.EXPO_PUBLIC_AIKO_URL = 'https://aiko.test/api';
process.env.EXPO_PUBLIC_AIKO_API_KEY = 'aiko_test_key';
