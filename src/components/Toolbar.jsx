import { Clock, Search, X } from 'lucide-react';
import { monthLabel } from '../utils/format';

export default function Toolbar({ filters, onChange, months, total, nearOneMonthCount = 0, sellers, plans, statuses }) {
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
          aria-selected={filters.month === 'near-1m'}
          className={`month-tab month-tab--warn ${nearOneMonthCount > 0 ? 'has-items' : ''} ${filters.month === 'near-1m' ? 'is-active' : ''}`}
          onClick={() => set('month', 'near-1m')}
          title="Các acc còn trong vòng 7 ngày sắp tròn 1 tháng"
        >
          <Clock size={14} />
          Sắp tròn 1 tháng <span className="count">{nearOneMonthCount}</span>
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
