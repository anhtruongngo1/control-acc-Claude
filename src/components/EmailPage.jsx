import { useMemo, useState } from 'react';
import { CalendarCheck, CircleCheck, CirclePause, Mail, Search, TriangleAlert, X } from 'lucide-react';
import { DEFAULT_SELLER, isActiveStatus } from '../config';
import { monthKey, monthLabel } from '../utils/format';
import EmailFormModal from './EmailFormModal';
import EmailTable from './EmailTable';

const LAST_REGISTRAR_KEY = 'quan-ly-email:last-registrar';
const EMPTY_FILTERS = { month: 'all', q: '', registrar: '', status: '' };

export default function EmailPage({ emailStore, modal, setModal, onNotify }) {
  const { emails, meta, loading, error, refresh, create, update, remove } = emailStore;
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [sortDir, setSortDir] = useState('asc');

  const setFilter = (key, value) => setFilters((f) => ({ ...f, [key]: value }));
  const hasFilter = filters.q || filters.registrar || filters.status;

  const months = useMemo(() => {
    const counts = new Map();
    emails.forEach((e) => {
      const k = monthKey(e.claudeDate);
      counts.set(k, (counts.get(k) || 0) + 1);
    });
    return [...counts.entries()]
      .map(([key, count]) => ({ key, count }))
      .sort((a, b) => (a.key === 'unknown') - (b.key === 'unknown') || b.key.localeCompare(a.key));
  }, [emails]);

  const registrars = useMemo(
    () => [...new Set([...meta.registrars, ...emails.map((e) => e.registrar.trim()).filter(Boolean)])].sort((a, b) => a.localeCompare(b, 'vi')),
    [emails, meta.registrars],
  );

  const filtered = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    const list = emails.filter((item) => {
      if (filters.month !== 'all' && monthKey(item.claudeDate) !== filters.month) return false;
      if (filters.registrar && item.registrar.trim() !== filters.registrar) return false;
      if (filters.status && item.status !== filters.status) return false;
      if (q) {
        const haystack = [item.id, item.email, item.password2fa, item.claudeDate, item.status, item.note, item.registrar]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
    const dir = sortDir === 'desc' ? -1 : 1;
    return list.sort((x, y) => dir * ((Number(x.id) || 0) - (Number(y.id) || 0)));
  }, [emails, filters, sortDir]);

  const stats = useMemo(
    () =>
      filtered.reduce(
        (s, item) => {
          s.count += 1;
          if (isActiveStatus(item.status)) s.active += 1;
          else s.inactive += 1;
          if (item.claudeDate) s.usedClaude += 1;
          else s.unusedClaude += 1;
          return s;
        },
        { count: 0, active: 0, inactive: 0, usedClaude: 0, unusedClaude: 0 },
      ),
    [filtered],
  );

  const handleSubmit = async (data) => {
    if (modal?.initial?.id) {
      const saved = await update(modal.initial.id, data);
      onNotify(`Đã cập nhật email #${saved.id}`);
    } else {
      const saved = await create(data);
      onNotify(`Đã thêm email #${saved.id} vào sheet test mail`);
    }
    if (data.registrar) localStorage.setItem(LAST_REGISTRAR_KEY, data.registrar);
    setModal(null);
  };

  const handleQuickUpdate = async (item, patch) => {
    try {
      await update(item.id, patch, { optimistic: true });
    } catch (e) {
      onNotify(e.message, 'error');
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Xoá email #${item.id} (${item.email})?\nDòng này cũng sẽ bị xoá khỏi sheet test mail.`)) return;
    try {
      await remove(item.id);
      onNotify(`Đã xoá email #${item.id}`);
    } catch (e) {
      onNotify(e.message, 'error');
    }
  };

  const defaultRegistrar = localStorage.getItem(LAST_REGISTRAR_KEY) || DEFAULT_SELLER;

  const statItems = [
    { label: 'Tổng email', value: stats.count, sub: 'Trong sheet test mail', icon: Mail, tone: 'violet' },
    { label: 'Đang hoạt động', value: stats.active, sub: `${stats.count ? Math.round((stats.active / stats.count) * 100) : 0}% tổng số`, icon: CircleCheck, tone: 'green' },
    { label: 'Đã dùng Claude', value: stats.usedClaude, sub: `${stats.unusedClaude} email chưa ghi ngày`, icon: CalendarCheck, tone: 'blue' },
    { label: 'Tạm khóa / Khác', value: stats.inactive, sub: stats.inactive ? 'Cần kiểm tra' : 'Tất cả ổn định', icon: CirclePause, tone: 'orange' },
  ];

  return (
    <>
      {error && (
        <div className="banner banner--error">
          <TriangleAlert size={18} />
          <span>
            <b>Không tải được sheet test mail:</b> {error}
          </span>
          <button type="button" className="btn btn--ghost btn--sm" onClick={refresh}>
            Thử lại
          </button>
        </div>
      )}

      <section className="stats">
        {statItems.map(({ label, value, sub, icon: Icon, tone }) => (
          <div key={label} className={`stat tone-${tone}`}>
            <span className="stat__icon">
              <Icon size={22} />
            </span>
            <div className="stat__body">
              <div className="stat__label">{label}</div>
              <div className="stat__value">{value}</div>
              <div className="stat__sub">{sub}</div>
            </div>
          </div>
        ))}
      </section>

      <section className="toolbar">
        <div className="month-tabs" role="tablist" aria-label="Lọc theo tháng dùng Claude">
          <button
            type="button"
            role="tab"
            aria-selected={filters.month === 'all'}
            className={`month-tab ${filters.month === 'all' ? 'is-active' : ''}`}
            onClick={() => setFilter('month', 'all')}
          >
            Tất cả <span className="count">{emails.length}</span>
          </button>
          {months.map((m) => (
            <button
              type="button"
              role="tab"
              key={m.key}
              aria-selected={filters.month === m.key}
              className={`month-tab ${filters.month === m.key ? 'is-active' : ''}`}
              onClick={() => setFilter('month', m.key)}
            >
              {m.key === 'unknown' ? 'Chưa dùng Claude' : monthLabel(m.key)} <span className="count">{m.count}</span>
            </button>
          ))}
        </div>

        <div className="filters">
          <div className="input has-icon filters__search">
            <Search className="input__icon" size={18} />
            <input
              value={filters.q}
              onChange={(e) => setFilter('q', e.target.value)}
              placeholder="Tìm tên mail, mật khẩu 2FA, người đăng ký, ghi chú…"
              aria-label="Tìm kiếm email"
            />
            {filters.q && (
              <button type="button" className="input__action" onClick={() => setFilter('q', '')} aria-label="Xoá tìm kiếm">
                <X size={16} />
              </button>
            )}
          </div>

          <select className="select" value={filters.registrar} onChange={(e) => setFilter('registrar', e.target.value)} aria-label="Người đăng ký">
            <option value="">Tất cả người đăng ký</option>
            {registrars.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>

          <select className="select" value={filters.status} onChange={(e) => setFilter('status', e.target.value)} aria-label="Tình trạng">
            <option value="">Mọi tình trạng</option>
            {meta.statuses.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          {hasFilter && (
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => setFilters((f) => ({ ...f, q: '', registrar: '', status: '' }))}
            >
              Xoá lọc
            </button>
          )}
        </div>
      </section>

      <EmailTable
        emails={filtered}
        total={emails.length}
        statuses={meta.statuses}
        loading={loading}
        sortDir={sortDir}
        onToggleSort={() => setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))}
        onEdit={(item) => setModal({ initial: item })}
        onDelete={handleDelete}
        onQuickUpdate={handleQuickUpdate}
        onCreate={() => setModal({ initial: null })}
      />

      {modal && (
        <EmailFormModal
          initial={modal.initial}
          defaultRegistrar={defaultRegistrar}
          meta={{ ...meta, registrars }}
          onClose={() => setModal(null)}
          onSubmit={handleSubmit}
        />
      )}
    </>
  );
}
