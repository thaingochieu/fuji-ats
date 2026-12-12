# DESIGN.md — Fuji ATS

> Quy chuẩn **Doanh nghiệp năng động** cho website Thang Máy Fuji ATS (cung cấp, lắp đặt, sửa chữa, bảo trì thang máy — Hà Đông, Hà Nội).
> AI Agent PHẢI đọc file này trước khi viết hoặc sửa bất kỳ giao diện nào và tuân thủ mọi quy tắc.
> Nếu yêu cầu của người dùng mâu thuẫn với file này, hãy hỏi lại thay vì tự ý bỏ qua.

---

## 1. Triết lý thiết kế: Doanh nghiệp năng động

Hướng cũ "trắng ấm, serif, tĩnh, kỹ thuật trước" bị đánh giá đơn điệu. Hướng mới theo phong cách web công ty thang máy Việt Nam: mạnh, rõ, hướng bán hàng. Bảng màu (v3.1, khách hàng chọn): **than chì + đồng champagne**, hợp với ảnh cabin inox gương và thang kính khung vàng của công ty. **ATS là viết tắt của An toàn – Tiện nghi – Sang trọng**; khẩu hiệu dưới logo: "An toàn · Tiện nghi · Sang trọng". Thông điệp thương hiệu: "Nâng Tầm Mọi Công Trình", "Tổng kho thang máy", "Uy tín – Chất lượng – An toàn – Đẳng cấp", "Tùy chỉnh linh hoạt cho mọi công trình", "An Toàn – Tiện Nghi – Sang Trọng".

1. **Doanh nghiệp và sản phẩm lên trước.** Thông tin công ty, sản phẩm, dịch vụ và công trình thật nằm ở phần trên, nổi bật. Nội dung kỹ thuật (quy trình, công cụ tính, blog, thông số) đặt thấp hơn và trình bày gọn.
2. **Tương phản mạnh, nhịp rõ.** Xen kẽ dải than chì và dải sáng; đồng champagne là điểm bấm và điểm nhấn, không phải nền.
3. **Liên hệ luôn trong tầm tay.** Hotline và "Nhận báo giá" xuất hiện ở topbar, header, hero và CTA band.
4. **Năng động nhưng trung thực.** Hình ảnh thật, số liệu thật. Không có bằng chứng thì không đưa ra tuyên bố.

---

## 2. Bảng màu

| Token | Hex | Vai trò |
|---|---|---|
| `--color-navy-900` | `#17191D` | Nền tối: topbar, hero, dải dịch vụ, footer, khối kết quả |
| `--color-brand` | `#2A2E35` | Màu thương hiệu: nút phụ, liên kết, icon, header bảng, CTA band |
| `--color-brand-hover` | `#121418` | Hover của nút/liên kết brand |
| `--color-brand-soft` | `#F2EEE6` | Nền nhạt ấm: ô icon, tag bài viết |
| `--color-gold` | `#D2AE6D` | **Nền CTA chính** (đồng champagne; chữ trên nó = `--color-on-accent`), điểm nhấn nhỏ |
| `--color-gold-hover` | `#BE9752` | Hover của CTA |
| `--color-gold-text` | `#75561A` | Chữ tông đồng trên nền sáng (eyebrow, khẩu hiệu dưới logo) |
| `--color-on-accent` | `#17191D` | Chữ trên nền champagne |
| `--color-accent-on-dark` | `#E3C68E` | Chữ/icon nhấn trên nền tối |
| `--color-ink` | `#17191D` | Tiêu đề |
| `--color-text` | `#2A2C30` | Nội dung chính |
| `--color-muted` | `#5E5A53` | Thông tin phụ, chú thích (xám ấm) |
| `--color-line` | `#E4DDD0` | Viền, đường phân cách |
| `--color-bg` | `#FFFFFF` | Nền mặc định |
| `--color-bg-soft` | `#F8F5F0` | Nền khu vực xen kẽ (trắng ngà) |
| `--color-on-dark` | `#FFFFFF` | Chữ trên nền tối |
| `--color-on-dark-muted` | `#CFC9BF` | Chữ phụ trên nền tối |
| `--color-success` | `#15803D` | Thông báo thành công |
| `--color-error` | `#B91C1C` | Lỗi form |

Tên token `navy`/`gold` giữ từ v3.0 để không phải đổi code; giá trị là than chì/champagne. Các lớp phủ trong suốt dùng `--rgb-dark: 23 25 29`, `--rgb-brand: 42 46 53`, `--rgb-accent: 210 174 109` (ví dụ `rgb(var(--rgb-dark) / .9)`); không viết cứng mã màu trong CSS thành phần.

Giá trị chuẩn nằm trong `:root` của `assets/css/style.css`.

### Quy tắc dùng màu
- **Champagne (gold)** chỉ dành cho CTA chính và điểm nhấn nhỏ (badge, gạch chân, số thứ tự, icon nhấn trên nền tối). Tối đa **một CTA champagne** trong mỗi khu vực cỡ một màn hình. Không dùng champagne làm nền lớn.
- **Không bao giờ đặt chữ trắng trên champagne** — chữ trên nó luôn là `--color-on-accent`.
- Chữ tông đồng trên nền sáng dùng `--color-gold-text`, không dùng `--color-gold`.
- Trên nền tối: chữ `--color-on-dark` / `--color-on-dark-muted`; điểm nhấn dùng `--color-accent-on-dark`.
- Liên kết trong đoạn văn: `--color-brand` + gạch dưới. Không chỉ dùng màu để báo trạng thái, lỗi hoặc liên kết.

---

## 3. Typography

Một họ font duy nhất: **Be Vietnam Pro** (thiết kế cho tiếng Việt), trọng lượng 400 500 600 700 800.

```css
:root { --font: "Be Vietnam Pro", system-ui, sans-serif; }
```

| Vai trò | Cỡ | Line-height | Độ đậm |
|---|---|---|---|
| H1 | `clamp(2.1rem, 1.3rem + 3.2vw, 3.6rem)` | 1.15 | 800 |
| H2 | `clamp(1.65rem, 1.2rem + 1.8vw, 2.5rem)` | 1.2 | 800 |
| H3 | `1.25rem` | 1.35 | 700 |
| Body | `1rem` | 1.65 | 400 |
| Small / caption | `0.875rem` | 1.5 | 400–500 |
| Eyebrow | `0.875rem` | 1.4 | 700, màu `--color-gold-text` (nền sáng) hoặc `--color-accent-on-dark` (nền tối) |
| Nút / menu | `1rem` | 1.3 | 600–700 |

- Eyebrow viết **sentence case**, không viết hoa toàn bộ và không giãn chữ (tracked all-caps).
- Đoạn văn tối đa `68ch`. Không nén letter-spacing đến mức dấu tiếng Việt chạm nhau.
- Số liệu, giá, thông số căn cột dùng `font-variant-numeric: tabular-nums`.
- **Kiểm tra subset tiếng Việt:** tải đủ subset `vietnamese`; kiểm tra chữ hoa, chữ thường, dấu kết hợp trên tiêu đề, nút, ô nhập và font dự phòng, ví dụ "NÂNG TẦM MỌI CÔNG TRÌNH – Thang máy gia đình đã kiểm định".

---

## 4. Spacing

Thang (px): **4 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 48 · 64 · 80 · 96**

- 4–16: icon–nhãn, trường form, ảnh–chú thích.
- 20–48: padding card, gutter lưới, khoảng giữa nhóm nội dung.
- 48 / 56 / 64: khoảng cách khu vực (mobile / tablet / desktop). Đã giảm từ 64 / 80 / 96 theo góp ý ngày Dec 12, 2026.
- Lề ngang: 16px mobile, 24px tablet, 32px desktop; khung nội dung tối đa ~1200px, căn giữa.

---

## 5. Bo góc

| Token | Giá trị | Dùng cho |
|---|---|---|
| `--radius-sm` | `6px` | Nút, ô nhập |
| `--radius-md` | `12px` | Card |
| `--radius-lg` | `20px` | Panel nổi bật, ảnh hero |
| `--radius-pill` | `999px` | Badge, chip |

---

## 6. Đổ bóng

| Token | Giá trị | Dùng cho |
|---|---|---|
| `--shadow-sm` | `0 1px 2px rgba(15,23,42,.06)` | Viền nhẹ cho header dính, ô nhập |
| `--shadow-md` | `0 10px 30px rgb(var(--rgb-brand) / .12)` | Card khi hover, thẻ liên hệ nhanh |
| `--shadow-lg` | `0 24px 48px rgb(var(--rgb-dark) / .22)` | **Chỉ** thẻ nổi trong hero |

- Card ở trạng thái nghỉ dùng viền `1px solid var(--color-line)` hoặc nền `--color-bg-soft`, không gắn bóng đồng loạt; bóng xuất hiện khi hover.
- Không glassmorphism, neumorphism, neon/glow.

---

## 7. Motion

- Hover: `200ms ease-out`. Card nâng `translateY(-4px)` + `--shadow-md`; ảnh trong khung `overflow: hidden` phóng `scale(1.04)`. Nút đổi màu nền, không dịch chuyển.
- Hero: fade-up `500ms`, chạy **một lần** khi tải trang. Nội dung vẫn hiển thị khi không có JavaScript.
- `@media (prefers-reduced-motion: reduce)`: tắt toàn bộ transition/animation không thiết yếu, transform hover và cuộn mượt.
- Không parallax, nhấp nháy, đếm số chạy, carousel tự chạy.

---

## 8. Quy tắc layout

### Thứ tự trang chủ
1. **Topbar** (nền tối): địa chỉ, hotline (`tel:`), email (ẩn dưới 1180px), Facebook.
2. **Header dính, nền trắng:** logo + khẩu hiệu ATS · menu · nút "Nhận báo giá". Hotline không đặt trong header desktop (để menu không bị đè chữ); trên mobile hotline nằm trong menu và thanh gọi dưới đáy. Logo không co lại ở desktop; dưới 1400px ẩn khẩu hiệu dưới logo.
3. **Hero** (nền tối, lớp phủ than chì trên ảnh): collage ảnh thật, H1, gạch đầu dòng giá trị, 2 CTA (champagne "Nhận báo giá" + nút viền trắng "Gọi hotline"); **dải liên hệ nhanh** nổi (`--shadow-lg`, `--radius-lg`) đè mép dưới hero.
4. **Ý nghĩa tên ATS:** 3 thẻ chữ lớn A · T · S = An toàn · Tiện nghi · Sang trọng. Phương châm "Uy tín, Chất lượng, An toàn, Đẳng cấp" đặt trong đoạn giới thiệu.
5. **Về Fuji ATS:** ảnh + giới thiệu + dữ kiện **đã xác thực** (không có số thì bỏ dải số).
6. **Sản phẩm:** card ảnh, nhãn "giá tham khảo".
7. **Dịch vụ:** dải tối, 4 card dịch vụ.
8. **Công trình đã bàn giao:** lưới ảnh thật; chú thích chỉ dùng tên đã xác thực ("KĐT HUD3 Sơn Tây", "Ocean Park 3"), còn lại mô tả chung không gắn tên.
9. **Hình ảnh thi công thực tế.**
10. **CTA band:** dải `--color-brand`, chữ sáng, nút CTA champagne.
11. **Kiến thức & công cụ** (gọn): link công cụ tính, quy trình 5 bước, 3 bài viết mới nhất, FAQ dạng accordion.
12. **Footer** nền tối: thông tin công ty, liên kết, liên hệ.

### Nguyên tắc chung
- Mobile-first: 1 cột dưới 640px; 2 cột từ 640px; 3–4 cột từ 1024px.
- Xen kẽ nền trắng / `--color-bg-soft` / nền tối; không đặt hai dải tối liền nhau (trừ topbar–hero và CTA–footer có ranh giới rõ).
- Tiêu đề khu vực: eyebrow + H2 + 1 câu dẫn; căn trái hoặc căn giữa, thống nhất trong trang.
- Header không che đích liên kết neo (`scroll-margin-top`). Vùng chạm ≥ 44×44px.

### Thành phần
- **Nút chính:** nền `--color-gold`, chữ `--color-ink`, 700, padding `12px 24px`, `--radius-sm`; hover `--color-gold-hover`.
- **Nút phụ:** nền `--color-brand`, chữ trắng (hover `--color-brand-hover`), hoặc viền brand trên nền sáng / viền trắng trên nền tối.
- Focus: outline 3px, offset 2px — `--color-brand` trên nền sáng, `--color-accent-on-dark` hoặc trắng trên nền tối.
- **Danh sách bài viết:** lưới thẻ (1 cột mobile, tự động 2–3 cột desktop). Mỗi thẻ gồm ảnh thumbnail 16:10, tiêu đề, mô tả (tối đa 3 dòng), tag chủ đề và ngày đăng. Cả thẻ bấm được để mở bài chi tiết (liên kết trên tiêu đề phủ toàn thẻ); không có nút "Đọc bài", không có cột meta bên trái. Trang chi tiết có ảnh bìa 16:9.
- **Form:** nhãn luôn hiển thị phía trên ô nhập; lỗi bằng chữ cạnh trường (`--color-error`). **Form không có backend** — không hứa "đã gửi thành công"; hướng người dùng gọi hotline/Zalo hoặc dùng `mailto:`, và nói rõ điều đó.

---

## 9. Hình ảnh & icon

- **Chỉ dùng ảnh thật** của Fuji ATS — nguồn hiện tại là trang Facebook công ty, lưu trong `assets/img/projects/`. Không ảnh stock, ảnh AI, người mẫu giả; không trình bày ảnh minh họa như công trình đã làm.
- Crop giữ chủ thể (cửa thang, cabin, chi tiết lắp đặt). Gallery dùng tỉ lệ nhất quán (4:3) trong một nhóm; hero ảnh bo `--radius-lg`.
- Ảnh hero/collage có lớp phủ tối đủ để chữ đạt AA. `alt` mô tả bằng tiếng Việt; ảnh trang trí `alt=""`. Khai báo `width`/`height`, `loading="lazy"` trừ ảnh hero.
- Thiếu ảnh: dùng ô trung tính và `[CẦN BỔ SUNG: ảnh …]` trong bản nháp.
- **Icon:** một bộ SVG nét đồng nhất (ví dụ Lucide), 20–24px, nét 2px; brand trên nền sáng, champagne hoặc trắng trên nền tối; ô nền icon `--color-brand-soft`, `--radius-md`. Icon trang trí `aria-hidden="true"`; nút chỉ có icon phải có tên truy cập. Không emoji.

---

## 10. Giọng văn

- Tiếng Việt, tự tin, gần gũi, hướng hành động. Xưng "chúng tôi" / "Fuji ATS", gọi khách "quý khách" (thống nhất).
- Được dùng khẩu hiệu thương hiệu ở mục 1. Tiêu đề nói lợi ích cụ thể; CTA là động từ: "Nhận báo giá", "Gọi tư vấn", "Xem sản phẩm".
- Thuật ngữ kỹ thuật dùng đúng, giải thích ngắn.
- **Quy tắc trung thực:**
  - Không bịa số liệu (số công trình, năm kinh nghiệm…), đánh giá, tên khách hàng, chứng nhận, đối tác.
  - Không viết "miễn phí", "24/7", số năm bảo hành hay thời gian thi công trừ khi doanh nghiệp xác nhận.
  - Mọi giá ghi "**giá tham khảo, chờ Fuji ATS xác nhận**".
  - Chưa có dữ liệu: `[CẦN BỔ SUNG: …]` trong bản nháp, không xuất bản tuyên bố chưa xác thực.

---

## 11. Accessibility

- **WCAG AA:** chữ thường ≥ 4.5:1, chữ lớn và thành phần điều khiển ≥ 3:1, kiểm tra theo nền thực tế (kể cả ảnh có lớp phủ). Cặp an toàn: ink trên gold, trắng trên nền tối/brand, gold-text trên trắng.
- HTML ngữ nghĩa, một `h1` mỗi trang, heading đúng thứ bậc, `lang="vi"`.
- Điều hướng bằng bàn phím, `:focus-visible` rõ ràng, có skip link.
- Tôn trọng `prefers-reduced-motion` (mục 7). Chữ nội dung không nhỏ hơn 14px (`0.875rem`) — chỉ dùng cho chú thích.
- Font `display=swap`; kiểm tra subset tiếng Việt (mục 3).

---

## 12. Logo

- Giữ nguyên tỷ lệ, màu; không thêm hiệu ứng, không kéo giãn. Vùng an toàn tối thiểu bằng chiều cao chữ "A" trong logo. Cao tối thiểu 40px.
- Logo hiện có là **navy trên nền sáng**. **Không tồn tại bản logo đảo màu** — không tự tạo, không đổi màu bằng CSS filter.
- **Không đặt logo-mark navy trực tiếp lên nền tối.** Trên topbar/footer/dải tối, đặt logo trong khối nền sáng (trắng, `--radius-md`, padding đủ vùng an toàn) hoặc chỉ dùng chữ tên công ty màu trắng.
- Ưu tiên SVG; nếu PNG thì giữ nền trong suốt.

---

## 13. Không bao giờ làm

- Gradient tím–xanh, gradient trang trí kiểu AI, glassmorphism, neumorphism, neon/glow.
- Emoji làm icon hoặc trang trí.
- Dùng Inter/Roboto (hoặc font mặc định) làm font chính; dùng **quá 2 typeface**; font thiếu dấu tiếng Việt.
- Ảnh stock, ảnh AI, người giả, ảnh bắt tay/văn phòng sáo rỗng; giả mạo ảnh công trình.
- Bịa số liệu, đánh giá, chứng nhận, tên khách hàng; tự thêm "miễn phí", "24/7", số năm bảo hành.
- Gắn cùng một đổ bóng cho mọi card ở trạng thái nghỉ.
- Carousel tự chạy, popup chặn nội dung, chuyển động không tắt được.
- Chữ trắng trên champagne; nền champagne lớn; hơn một CTA champagne trong một khu vực cỡ màn hình.
- Đưa quy trình, công cụ tính, blog, bảng thông số lên trên phần giới thiệu công ty/sản phẩm/dịch vụ.
- Đổi màu, tỷ lệ logo; tự tạo logo đảo màu; đặt logo navy trên nền tối không có khối nền sáng.
- Cặp màu không đạt WCAG AA; bỏ focus bàn phím.

---

## 14. Font link

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&display=swap" rel="stylesheet">
```

Không giới hạn ký tự bằng tham số `text` (sẽ mất glyph tiếng Việt). Khai báo token mục 2–7 trong `:root`; component dùng biến theo vai trò, không lặp mã màu.

---

*Phiên bản 3.1 — Doanh nghiệp năng động, bảng màu than chì và đồng champagne. Cập nhật khi chốt thêm quyết định thiết kế.*
