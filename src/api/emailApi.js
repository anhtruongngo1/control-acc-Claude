/**
 * Kết nối trang Quản lý Email <-> Apps Script <-> tab "test mail" trong Google Sheet.
 * Dùng chung VITE_APPS_SCRIPT_URL và VITE_API_TOKEN trong .env.
 */

const BASE_URL = (import.meta.env.VITE_APPS_SCRIPT_URL || '').trim();
const TOKEN = (import.meta.env.VITE_API_TOKEN || '').trim();

export const IS_DEMO = !BASE_URL;

const EMPTY_META = {
  statuses: ['Đang hoạt động', 'Chưa dùng', 'Tạm khóa', 'Đã hủy'],
  registrars: [],
};

export function normalizeEmail(o = {}) {
  const str = (v) => (v == null ? '' : String(v));
  return {
    id: o.id,
    email: str(o.email).trim(),
    password2fa: str(o.password2fa),
    claudeDate: str(o.claudeDate).trim(),
    status: str(o.status).trim() || 'Đang hoạt động',
    note: str(o.note),
    registrar: str(o.registrar).trim(),
  };
}

function uniqueList(...lists) {
  const seen = new Set();
  const out = [];
  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const raw of list) {
      const v = String(raw || '').trim();
      if (v && !seen.has(v)) {
        seen.add(v);
        out.push(v);
      }
    }
  }
  return out;
}

function buildMeta(items, rawMeta = {}) {
  return {
    statuses: uniqueList(rawMeta.statuses, EMPTY_META.statuses, items.map((a) => a.status)),
    registrars: uniqueList(rawMeta.registrars, items.map((a) => a.registrar)),
  };
}

// ---------------- Google Apps Script ----------------

async function request(method, payload = {}) {
  let res;
  try {
    if (method === 'GET') {
      const qs = new URLSearchParams({ ...payload, token: TOKEN });
      res = await fetch(`${BASE_URL}?${qs}`);
    } else {
      res = await fetch(BASE_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ ...payload, token: TOKEN }),
      });
    }
  } catch {
    throw new Error('Không kết nối được Apps Script. Kiểm tra lại VITE_APPS_SCRIPT_URL và mạng.');
  }

  if (!res.ok) throw new Error(`Apps Script trả về lỗi HTTP ${res.status}`);

  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error('Apps Script không trả về JSON. Kiểm tra quyền truy cập "Bất kỳ ai" hoặc deploy lại phiên bản mới.');
  }
  if (!json.ok) {
    if (String(json.error || '').includes('Action không hợp lệ')) {
      throw new Error(
        'Apps Script trên Google Sheet chưa được cập nhật phiên bản mới (thiếu action email_list). Hãy dán lại Code.gs rồi Triển khai → Quản lý các tùy chọn triển khai → Phiên bản mới.',
      );
    }
    throw new Error(json.error || 'Lỗi không xác định từ Apps Script');
  }
  return json.data;
}

const remoteApi = {
  list: async () => {
    const data = await request('GET', { action: 'email_list' });
    const rawItems = Array.isArray(data) ? data : data?.items || [];
    const items = rawItems.map(normalizeEmail);
    return { items, meta: buildMeta(items, Array.isArray(data) ? {} : data?.meta) };
  },
  create: async (data) => normalizeEmail(await request('POST', { action: 'email_create', data })),
  update: async (id, data) => normalizeEmail(await request('POST', { action: 'email_update', id, data })),
  remove: async (id) => request('POST', { action: 'email_delete', id }),
};

// ---------------- DEMO (localStorage) ----------------

const DEMO_KEY = 'quan-ly-email:demo-data:v1';
const wait = (ms = 200) => new Promise((r) => setTimeout(r, ms));

function demoSeed() {
  return [
    {
      id: 1,
      email: 'claude.mail1@gmail.com',
      password2fa: 'Pass@123 | JBSWY3DPEHPK3PXP',
      claudeDate: '2026-12-01',
      status: 'Đang hoạt động',
      note: 'Mail test Claude Pro',
      registrar: 'Trường',
    },
    {
      id: 2,
      email: 'claude.mail2@gmail.com',
      password2fa: 'Pass@456 | KZXW6YTBOI======',
      claudeDate: '',
      status: 'Chưa dùng',
      note: 'Mới tạo',
      registrar: 'Cường',
    },
  ].map(normalizeEmail);
}

function demoLoad() {
  try {
    const raw = localStorage.getItem(DEMO_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* ignore */
  }
  const seed = demoSeed();
  demoSave(seed);
  return seed;
}

function demoSave(list) {
  localStorage.setItem(DEMO_KEY, JSON.stringify(list));
}

const demoApi = {
  async list() {
    await wait();
    const items = demoLoad().map(normalizeEmail);
    return { items, meta: buildMeta(items) };
  },
  async create(data) {
    await wait();
    if (!String(data.email || '').trim()) throw new Error('Tên mail không được để trống');
    const list = demoLoad();
    const id = list.reduce((m, a) => Math.max(m, Number(a.id) || 0), 0) + 1;
    const item = normalizeEmail({ ...data, id });
    demoSave([...list, item]);
    return item;
  },
  async update(id, patch) {
    await wait();
    const list = demoLoad();
    const i = list.findIndex((a) => String(a.id) === String(id));
    if (i < 0) throw new Error(`Không tìm thấy email có ID ${id}`);
    list[i] = normalizeEmail({ ...list[i], ...patch, id: list[i].id });
    demoSave(list);
    return list[i];
  },
  async remove(id) {
    await wait();
    demoSave(demoLoad().filter((a) => String(a.id) !== String(id)));
    return { id };
  },
};

export const emailApi = IS_DEMO ? demoApi : remoteApi;
