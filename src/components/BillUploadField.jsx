import { useEffect, useRef, useState } from 'react';
import {
  ExternalLink,
  Eye,
  ImagePlus,
  Link2,
  LoaderCircle,
  Trash2,
  Upload,
} from 'lucide-react';
import { api } from '../api/sheetApi';
import {
  compressImageFile,
  getBillFallbackPreviewUrl,
  getBillOpenUrl,
  getBillPreviewUrl,
  isDataImage,
  isHttpUrl,
} from '../utils/bill';

/**
 * Ô tải ảnh Bill (lưu Google Drive qua Apps Script) + hỗ trợ dán ảnh (Ctrl+V), kéo thả, hoặc dán link trực tiếp.
 */
export default function BillUploadField({
  id,
  label,
  icon: Icon,
  kind, // 'bank' | 'gmail'
  accountName,
  value,
  onChange,
  onPreview,
  onUploadingChange,
  disabled = false,
}) {
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [err, setErr] = useState('');
  const [imgStage, setImgStage] = useState(0);

  useEffect(() => {
    setImgStage(0);
  }, [value]);

  const setBusy = (state) => {
    setUploading(state);
    onUploadingChange?.(state);
  };

  const handleFile = async (file) => {
    if (!file || disabled || uploading) return;
    setErr('');
    setBusy(true);
    try {
      const prepared = await compressImageFile(file);
      const uploaded = await api.uploadBill({
        ...prepared,
        kind,
        account: accountName,
      });
      if (!uploaded?.url) throw new Error('Không nhận được link ảnh sau khi tải lên');
      onChange(uploaded.url);
    } catch (e) {
      setErr(e.message || 'Tải ảnh thất bại');
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) handleFile(file);
  };

  const handlePaste = (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith('image/')) {
        const file = items[i].getAsFile();
        if (file) {
          e.preventDefault();
          handleFile(file);
          return;
        }
      }
    }
  };

  const primarySrc = getBillPreviewUrl(value, 600);
  const fallbackSrc = getBillFallbackPreviewUrl(value);
  const thumbSrc = imgStage === 0 ? primarySrc : imgStage === 1 ? fallbackSrc : '';
  const openUrl = getBillOpenUrl(value);
  const canOpen = isHttpUrl(openUrl);

  const handleThumbError = () => {
    if (imgStage === 0 && fallbackSrc && fallbackSrc !== primarySrc) {
      setImgStage(1);
    } else {
      setImgStage(2);
    }
  };

  return (
    <div
      className={`bill-field ${dragging ? 'is-dragging' : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled && !uploading) setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      onPaste={handlePaste}
    >
      <div className="bill-field__head">
        <label className="field__label bill-field__label" htmlFor={id}>
          {Icon && <Icon size={15} />}
          {label}
        </label>
        <div className="bill-field__head-actions">
          {value && (
            <button
              type="button"
              className="icon-btn icon-btn--sm icon-btn--danger"
              onClick={() => {
                setErr('');
                onChange('');
              }}
              disabled={disabled || uploading}
              title="Xoá bill"
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => handleFile(e.target.files?.[0])}
        disabled={disabled || uploading}
      />

      {value ? (
        <div className="bill-preview">
          {thumbSrc ? (
            <button
              type="button"
              className="bill-preview__thumb"
              onClick={() => onPreview?.({ title: label, url: value })}
              title="Bấm để xem ảnh phóng to"
            >
              <img
                src={thumbSrc}
                alt={label}
                referrerPolicy="no-referrer"
                onError={handleThumbError}
              />
              <span className="bill-preview__overlay">
                <Eye size={16} /> Xem
              </span>
            </button>
          ) : (
            <button
              type="button"
              className="bill-preview__link-box"
              onClick={() => onPreview?.({ title: label, url: value })}
            >
              <Link2 size={16} />
              <span>{value}</span>
            </button>
          )}

          <div className="bill-preview__bar">
            <button
              type="button"
              className="btn btn--ghost btn--xs"
              onClick={() => fileRef.current?.click()}
              disabled={disabled || uploading}
            >
              {uploading ? <LoaderCircle size={13} className="spin" /> : <Upload size={13} />}
              {uploading ? 'Đang tải…' : 'Đổi ảnh'}
            </button>
            {canOpen && (
              <a
                className="btn btn--ghost btn--xs"
                href={openUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Mở link trong tab mới"
              >
                <ExternalLink size={13} /> Mở
              </a>
            )}
          </div>
        </div>
      ) : (
        <button
          type="button"
          className="bill-dropzone"
          onClick={() => fileRef.current?.click()}
          disabled={disabled || uploading}
        >
          {uploading ? (
            <>
              <LoaderCircle size={20} className="spin" />
              <span>Đang tải ảnh lên Drive…</span>
            </>
          ) : (
            <>
              <ImagePlus size={20} />
              <span>Chọn ảnh, kéo thả hoặc Ctrl+V</span>
            </>
          )}
        </button>
      )}

      <div className="input has-icon bill-field__url">
        <Link2 className="input__icon" size={15} />
        <input
          id={id}
          type="text"
          value={isDataImage(value) ? '' : value}
          onChange={(e) => {
            setErr('');
            onChange(e.target.value);
          }}
          placeholder={isDataImage(value) ? 'Ảnh đang lưu chế độ demo (dán link để thay)' : 'Hoặc dán link ảnh / Google Drive…'}
          disabled={disabled || uploading}
          autoComplete="off"
        />
      </div>

      {err && <div className="bill-field__error">{err}</div>}
    </div>
  );
}
