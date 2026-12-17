/**
 * ============================================================
 *  QUẢN LÝ ACC & EMAIL – Google Apps Script API
 * ------------------------------------------------------------
 *  Dán TOÀN BỘ file này vào: Google Sheet → Tiện ích mở rộng → Apps Script
 *  Sau khi sửa code: Triển khai → Quản lý các tùy chọn triển khai → ✏️
 *  → Phiên bản: Phiên bản mới → Triển khai (URL giữ nguyên).
 *
 *  API Acc (tab đầu tiên / SHEET_NAME):
 *    GET  ?action=ping                       -> kiểm tra deploy
 *    GET  ?action=list&token=...             -> danh sách acc + dropdown
 *    POST {action:'create', token, data}     -> thêm acc
 *    POST {action:'update', token, id, data} -> sửa acc
 *    POST {action:'delete', token, id}       -> xoá acc
 *    POST {action:'upload_bill', token, ...} -> tải ảnh bill lên Google Drive
 *
 *  API Email (tab "test mail" / EMAIL_SHEET_NAME):
 *    GET  ?action=email_list&token=...             -> danh sách email + dropdown
 *    POST {action:'email_create', token, data}     -> thêm email
 *    POST {action:'email_update', token, id, data} -> sửa email
 *    POST {action:'email_delete', token, id}       -> xoá email
 * ============================================================
 */

// ======================= CẤU HÌNH =======================

const SCRIPT_VERSION = 'v4-drive-bills-renewed';

/**
 * Tên tab Quản lý Acc.
 * Để '' (rỗng) -> tự động dùng tab đầu tiên (gid=0).
 */
const SHEET_NAME = '';

/** Tên tab Quản lý Email (tìm không phân biệt hoa/thường). */
const EMAIL_SHEET_NAME = 'test mail';

/** Tên thư mục trên Google Drive để lưu ảnh & danh mục Bill (KHÔNG ghi vào Google Sheet). */
const BILL_FOLDER_NAME = 'Quan-ly-Acc-Bills';
const BILL_INDEX_FILE = 'bills-index.json';
const PROP_BILL_FOLDER_ID = 'BILL_FOLDER_ID';
const PROP_BILL_INDEX_ID = 'BILL_INDEX_FILE_ID';

/** Chuỗi bí mật – phải TRÙNG với VITE_API_TOKEN trong file .env của web. Để '' nếu không dùng. */
const API_TOKEN = 'doi-chuoi-bi-mat-nay';

const DEFAULT_PLANS = ['Pro', 'Max', 'Ultra'];
const DEFAULT_STATUSES = ['Đang hoạt động', 'Tạm khóa'];
const DEFAULT_EMAIL_STATUSES = ['Đang hoạt động', 'Chưa dùng', 'Tạm khóa', 'Đã hủy'];

/** Cột của tab Quản lý Acc. */
const COLUMNS = [
  { key: 'id',             header: 'ID',            required: true,  aliases: ['STT'] },
  { key: 'saleDate',       header: 'Ngày bán',      required: false, aliases: ['Ngày đăng kí', 'Ngày đăng ký', 'Ngày tạo'] },
  { key: 'plan',           header: 'Gói',           required: false, aliases: ['Gói đang dùng', 'Plan'] },
  { key: 'price',          header: 'Giá bán',       required: false, aliases: ['Giá'] },
  { key: 'commission',     header: 'Hoa hồng',      required: false, aliases: ['HH'] },
  { key: 'account',        header: 'Tài khoản',     required: true,  aliases: ['Email', 'Account'] },
  { key: 'password',       header: 'Mật khẩu',      required: false, aliases: ['Password'] },
  { key: 'device',         header: 'Thiết bị',      required: false, aliases: ['Device'] },
  { key: 'bankCard',       header: 'Thẻ ngân hàng', required: false, aliases: ['Tên thẻ ngân hàng', 'Số thẻ ngân hàng', 'Tên ngân hàng'] },
  { key: 'seller',         header: 'Người bán',     required: false, aliases: ['Tên người', 'Người tạo'] },
  { key: 'commissionPaid', header: 'Đã trả HH',     required: false, aliases: ['Đã trả hoa hồng chưa', 'Đã trả hoa hồng'] },
  { key: 'cancelled',      header: 'Đã huỷ gói',    required: false, aliases: ['Đã hủy gói'] },
  { key: 'status',         header: 'Tình trạng',    required: false, aliases: ['Trạng thái', 'Tình trạng acc', 'Status'] },
  { key: 'note',           header: 'Ghi chú',       required: false, aliases: ['Note'] },
];

/** Cột của tab Quản lý Email ("test mail"). */
const EMAIL_COLUMNS = [
  { key: 'id',          header: 'ID',                required: false, aliases: ['STT'] },
  { key: 'email',       header: 'Tên mail',          required: true,  aliases: ['Email', 'Mail', 'Tên email', 'Tài khoản'] },
  { key: 'password2fa', header: 'Mật khẩu 2FA',      required: false, aliases: ['Mật khẩu / 2FA', 'Mat khau 2fa', 'Mật khẩu', '2FA', 'Password 2FA', 'Password'] },
  { key: 'claudeDate',  header: 'Ngày dùng Claude',  required: false, aliases: ['Ngày dùng', 'Ngay dung claude', 'Ngày đăng ký', 'Ngày đăng kí', 'Ngày'] },
  { key: 'status',      header: 'Tình trạng',        required: false, aliases: ['Trạng thái', 'Status'] },
  { key: 'note',        header: 'Ghi chú',           required: false, aliases: ['Note'] },
  { key: 'registrar',   header: 'Tên người đăng ký', required: false, aliases: ['Tên người đăng kí', 'Người đăng ký', 'Người đăng kí', 'Tên người', 'Người bán', 'Người tạo'] },
];

const TEXT_KEYS = ['plan', 'account', 'password', 'device', 'bankCard', 'seller', 'status', 'note'];
const EMAIL_TEXT_KEYS = ['email', 'password2fa', 'status', 'note', 'registrar'];

// ======================= KIỂM TRA AN TOÀN =======================

/**
 * Chạy hàm này trong Apps Script để kiểm tra nhận diện cả 2 tab: Acc & test mail.
 */
function testConnection() {
  const accSheet = getSheet_();
  const accInfo = getTableInfo_(accSheet, COLUMNS, 'account');
  const accRes = listAccounts_();

  let emailSummary = '';
  try {
    const emailSheet = getEmailSheet_(false);
    if (!emailSheet) {
      emailSummary = '- Tab "' + EMAIL_SHEET_NAME + '": chưa tạo (sẽ tự tạo khi web gọi lần đầu)';
    } else {
      const emailRes = listEmails_();
      emailSummary =
        '- Tab Email: ' + emailSheet.getName() +
        ' (' + emailRes.items.length + ' email, trạng thái: ' + emailRes.meta.statuses.join(', ') + ')';
    }
  } catch (err) {
    emailSummary = '- Tab "' + EMAIL_SHEET_NAME + '" lỗi: ' + err.message;
  }

  let billSummary = '';
  try {
    const folder = getBillFolder_(true);
    const index = loadBillsIndex_();
    billSummary =
      '- Thư mục Drive (' + folder.getName() + '): OK, đang lưu bill/gia hạn của ' +
      Object.keys(index).length + ' acc — không ghi vào Sheet';
  } catch (err) {
    billSummary = '- Thư mục Bill (Drive) lỗi: ' + err.message;
  }

  const msg =
    'Kết nối OK!\n' +
    '- Tab Acc: ' + accSheet.getName() + ' (dòng tiêu đề: ' + accInfo.headerRow + ', ' + accRes.items.length + ' acc)\n' +
    emailSummary + '\n' +
    billSummary;
  Logger.log(msg);
  try {
    SpreadsheetApp.getUi().alert(msg);
  } catch (e) {
    /* chạy từ trình soạn thảo Apps Script */
  }
}

// ======================= WEB API =======================

function doGet(e) {
  return respond_(function () {
    const p = (e && e.parameter) || {};
    const action = p.action || 'list';
    if (action === 'ping') {
      const sheet = getSheet_();
      const info = getTableInfo_(sheet, COLUMNS, 'account');
      return { pong: true, version: SCRIPT_VERSION, sheet: sheet.getName(), headerRow: info.headerRow, time: new Date().toISOString() };
    }
    checkToken_(p.token);
    if (action === 'list') return listAccounts_();
    if (action === 'email_list') return listEmails_();
    throw new Error('Action không hợp lệ: ' + action);
  });
}

function doPost(e) {
  return respond_(function () {
    const raw = (e && e.postData && e.postData.contents) || '{}';
    const body = JSON.parse(raw);
    checkToken_(body.token);
    switch (body.action) {
      case 'create': return createAccount_(body.data || {});
      case 'update': return updateAccount_(body.id, body.data || {});
      case 'delete': return deleteAccount_(body.id);
      case 'upload_bill': return uploadBill_(body);
      case 'email_create': return createEmail_(body.data || {});
      case 'email_update': return updateEmail_(body.id, body.data || {});
      case 'email_delete': return deleteEmail_(body.id);
      default: throw new Error('Action không hợp lệ: ' + body.action);
    }
  });
}

function respond_(fn) {
  let out;
  try {
    out = { ok: true, data: fn() };
  } catch (err) {
    out = { ok: false, error: String((err && err.message) || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function checkToken_(token) {
  if (API_TOKEN && token !== API_TOKEN) {
    throw new Error('Sai API token (VITE_API_TOKEN trong .env không khớp API_TOKEN trong Code.gs)');
  }
}

// ======================= CRUD ACC =======================

function listAccounts_() {
  const sheet = getSheet_();
  const info = getTableInfo_(sheet, COLUMNS, 'account');
  if (hasMissingIds_(sheet, info, 'account')) {
    withLock_(function () { fillMissingIds_(sheet, info, 'account'); });
  }

  const last = lastDataRow_(sheet, info, 'account');
  const startRow = info.headerRow + 1;
  const billsIndex = loadBillsIndex_();
  let items = [];
  if (last >= startRow) {
    const tz = sheet.getParent().getSpreadsheetTimeZone();
    items = sheet
      .getRange(startRow, 1, last - startRow + 1, info.width)
      .getValues()
      .map(function (row) { return attachBills_(rowToAccount_(row, info.map, tz), billsIndex); })
      .filter(function (o) { return o.id !== '' || o.account !== ''; });
  }

  return {
    items: items,
    meta: extractAccMeta_(sheet, info, items),
  };
}

function createAccount_(data) {
  return withLock_(function () {
    const sheet = getSheet_();
    const info = getTableInfo_(sheet, COLUMNS, 'account');
    const obj = sanitizeAccount_(data);
    if (!obj.account) throw new Error('Tài khoản không được để trống');

    const last = lastDataRow_(sheet, info, 'account');
    obj.id = maxId_(sheet, info, last) + 1;

    const rowNum = last + 1;
    if (rowNum + 1 > sheet.getMaxRows()) {
      sheet.insertRowsAfter(sheet.getMaxRows(), 50);
      SpreadsheetApp.flush();
    }

    copyRowTemplate_(sheet, info, last, rowNum);
    writeMappedRow_(sheet, rowNum, obj, info, COLUMNS, TEXT_KEYS, true);

    if (obj.bankBill || obj.gmailBill || obj.renewed) {
      setAccountDriveMeta_(obj.id, obj);
    }

    const saved = readAccountRow_(sheet, rowNum, info);
    saved.bankBill = obj.bankBill;
    saved.gmailBill = obj.gmailBill;
    saved.renewed = obj.renewed;
    saved.renewedAt = obj.renewedAt;
    return saved;
  });
}

function updateAccount_(id, data) {
  if (id === undefined || id === null || id === '') throw new Error('Thiếu ID cần sửa');
  return withLock_(function () {
    const sheet = getSheet_();
    const info = getTableInfo_(sheet, COLUMNS, 'account');
    const rowNum = findRowById_(sheet, info, id, 'account');
    const billsIndex = loadBillsIndex_();
    const current = attachBills_(readAccountRow_(sheet, rowNum, info), billsIndex);

    const merged = Object.assign({}, current, data, { id: current.id });
    if (data.renewed === true && !current.renewed && !data.renewedAt) {
      merged.renewedAt = Utilities.formatDate(
        new Date(),
        sheet.getParent().getSpreadsheetTimeZone() || 'Asia/Ho_Chi_Minh',
        'yyyy-MM-dd',
      );
    } else if (data.renewed === false) {
      merged.renewedAt = '';
    }
    const obj = sanitizeAccount_(merged);
    if (!obj.account) throw new Error('Tài khoản không được để trống');

    writeMappedRow_(sheet, rowNum, obj, info, COLUMNS, TEXT_KEYS, true);

    if (
      obj.bankBill !== current.bankBill ||
      obj.gmailBill !== current.gmailBill ||
      obj.renewed !== current.renewed ||
      obj.renewedAt !== current.renewedAt
    ) {
      setAccountDriveMeta_(current.id, obj, billsIndex);
    }

    const saved = readAccountRow_(sheet, rowNum, info);
    saved.bankBill = obj.bankBill;
    saved.gmailBill = obj.gmailBill;
    saved.renewed = obj.renewed;
    saved.renewedAt = obj.renewedAt;
    return saved;
  });
}

// ======================= BILL & UPLOAD ẢNH (CHỈ LƯU GOOGLE DRIVE) =======================

function uploadBill_(body) {
  let base64 = String(body.base64 || '').trim();
  let mimeType = String(body.mimeType || '').trim();

  if (!base64 && body.dataUrl) {
    const m = String(body.dataUrl).match(/^data:([^;]+);base64,(.+)$/);
    if (m) {
      mimeType = mimeType || m[1];
      base64 = m[2];
    }
  }
  if (!base64) throw new Error('Không có dữ liệu ảnh để tải lên');
  if (!mimeType) mimeType = 'image/jpeg';
  if (mimeType.indexOf('image/') !== 0) {
    throw new Error('Chỉ hỗ trợ tải lên tệp hình ảnh (PNG, JPG, WebP...)');
  }

  const bytes = Utilities.base64Decode(base64);
  if (bytes.length > 10 * 1024 * 1024) {
    throw new Error('Ảnh vượt quá giới hạn 10MB');
  }

  const kind = body.kind === 'gmail' ? 'bill-gmail' : 'bill-ngan-hang';
  const rawAcc = String(body.account || '').replace(/[^a-zA-Z0-9._-]+/g, '_').slice(0, 40);
  const ext = mimeToExt_(mimeType, body.fileName);
  const stamp = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyyMMdd-HHmmss');
  const fileName = [kind, rawAcc || 'acc', stamp].join('_') + '.' + ext;

  const folder = getBillFolder_(true);
  const blob = Utilities.newBlob(bytes, mimeType, fileName);
  const file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

  const fileId = file.getId();
  return {
    fileId: fileId,
    name: file.getName(),
    url: 'https://drive.google.com/file/d/' + fileId + '/view',
    thumbnailUrl: 'https://drive.google.com/thumbnail?id=' + fileId + '&sz=w1600',
  };
}

function getBillFolder_(createIfMissing) {
  const props = PropertiesService.getScriptProperties();
  const cachedId = props.getProperty(PROP_BILL_FOLDER_ID);
  if (cachedId) {
    try {
      const f = DriveApp.getFolderById(cachedId);
      if (f && !f.isTrashed()) return f;
    } catch (e) {
      /* thư mục cũ không còn tồn tại */
    }
  }

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let parent = null;
  try {
    const parents = DriveApp.getFileById(ss.getId()).getParents();
    if (parents.hasNext()) parent = parents.next();
  } catch (e) {
    /* fallback dùng thư mục gốc Drive */
  }

  const scope = parent || DriveApp;
  const existing = scope.getFoldersByName(BILL_FOLDER_NAME);
  if (existing.hasNext()) {
    const found = existing.next();
    props.setProperty(PROP_BILL_FOLDER_ID, found.getId());
    return found;
  }

  if (!createIfMissing) return null;
  const created = scope.createFolder(BILL_FOLDER_NAME);
  props.setProperty(PROP_BILL_FOLDER_ID, created.getId());
  return created;
}

function getBillsIndexFile_(createIfMissing) {
  const props = PropertiesService.getScriptProperties();
  const cachedId = props.getProperty(PROP_BILL_INDEX_ID);
  if (cachedId) {
    try {
      const f = DriveApp.getFileById(cachedId);
      if (f && !f.isTrashed()) return f;
    } catch (e) {
      /* file cũ không còn tồn tại */
    }
  }

  const folder = getBillFolder_(createIfMissing);
  if (!folder) return null;

  const existing = folder.getFilesByName(BILL_INDEX_FILE);
  if (existing.hasNext()) {
    const found = existing.next();
    props.setProperty(PROP_BILL_INDEX_ID, found.getId());
    return found;
  }

  if (!createIfMissing) return null;
  const created = folder.createFile(BILL_INDEX_FILE, '{}', MimeType.PLAIN_TEXT);
  props.setProperty(PROP_BILL_INDEX_ID, created.getId());
  return created;
}

function loadBillsIndex_() {
  try {
    const file = getBillsIndexFile_(false);
    if (!file) return {};
    const raw = file.getBlob().getDataAsString('UTF-8').trim();
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (e) {
    return {};
  }
}

function setAccountDriveMeta_(id, obj, existingIndex) {
  const key = String(id).trim();
  if (!key) return;
  const index = existingIndex ? Object.assign({}, existingIndex) : loadBillsIndex_();
  const b = String(obj.bankBill || '').trim();
  const g = String(obj.gmailBill || '').trim();
  const renewed = toBool_(obj.renewed);
  const renewedAt = renewed ? String(obj.renewedAt || '').trim() : '';
  if (!b && !g && !renewed) {
    delete index[key];
  } else {
    index[key] = { bankBill: b, gmailBill: g, renewed: renewed, renewedAt: renewedAt };
  }
  const file = getBillsIndexFile_(true);
  file.setContent(JSON.stringify(index, null, 2));
}

function removeAccountBills_(id) {
  try {
    const key = String(id).trim();
    if (!key) return;
    const file = getBillsIndexFile_(false);
    if (!file) return;
    const index = loadBillsIndex_();
    if (!Object.prototype.hasOwnProperty.call(index, key)) return;
    delete index[key];
    file.setContent(JSON.stringify(index, null, 2));
  } catch (e) {
    /* không chặn việc xoá acc nếu Drive tạm lỗi */
  }
}

function attachBills_(acc, billsIndex) {
  const entry = (billsIndex && billsIndex[String(acc.id).trim()]) || {};
  acc.bankBill = String(entry.bankBill || '').trim();
  acc.gmailBill = String(entry.gmailBill || '').trim();
  acc.renewed = toBool_(entry.renewed);
  acc.renewedAt = acc.renewed ? String(entry.renewedAt || '').trim() : '';
  return acc;
}

function mimeToExt_(mimeType, fileName) {
  const map = {
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif',
  };
  if (map[mimeType]) return map[mimeType];
  const m = String(fileName || '').match(/\.([a-zA-Z0-9]{2,5})$/);
  return m ? m[1].toLowerCase() : 'jpg';
}

function deleteAccount_(id) {
  if (id === undefined || id === null || id === '') throw new Error('Thiếu ID cần xoá');
  return withLock_(function () {
    const sheet = getSheet_();
    const info = getTableInfo_(sheet, COLUMNS, 'account');
    sheet.deleteRow(findRowById_(sheet, info, id, 'account'));
    removeAccountBills_(id);
    return { id: id };
  });
}

// ======================= CRUD EMAIL ("test mail") =======================

function listEmails_() {
  const sheet = getEmailSheet_(true);
  const info = ensureEmailTableInfo_(sheet);
  if (hasMissingIds_(sheet, info, 'email')) {
    withLock_(function () { fillMissingIds_(sheet, info, 'email'); });
  }

  const last = lastDataRow_(sheet, info, 'email');
  const startRow = info.headerRow + 1;
  let items = [];
  if (last >= startRow) {
    const tz = sheet.getParent().getSpreadsheetTimeZone();
    items = sheet
      .getRange(startRow, 1, last - startRow + 1, info.width)
      .getValues()
      .map(function (row) { return rowToEmail_(row, info.map, tz); })
      .filter(function (o) { return o.id !== '' || o.email !== ''; });
  }

  return {
    items: items,
    meta: extractEmailMeta_(sheet, info, items),
  };
}

function createEmail_(data) {
  return withLock_(function () {
    const sheet = getEmailSheet_(true);
    const info = ensureEmailTableInfo_(sheet);
    const obj = sanitizeEmail_(data);
    if (!obj.email) throw new Error('Tên mail không được để trống');

    const last = lastDataRow_(sheet, info, 'email');
    obj.id = maxId_(sheet, info, last) + 1;

    const rowNum = last + 1;
    if (rowNum > sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(), 50);

    copyRowTemplate_(sheet, info, last, rowNum);
    writeMappedRow_(sheet, rowNum, obj, info, EMAIL_COLUMNS, EMAIL_TEXT_KEYS, false);
    if (info.map.claudeDate !== undefined && obj.claudeDate instanceof Date) {
      sheet.getRange(rowNum, info.map.claudeDate + 1).setNumberFormat('yyyy-MM-dd');
    }
    return readEmailRow_(sheet, rowNum, info);
  });
}

function updateEmail_(id, data) {
  if (id === undefined || id === null || id === '') throw new Error('Thiếu ID cần sửa');
  return withLock_(function () {
    const sheet = getEmailSheet_(true);
    const info = ensureEmailTableInfo_(sheet);
    const rowNum = findRowById_(sheet, info, id, 'email');
    const current = readEmailRow_(sheet, rowNum, info);

    const merged = Object.assign({}, current, data, { id: current.id });
    const obj = sanitizeEmail_(merged);
    if (!obj.email) throw new Error('Tên mail không được để trống');

    writeMappedRow_(sheet, rowNum, obj, info, EMAIL_COLUMNS, EMAIL_TEXT_KEYS, false);
    if (info.map.claudeDate !== undefined && obj.claudeDate instanceof Date) {
      sheet.getRange(rowNum, info.map.claudeDate + 1).setNumberFormat('yyyy-MM-dd');
    }
    return readEmailRow_(sheet, rowNum, info);
  });
}

function deleteEmail_(id) {
  if (id === undefined || id === null || id === '') throw new Error('Thiếu ID cần xoá');
  return withLock_(function () {
    const sheet = getEmailSheet_(true);
    const info = ensureEmailTableInfo_(sheet);
    sheet.deleteRow(findRowById_(sheet, info, id, 'email'));
    return { id: id };
  });
}

// ======================= NHẬN DIỆN SHEET & CỘT =======================

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (SHEET_NAME) {
    const named = findSheetByName_(ss, SHEET_NAME);
    if (!named) throw new Error('Không tìm thấy tab "' + SHEET_NAME + '" trong file Google Sheet.');
    return named;
  }
  const sheets = ss.getSheets();
  for (let i = 0; i < sheets.length; i++) {
    if (sheets[i].getSheetId() === 0) return sheets[i];
  }
  return sheets[0];
}

function getEmailSheet_(createIfMissing) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = findSheetByName_(ss, EMAIL_SHEET_NAME);
  if (!sheet && createIfMissing) {
    sheet = ss.insertSheet(EMAIL_SHEET_NAME);
  }
  return sheet;
}

function findSheetByName_(ss, name) {
  const exact = ss.getSheetByName(name);
  if (exact) return exact;
  const target = normalize_(name);
  const sheets = ss.getSheets();
  for (let i = 0; i < sheets.length; i++) {
    if (normalize_(sheets[i].getName()) === target) return sheets[i];
  }
  return null;
}

/** Nếu tab "test mail" trống thì tự khởi tạo tiêu đề; nếu đã có bảng mà thiếu cột ID thì bổ sung cột ID ở cuối. */
function ensureEmailTableInfo_(sheet) {
  if (sheet.getLastRow() === 0 || sheet.getLastColumn() === 0) {
    const headers = EMAIL_COLUMNS.map(function (c) { return c.header; });
    sheet.getRange(1, 1, 1, headers.length)
      .setValues([headers])
      .setBackground('#3f4c82')
      .setFontColor('#ffffff')
      .setFontWeight('bold')
      .setVerticalAlignment('middle');
    sheet.setFrozenRows(1);
    sheet.setRowHeight(1, 32);
  }
  let info = getTableInfo_(sheet, EMAIL_COLUMNS, 'email');
  if (info.map.id === undefined) {
    const newCol = sheet.getLastColumn() + 1;
    if (newCol > sheet.getMaxColumns()) {
      sheet.insertColumnsAfter(sheet.getMaxColumns(), newCol - sheet.getMaxColumns());
    }
    sheet.getRange(info.headerRow, newCol).setValue('ID');
    info = getTableInfo_(sheet, EMAIL_COLUMNS, 'email');
  }
  return info;
}

/** Quét 25 dòng đầu để tự tìm dòng tiêu đề bảng. */
function getTableInfo_(sheet, columnsDef, primaryKey) {
  const maxScan = Math.min(25, sheet.getLastRow() || 1);
  const width = sheet.getLastColumn();
  if (!width) throw new Error('Tab "' + sheet.getName() + '" chưa có dữ liệu.');

  const rows = sheet.getRange(1, 1, maxScan, width).getValues();
  let headerRow = -1;
  let bestMap = null;
  let bestScore = 0;

  for (let r = 0; r < rows.length; r++) {
    const map = {};
    let score = 0;
    columnsDef.forEach(function (c) {
      const idx = findHeader_(rows[r], c);
      if (idx !== -1) {
        map[c.key] = idx;
        score++;
      }
    });
    if (map[primaryKey] !== undefined && score >= 2 && score > bestScore) {
      bestScore = score;
      bestMap = map;
      headerRow = r + 1;
    }
  }

  if (!bestMap || headerRow === -1) {
    throw new Error('Không tìm thấy dòng tiêu đề bảng phù hợp trong tab "' + sheet.getName() + '".');
  }

  const missing = columnsDef
    .filter(function (c) { return c.required && bestMap[c.key] === undefined; })
    .map(function (c) { return c.header; });
  if (missing.length) {
    throw new Error('Tab "' + sheet.getName() + '" thiếu cột bắt buộc: ' + missing.join(', '));
  }

  const idxs = Object.keys(bestMap).map(function (k) { return bestMap[k]; });
  return {
    headerRow: headerRow,
    map: bestMap,
    width: width,
    firstCol: Math.min.apply(null, idxs),
    lastCol: Math.max.apply(null, idxs),
  };
}

function readValidationList_(sheet, info, key) {
  const sampleRow = info.headerRow + 1;
  if (info.map[key] === undefined || sampleRow > sheet.getMaxRows()) return [];
  try {
    const rule = sheet.getRange(sampleRow, info.map[key] + 1).getDataValidation();
    if (!rule) return [];
    const type = rule.getCriteriaType();
    const args = rule.getCriteriaValues();
    if (type === SpreadsheetApp.DataValidationCriteria.VALUE_IN_LIST && Array.isArray(args[0])) {
      return args[0].map(function (v) { return String(v).trim(); }).filter(Boolean);
    }
    if (type === SpreadsheetApp.DataValidationCriteria.VALUE_IN_RANGE && args[0] && args[0].getValues) {
      return args[0].getValues().reduce(function (acc, r) { return acc.concat(r); }, [])
        .map(function (v) { return String(v).trim(); }).filter(Boolean);
    }
  } catch (e) {
    /* ignore */
  }
  return [];
}

function mergeUnique_() {
  const seen = {};
  const out = [];
  for (let i = 0; i < arguments.length; i++) {
    const arr = arguments[i] || [];
    for (let j = 0; j < arr.length; j++) {
      const v = String(arr[j] || '').trim();
      if (v && !seen[v]) {
        seen[v] = true;
        out.push(v);
      }
    }
  }
  return out;
}

function extractAccMeta_(sheet, info, items) {
  const fromItems = function (key) { return items.map(function (it) { return it[key]; }); };
  return {
    hasSaleDate: info.map.saleDate !== undefined,
    plans: mergeUnique_(readValidationList_(sheet, info, 'plan'), DEFAULT_PLANS, fromItems('plan')),
    statuses: mergeUnique_(readValidationList_(sheet, info, 'status'), DEFAULT_STATUSES, fromItems('status')),
    devices: mergeUnique_(readValidationList_(sheet, info, 'device'), fromItems('device')),
    sellers: mergeUnique_(fromItems('seller')),
  };
}

function extractEmailMeta_(sheet, info, items) {
  const fromItems = function (key) { return items.map(function (it) { return it[key]; }); };
  return {
    statuses: mergeUnique_(readValidationList_(sheet, info, 'status'), DEFAULT_EMAIL_STATUSES, fromItems('status')),
    registrars: mergeUnique_(readValidationList_(sheet, info, 'registrar'), fromItems('registrar')),
  };
}

// ======================= HELPERS CHUNG =======================

function withLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

function findHeader_(headers, column) {
  const names = [column.header].concat(column.aliases || []).map(normalize_);
  for (let i = 0; i < headers.length; i++) {
    if (names.indexOf(normalize_(headers[i])) !== -1) return i;
  }
  return -1;
}

function normalize_(s) {
  return String(s == null ? '' : s)
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function lastDataRow_(sheet, info, primaryKey) {
  const last = sheet.getLastRow();
  const startRow = info.headerRow + 1;
  if (last < startRow) return info.headerRow;
  const count = last - startRow + 1;
  const ids = sheet.getRange(startRow, info.map.id + 1, count, 1).getValues();
  const primaries = sheet.getRange(startRow, info.map[primaryKey] + 1, count, 1).getValues();
  for (let i = count - 1; i >= 0; i--) {
    if (String(ids[i][0]).trim() !== '' || String(primaries[i][0]).trim() !== '') {
      return startRow + i;
    }
  }
  return info.headerRow;
}

function maxId_(sheet, info, last) {
  const startRow = info.headerRow + 1;
  if (last < startRow) return 0;
  return sheet
    .getRange(startRow, info.map.id + 1, last - startRow + 1, 1)
    .getValues()
    .reduce(function (m, r) { return Math.max(m, Number(r[0]) || 0); }, 0);
}

function hasMissingIds_(sheet, info, primaryKey) {
  const last = lastDataRow_(sheet, info, primaryKey);
  const startRow = info.headerRow + 1;
  if (last < startRow) return false;
  const count = last - startRow + 1;
  const ids = sheet.getRange(startRow, info.map.id + 1, count, 1).getValues();
  const primaries = sheet.getRange(startRow, info.map[primaryKey] + 1, count, 1).getValues();
  return ids.some(function (r, i) { return String(r[0]).trim() === '' && String(primaries[i][0]).trim() !== ''; });
}

function fillMissingIds_(sheet, info, primaryKey) {
  const last = lastDataRow_(sheet, info, primaryKey);
  const startRow = info.headerRow + 1;
  if (last < startRow) return;
  const count = last - startRow + 1;
  const range = sheet.getRange(startRow, info.map.id + 1, count, 1);
  const ids = range.getValues();
  const primaries = sheet.getRange(startRow, info.map[primaryKey] + 1, count, 1).getValues();
  let max = ids.reduce(function (m, r) { return Math.max(m, Number(r[0]) || 0); }, 0);
  let changed = false;
  ids.forEach(function (r, i) {
    if (String(r[0]).trim() === '' && String(primaries[i][0]).trim() !== '') {
      r[0] = ++max;
      changed = true;
    }
  });
  if (changed) range.setValues(ids);
}

function findRowById_(sheet, info, id, primaryKey) {
  const last = lastDataRow_(sheet, info, primaryKey);
  const startRow = info.headerRow + 1;
  if (last >= startRow) {
    const ids = sheet.getRange(startRow, info.map.id + 1, last - startRow + 1, 1).getValues();
    for (let i = 0; i < ids.length; i++) {
      if (String(ids[i][0]).trim() === String(id).trim()) return startRow + i;
    }
  }
  throw new Error('Không tìm thấy dòng có ID ' + id + ' (có thể đã bị xoá trên sheet)');
}

function copyRowTemplate_(sheet, info, last, rowNum) {
  if (last <= info.headerRow) return;
  try {
    const span = info.lastCol - info.firstCol + 1;
    const src = sheet.getRange(last, info.firstCol + 1, 1, span);
    const dst = sheet.getRange(rowNum, info.firstCol + 1, 1, span);
    src.copyTo(dst, SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
    src.copyTo(dst, SpreadsheetApp.CopyPasteType.PASTE_DATA_VALIDATION, false);
  } catch (e) {
    /* bỏ qua nếu dòng mẫu có gộp ô, Table hoặc vượt kích thước */
  }
}

function writeMappedRow_(sheet, rowNum, obj, info, columnsDef, textKeys, blankZeroMoney) {
  const span = info.lastCol - info.firstCol + 1;
  const endCol = info.firstCol + span;
  if (rowNum > sheet.getMaxRows()) {
    sheet.insertRowsAfter(sheet.getMaxRows(), rowNum - sheet.getMaxRows() + 20);
    SpreadsheetApp.flush();
  }
  if (endCol > sheet.getMaxColumns()) {
    sheet.insertColumnsAfter(sheet.getMaxColumns(), endCol - sheet.getMaxColumns());
    SpreadsheetApp.flush();
  }
  const range = sheet.getRange(rowNum, info.firstCol + 1, 1, span);
  const values = range.getValues()[0];
  const formulas = range.getFormulas()[0];
  const row = values.map(function (v, i) { return formulas[i] || v; });

  columnsDef.forEach(function (c) {
    if (info.map[c.key] === undefined) return;
    let v = obj[c.key];
    if (blankZeroMoney && (c.key === 'price' || c.key === 'commission') && !v) v = '';
    else if (textKeys.indexOf(c.key) !== -1) v = asText_(v);
    row[info.map[c.key] - info.firstCol] = v;
  });

  range.setValues([row]);
}

function readAccountRow_(sheet, rowNum, info) {
  const tz = sheet.getParent().getSpreadsheetTimeZone();
  return rowToAccount_(sheet.getRange(rowNum, 1, 1, info.width).getValues()[0], info.map, tz);
}

function readEmailRow_(sheet, rowNum, info) {
  const tz = sheet.getParent().getSpreadsheetTimeZone();
  return rowToEmail_(sheet.getRange(rowNum, 1, 1, info.width).getValues()[0], info.map, tz);
}

function formatDateCell_(raw, tz) {
  if (raw instanceof Date && !isNaN(raw.getTime())) {
    return Utilities.formatDate(raw, tz || 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd');
  }
  return raw == null ? '' : String(raw).trim();
}

function rowToAccount_(row, map, tz) {
  const get = function (k) { return map[k] === undefined ? '' : row[map[k]]; };
  const str = function (v) { return v == null ? '' : String(v); };
  const rawId = get('id');
  return {
    id: String(rawId).trim() === '' ? '' : (Number(rawId) || String(rawId)),
    saleDate: formatDateCell_(get('saleDate'), tz),
    plan: str(get('plan')).trim(),
    price: toNumber_(get('price')),
    commission: toNumber_(get('commission')),
    account: str(get('account')).trim(),
    password: str(get('password')),
    device: str(get('device')).trim(),
    bankCard: str(get('bankCard')).trim(),
    seller: str(get('seller')).trim(),
    commissionPaid: toBool_(get('commissionPaid')),
    cancelled: toBool_(get('cancelled')),
    status: str(get('status')).trim(),
    bankBill: '',
    gmailBill: '',
    renewed: false,
    renewedAt: '',
    note: str(get('note')),
  };
}

function rowToEmail_(row, map, tz) {
  const get = function (k) { return map[k] === undefined ? '' : row[map[k]]; };
  const str = function (v) { return v == null ? '' : String(v); };
  const rawId = get('id');
  return {
    id: String(rawId).trim() === '' ? '' : (Number(rawId) || String(rawId)),
    email: str(get('email')).trim(),
    password2fa: str(get('password2fa')),
    claudeDate: formatDateCell_(get('claudeDate'), tz),
    status: str(get('status')).trim(),
    note: str(get('note')),
    registrar: str(get('registrar')).trim(),
  };
}

function sanitizeAccount_(d) {
  const str = function (v) { return (v == null ? '' : String(v)).trim(); };
  let saleDate = parseDate_(d.saleDate);
  if (!saleDate && d.saleDate) saleDate = String(d.saleDate).trim();
  return {
    id: d.id,
    saleDate: saleDate || '',
    plan: str(d.plan) || DEFAULT_PLANS[0],
    price: toNumber_(d.price),
    commission: toNumber_(d.commission),
    account: str(d.account),
    password: d.password == null ? '' : String(d.password),
    device: str(d.device),
    bankCard: str(d.bankCard),
    seller: str(d.seller),
    commissionPaid: toBool_(d.commissionPaid),
    cancelled: toBool_(d.cancelled),
    status: str(d.status) || DEFAULT_STATUSES[0],
    bankBill: str(d.bankBill),
    gmailBill: str(d.gmailBill),
    renewed: toBool_(d.renewed),
    renewedAt: toBool_(d.renewed) ? str(d.renewedAt) : '',
    note: d.note == null ? '' : String(d.note),
  };
}

function sanitizeEmail_(d) {
  const str = function (v) { return (v == null ? '' : String(v)).trim(); };
  let claudeDate = parseDate_(d.claudeDate);
  if (!claudeDate && d.claudeDate) claudeDate = String(d.claudeDate).trim();
  return {
    id: d.id,
    email: str(d.email),
    password2fa: d.password2fa == null ? '' : String(d.password2fa),
    claudeDate: claudeDate || '',
    status: str(d.status) || DEFAULT_EMAIL_STATUSES[0],
    note: d.note == null ? '' : String(d.note),
    registrar: str(d.registrar),
  };
}

function parseDate_(v) {
  if (!v) return null;
  if (v instanceof Date) return isNaN(v.getTime()) ? null : v;
  const s = String(v).trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/);
  if (m) return new Date(+m[3], +m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0));
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}

function toNumber_(v) {
  if (typeof v === 'number') return v;
  const n = Number(String(v == null ? '' : v).replace(/[^\d-]/g, ''));
  return isNaN(n) ? 0 : n;
}

function toBool_(v) {
  if (typeof v === 'boolean') return v;
  return ['true', '1', 'x', 'yes', 'có', 'co', '✓', '✔'].indexOf(String(v == null ? '' : v).trim().toLowerCase()) !== -1;
}

function asText_(v) {
  const s = v == null ? '' : String(v);
  if (s === '') return '';
  if (/^[=+\-@']/.test(s) || /^(true|false)$/i.test(s) || /^[\d\s.,:\/%$eE+-]+$/.test(s)) return "'" + s;
  return s;
}
