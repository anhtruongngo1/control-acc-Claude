import { ArrowDown, ArrowUp, CheckCircle2, Clock, Inbox, Landmark, LoaderCircle, Mail, Pencil, Plus, Trash2 } from 'lucide-react';
import { daysUntilOneMonth, formatDate, formatNumber } from '../utils/format';
import { CopyChip, PasswordCell, PlanBadge, StatusSelect } from './ui';

const dash = <span className="muted">—</span>;

function BillCell({ value, kind, onView, onAdd }) {
  const isGmail = kind === 'gmail';
  const Icon = isGmail ? Mail : Landmark;
  if (!value) {
    return (
      <button
        type="button"
        className="bill-add-btn"
        onClick={onAdd}
        title={isGmail ? 'Thêm Bill Gmail' : 'Thêm Bill ngân hàng'}
      >
        <Plus size={13} /> Thêm
      </button>
    );
  }
  return (
    <button
      type="button"
      className={`bill-chip ${isGmail ? 'tone-violet' : 'tone-blue'}`}
      onClick={onView}
      title={isGmail ? 'Xem Bill Gmail' : 'Xem Bill ngân hàng'}
    >
      <Icon size={13} />
      <span>Xem bill</span>
    </button>
  );
}

export default function AccountTable({
  accounts,
  total,
  statuses,
  hasSaleDate,
  loading,
  sortDir,
  onToggleSort,
  onEdit,
  onDelete,
  onQuickUpdate,
  onViewBill,
  onCreate,
}) {
  if (loading && total === 0) {
    return (
      <div className="table-card">
        <div className="empty">
          <LoaderCircle size={28} className="spin" />
          <span>Đang tải dữ liệu từ Google Sheet…</span>
        </div>
      </div>
    );
  }

  if (accounts.length === 0) {
    return (
      <div className="table-card">
        <div className="empty">
          <span className="empty__icon">
            <Inbox size={26} />
          </span>
          <h3>{total === 0 ? 'Chưa có acc nào' : 'Không có acc phù hợp bộ lọc'}</h3>
          <p>{total === 0 ? 'Bấm "Thêm acc" để tạo acc đầu tiên.' : 'Thử đổi tháng hoặc xoá bớt bộ lọc.'}</p>
          {total === 0 && (
            <button type="button" className="btn btn--primary" onClick={onCreate}>
              <Plus size={18} /> Thêm acc
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="table-card">
      <div className="table-scroll">
        <table className="acc-table">
          <thead>
            <tr>
              <th className="c-id">
                <button type="button" className="th-sort" onClick={onToggleSort} title="Đổi thứ tự sắp xếp">
                  ID {sortDir === 'desc' ? <ArrowDown size={14} /> : <ArrowUp size={14} />}
                </button>
              </th>
              {hasSaleDate && <th>Ngày bán</th>}
              <th>Gói</th>
              <th className="num">Giá bán</th>
              <th className="num">Hoa hồng</th>
              <th>Tài khoản</th>
              <th>Mật khẩu</th>
              <th>Thiết bị</th>
              <th>Thẻ ngân hàng</th>
              <th>Người bán</th>
              <th className="center">Đã trả HH</th>
              <th className="center">Đã huỷ gói</th>
              <th>Tình trạng</th>
              <th className="center">Bill NH</th>
              <th className="center">Bill Gmail</th>
              <th>Ghi chú</th>
              <th className="actions" aria-label="Thao tác" />
            </tr>
          </thead>
          <tbody>
            {accounts.map((a) => {
              const daysLeft = daysUntilOneMonth(a);
              const isSoon = daysLeft !== null && daysLeft >= 0 && daysLeft <= 7;
              return (
              <tr key={a.id}>
                <td className="c-id">{a.id}</td>
                {hasSaleDate && <td className="nowrap">{formatDate(a.saleDate) || dash}</td>}
                <td>
                  <PlanBadge plan={a.plan} />
                </td>
                <td className="num">{a.price ? formatNumber(a.price) : dash}</td>
                <td className="num">{a.commission ? formatNumber(a.commission) : dash}</td>
                <td>
                  <CopyChip value={a.account} />
                </td>
                <td>
                  <PasswordCell value={a.password} />
                </td>
                <td className="nowrap">{a.device || dash}</td>
                <td>
                  <CopyChip value={a.bankCard} />
                </td>
                <td className="nowrap">{a.seller || dash}</td>
                <td className="center">
                  <input
                    type="checkbox"
                    className="checkbox"
                    checked={a.commissionPaid}
                    onChange={() => onQuickUpdate(a, { commissionPaid: !a.commissionPaid })}
                    aria-label="Đã trả HH"
                  />
                </td>
                <td className="center">
                  <input
                    type="checkbox"
                    className="checkbox"
                    checked={a.cancelled}
                    onChange={() => onQuickUpdate(a, { cancelled: !a.cancelled })}
                    aria-label="Đã huỷ gói"
                  />
                </td>
                <td>
                  <StatusSelect
                    value={a.status}
                    statuses={statuses}
                    onChange={(status) => onQuickUpdate(a, { status })}
                  />
                </td>
                <td className="center">
                  <BillCell
                    value={a.bankBill}
                    kind="bank"
                    onView={() => onViewBill?.(a, 'bank')}
                    onAdd={() => onEdit(a)}
                  />
                </td>
                <td className="center">
                  <BillCell
                    value={a.gmailBill}
                    kind="gmail"
                    onView={() => onViewBill?.(a, 'gmail')}
                    onAdd={() => onEdit(a)}
                  />
                </td>
                <td className="note" title={a.note}>
                  <div className="note-wrap">
                    <span>{a.note || dash}</span>
                    {a.renewed ? (
                      <span className="due-badge due-badge--ok">
                        <CheckCircle2 size={12} />
                        Đã gia hạn
                      </span>
                    ) : (
                      isSoon && !a.cancelled && (
                        <span className="due-badge">
                          <Clock size={12} />
                          {daysLeft === 0 ? 'Tròn 1 tháng hôm nay' : `Còn ${daysLeft} ngày tròn 1T`}
                        </span>
                      )
                    )}
                  </div>
                </td>
                <td className="actions">
                  <button type="button" className="icon-btn" onClick={() => onEdit(a)} title="Sửa">
                    <Pencil size={16} />
                  </button>
                  <button type="button" className="icon-btn icon-btn--danger" onClick={() => onDelete(a)} title="Xoá">
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="table-footer">
        Hiển thị {accounts.length} / {total} acc
        {loading && (
          <span className="table-footer__sync">
            <LoaderCircle size={13} className="spin" /> Đang đồng bộ…
          </span>
        )}
      </div>
    </div>
  );
}
