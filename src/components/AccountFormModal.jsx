import { useEffect, useRef, useState } from 'react';
import {
  Ban,
  Calendar,
  Check,
  CreditCard,
  Eye,
  EyeOff,
  HandCoins,
  Landmark,
  LoaderCircle,
  Lock,
  Mail,
  Pencil,
  Plus,
  Save,
  Smartphone,
  User,
  X,
} from 'lucide-react';
import { getPlan, getStatus } from '../config';
import { formatMoney, formatShortMoney, toInputDate } from '../utils/format';
import BillLightbox from './BillLightbox';
import BillUploadField from './BillUploadField';
import { Field, Input, MoneyInput, Switch } from './ui';

function emptyForm({ defaultSeller = '', defaultPlan = 'Pro', defaultStatus = 'Đang hoạt động', hasSaleDate = false } = {}) {
  const plan = getPlan(defaultPlan);
  const today = toInputDate(new Date());
  return {
    plan: defaultPlan,
    account: '',
    password: '',
    device: '',
    bankCard: '',
    seller: defaultSeller,
    saleDate: hasSaleDate ? today : '',
    price: plan.price,
    commission: plan.commission,
    commissionPaid: false,
    cancelled: false,
    status: defaultStatus,
    bankBill: '',
    gmailBill: '',
    renewed: false,
    renewedAt: '',
    note: hasSaleDate ? '' : `ĐK: ${today}`,
  };
}

function initState(initial, defaults) {
  if (!initial) return { form: emptyForm(defaults), manual: { price: false, commission: false } };
  const plan = getPlan(initial.plan);
  return {
    form: {
      ...emptyForm(defaults),
      ...initial,
      saleDate: initial.saleDate ? toInputDate(initial.saleDate) : '',
    },
    manual: { price: initial.price !== plan.price, commission: initial.commission !== plan.commission },
  };
}

export default function AccountFormModal({ initial, defaultSeller, meta, onClose, onSubmit }) {
  const isEdit = Boolean(initial?.id);
  const plans = meta?.plans?.length ? meta.plans : ['Pro', 'Max', 'Ultra'];
  const statuses = meta?.statuses?.length ? meta.statuses : ['Đang hoạt động', 'Tạm khóa'];
  const sellers = meta?.sellers || [];
  const devices = meta?.devices || [];
  const hasSaleDate = Boolean(meta?.hasSaleDate);

  const [state] = useState(() =>
    initState(initial, {
      defaultSeller,
      defaultPlan: plans[0],
      defaultStatus: statuses[0],
      hasSaleDate,
    }),
  );
  const [form, setForm] = useState(state.form);
  const [manual, setManual] = useState(state.manual);
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingCount, setUploadingCount] = useState(0);
  const [billPreview, setBillPreview] = useState(null);
  const [error, setError] = useState('');
  const accountRef = useRef(null);

  const isUploading = uploadingCount > 0;
  const plan = getPlan(form.plan);
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const handleUploadingChange = (busy) => setUploadingCount((c) => Math.max(0, c + (busy ? 1 : -1)));

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !saving && !billPreview) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, saving, billPreview]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (!isEdit) accountRef.current?.focus();
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isEdit]);

  const selectPlan = (id) => {
    const p = getPlan(id);
    setForm((f) => ({
      ...f,
      plan: id,
      price: manual.price ? f.price : p.price,
      commission: manual.commission ? f.commission : p.commission,
    }));
  };

  const setMoney = (key, value) => {
    set(key, value);
    setManual((m) => ({ ...m, [key]: true }));
  };

  const resetMoney = (key) => {
    set(key, plan[key]);
    setManual((m) => ({ ...m, [key]: false }));
  };

  const moneyHint = (key) =>
    manual[key] ? (
      <button type="button" className="link-btn" onClick={() => resetMoney(key)}>
        Đặt lại theo giá gói {plan.id}
      </button>
    ) : plan[key] ? (
      `Theo giá gói ${plan.id}`
    ) : (
      'Nhập số tiền (để trống nếu chưa tính)'
    );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.account.trim()) {
      setError('Vui lòng nhập tài khoản');
      accountRef.current?.focus();
      return;
    }
    if (isUploading) {
      setError('Vui lòng đợi ảnh bill tải lên xong trước khi lưu');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSubmit({
        ...form,
        account: form.account.trim(),
        device: form.device.trim(),
        bankCard: form.bankCard.trim(),
        seller: form.seller.trim(),
        bankBill: form.bankBill.trim(),
        gmailBill: form.gmailBill.trim(),
      });
    } catch (err) {
      setError(err.message || 'Có lỗi xảy ra, thử lại sau');
      setSaving(false);
    }
  };

  return (
    <>
      <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && !saving && !isUploading && onClose()}>
      <form className="modal" onSubmit={handleSubmit} noValidate role="dialog" aria-modal="true" aria-labelledby="acc-form-title">
        <header className="modal__header">
          <span className="modal__icon">{isEdit ? <Pencil size={18} /> : <Plus size={20} />}</span>
          <h2 id="acc-form-title">{isEdit ? `Sửa acc #${initial.id}` : 'Thêm acc mới'}</h2>
          <button type="button" className="icon-btn" onClick={onClose} disabled={saving || isUploading} aria-label="Đóng">
            <X size={20} />
          </button>
        </header>

        <div className="modal__body">
          <Field label="Gói">
            <div className="plan-grid">
              {plans.map((planId) => {
                const p = getPlan(planId);
                const Icon = p.icon;
                const active = planId === form.plan;
                return (
                  <button
                    type="button"
                    key={planId}
                    className={`plan-card tone-${p.tone} ${active ? 'is-active' : ''}`}
                    onClick={() => selectPlan(planId)}
                    aria-pressed={active}
                  >
                    <span className="plan-card__icon">
                      <Icon size={18} />
                    </span>
                    <span className="plan-card__name">{planId}</span>
                    {p.price > 0 && <span className="plan-card__price">{formatShortMoney(p.price)}</span>}
                    {active && (
                      <span className="plan-card__check">
                        <Check size={13} strokeWidth={3} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </Field>

          <div className="form-grid">
            <Field label="Tài khoản" htmlFor="f-account" required>
              <Input
                id="f-account"
                icon={User}
                inputRef={accountRef}
                value={form.account}
                onChange={(e) => set('account', e.target.value)}
                placeholder="Email hoặc tên đăng nhập"
                autoComplete="off"
              />
            </Field>

            <Field label="Mật khẩu" htmlFor="f-password">
              <Input
                id="f-password"
                icon={Lock}
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={(e) => set('password', e.target.value)}
                autoComplete="new-password"
                suffix={
                  <button
                    type="button"
                    className="input__action"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  >
                    {showPassword ? <Eye size={18} /> : <EyeOff size={18} />}
                  </button>
                }
              />
            </Field>

            <Field label="Thiết bị" htmlFor="f-device">
              <Input
                id="f-device"
                icon={Smartphone}
                value={form.device}
                onChange={(e) => set('device', e.target.value)}
                placeholder="12 pro max, IP X..."
                list="device-options"
                autoComplete="off"
              />
              <datalist id="device-options">
                {devices.map((d) => (
                  <option key={d} value={d} />
                ))}
              </datalist>
            </Field>

            <Field label="Thẻ ngân hàng" htmlFor="f-card">
              <Input
                id="f-card"
                icon={CreditCard}
                value={form.bankCard}
                onChange={(e) => set('bankCard', e.target.value)}
                placeholder="Tech - 47809700..."
              />
            </Field>

            <Field label="Người bán" htmlFor="f-seller">
              <Input
                id="f-seller"
                icon={User}
                value={form.seller}
                onChange={(e) => set('seller', e.target.value)}
                placeholder="Trường, Cường..."
                list="seller-options"
                autoComplete="off"
              />
              <datalist id="seller-options">
                {sellers.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </Field>

            {hasSaleDate && (
              <Field label="Ngày bán" htmlFor="f-date">
                <Input
                  id="f-date"
                  icon={Calendar}
                  type="date"
                  value={form.saleDate}
                  onChange={(e) => set('saleDate', e.target.value)}
                />
              </Field>
            )}

            <Field label="Giá bán" htmlFor="f-price" hint={moneyHint('price')}>
              <MoneyInput id="f-price" value={form.price} onChange={(v) => setMoney('price', v)} />
            </Field>

            <Field label="Hoa hồng" htmlFor="f-commission" hint={moneyHint('commission')}>
              <MoneyInput id="f-commission" value={form.commission} onChange={(v) => setMoney('commission', v)} />
            </Field>

            <label className={`toggle-card ${form.commissionPaid ? 'is-on' : ''}`}>
              <span className="toggle-card__icon">
                <HandCoins size={20} />
              </span>
              <span className="toggle-card__text">
                <span className="toggle-card__title">Đã trả HH</span>
                <span className="toggle-card__desc">Hoa hồng acc này: {formatMoney(form.commission)}</span>
              </span>
              <Switch checked={form.commissionPaid} onChange={(v) => set('commissionPaid', v)} />
            </label>

            <label className={`toggle-card ${form.cancelled ? 'is-on' : ''}`}>
              <span className="toggle-card__icon">
                <Ban size={20} />
              </span>
              <span className="toggle-card__text">
                <span className="toggle-card__title">Đã huỷ gói</span>
                <span className="toggle-card__desc">Đã tắt gia hạn tự động</span>
              </span>
              <Switch checked={form.cancelled} onChange={(v) => set('cancelled', v)} />
            </label>
          </div>

          <Field label="Tình trạng">
            <div className="chips">
              {statuses.map((statusId) => {
                const s = getStatus(statusId);
                const Icon = s.icon;
                const active = statusId === form.status;
                return (
                  <button
                    type="button"
                    key={statusId}
                    className={`chip tone-${s.tone} ${active ? 'is-active' : ''}`}
                    onClick={() => set('status', statusId)}
                    aria-pressed={active}
                  >
                    <Icon size={14} />
                    {statusId}
                  </button>
                );
              })}
            </div>
          </Field>

          <div className="bill-grid">
            <BillUploadField
              id="f-bank-bill"
              label="Bill ngân hàng"
              icon={Landmark}
              kind="bank"
              accountName={form.account}
              value={form.bankBill}
              onChange={(v) => set('bankBill', v)}
              onPreview={setBillPreview}
              onUploadingChange={handleUploadingChange}
              disabled={saving}
            />

            <BillUploadField
              id="f-gmail-bill"
              label="Bill Gmail"
              icon={Mail}
              kind="gmail"
              accountName={form.account}
              value={form.gmailBill}
              onChange={(v) => set('gmailBill', v)}
              onPreview={setBillPreview}
              onUploadingChange={handleUploadingChange}
              disabled={saving}
            />
          </div>

          <Field label="Ghi chú" htmlFor="f-note">
            <textarea
              id="f-note"
              className="textarea"
              value={form.note}
              onChange={(e) => set('note', e.target.value)}
              placeholder="ĐK: 2026-11-14, lưu ý..."
              rows={3}
            />
          </Field>

          {error && <div className="form-error">{error}</div>}
        </div>

        <footer className="modal__footer">
          <button type="button" className="btn btn--ghost" onClick={onClose} disabled={saving || isUploading}>
            Huỷ
          </button>
          <button type="submit" className="btn btn--primary" disabled={saving || isUploading}>
            {saving || isUploading ? <LoaderCircle size={18} className="spin" /> : <Save size={18} />}
            {isUploading ? 'Đang tải ảnh…' : isEdit ? 'Lưu thay đổi' : 'Thêm acc'}
          </button>
        </footer>
      </form>
      </div>

      {billPreview && <BillLightbox preview={billPreview} onClose={() => setBillPreview(null)} />}
    </>
  );
}
