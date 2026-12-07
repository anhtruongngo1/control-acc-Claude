import { useEffect, useRef, useState } from 'react';
import { Calendar, Eye, EyeOff, KeyRound, LoaderCircle, Mail, Pencil, Plus, Save, User, X } from 'lucide-react';
import { getStatus } from '../config';
import { toInputDate } from '../utils/format';
import { Field, Input } from './ui';

function emptyForm({ defaultRegistrar = '', defaultStatus = 'Đang hoạt động' } = {}) {
  return {
    email: '',
    password2fa: '',
    claudeDate: toInputDate(new Date()),
    status: defaultStatus,
    note: '',
    registrar: defaultRegistrar,
  };
}

function initForm(initial, defaults) {
  if (!initial) return emptyForm(defaults);
  return {
    ...emptyForm(defaults),
    ...initial,
    claudeDate: initial.claudeDate ? toInputDate(initial.claudeDate) : '',
  };
}

export default function EmailFormModal({ initial, defaultRegistrar, meta, onClose, onSubmit }) {
  const isEdit = Boolean(initial?.id);
  const statuses = meta?.statuses?.length ? meta.statuses : ['Đang hoạt động', 'Chưa dùng', 'Tạm khóa', 'Đã hủy'];
  const registrars = meta?.registrars || [];

  const [form, setForm] = useState(() =>
    initForm(initial, { defaultRegistrar, defaultStatus: statuses[0] }),
  );
  const [showSecret, setShowSecret] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const emailRef = useRef(null);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && !saving && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, saving]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (!isEdit) emailRef.current?.focus();
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isEdit]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email.trim()) {
      setError('Vui lòng nhập tên mail');
      emailRef.current?.focus();
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSubmit({
        ...form,
        email: form.email.trim(),
        registrar: form.registrar.trim(),
      });
    } catch (err) {
      setError(err.message || 'Có lỗi xảy ra, thử lại sau');
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && !saving && onClose()}>
      <form className="modal" onSubmit={handleSubmit} noValidate role="dialog" aria-modal="true" aria-labelledby="email-form-title">
        <header className="modal__header">
          <span className="modal__icon">{isEdit ? <Pencil size={18} /> : <Plus size={20} />}</span>
          <h2 id="email-form-title">{isEdit ? `Sửa email #${initial.id}` : 'Thêm email mới'}</h2>
          <button type="button" className="icon-btn" onClick={onClose} disabled={saving} aria-label="Đóng">
            <X size={20} />
          </button>
        </header>

        <div className="modal__body">
          <div className="form-grid">
            <Field label="Tên mail" htmlFor="ef-email" required>
              <Input
                id="ef-email"
                icon={Mail}
                inputRef={emailRef}
                value={form.email}
                onChange={(e) => set('email', e.target.value)}
                placeholder="example@gmail.com"
                autoComplete="off"
              />
            </Field>

            <Field label="Mật khẩu 2FA" htmlFor="ef-pw2fa">
              <Input
                id="ef-pw2fa"
                icon={KeyRound}
                type={showSecret ? 'text' : 'password'}
                value={form.password2fa}
                onChange={(e) => set('password2fa', e.target.value)}
                placeholder="Mật khẩu / mã 2FA"
                autoComplete="new-password"
                suffix={
                  <button
                    type="button"
                    className="input__action"
                    onClick={() => setShowSecret((s) => !s)}
                    aria-label={showSecret ? 'Ẩn mật khẩu 2FA' : 'Hiện mật khẩu 2FA'}
                  >
                    {showSecret ? <Eye size={18} /> : <EyeOff size={18} />}
                  </button>
                }
              />
            </Field>

            <Field
              label="Ngày dùng Claude"
              htmlFor="ef-date"
              hint={
                form.claudeDate ? (
                  <button type="button" className="link-btn" onClick={() => set('claudeDate', '')}>
                    Xoá ngày (chưa dùng)
                  </button>
                ) : (
                  'Để trống nếu chưa dùng Claude'
                )
              }
            >
              <Input
                id="ef-date"
                icon={Calendar}
                type="date"
                value={form.claudeDate}
                onChange={(e) => set('claudeDate', e.target.value)}
              />
            </Field>

            <Field label="Tên người đăng ký" htmlFor="ef-registrar">
              <Input
                id="ef-registrar"
                icon={User}
                value={form.registrar}
                onChange={(e) => set('registrar', e.target.value)}
                placeholder="Trường, Cường..."
                list="registrar-options"
                autoComplete="off"
              />
              <datalist id="registrar-options">
                {registrars.map((r) => (
                  <option key={r} value={r} />
                ))}
              </datalist>
            </Field>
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

          <Field label="Ghi chú" htmlFor="ef-note">
            <textarea
              id="ef-note"
              className="textarea"
              value={form.note}
              onChange={(e) => set('note', e.target.value)}
              placeholder="Lưu ý, nguồn mail, tình trạng sử dụng..."
              rows={3}
            />
          </Field>

          {error && <div className="form-error">{error}</div>}
        </div>

        <footer className="modal__footer">
          <button type="button" className="btn btn--ghost" onClick={onClose} disabled={saving}>
            Huỷ
          </button>
          <button type="submit" className="btn btn--primary" disabled={saving}>
            {saving ? <LoaderCircle size={18} className="spin" /> : <Save size={18} />}
            {isEdit ? 'Lưu thay đổi' : 'Thêm email'}
          </button>
        </footer>
      </form>
    </div>
  );
}
