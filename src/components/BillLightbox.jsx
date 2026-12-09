import { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, FileImage, Landmark, Mail, X } from 'lucide-react';
import {
  getBillFallbackPreviewUrl,
  getBillOpenUrl,
  getBillPreviewUrl,
  isDataImage,
  isHttpUrl,
} from '../utils/bill';

/**
 * Lightbox xem nhanh ảnh / link Bill ngân hàng & Bill Gmail.
 * Hỗ trợ truyền { title, url } hoặc { account, activeKind: 'bank' | 'gmail' }.
 */
export default function BillLightbox({ preview, onClose }) {
  const isAccountMode = Boolean(preview?.account);
  const [activeKind, setActiveKind] = useState(preview?.kind || 'bank');
  const [imgStage, setImgStage] = useState(0); // 0 = primary, 1 = fallback, 2 = failed
  const [copied, setCopied] = useState(false);

  const acc = preview?.account;
  const hasBank = Boolean(acc?.bankBill);
  const hasGmail = Boolean(acc?.gmailBill);

  const currentUrl = isAccountMode
    ? activeKind === 'gmail'
      ? acc.gmailBill
      : acc.bankBill
    : preview?.url || '';

  const currentTitle = isAccountMode
    ? `${activeKind === 'gmail' ? 'Bill Gmail' : 'Bill ngân hàng'} · Acc #${acc.id}`
    : preview?.title || 'Xem Bill';

  const currentSubtitle = isAccountMode ? acc.account : '';

  useEffect(() => {
    setActiveKind(preview?.kind || 'bank');
  }, [preview]);

  useEffect(() => {
    setImgStage(0);
    setCopied(false);
  }, [currentUrl, activeKind]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  if (!preview) return null;

  const primarySrc = getBillPreviewUrl(currentUrl, 1800);
  const fallbackSrc = getBillFallbackPreviewUrl(currentUrl);
  const openUrl = getBillOpenUrl(currentUrl);
  const canOpen = isHttpUrl(openUrl);

  const imgSrc = imgStage === 0 ? primarySrc : imgStage === 1 ? fallbackSrc : '';

  const handleImgError = () => {
    if (imgStage === 0 && fallbackSrc && fallbackSrc !== primarySrc) {
      setImgStage(1);
    } else {
      setImgStage(2);
    }
  };

  const handleCopy = async () => {
    if (!currentUrl) return;
    try {
      await navigator.clipboard.writeText(currentUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      /* trình duyệt chặn clipboard */
    }
  };

  return (
    <div
      className="modal-backdrop lightbox-backdrop"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="lightbox" role="dialog" aria-modal="true" aria-label={currentTitle}>
        <header className="lightbox__header">
          <div className="lightbox__title-wrap">
            <h3>{currentTitle}</h3>
            {currentSubtitle && <span className="lightbox__sub">{currentSubtitle}</span>}
          </div>

          {isAccountMode && hasBank && hasGmail && (
            <div className="lightbox__tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeKind === 'bank'}
                className={`lightbox__tab ${activeKind === 'bank' ? 'is-active' : ''}`}
                onClick={() => setActiveKind('bank')}
              >
                <Landmark size={14} /> Bill NH
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeKind === 'gmail'}
                className={`lightbox__tab ${activeKind === 'gmail' ? 'is-active' : ''}`}
                onClick={() => setActiveKind('gmail')}
              >
                <Mail size={14} /> Bill Gmail
              </button>
            </div>
          )}

          <div className="lightbox__actions">
            {currentUrl && !isDataImage(currentUrl) && (
              <button type="button" className="btn btn--ghost btn--sm" onClick={handleCopy}>
                {copied ? <Check size={15} className="is-copied" /> : <Copy size={15} />}
                {copied ? 'Đã copy' : 'Copy link'}
              </button>
            )}
            {canOpen && (
              <a
                className="btn btn--primary btn--sm"
                href={openUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink size={15} /> Mở tab mới
              </a>
            )}
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Đóng">
              <X size={20} />
            </button>
          </div>
        </header>

        <div className="lightbox__body">
          {imgSrc ? (
            <img
              key={imgSrc}
              src={imgSrc}
              alt={currentTitle}
              className="lightbox__img"
              referrerPolicy="no-referrer"
              onError={handleImgError}
            />
          ) : (
            <div className="lightbox__fallback">
              <span className="lightbox__fallback-icon">
                <FileImage size={28} />
              </span>
              <p>Không hiển thị được ảnh xem trước trực tiếp.</p>
              {currentUrl && <code className="lightbox__raw">{currentUrl}</code>}
              {canOpen && (
                <a
                  className="btn btn--primary btn--sm"
                  href={openUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink size={15} /> Mở liên kết gốc
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
