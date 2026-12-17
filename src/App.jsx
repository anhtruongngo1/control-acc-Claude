import { useCallback, useEffect, useMemo, useState } from 'react';
import { FileSpreadsheet, Info, Mail, Plus, RefreshCw, TriangleAlert } from 'lucide-react';
import { IS_DEMO } from './api/sheetApi';
import { DEFAULT_SELLER, isActiveStatus } from './config';
import { useAccounts } from './hooks/useAccounts';
import { useEmails } from './hooks/useEmails';
import { accountDate, daysUntilOneMonth, isPendingRenewal, monthKey, toInputDate } from './utils/format';
import AccountDetailModal from './components/AccountDetailModal';
import AccountFormModal from './components/AccountFormModal';
import AccountTable from './components/AccountTable';
import BillLightbox from './components/BillLightbox';
import EmailPage from './components/EmailPage';
import RenewalTable from './components/RenewalTable';
import StatsCards from './components/StatsCards';
import Toolbar from './components/Toolbar';
import Toast from './components/Toast';

const LAST_SELLER_KEY = 'quan-ly-acc:last-seller';
const EMPTY_FILTERS = { month: 'all', q: '', seller: '', plan: '', status: '' };

function initialPage() {
  return window.location.hash === '#email' ? 'email' : 'acc';
}

export default function App() {
  const [page, setPage] = useState(initialPage);
  const { accounts, meta, loading, error, refresh, create, update, remove } = useAccounts();
  const emailStore = useEmails();

  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [sortDir, setSortDir] = useState('asc');
  const [accModal, setAccModal] = useState(null); // null | { initial: account | null }
  const [detailAccId, setDetailAccId] = useState(null);
  const [emailModal, setEmailModal] = useState(null); // null | { initial: email | null }
  const [billPreview, setBillPreview] = useState(null); // null | { account, kind }
  const [toast, setToast] = useState(null);

  const switchPage = useCallback((next) => {
    setPage(next);
    window.history.replaceState(null, '', next === 'email' ? '#email' : '#acc');
  }, []);

  useEffect(() => {
    const onHash = () => setPage(initialPage());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const notify = useCallback((message, type = 'success') => setToast({ message, type, at: Date.now() }), []);
  const clearToast = useCallback(() => setToast(null), []);
  const closeAccModal = useCallback(() => setAccModal(null), []);

  // ---- dữ liệu dẫn xuất (Quản lý Acc) ----
  const months = useMemo(() => {
    const counts = new Map();
    accounts.forEach((a) => {
      const k = monthKey(accountDate(a));
      counts.set(k, (counts.get(k) || 0) + 1);
    });
    return [...counts.entries()]
      .map(([key, count]) => ({ key, count }))
      .sort((a, b) => (a.key === 'unknown') - (b.key === 'unknown') || b.key.localeCompare(a.key));
  }, [accounts]);

  const pendingRenewalCount = useMemo(() => accounts.filter((a) => isPendingRenewal(a)).length, [accounts]);
  const renewedCount = useMemo(() => accounts.filter((a) => a.renewed).length, [accounts]);
  const detailAcc = useMemo(
    () => (detailAccId == null ? null : accounts.find((a) => a.id === detailAccId) || null),
    [accounts, detailAccId],
  );

  const sellers = useMemo(
    () => [...new Set(accounts.map((a) => a.seller.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi')),
    [accounts],
  );

  const filtered = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    const list = accounts.filter((a) => {
      if (filters.month === 'pending-renew') {
        if (!isPendingRenewal(a)) return false;
      } else if (filters.month === 'renewed') {
        if (!a.renewed) return false;
      } else if (filters.month !== 'all' && monthKey(accountDate(a)) !== filters.month) {
        return false;
      }
      if (filters.seller && a.seller.trim() !== filters.seller) return false;
      if (filters.plan && a.plan !== filters.plan) return false;
      if (filters.status && a.status !== filters.status) return false;
      if (q) {
        const safeBankBill = a.bankBill?.startsWith('data:') ? '' : a.bankBill;
        const safeGmailBill = a.gmailBill?.startsWith('data:') ? '' : a.gmailBill;
        const haystack = [a.id, a.account, a.device, a.bankCard, a.seller, a.note, a.plan, a.status, safeBankBill, safeGmailBill]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
    const dir = sortDir === 'desc' ? -1 : 1;
    if (filters.month === 'pending-renew') {
      return list.sort((x, y) => (daysUntilOneMonth(x) ?? 99) - (daysUntilOneMonth(y) ?? 99) || dir * ((Number(x.id) || 0) - (Number(y.id) || 0)));
    }
    return list.sort((x, y) => dir * ((Number(x.id) || 0) - (Number(y.id) || 0)));
  }, [accounts, filters, sortDir]);

  const stats = useMemo(
    () =>
      filtered.reduce(
        (s, a) => {
          s.count += 1;
          if (isActiveStatus(a.status)) s.active += 1;
          if (a.cancelled) s.cancelled += 1;
          s.revenue += a.price;
          s.commission += a.commission;
          if (a.commissionPaid) s.paid += a.commission;
          else if (a.commission > 0) {
            s.unpaid += a.commission;
            s.unpaidCount += 1;
          }
          return s;
        },
        { count: 0, active: 0, cancelled: 0, revenue: 0, commission: 0, paid: 0, unpaid: 0, unpaidCount: 0 },
      ),
    [filtered],
  );

  // ---- hành động Acc ----
  const handleAccSubmit = async (data) => {
    if (accModal?.initial?.id) {
      const saved = await update(accModal.initial.id, data);
      notify(`Đã cập nhật acc #${saved.id}`);
    } else {
      const saved = await create(data);
      notify(`Đã thêm acc #${saved.id} vào Google Sheet`);
    }
    if (data.seller) localStorage.setItem(LAST_SELLER_KEY, data.seller);
    setAccModal(null);
  };

  const handleQuickUpdate = async (acc, patch) => {
    try {
      await update(acc.id, patch, { optimistic: true });
    } catch (e) {
      notify(e.message, 'error');
    }
  };

  const handleSetRenewed = async (acc, nextRenewed) => {
    const patch = nextRenewed ? { renewed: true, renewedAt: toInputDate(new Date()) } : { renewed: false, renewedAt: '' };
    try {
      await update(acc.id, patch, { optimistic: true });
      notify(nextRenewed ? `Đã chuyển acc #${acc.id} sang Đã gia hạn` : `Đã chuyển acc #${acc.id} về Chưa gia hạn`);
    } catch (e) {
      notify(e.message, 'error');
    }
  };

  const handleDelete = async (acc) => {
    if (!window.confirm(`Xoá acc #${acc.id} (${acc.account})?\nDòng này cũng sẽ bị xoá khỏi Google Sheet.`)) return;
    try {
      await remove(acc.id);
      notify(`Đã xoá acc #${acc.id}`);
    } catch (e) {
      notify(e.message, 'error');
    }
  };

  const defaultSeller = localStorage.getItem(LAST_SELLER_KEY) || DEFAULT_SELLER;
  const isEmailPage = page === 'email';
  const activeLoading = isEmailPage ? emailStore.loading : loading;
  const handleRefresh = isEmailPage ? emailStore.refresh : refresh;
  const handleAdd = () => (isEmailPage ? setEmailModal({ initial: null }) : setAccModal({ initial: null }));

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand__logo">
            {isEmailPage ? <Mail size={22} /> : <FileSpreadsheet size={22} />}
          </span>
          <div>
            <h1>{isEmailPage ? 'Quản lý Email' : 'Quản lý Acc'}</h1>
            <p>
              <span className={`dot ${IS_DEMO ? 'dot--demo' : ''}`} />
              {IS_DEMO
                ? 'Chế độ demo – chưa kết nối Google Sheet'
                : isEmailPage
                  ? 'Đồng bộ trực tiếp với sheet test mail'
                  : 'Đồng bộ trực tiếp với Google Sheet'}
            </p>
          </div>
        </div>

        <nav className="page-nav" aria-label="Chuyển trang">
          <button
            type="button"
            className={`page-nav__btn ${!isEmailPage ? 'is-active' : ''}`}
            onClick={() => switchPage('acc')}
          >
            <FileSpreadsheet size={16} />
            Quản lý Acc
            <span className="page-nav__count">{accounts.length}</span>
          </button>
          <button
            type="button"
            className={`page-nav__btn ${isEmailPage ? 'is-active' : ''}`}
            onClick={() => switchPage('email')}
          >
            <Mail size={16} />
            Quản lý Email
            <span className="page-nav__count">{emailStore.emails.length}</span>
          </button>
        </nav>

        <div className="topbar__actions">
          <button type="button" className="btn btn--ghost" onClick={handleRefresh} disabled={activeLoading}>
            <RefreshCw size={17} className={activeLoading ? 'spin' : ''} /> Làm mới
          </button>
          <button type="button" className="btn btn--primary" onClick={handleAdd}>
            <Plus size={18} /> {isEmailPage ? 'Thêm email' : 'Thêm acc'}
          </button>
        </div>
      </header>

      {IS_DEMO && (
        <div className="banner banner--demo">
          <Info size={18} />
          <span>
            Dữ liệu đang lưu tạm trong trình duyệt. Điền <code>VITE_APPS_SCRIPT_URL</code> và <code>VITE_API_TOKEN</code> vào file{' '}
            <code>.env</code> rồi khởi động lại server để đồng bộ Google Sheet.
          </span>
        </div>
      )}

      {isEmailPage ? (
        <EmailPage emailStore={emailStore} modal={emailModal} setModal={setEmailModal} onNotify={notify} />
      ) : (
        <>
          {error && (
            <div className="banner banner--error">
              <TriangleAlert size={18} />
              <span>
                <b>Không tải được dữ liệu:</b> {error}
              </span>
              <button type="button" className="btn btn--ghost btn--sm" onClick={refresh}>
                Thử lại
              </button>
            </div>
          )}

          <StatsCards stats={stats} />

          <Toolbar
            filters={filters}
            onChange={setFilters}
            months={months}
            total={accounts.length}
            pendingRenewalCount={pendingRenewalCount}
            renewedCount={renewedCount}
            sellers={sellers}
            plans={meta.plans}
            statuses={meta.statuses}
          />

          {filters.month === 'pending-renew' || filters.month === 'renewed' ? (
            <RenewalTable
              mode={filters.month === 'pending-renew' ? 'pending' : 'renewed'}
              accounts={filtered}
              totalInTab={filters.month === 'pending-renew' ? pendingRenewalCount : renewedCount}
              loading={loading}
              sortDir={sortDir}
              onToggleSort={() => setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))}
              onQuickUpdate={handleQuickUpdate}
              onMarkRenewed={(a) => handleSetRenewed(a, true)}
              onUnmarkRenewed={(a) => handleSetRenewed(a, false)}
              onDetail={(a) => setDetailAccId(a.id)}
            />
          ) : (
            <AccountTable
              accounts={filtered}
              total={accounts.length}
              statuses={meta.statuses}
              hasSaleDate={meta.hasSaleDate}
              loading={loading}
              sortDir={sortDir}
              onToggleSort={() => setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))}
              onEdit={(a) => setAccModal({ initial: a })}
              onDelete={handleDelete}
              onQuickUpdate={handleQuickUpdate}
              onViewBill={(account, kind) => setBillPreview({ account, kind })}
              onCreate={() => setAccModal({ initial: null })}
            />
          )}

          {detailAcc && (
            <AccountDetailModal
              account={detailAcc}
              paused={Boolean(billPreview)}
              onClose={() => setDetailAccId(null)}
              onEdit={(a) => setAccModal({ initial: a })}
              onToggleRenewed={(a, next) => handleSetRenewed(a, next)}
              onViewBill={(account, kind) => setBillPreview({ account, kind })}
            />
          )}

          {billPreview && <BillLightbox preview={billPreview} onClose={() => setBillPreview(null)} />}

          {accModal && (
            <AccountFormModal
              initial={accModal.initial}
              defaultSeller={defaultSeller}
              meta={{ ...meta, sellers }}
              onClose={closeAccModal}
              onSubmit={handleAccSubmit}
            />
          )}
        </>
      )}

      <Toast toast={toast} onDone={clearToast} />
    </div>
  );
}
