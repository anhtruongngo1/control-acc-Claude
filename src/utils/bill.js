/**
 * Tiện ích xử lý ảnh & link cho Bill ngân hàng và Bill Gmail.
 */

export function extractDriveFileId(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  let m = s.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
  if (m) return m[1];
  m = s.match(/drive\.google\.com\/(?:open|uc|thumbnail)\?[^#]*\bid=([a-zA-Z0-9_-]+)/i);
  if (m) return m[1];
  m = s.match(/lh3\.googleusercontent\.com\/d\/([a-zA-Z0-9_-]+)/i);
  if (m) return m[1];
  return '';
}

export function isDataImage(value) {
  return /^data:image\//i.test(String(value || '').trim());
}

export function isHttpUrl(value) {
  return /^https?:\/\//i.test(String(value || '').trim());
}

/** URL tối ưu để hiển thị trong thẻ <img> (tự đổi link Google Drive sang thumbnail rõ nét). */
export function getBillPreviewUrl(value, size = 1600) {
  const s = String(value || '').trim();
  if (!s) return '';
  if (isDataImage(s)) return s;
  const driveId = extractDriveFileId(s);
  if (driveId) return `https://drive.google.com/thumbnail?id=${driveId}&sz=w${size}`;
  if (isHttpUrl(s)) return s;
  return '';
}

/** URL dự phòng nếu thumbnail Drive bị lỗi tải. */
export function getBillFallbackPreviewUrl(value) {
  const driveId = extractDriveFileId(value);
  if (driveId) return `https://lh3.googleusercontent.com/d/${driveId}`;
  return '';
}

/** URL dùng khi bấm "Mở tab mới". */
export function getBillOpenUrl(value) {
  const s = String(value || '').trim();
  if (!s) return '';
  const driveId = extractDriveFileId(s);
  if (driveId) return `https://drive.google.com/file/d/${driveId}/view`;
  return s;
}

/**
 * Nén và resize ảnh phía trình duyệt trước khi upload lên Drive (hoặc lưu DEMO)
 * để tải nhanh, giữ chữ trên bill sắc nét và tránh quá dung lượng.
 */
export function compressImageFile(file, { maxWidth = 1400, quality = 0.84 } = {}) {
  return new Promise((resolve, reject) => {
    if (!file || !String(file.type || '').startsWith('image/')) {
      reject(new Error('Vui lòng chọn tệp hình ảnh (PNG, JPG, WebP…)'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không đọc được tệp ảnh'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Tệp ảnh không hợp lệ hoặc bị hỏng'));
      img.onload = () => {
        try {
          const scale = img.width > maxWidth ? maxWidth / img.width : 1;
          const width = Math.max(1, Math.round(img.width * scale));
          const height = Math.max(1, Math.round(img.height * scale));

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);

          const mimeType = 'image/jpeg';
          const dataUrl = canvas.toDataURL(mimeType, quality);
          const base64 = dataUrl.split(',')[1] || '';
          resolve({
            base64,
            mimeType,
            dataUrl,
            fileName: file.name || 'bill.jpg',
          });
        } catch {
          reject(new Error('Không xử lý được ảnh'));
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}
