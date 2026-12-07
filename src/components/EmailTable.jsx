import { ArrowDown, ArrowUp, Inbox, LoaderCircle, Pencil, Plus, Trash2 } from 'lucide-react';
import { formatDate } from '../utils/format';
import { CopyChip, PasswordCell, StatusSelect } from './ui';

const dash = <span className="muted">—</span>;

export default function EmailTable({
  emails,
  total,
  statuses,
  loading,
  sortDir,
  onToggleSort,
  onEdit,
  onDelete,
  onQuickUpdate,
  onCreate,
}) {
  if (loading && total === 0) {
    return (
      <div className="table-card">
        <div className="empty">
          <LoaderCircle size={28} className="spin" />
          <span>Đang tải dữ liệu từ sheet test mail…</span>
        </div>
      </div>
    );
  }

  if (emails.length === 0) {
    return (
      <div className="table-card">
        <div className="empty">
          <span className="empty__icon">
            <Inbox size={26} />
          </span>
          <h3>{total === 0 ? 'Chưa có email nào' : 'Không có email phù hợp bộ lọc'}</h3>
          <p>{total === 0 ? 'Bấm "Thêm email" để tạo dòng đầu tiên vào sheet test mail.' : 'Thử đổi tháng hoặc xoá bớt bộ lọc.'}</p>
          {total === 0 && (
            <button type="button" className="btn btn--primary" onClick={onCreate}>
              <Plus size={18} /> Thêm email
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
              <th>Tên mail</th>
              <th>Mật khẩu 2FA</th>
              <th>Ngày dùng Claude</th>
              <th>Tình trạng</th>
              <th>Ghi chú</th>
              <th>Tên người đăng ký</th>
              <th className="actions" aria-label="Thao tác" />
            </tr>
          </thead>
          <tbody>
            {emails.map((item) => (
              <tr key={item.id}>
                <td className="c-id">{item.id}</td>
                <td>
                  <CopyChip value={item.email} />
                </td>
                <td>
                  <PasswordCell value={item.password2fa} />
                </td>
                <td className="nowrap">{formatDate(item.claudeDate) || dash}</td>
                <td>
                  <StatusSelect
                    value={item.status}
                    statuses={statuses}
                    onChange={(status) => onQuickUpdate(item, { status })}
                  />
                </td>
                <td className="note" title={item.note}>
                  {item.note || dash}
                </td>
                <td className="nowrap">{item.registrar || dash}</td>
                <td className="actions">
                  <button type="button" className="icon-btn" onClick={() => onEdit(item)} title="Sửa">
                    <Pencil size={16} />
                  </button>
                  <button type="button" className="icon-btn icon-btn--danger" onClick={() => onDelete(item)} title="Xoá">
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="table-footer">
        Hiển thị {emails.length} / {total} email (sheet <b>test mail</b>)
        {loading && (
          <span className="table-footer__sync">
            <LoaderCircle size={13} className="spin" /> Đang đồng bộ…
          </span>
        )}
      </div>
    </div>
  );
}
