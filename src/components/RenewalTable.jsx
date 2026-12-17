import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Clock,
  Eye,
  Inbox,
  LoaderCircle,
  Plus,
  Undo2,
} from 'lucide-react';
import { daysUntilOneMonth, formatAccountDate, formatDate } from '../utils/format';
import { CopyChip, PasswordCell } from './ui';

const dash = <span className="muted">—</span>;

/**
 * Bảng gọn dành riêng cho 2 tab "Chưa gia hạn" và "Đã gia hạn":
 * chỉ hiển thị Ngày, Tài khoản, Mật khẩu, Đã trả HH (tick), Ghi chú + nút (+) chuyển sang Đã gia hạn & nút Detail.
 */
export default function RenewalTable({
  mode, // 'pending' | 'renewed'
  accounts,
  totalInTab,
  loading,
  sortDir,
  onToggleSort,
  onQuickUpdate,
  onMarkRenewed,
  onUnmarkRenewed,
  onDetail,
}) {
  const isPending = mode === 'pending';

  if (loading && totalInTab === 0) {
    return (
      <div className="table-card">
        <div className="empty">
          <LoaderCircle size={28} className="spin" />
          <span>Đang tải dữ liệu…</span>
        </div>
      </div>
    );
  }

  if (accounts.length === 0) {
    return (
      <div className="table-card">
        <div className="empty">
          <span className="empty__icon">
            {isPending ? <CheckCircle2 size={26} /> : <Inbox size={26} />}
          </span>
          <h3>
            {totalInTab === 0
              ? isPending
                ? 'Không có acc nào chưa gia hạn'
                : 'Chưa có acc nào trong mục Đã gia hạn'
              : 'Không có acc phù hợp bộ lọc'}
          </h3>
          <p>
            {totalInTab === 0
              ? isPending
                ? 'Tất cả acc sắp đến hạn đều đã được xử lý.'
                : 'Bấm dấu (+) ở tab "Chưa gia hạn" để chuyển acc sang đây.'
              : 'Thử xoá bớt bộ lọc tìm kiếm.'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="table-card">
      <div className="table-scroll">
        <table className="acc-table acc-table--compact">
          <thead>
            <tr>
              <th className="c-id">
                <button type="button" className="th-sort" onClick={onToggleSort} title="Đổi thứ tự sắp xếp">
                  ID {sortDir === 'desc' ? <ArrowDown size={14} /> : <ArrowUp size={14} />}
                </button>
              </th>
              <th>Ngày</th>
              <th>Tài khoản</th>
              <th>Mật khẩu</th>
              <th className="center">Đã trả HH</th>
              <th>Ghi chú</th>
              <th className="actions">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {accounts.map((a) => {
              const daysLeft = daysUntilOneMonth(a);
              const dateLabel = formatAccountDate(a);
              const isOverdue = daysLeft !== null && daysLeft < 0;

              return (
                <tr key={a.id}>
                  <td className="c-id">{a.id}</td>
                  <td className="nowrap">
                    <div className="renewal-date">
                      <span>{dateLabel || dash}</span>
                      {isPending && daysLeft !== null && (
                        <span className={`due-badge ${isOverdue ? 'due-badge--overdue' : ''}`}>
                          <Clock size={11} />
                          {isOverdue
                            ? `Quá hạn ${Math.abs(daysLeft)} ngày`
                            : daysLeft === 0
                              ? 'Hôm nay'
                              : `Còn ${daysLeft} ngày`}
                        </span>
                      )}
                      {!isPending && (
                        <span className="due-badge due-badge--ok">
                          <CheckCircle2 size={11} />
                          {a.renewedAt ? `GH: ${formatDate(a.renewedAt)}` : 'Đã gia hạn'}
                        </span>
                      )}
                    </div>
                  </td>
                  <td>
                    <CopyChip value={a.account} />
                  </td>
                  <td>
                    <PasswordCell value={a.password} />
                  </td>
                  <td className="center">
                    <input
                      type="checkbox"
                      className="checkbox"
                      checked={a.commissionPaid}
                      onChange={() => onQuickUpdate(a, { commissionPaid: !a.commissionPaid })}
                      aria-label="Đã trả HH"
                    />
                  </td>
                  <td className="note" title={a.note}>
                    {a.note || dash}
                  </td>
                  <td className="actions">
                    <div className="renewal-actions">
                      {isPending && (
                        <button
                          type="button"
                          className="renew-plus-btn"
                          onClick={() => onMarkRenewed(a)}
                          title="Chuyển sang Đã gia hạn"
                          aria-label={`Chuyển acc #${a.id} sang Đã gia hạn`}
                        >
                          <Plus size={15} strokeWidth={2.6} />
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn--ghost btn--xs"
                        onClick={() => onDetail(a)}
                        title="Xem chi tiết đầy đủ"
                      >
                        <Eye size={13} /> Detail
                      </button>
                      {!isPending && (
                        <button
                          type="button"
                          className="icon-btn icon-btn--sm"
                          onClick={() => onUnmarkRenewed(a)}
                          title="Chuyển lại về Chưa gia hạn"
                          aria-label={`Hoàn tác gia hạn acc #${a.id}`}
                        >
                          <Undo2 size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="table-footer">
        Hiển thị {accounts.length} / {totalInTab} acc {isPending ? 'chưa gia hạn' : 'đã gia hạn'}
        {loading && (
          <span className="table-footer__sync">
            <LoaderCircle size={13} className="spin" /> Đang đồng bộ…
          </span>
        )}
      </div>
    </div>
  );
}
