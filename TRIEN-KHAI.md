# Triển khai backend Fuji ATS lên Cloudflare

Website và API chạy chung trong một Cloudflare Worker (`src/index.js`) có static assets. Dữ liệu form lưu trong D1, email báo gửi qua Email Routing, trang `/admin/` được bảo vệ bằng Cloudflare Access.

## Cấu trúc

| Thành phần | File |
|---|---|
| Cấu hình Worker, D1, email, rate limit, cron | `wrangler.toml` |
| Bảng dữ liệu | `migrations/0001_init.sql` |
| Định tuyến, cron xóa dữ liệu cũ | `src/index.js` |
| API công khai (`POST /api/requests`, `GET /api/reviews`) | `src/routes/public.js` |
| API quản trị (`/api/admin/*`) | `src/routes/admin.js` |
| Kiểm tra dữ liệu, Turnstile, Access JWT, email, CSV | `src/lib/` |
| Trang quản trị | `admin/index.html`, `assets/js/admin.js`, `assets/css/admin.css` |
| File không được public | `.assetsignore` |

## Chạy ở máy

```powershell
npm install
```

```powershell
npm run db:migrate:local
```

```powershell
npm run dev
```

Mở http://localhost:8787. File `.dev.vars` (không commit) chứa khóa thử Turnstile và `DEV_ADMIN_EMAIL`, cho phép vào `/admin/` trên localhost mà không cần Access. Email báo ở local được ghi ra file `.eml` trong `.wrangler/tmp/email/`.

```powershell
npm test
```

## Triển khai lần đầu

Làm trên tài khoản Cloudflare đứng tên Fuji ATS.

1. **Domain:** thêm domain của Fuji ATS vào Cloudflare (đổi nameserver tại nhà cung cấp domain).
2. **D1:**
   ```powershell
   npx wrangler d1 create fuji-ats --location apac
   ```
   Chép `database_id` trả về vào `wrangler.toml`, rồi:
   ```powershell
   npm run db:migrate:remote
   ```
3. **Email báo:** bật Email Routing cho domain, xác minh địa chỉ nhận `thangmayfujiats@gmail.com` (Cloudflare gửi thư xác nhận). Đặt `NOTIFY_FROM` trong `wrangler.toml` là một địa chỉ thuộc domain, ví dụ `website@<domain>`.
4. **Turnstile:** tạo widget cho domain (chế độ Managed). Chép site key vào `turnstileSiteKey` trong `assets/js/data.js`. Đặt secret key:
   ```powershell
   npx wrangler secret put TURNSTILE_SECRET
   ```
5. **Salt cho mã băm IP:** đặt một chuỗi ngẫu nhiên dài:
   ```powershell
   npx wrangler secret put IP_SALT
   ```
6. **Triển khai:**
   ```powershell
   npm run deploy
   ```
   Gắn Worker vào domain (Workers & Pages > fuji-ats > Settings > Domains & Routes).
7. **Cloudflare Access cho trang quản trị:** Zero Trust > Access > Applications > Add (Self-hosted). Thêm hai đường dẫn `<domain>/admin` và `<domain>/api/admin`. Policy: Allow, Include các email nhân viên được phép. Phương thức đăng nhập: One-time PIN. Sau khi tạo, chép **Application Audience (AUD) tag** và team domain (`<team>.cloudflareaccess.com`) vào `ACCESS_AUD` và `ACCESS_TEAM_DOMAIN` trong `wrangler.toml`, rồi deploy lại. Worker tự kiểm tra JWT của Access; thiếu một trong hai giá trị thì `/admin` luôn trả 401.
8. **Kiểm tra trên domain thật:** gửi một yêu cầu thử ở mỗi form, xác nhận email tới hộp thư, mở `/admin/` (phải đòi đăng nhập), đổi trạng thái bản ghi thử sang Spam.
9. **Tắt GitHub Pages** của repo sau khi domain mới chạy ổn, để khách không vào nhầm bản cũ.

## Vận hành

- **Rate limit:** 5 lần gửi mỗi 60 giây cho mỗi IP (binding `FORM_LIMITER`).
- **Thời gian lưu:** cron chạy 03:00 UTC ngày 1 hằng tháng, xóa yêu cầu `Đã đóng` và `Spam` không cập nhật quá `RETENTION_MONTHS` (mặc định 24) tháng. Phản hồi đang công bố không bị xóa.
- **Công bố phản hồi:** chỉ bật được khi khách đã đánh dấu đồng ý trong form. Trang Phản hồi cập nhật sau tối đa 60 giây.
- **Khi máy chủ lỗi:** form tự chuyển sang email soạn sẵn và hotline, khách không mất nội dung đã nhập.
- **Sao lưu D1:** D1 có Time Travel 30 ngày. Xuất thêm định kỳ nếu cần:
  ```powershell
  npx wrangler d1 export fuji-ats --remote --output backup.sql
  ```
  File backup chứa dữ liệu cá nhân của khách: lưu ở nơi có kiểm soát truy cập, không commit.

## Cần Fuji ATS xác nhận trước khi chạy thật

- Nội dung `chinh-sach-bao-mat.html` và thời gian lưu 24 tháng. Form thu họ tên, số điện thoại, email nên thuộc phạm vi Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân, và dữ liệu lưu trên hạ tầng Cloudflare có thể ngoài Việt Nam. Cần bộ phận pháp lý hoặc luật sư của Fuji ATS duyệt.
- Danh sách email nhân viên được vào trang quản trị.
- Giá tham khảo trong `assets/js/data.js` và số Zalo (vẫn chờ xác nhận từ trước).
