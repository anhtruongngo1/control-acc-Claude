import { CheckCircle2, Clock, Search, X } from 'lucide-react';
import { monthLabel } from '../utils/format';

export default function Toolbar({
  filters,
  onChange,
  months,
  total,
  pendingRenewalCount = 0,
  renewedCount = 0,
  sellers,
  plans,
  statuses,
}) {
  const set = (key, value) => onChange({ ...filters, [key]: value });
  const hasFilter = filters.q || filters.seller || filters.plan || filters.status;

  return (
    <section className="toolbar">
      <div className="month-tabs" role="tablist" aria-label="Lọc theo tháng">
        <button
          type="button"
          role="tab"
          aria-selected={filters.month === 'all'}
          className={`month-tab ${filters.month === 'all' ? 'is-active' : ''}`}
          onClick={() => set('month', 'all')}
        >
          Tất cả <span className="count">{total}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={filters.month === 'pending-renew'}
          className={`month-tab month-tab--warn ${pendingRenewalCount > 0 ? 'has-items' : ''} ${filters.month === 'pending-renew' ? 'is-active' : ''}`}
          onClick={() => set('month', 'pending-renew')}
          title="Các acc sắp đến hạn tròn 1 tháng (<= 7 ngày) hoặc quá hạn chưa gia hạn"
        >
          <Clock size={14} />
          Chưa gia hạn <span className="count">{pendingRenewalCount}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={filters.month === 'renewed'}
          className={`month-tab month-tab--ok ${renewedCount > 0 ? 'has-items' : ''} ${filters.month === 'renewed' ? 'is-active' : ''}`}
          onClick={() => set('month', 'renewed')}
          title="Các acc đã được chuyển sang Đã gia hạn"
        >
          <CheckCircle2 size={14} />
          Đã gia hạn <span className="count">{renewedCount}</span>
        </button>
        {months.map((m) => (
          <button
            type="button"
            role="tab"
            key={m.key}
            aria-selected={filters.month === m.key}
            className={`month-tab ${filters.month === m.key ? 'is-active' : ''}`}
            onClick={() => set('month', m.key)}
          >
            {monthLabel(m.key)} <span className="count">{m.count}</span>
          </button>
        ))}
      </div>

      <div className="filters">
        <div className="input has-icon filters__search">
          <Search className="input__icon" size={18} />
          <input
            value={filters.q}
            onChange={(e) => set('q', e.target.value)}
            placeholder="Tìm tài khoản, thiết bị, thẻ ngân hàng, người bán, ghi chú…"
            aria-label="Tìm kiếm"
          />
          {filters.q && (
            <button type="button" className="input__action" onClick={() => set('q', '')} aria-label="Xoá tìm kiếm">
              <X size={16} />
            </button>
          )}
        </div>

        <select className="select" value={filters.seller} onChange={(e) => set('seller', e.target.value)} aria-label="Người bán">
          <option value="">Tất cả người bán</option>
          {sellers.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select className="select" value={filters.plan} onChange={(e) => set('plan', e.target.value)} aria-label="Gói">
          <option value="">Tất cả gói</option>
          {plans.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>

        <select className="select" value={filters.status} onChange={(e) => set('status', e.target.value)} aria-label="Tình trạng">
          <option value="">Mọi tình trạng</option>
          {statuses.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        {hasFilter && (
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => onChange({ ...filters, q: '', seller: '', plan: '', status: '' })}
          >
            Xoá lọc
          </button>
        )}
      </div>
    </section>
  );
}
