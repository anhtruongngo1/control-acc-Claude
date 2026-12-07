# Quản lý Acc – React + Google Sheet (Apps Script)

Web quản lý acc (ngày bán, gói, giá, hoa hồng, tài khoản, mật khẩu, thiết bị, thẻ ngân hàng, người bán, tình trạng…).
**Dữ liệu nằm trong Google Sheet.** Web đọc/ghi qua một **Google Apps Script Web App**: thêm acc trên web thì sheet có thêm 1 dòng, sửa trên sheet thì web bấm "Làm mới" là thấy.

```
React (Vite)  ──fetch──▶  Apps Script Web App (/exec)  ──▶  Google Sheet (tab "Acc")
```

---

## 1. Cấu trúc thư mục

```
truong-ai/
├─ apps-script/
│  ├─ Code.gs              ← dán vào Apps Script của Google Sheet (API + định dạng sheet)
│  └─ appsscript.json      ← manifest (chỉ cần nếu dùng clasp)
├─ src/
│  ├─ api/sheetApi.js      ← gọi Apps Script (+ chế độ DEMO khi chưa có .env)
│  ├─ hooks/useAccounts.js ← state + thêm/sửa/xoá
│  ├─ components/          ← Form thêm acc, bảng, thống kê, bộ lọc…
│  ├─ config.js            ← danh sách GÓI (giá) và TÌNH TRẠNG
│  ├─ utils/format.js      ← format tiền, ngày
│  ├─ App.jsx
│  └─ index.css
├─ .env.example            ← mẫu biến môi trường
└─ package.json
```

---

## 2. Cài Apps Script vào Google Sheet

1. Tạo một Google Sheet mới (hoặc mở sheet bạn đang dùng).
2. **Đặt múi giờ cho sheet:** `Tệp → Cài đặt` (File → Settings) → Múi giờ `(GMT+07:00) Bangkok, Hà Nội…` → **Lưu**.
   (Không đặt thì giờ trên sheet có thể bị lệch so với web.)
3. Mở `Tiện ích mở rộng → Apps Script` (Extensions → Apps Script).
4. Xoá hết code mặc định trong `Code.gs`, **dán toàn bộ** nội dung file [apps-script/Code.gs](apps-script/Code.gs).
5. Sửa phần cấu hình ở đầu file:
   ```js
   const SHEET_NAME = 'Acc';                  // tên tab chứa dữ liệu
   const API_TOKEN  = 'doi-chuoi-bi-mat-nay'; // đổi thành chuỗi bí mật của bạn
   ```
   - `API_TOKEN`: tự đặt một chuỗi dài, khó đoán (ví dụ `acc-8f3k2LmQ9x`). Lát nữa sẽ copy chuỗi này vào `.env`.
   - Nếu bạn **đã có sẵn tab dữ liệu** (như ảnh mẫu), đặt `SHEET_NAME` đúng tên tab đó.
6. Bấm **Lưu** (Ctrl + S).
7. Ở thanh công cụ, chọn hàm **`setupSheet`** → bấm **Chạy** (Run).
   - Lần đầu Google hỏi quyền: chọn tài khoản → **Nâng cao** (Advanced) → **Đi tới … (không an toàn)** → **Cho phép**.
     Cảnh báo này xuất hiện vì đây là script do chính bạn viết, chưa được Google xác minh.
8. Quay lại Google Sheet: tab `Acc` đã có tiêu đề xanh, checkbox, dropdown Gói và Tình trạng, tô màu theo trạng thái.
   Từ giờ trên sheet có thêm menu **Quản lý Acc → Cài đặt / định dạng lại sheet**.

> **Sheet có sẵn dữ liệu?** `setupSheet` **không xoá dữ liệu**. Nó chỉ thêm cột còn thiếu, đánh ID cho dòng chưa có ID và định dạng lại.
> Lưu ý: nó **thay toàn bộ định dạng có điều kiện** (conditional formatting) của tab đó.
> Nếu tab của bạn đã là dạng **Bảng (Table)** và đã có sẵn dropdown/checkbox, có thể bỏ qua `setupSheet`, chỉ cần tên các cột đúng như mục 7.

---

## 3. Deploy Apps Script thành Web App

1. Trong Apps Script, bấm **Triển khai → Tùy chọn triển khai mới** (Deploy → New deployment).
2. Bấm ⚙️ cạnh "Chọn loại" → chọn **Ứng dụng web** (Web app).
3. Điền:
   | Mục | Giá trị |
   |---|---|
   | Mô tả | `v1` (tuỳ ý) |
   | Thực thi với tư cách (Execute as) | **Tôi** (Me) |
   | Người có quyền truy cập (Who has access) | **Bất kỳ ai** (Anyone) |
4. Bấm **Triển khai** → copy **URL ứng dụng web**, có dạng:
   ```
   https://script.google.com/macros/s/AKfycb................/exec
   ```
5. **Kiểm tra:** mở trình duyệt, dán URL + `?action=ping`:
   ```
   https://script.google.com/macros/s/AKfycb.../exec?action=ping
   ```
   Thấy `{"ok":true,"data":{"pong":true,...}}` là đã chạy.
   Thử tiếp `...exec?action=list&token=CHUOI_TOKEN_CUA_BAN` sẽ thấy danh sách acc dạng JSON.

> Tài khoản Google Workspace (email công ty/trường) có thể bị admin chặn quyền "Bất kỳ ai". Khi đó hãy dùng Gmail cá nhân.

### ⚠️ Mỗi lần sửa `Code.gs`

Code mới **chưa có hiệu lực** cho tới khi deploy lại:
**Triển khai → Quản lý các bản triển khai** (Manage deployments) → bấm ✏️ → **Phiên bản: Phiên bản mới** (New version) → **Triển khai**.
Làm cách này thì **URL giữ nguyên**. Nếu bấm "Tùy chọn triển khai mới" thì URL sẽ đổi và bạn phải sửa lại `.env`.

---

## 4. Cấu hình biến môi trường (.env)

Trong thư mục project, copy file mẫu:

```bash
# PowerShell
Copy-Item .env.example .env
# hoặc Git Bash / macOS / Linux
cp .env.example .env
```

Mở `.env` và điền:

```env
VITE_APPS_SCRIPT_URL=https://script.google.com/macros/s/AKfycb.../exec
VITE_API_TOKEN=acc-8f3k2LmQ9x
VITE_DEFAULT_SELLER=Trường
```

| Biến | Bắt buộc | Ý nghĩa |
|---|---|---|
| `VITE_APPS_SCRIPT_URL` | Có | URL Web App ở bước 3, **kết thúc bằng `/exec`** (không dùng link `/dev`). Để trống thì web chạy **chế độ DEMO** (lưu dữ liệu tạm trong trình duyệt). |
| `VITE_API_TOKEN` | Có (nếu `API_TOKEN` trong Code.gs khác rỗng) | Phải **giống hệt** `API_TOKEN` trong `Code.gs`. |
| `VITE_DEFAULT_SELLER` | Không | Tên người bán điền sẵn trong form. Sau lần lưu đầu tiên, web tự nhớ người bán gần nhất. |

> Sửa `.env` xong phải **tắt và chạy lại** `npm run dev`. Vite chỉ đọc `.env` lúc khởi động.
> File `.env` đã có trong `.gitignore`, không bị đẩy lên Git.

---

## 5. Cài đặt và chạy web

Yêu cầu: **Node.js 20.19+ hoặc 22.12+** (kiểm tra bằng `node -v`).

```bash
npm install      # cài thư viện (chỉ cần lần đầu)
npm run dev      # chạy web ở http://localhost:5173
```

Các lệnh khác:

```bash
npm run build    # build ra thư mục dist/
npm run preview  # xem thử bản build
```

### Deploy web lên mạng (Vercel / Netlify)

1. Đẩy code lên GitHub (file `.env` sẽ **không** được đẩy lên).
2. Trên Vercel/Netlify: Import project → Framework: **Vite** → Build command `npm run build` → Output `dist`.
3. Vào **Environment Variables** của Vercel/Netlify, thêm `VITE_APPS_SCRIPT_URL`, `VITE_API_TOKEN` (và `VITE_DEFAULT_SELLER` nếu cần) → Deploy.
4. Đổi biến môi trường thì phải **Redeploy**, vì biến được gắn vào lúc build.

---

## 6. Tính năng web

- **Thêm / sửa acc** bằng form: chọn gói Pro/Max/Ultra, giá bán và hoa hồng tự điền theo gói (sửa tay được), bật/tắt "Đã trả hoa hồng", "Đã huỷ gói", chọn tình trạng acc, ghi chú.
- **Lọc theo tháng** (tab Tháng 11/2026, Tháng 12/2026…), tìm kiếm, lọc theo người bán / gói / tình trạng.
- **Thống kê** theo bộ lọc: tổng acc, doanh thu, hoa hồng, hoa hồng chưa trả.
- **Sửa nhanh ngay trên bảng:** tick "Đã trả HH", "Đã huỷ gói", đổi tình trạng. Thay đổi ghi thẳng vào sheet.
- Bấm vào tài khoản để copy. Mật khẩu ẩn mặc định, có nút hiện/copy.
- Xoá acc thì dòng tương ứng trên sheet cũng bị xoá.

---

## 7. Các cột trên Google Sheet

Cột được nhận diện **theo tên** (không phân biệt hoa/thường, có dấu hay không), nên bạn có thể đổi thứ tự cột hoặc chèn thêm cột riêng. Code không động vào các cột lạ đó.

| Cột trên sheet | Field trong web | Kiểu |
|---|---|---|
| ID | `id` | Số, tự tăng |
| Ngày bán | `saleDate` | Ngày giờ `dd/MM/yyyy HH:mm` |
| Gói | `plan` | Pro / Max / Ultra |
| Giá bán | `price` | Số |
| Hoa hồng | `commission` | Số |
| Tài khoản | `account` | Chữ (bắt buộc) |
| Mật khẩu | `password` | Chữ |
| Thiết bị | `device` | Chữ |
| Tên thẻ ngân hàng | `bankCard` | Chữ |
| Người bán | `seller` | Chữ |
| Đã trả hoa hồng chưa | `commissionPaid` | Checkbox |
| Đã huỷ gói | `cancelled` | Checkbox |
| Tình trạng acc | `status` | Sống / Chết / Kháng nghị / Đã hoàn tiền / Chưa hoàn tiền / Chết hẳn |
| Ghi chú | `note` | Chữ |

Nhập tay trên sheet vẫn được: dòng nào có Tài khoản mà thiếu ID sẽ được tự đánh ID khi web tải dữ liệu.

---

## 8. Tuỳ chỉnh

| Muốn đổi | Sửa ở đâu |
|---|---|
| Giá / hoa hồng mặc định của gói | `src/config.js` → `PLANS` |
| Thêm / bớt gói | `src/config.js` → `PLANS` **và** `apps-script/Code.gs` → `PLANS` (cho dropdown trên sheet) |
| Danh sách tình trạng | `src/config.js` → `STATUSES` **và** `Code.gs` → `STATUSES`, `STATUS_COLORS` |
| Tên tab sheet | `Code.gs` → `SHEET_NAME` |
| Màu header / màu trạng thái trên sheet | `Code.gs` → `HEADER_BG`, `PLAN_COLORS`, `STATUS_COLORS` rồi chạy lại `setupSheet` |

Sửa `Code.gs` xong nhớ **deploy phiên bản mới** (mục 3).

---

## 9. API của Apps Script

| Method | Gọi | Kết quả |
|---|---|---|
| GET | `?action=ping` | Kiểm tra deploy (không cần token) |
| GET | `?action=list&token=...` | Danh sách acc |
| POST | `{ "action": "create", "token": "...", "data": {...} }` | Acc vừa tạo (có `id`) |
| POST | `{ "action": "update", "token": "...", "id": 3, "data": { "status": "Chết" } }` | Acc sau khi sửa. Chỉ cần gửi các field thay đổi. |
| POST | `{ "action": "delete", "token": "...", "id": 3 }` | `{ "id": 3 }` |

Mọi response có dạng `{ "ok": true, "data": ... }` hoặc `{ "ok": false, "error": "..." }`.
POST gửi với `Content-Type: text/plain` để trình duyệt không gửi preflight CORS (Apps Script không hỗ trợ).

---

## 10. Lỗi thường gặp

| Hiện tượng | Cách xử lý |
|---|---|
| Web vẫn ghi "Chế độ demo" | `.env` chưa có `VITE_APPS_SCRIPT_URL`, hoặc chưa chạy lại `npm run dev` sau khi sửa `.env`. |
| `Không kết nối được Apps Script` / `Failed to fetch` | URL sai hoặc không kết thúc bằng `/exec`; Web App chưa để **Bất kỳ ai**; chưa deploy. |
| `Apps Script không trả về JSON` | Thường do quyền truy cập không phải "Bất kỳ ai", nên Google trả về trang đăng nhập. |
| `Sai API token` | `VITE_API_TOKEN` trong `.env` khác `API_TOKEN` trong `Code.gs`. Nếu vừa đổi token trong Code.gs thì phải deploy phiên bản mới. |
| `Tab "Acc" thiếu cột: …` | Tên cột trên sheet không khớp. Chạy `setupSheet` hoặc đổi tên cột theo mục 7. |
| Sửa Code.gs mà web không thay đổi | Chưa deploy **phiên bản mới** (mục 3). |
| Giờ trên sheet lệch 7 tiếng | Đặt múi giờ sheet về GMT+7 (bước 2.2). |
| Thao tác hơi chậm (1–3 giây) | Bình thường với Apps Script. Bảng sửa nhanh hiển thị ngay, sync ở nền. |

---

## 11. Lưu ý bảo mật

- Sheet chứa **mật khẩu acc**. `VITE_API_TOKEN` được build vào file JS của web, nên **ai có link web đều xem được toàn bộ dữ liệu**. Token chỉ chặn người lạ gọi thẳng vào URL Apps Script.
- **Không chia sẻ link web công khai.** Nếu deploy lên mạng, hãy bật bảo vệ bằng mật khẩu (ví dụ Vercel Password Protection, Cloudflare Access) hoặc chỉ chạy ở máy mình (`npm run dev`).
- Đổi token: sửa `API_TOKEN` trong `Code.gs` → deploy phiên bản mới → sửa `VITE_API_TOKEN` → chạy lại web (hoặc redeploy trên Vercel).
#   c o n t r o l - a c c - C l a u d e  
 