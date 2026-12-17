/**
 * Kết nối web <-> Google Apps Script (Web App) <-> Google Sheet.
 * Nếu chưa cấu hình VITE_APPS_SCRIPT_URL thì dùng chế độ DEMO (lưu localStorage).
 */

const BASE_URL = (import.meta.env.VITE_APPS_SCRIPT_URL || '').trim();
const TOKEN = (import.meta.env.VITE_API_TOKEN || '').trim();

export const IS_DEMO = !BASE_URL;

const EMPTY_META = {
  hasSaleDate: false,
  plans: ['Pro', 'Max', 'Ultra'],
  statuses: ['Đang hoạt động', 'Tạm khóa'],
  devices: [],
  sellers: [],
};

export function normalizeAccount(o = {}) {
  const str = (v) => (v == null ? '' : String(v));
  return {
    id: o.id,
    saleDate: str(o.saleDate).trim(),
    plan: str(o.plan).trim() || 'Pro',
    price: Number(o.price) || 0,
    commission: Number(o.commission) || 0,
    account: str(o.account ?? o.email).trim(),
    password: str(o.password),
    device: str(o.device).trim(),
    bankCard: str(o.bankCard).trim(),
    seller: str(o.seller).trim(),
    commissionPaid: Boolean(o.commissionPaid),
    cancelled: Boolean(o.cancelled),
    status: str(o.status).trim() || 'Đang hoạt động',
    bankBill: str(o.bankBill).trim(),
    gmailBill: str(o.gmailBill).trim(),
    renewed: Boolean(o.renewed),
    renewedAt: Boolean(o.renewed) ? str(o.renewedAt).trim() : '',
    note: str(o.note),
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
    hasSaleDate: Boolean(rawMeta.hasSaleDate),
    plans: uniqueList(rawMeta.plans, EMPTY_META.plans, items.map((a) => a.plan)),
    statuses: uniqueList(rawMeta.statuses, EMPTY_META.statuses, items.map((a) => a.status)),
    devices: uniqueList(rawMeta.devices, items.map((a) => a.device)),
    sellers: uniqueList(rawMeta.sellers, items.map((a) => a.seller)),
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
      // text/plain để trình duyệt KHÔNG gửi preflight OPTIONS (Apps Script không hỗ trợ)
      res = await fetch(BASE_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ ...payload, token: TOKEN }),
      });
    }
  } catch {
    throw new Error(
      'Không kết nối được Apps Script. Kiểm tra VITE_APPS_SCRIPT_URL (phải kết thúc bằng /exec), quyền truy cập "Bất kỳ ai" và mạng.',
    );
  }

  if (!res.ok) throw new Error(`Apps Script trả về lỗi HTTP ${res.status}`);

  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error('Apps Script không trả về JSON. Có thể URL sai, hoặc Web App chưa để quyền "Bất kỳ ai".');
  }
  if (!json.ok) {
    if (String(json.error || '').includes('Action không hợp lệ') && payload.action === 'upload_bill') {
      throw new Error(
        'Apps Script trên Google Sheet chưa được cập nhật tính năng tải ảnh Bill. Hãy dán lại file apps-script/Code.gs vào Apps Script rồi Triển khai → Quản lý các tùy chọn triển khai → Phiên bản mới.',
      );
    }
    throw new Error(json.error || 'Lỗi không xác định từ Apps Script');
  }
  return json.data;
}

const remoteApi = {
  list: async () => {
    const data = await request('GET', { action: 'list' });
    const rawItems = Array.isArray(data) ? data : data?.items || [];
    const items = rawItems.map(normalizeAccount);
    return { items, meta: buildMeta(items, Array.isArray(data) ? {} : data?.meta) };
  },
  create: async (data) => normalizeAccount(await request('POST', { action: 'create', data })),
  update: async (id, data) => normalizeAccount(await request('POST', { action: 'update', id, data })),
  remove: async (id) => request('POST', { action: 'delete', id }),
  uploadBill: async ({ base64, mimeType, fileName, kind, account }) =>
    request('POST', { action: 'upload_bill', base64, mimeType, fileName, kind, account }),
};

// ---------------- DEMO (localStorage) ----------------

const DEMO_KEY = 'quan-ly-acc:demo-data:v3';
const wait = (ms = 200) => new Promise((r) => setTimeout(r, ms));

function demoSeed() {
  return [
    {
      id: 1,
      plan: 'Pro',
      price: 0,
      commission: 0,
      account: 'demo.user1@gmail.com',
      password: '@DemoPassword1',
      device: '12 pro max',
      bankCard: 'Tech - 4780000000000001',
      seller: 'Trường',
      commissionPaid: false,
      cancelled: false,
      status: 'Đang hoạt động',
      note: 'ĐK: 2026-11-14',
    },
    {
      id: 2,
      plan: 'Max',
      price: 800000,
      commission: 800000,
      account: 'demo.user2@gmail.com',
      password: '@DemoPassword2',
      device: 'IP X',
      bankCard: 'MB - 4089000000000002',
      seller: 'Đth mẹ',
      commissionPaid: false,
      cancelled: false,
      status: 'Tạm khóa',
      note: 'ĐK: 2026-11-17',
    },
    {
      id: 3,
      plan: 'Ultra',
      price: 800000,
      commission: 800000,
      account: 'demo.user3@gmail.com',
      password: '@DemoPassword3',
      device: 'IP12PRO',
      bankCard: 'Tech',
      seller: 'Cường',
      commissionPaid: true,
      cancelled: false,
      status: 'Đang hoạt động',
      note: 'ĐK: 2026-11-20',
    },
  ].map(normalizeAccount);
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
    const items = demoLoad().map(normalizeAccount);
    return { items, meta: buildMeta(items) };
  },
  async create(data) {
    await wait();
    if (!String(data.account || '').trim()) throw new Error('Tài khoản không được để trống');
    const list = demoLoad();
    const id = list.reduce((m, a) => Math.max(m, Number(a.id) || 0), 0) + 1;
    const item = normalizeAccount({ ...data, id });
    demoSave([...list, item]);
    return item;
  },
  async update(id, patch) {
    await wait();
    const list = demoLoad();
    const i = list.findIndex((a) => String(a.id) === String(id));
    if (i < 0) throw new Error(`Không tìm thấy acc có ID ${id}`);
    const nextPatch = { ...patch };
    if (nextPatch.renewed === true && !list[i].renewed && !nextPatch.renewedAt) {
      const d = new Date();
      nextPatch.renewedAt = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    } else if (nextPatch.renewed === false) {
      nextPatch.renewedAt = '';
    }
    list[i] = normalizeAccount({ ...list[i], ...nextPatch, id: list[i].id });
    demoSave(list);
    return list[i];
  },
  async remove(id) {
    await wait();
    demoSave(demoLoad().filter((a) => String(a.id) !== String(id)));
    return { id };
  },
  async uploadBill({ dataUrl, base64, mimeType }) {
    await wait(250);
    const url = dataUrl || `data:${mimeType || 'image/jpeg'};base64,${base64}`;
    return { url };
  },
};

export const api = IS_DEMO ? demoApi : remoteApi;
