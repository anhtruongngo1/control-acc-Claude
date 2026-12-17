import { useEffect } from 'react';
import {
  Ban,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  HandCoins,
  Landmark,
  Mail,
  Pencil,
  Plus,
  Smartphone,
  StickyNote,
  Undo2,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { getStatus } from '../config';
import { daysUntilOneMonth, formatAccountDate, formatDate, formatMoney } from '../utils/format';
import { CopyChip, PasswordCell, PlanBadge } from './ui';

const dash = <span className="muted">—</span>;

export default function AccountDetailModal({
  account,
  paused = false,
  onClose,
  onEdit,
  onToggleRenewed,
  onViewBill,
}) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !paused) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, paused]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  if (!account) return null;

  const statusMeta = getStatus(account.status);
  const StatusIcon = statusMeta.icon;
  const daysLeft = daysUntilOneMonth(account);
  const regDate = formatAccountDate(account);

  const dueText = (() => {
    if (account.renewed) {
      return account.renewedAt ? `Đã gia hạn (${formatDate(account.renewedAt)})` : 'Đã gia hạn';
    }
    if (daysLeft === null) return 'Chưa rõ ngày tròn 1 tháng';
    if (daysLeft < 0) return `Quá hạn ${Math.abs(daysLeft)} ngày`;
    if (daysLeft === 0) return 'Tròn 1 tháng hôm nay';
    return `Còn ${daysLeft} ngày tròn 1 tháng`;
  })();

  const dueTone = account.renewed ? 'green' : daysLeft !== null && daysLeft < 0 ? 'red' : 'amber';

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal modal--detail" role="dialog" aria-modal="true" aria-labelledby="acc-detail-title">
        <header className="modal__header">
          <span className="modal__icon">
            <User size={18} />
          </span>
          <div className="detail-head__title">
            <h2 id="acc-detail-title">Chi tiết acc #{account.id}</h2>
            <div className="detail-head__badges">
              <PlanBadge plan={account.plan} />
              <span className={`detail-pill tone-${statusMeta.tone}`}>
                <StatusIcon size={12} /> {account.status || 'Đang hoạt động'}
              </span>
              <span className={`detail-pill tone-${dueTone}`}>
                {account.renewed ? <CheckCircle2 size={12} /> : <Clock size={12} />} {dueText}
              </span>
            </div>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Đóng">
            <X size={20} />
          </button>
        </header>

        <div className="modal__body">
          <div className="detail-grid">
            <div className="detail-item detail-item--full">
              <span className="detail-item__label">
                <User size={14} /> Tài khoản
              </span>
              <div className="detail-item__value">
                <CopyChip value={account.account} />
              </div>
            </div>

            <div className="detail-item detail-item--full">
              <span className="detail-item__label">Mật khẩu</span>
              <div className="detail-item__value">
                <PasswordCell value={account.password} />
              </div>
            </div>

            <div className="detail-item">
              <span className="detail-item__label">
                <Calendar size={14} /> Ngày ĐK / Bán
              </span>
              <div className="detail-item__value">{regDate || dash}</div>
            </div>

            <div className="detail-item">
              <span className="detail-item__label">
                <User size={14} /> Người bán
              </span>
              <div className="detail-item__value">{account.seller || dash}</div>
            </div>

            <div className="detail-item">
              <span className="detail-item__label">
                <Wallet size={14} /> Giá bán
              </span>
              <div className="detail-item__value detail-item__money">
                {account.price ? formatMoney(account.price) : dash}
              </div>
            </div>

            <div className="detail-item">
              <span className="detail-item__label">
                <HandCoins size={14} /> Hoa hồng
              </span>
              <div className="detail-item__value detail-item__money">
                <span>{account.commission ? formatMoney(account.commission) : dash}</span>
                <span className={`detail-tag ${account.commissionPaid ? 'is-ok' : 'is-pending'}`}>
                  {account.commissionPaid ? 'Đã trả HH' : 'Chưa trả HH'}
                </span>
              </div>
            </div>

            <div className="detail-item">
              <span className="detail-item__label">
                <Smartphone size={14} /> Thiết bị
              </span>
              <div className="detail-item__value">{account.device || dash}</div>
            </div>

            <div className="detail-item">
              <span className="detail-item__label">
                <Ban size={14} /> Huỷ gói
              </span>
              <div className="detail-item__value">{account.cancelled ? 'Đã huỷ gói' : 'Chưa huỷ'}</div>
            </div>

            <div className="detail-item detail-item--full">
              <span className="detail-item__label">
                <CreditCard size={14} /> Thẻ ngân hàng
              </span>
              <div className="detail-item__value">
                <CopyChip value={account.bankCard} />
              </div>
            </div>

            <div className="detail-item">
              <span className="detail-item__label">
                <Landmark size={14} /> Bill ngân hàng
              </span>
              <div className="detail-item__value">
                {account.bankBill ? (
                  <button
                    type="button"
                    className="bill-chip tone-blue"
                    onClick={() => onViewBill?.(account, 'bank')}
                  >
                    <Landmark size={13} /> Xem bill
                  </button>
                ) : (
                  dash
                )}
              </div>
            </div>

            <div className="detail-item">
              <span className="detail-item__label">
                <Mail size={14} /> Bill Gmail
              </span>
              <div className="detail-item__value">
                {account.gmailBill ? (
                  <button
                    type="button"
                    className="bill-chip tone-violet"
                    onClick={() => onViewBill?.(account, 'gmail')}
                  >
                    <Mail size={13} /> Xem bill
                  </button>
                ) : (
                  dash
                )}
              </div>
            </div>

            <div className="detail-item detail-item--full">
              <span className="detail-item__label">
                <StickyNote size={14} /> Ghi chú
              </span>
              <div className="detail-item__note">{account.note || dash}</div>
            </div>
          </div>
        </div>

        <footer className="modal__footer detail-footer">
          <button
            type="button"
            className={`btn btn--sm ${account.renewed ? 'btn--ghost' : 'btn--success'}`}
            onClick={() => onToggleRenewed?.(account, !account.renewed)}
          >
            {account.renewed ? (
              <>
                <Undo2 size={15} /> Chuyển về Chưa gia hạn
              </>
            ) : (
              <>
                <Plus size={15} /> Chuyển sang Đã gia hạn
              </>
            )}
          </button>

          <div className="detail-footer__right">
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => {
                onClose();
                onEdit?.(account);
              }}
            >
              <Pencil size={15} /> Sửa acc
            </button>
            <button type="button" className="btn btn--primary btn--sm" onClick={onClose}>
              Đóng
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
