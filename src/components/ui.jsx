import { useState } from 'react';
import { Check, ChevronDown, Copy, Eye, EyeOff } from 'lucide-react';
import { DEFAULT_STATUSES, getPlan, getStatus } from '../config';
import { formatNumber } from '../utils/format';

export function Field({ label, htmlFor, required, hint, className = '', children }) {
  return (
    <div className={`field ${className}`}>
      {label && (
        <label className="field__label" htmlFor={htmlFor}>
          {label}
          {required && <span className="field__req"> *</span>}
        </label>
      )}
      {children}
      {hint && <div className="field__hint">{hint}</div>}
    </div>
  );
}

/** Ô input có icon trái + phần tử phải (suffix / nút). */
export function Input({ icon: Icon, suffix, inputRef, className = '', ...props }) {
  return (
    <div className={`input ${Icon ? 'has-icon' : ''} ${className}`}>
      {Icon && <Icon className="input__icon" size={18} />}
      <input ref={inputRef} {...props} />
      {suffix}
    </div>
  );
}

export function MoneyInput({ value, onChange, ...props }) {
  return (
    <Input
      {...props}
      inputMode="numeric"
      value={value ? formatNumber(value) : ''}
      onChange={(e) => onChange(Number(e.target.value.replace(/\D/g, '')) || 0)}
      suffix={<span className="input__suffix">đ</span>}
    />
  );
}

export function Switch({ checked, onChange, ...props }) {
  return (
    <span className="switch">
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} {...props} />
      <span className="switch__track" />
    </span>
  );
}

export function PlanBadge({ plan }) {
  const p = getPlan(plan);
  const Icon = p.icon;
  return (
    <span className={`plan-badge tone-${p.tone}`}>
      <Icon size={13} />
      {plan || p.id}
    </span>
  );
}

export function StatusSelect({ value, statuses = [], onChange }) {
  const s = getStatus(value);
  const baseList = statuses.length > 0 ? statuses : DEFAULT_STATUSES.map((x) => x.id);
  const options = value && !baseList.includes(value) ? [...baseList, value] : baseList;
  return (
    <span className={`status-select tone-${s.tone}`}>
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label="Tình trạng">
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
      <ChevronDown size={14} />
    </span>
  );
}

function useCopy() {
  const [copied, setCopied] = useState(false);
  const copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      /* trình duyệt chặn clipboard */
    }
  };
  return [copied, copy];
}

export function CopyChip({ value }) {
  const [copied, copy] = useCopy();
  if (!value) return <span className="muted">—</span>;
  return (
    <button type="button" className="acc-chip" onClick={() => copy(value)} title="Bấm để copy">
      <span>{value}</span>
      {copied ? <Check size={14} className="is-copied" /> : <Copy size={14} />}
    </button>
  );
}

export function PasswordCell({ value }) {
  const [show, setShow] = useState(false);
  const [copied, copy] = useCopy();
  if (!value) return <span className="muted">—</span>;
  return (
    <span className="pw-cell">
      <span className="pw-cell__text">{show ? value : '••••••••'}</span>
      <button type="button" className="icon-btn icon-btn--sm" onClick={() => setShow((s) => !s)} title={show ? 'Ẩn' : 'Hiện'}>
        {show ? <EyeOff size={15} /> : <Eye size={15} />}
      </button>
      <button type="button" className="icon-btn icon-btn--sm" onClick={() => copy(value)} title="Copy mật khẩu">
        {copied ? <Check size={15} className="is-copied" /> : <Copy size={15} />}
      </button>
    </span>
  );
}
