const numberFormat = new Intl.NumberFormat('vi-VN');
const pad = (n) => String(n).padStart(2, '0');

/** 200000 -> "200.000" */
export const formatNumber = (n) => numberFormat.format(Number(n) || 0);

/** 200000 -> "200.000đ" */
export const formatMoney = (n) => `${formatNumber(n)}đ`;

/** 200000 -> "200k", 1500000 -> "1.5tr" */
export function formatShortMoney(n) {
  const v = Number(n) || 0;
  if (v >= 1_000_000) return `${+(v / 1_000_000).toFixed(1)}tr`;
  if (v >= 1000) return `${Math.round(v / 1000)}k`;
  return String(v);
}

/** Nhận Date | "yyyy-MM-dd" | "dd/MM/yyyy" | ISO | hoặc trích ngày trong "ĐK: 2026-11-14". */
export function parseDate(value) {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  const s = String(value).trim();
  let m = s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
  m = s.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/);
  if (m) return new Date(+m[3], +m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0));
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Lấy ngày đại diện của acc: ưu tiên saleDate, nếu trống thì trích từ note (vd "ĐK: 2026-11-14"). */
export function accountDate(acc) {
  return parseDate(acc?.saleDate) || parseDate(acc?.note);
}

/** -> "14/11/2026" */
export function formatDate(value) {
  const d = parseDate(value);
  if (!d) return value ? String(value) : '';
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

/** Giá trị cho <input type="date"> : "2026-11-14" */
export function toInputDate(value) {
  const d = parseDate(value) || new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** -> "2026-11" (dùng để lọc theo tháng) */
export function monthKey(value) {
  const d = value instanceof Date ? value : parseDate(value);
  return d ? `${d.getFullYear()}-${pad(d.getMonth() + 1)}` : 'unknown';
}

/** "2026-11" -> "Tháng 11/2026" */
export function monthLabel(key) {
  if (key === 'unknown') return 'Không rõ ngày';
  const [y, m] = key.split('-');
  return `Tháng ${Number(m)}/${y}`;
}

/** Cộng đúng 1 tháng theo lịch (vd 31/01 -> 28/02, 14/11 -> 14/12). */
export function addOneMonth(date) {
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const maxDay = new Date(y, m + 1, 0).getDate();
  return new Date(y, m, Math.min(date.getDate(), maxDay));
}

/**
 * Số ngày còn lại tới mốc tròn 1 tháng (tính theo ngày local).
 * 0 = tròn đúng hôm nay, 1..7 = còn 1..7 ngày, <0 = đã qua, >7 = chưa tới, null = không rõ ngày.
 */
export function daysUntilOneMonth(acc, now = new Date()) {
  const reg = accountDate(acc);
  if (!reg) return null;
  const target = addOneMonth(reg);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

/** True nếu acc còn từ 0 đến 7 ngày nữa là tròn 1 tháng. */
export function isNearOneMonth(acc, windowDays = 7, now = new Date()) {
  const days = daysUntilOneMonth(acc, now);
  return days !== null && days >= 0 && days <= windowDays;
}

/**
 * True nếu acc thuộc diện "Chưa gia hạn":
 * chưa đánh dấu đã gia hạn, chưa huỷ gói, và còn <= 7 ngày tới mốc tròn 1 tháng (hoặc đã quá hạn).
 */
export function isPendingRenewal(acc, windowDays = 7, now = new Date()) {
  if (!acc || acc.renewed || acc.cancelled) return false;
  const days = daysUntilOneMonth(acc, now);
  return days !== null && days <= windowDays;
}

/** Hiển thị ngày ĐK/bán gọn gàng cho bảng (ưu tiên saleDate, fallback ngày trích trong note). */
export function formatAccountDate(acc) {
  const d = accountDate(acc);
  return d ? formatDate(d) : '';
}
