import { CircleCheck, CirclePause, CircleX, Crown, Gem, ShieldAlert, Tag, Zap } from 'lucide-react';

/** Danh sách gói mặc định kèm giá/hoa hồng gợi ý khi thêm acc mới. */
export const PLANS = [
  { id: 'Pro', price: 200000, commission: 200000, icon: Zap, tone: 'blue' },
  { id: 'Max', price: 800000, commission: 800000, icon: Gem, tone: 'violet' },
  { id: 'Ultra', price: 800000, commission: 800000, icon: Crown, tone: 'orange' },
];

export const DEFAULT_STATUSES = [
  { id: 'Đang hoạt động', icon: CircleCheck, tone: 'green' },
  { id: 'Tạm khóa', icon: CirclePause, tone: 'orange' },
];

export function getPlan(id) {
  const found = PLANS.find((p) => p.id.toLowerCase() === String(id || '').toLowerCase());
  if (found) return found;
  return { id: id || 'Pro', price: 0, commission: 0, icon: Tag, tone: 'gray' };
}

export function getStatus(id) {
  const label = String(id || '').trim();
  const norm = label.toLowerCase();
  const preset = DEFAULT_STATUSES.find((s) => s.id.toLowerCase() === norm);
  if (preset) return preset;
  if (norm.includes('hoạt động') || norm.includes('hoat dong') || norm.includes('sống') || norm.includes('active')) {
    return { id: label, icon: CircleCheck, tone: 'green' };
  }
  if (norm.includes('chưa') || norm.includes('chua') || norm.includes('mới') || norm.includes('moi') || norm.includes('trống')) {
    return { id: label, icon: ShieldAlert, tone: 'blue' };
  }
  if (norm.includes('sắp') || norm.includes('sap') || norm.includes('kháng') || norm.includes('chờ')) {
    return { id: label, icon: CirclePause, tone: 'amber' };
  }
  if (norm.includes('tạm') || norm.includes('tam')) {
    return { id: label, icon: CirclePause, tone: 'orange' };
  }
  if (norm.includes('khóa') || norm.includes('khoa') || norm.includes('chết') || norm.includes('hủy') || norm.includes('huỷ') || norm.includes('hết')) {
    return { id: label, icon: CircleX, tone: 'red' };
  }
  return { id: label || 'Khác', icon: ShieldAlert, tone: 'gray' };
}

export function isActiveStatus(status) {
  const norm = String(status || '').trim().toLowerCase();
  return norm.includes('hoạt động') || norm.includes('hoat dong') || norm === 'sống' || norm === 'active';
}

export const DEFAULT_SELLER = (import.meta.env.VITE_DEFAULT_SELLER || '').trim();
