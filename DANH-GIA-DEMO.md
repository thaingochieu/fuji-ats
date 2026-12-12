# Đánh giá demo website Thang Máy Fuji ATS

Ngày đánh giá: Dec 12, 2026 · Phạm vi: 10 trang HTML tĩnh, `assets/css/style.css`, `assets/js/main.js`, `assets/js/data.js` · Đối chiếu với `DESIGN.md` v3.1

## Cách kiểm tra

- Chạy site bằng máy chủ tĩnh cục bộ, xem trên trình duyệt ở 1366×850 (desktop) và 375×812 (mobile).
- Thử luồng: form nhanh trang chủ → trang Báo giá → gửi yêu cầu; công cụ Dự toán; bộ lọc Dự án, Blog.
- Quét mã bằng `avoid-ai-design` (detect.mjs) và `impeccable detect` (cả file tĩnh và trang đang chạy).
- Kiểm tra bằng script: số `h1`, `alt` ảnh, cỡ chữ dưới 14px, tràn ngang, vùng chạm dưới 44px, console.

## Tổng quan

Demo đã ở mức tốt cho một bản trình bày khách hàng. Bảng màu than chì và đồng champagne ăn khớp với ảnh cabin inox và thang kính khung vàng. Toàn site dùng một font Be Vietnam Pro, dấu tiếng Việt hiển thị đúng. Ảnh đều là ảnh thật. Giá luôn đi kèm nhãn "giá tham khảo". Không có lỗi console, không tràn ngang, mỗi trang một `h1`, ảnh đều có `alt`.

Các điểm cần sửa nằm ở bốn nhóm: vài chỗ vi phạm quy tắc của `DESIGN.md`, form báo giá còn yếu về dữ liệu và trạng thái, trang chủ dài và lặp, thiếu vài kênh liên hệ mà khách Việt Nam dùng nhiều nhất (Zalo).

| Hạng mục | Điểm (1–5) | Ghi chú ngắn |
|---|---|---|
| Màu sắc | 4 | Đúng bảng màu; dùng champagne quá tay ở khối Sản phẩm |
| Typography | 4 | Một font, dấu chuẩn; nhiều nhãn 12–12.8px dưới mức tối thiểu |
| Layout | 3.5 | Đúng thứ tự `DESIGN.md`; trang chủ dài, nhiều khối dạng thẻ giống nhau |
| Nội dung | 3.5 | Trung thực, có nhãn giá; còn vài tuyên bố chưa xác thực, ảnh có chữ quảng cáo dính sẵn |
| Tính năng | 3.5 | Dự toán tốt; form chưa có backend, chưa có Zalo |
| Accessibility | 4 | Skip link, focus, ARIA tốt; vùng chạm và cỡ chữ nhỏ cần chỉnh |

## 1. Vi phạm `DESIGN.md` (nên sửa trước khi gửi khách)

| # | Vấn đề | Vị trí | Quy tắc bị vi phạm |
|---|---|---|---|
| 1.1 | Khối Sản phẩm có 4 nút champagne cùng một hàng (3 "Nhận báo giá" + "Xem tất cả sản phẩm"). Trang chủ có 10 nút `btn--gold` | `index.html` khối `#home-products`, `main.js` `productCard` | Mục 2, 13: tối đa một CTA champagne mỗi màn hình |
| 1.2 | Công cụ dự toán hiển thị "Thời gian thi công dự kiến: 45 – 60 ngày" và câu "Gồm thiết bị, vận chuyển, lắp đặt và chạy thử" | `du-toan.html`, `data.js` `pricing.types[*].days` | Mục 10: không ghi thời gian thi công khi doanh nghiệp chưa xác nhận |
| 1.3 | Nhãn chữ 12–12.8px: khẩu hiệu dưới logo, `dt` "Tải trọng/Điểm dừng", chip trên ảnh sản phẩm, dòng "Chờ Fuji ATS xác nhận…" | `style.css` | Mục 11: chữ nội dung không nhỏ hơn 14px |
| 1.4 | Khẩu hiệu dưới logo vẫn hiện trên mobile và xuống 2 dòng ("Sang / trọng") | Header mobile 375px | Mục 8: dưới 1400px ẩn khẩu hiệu |
| 1.5 | Trên nền tối, focus dùng `--color-gold` thay cho `--color-accent-on-dark` hoặc trắng | `style.css` dòng 39 | Mục 8, phần Thành phần |
| 1.6 | Giờ làm việc ghi "Luôn mở cửa (theo trang Facebook)" | Footer, Liên hệ | Gần với tuyên bố "24/7" bị cấm ở mục 10; cần Fuji ATS xác nhận giờ thật |

## 2. Màu sắc

- **Giữ nguyên bảng màu.** Than chì `#17191D` và champagne `#D2AE6D` hợp ảnh sản phẩm; các cặp chữ chính đạt AA.
- **Giảm champagne ở khối Sản phẩm.** Đổi nút "Nhận báo giá" trên từng thẻ thành nút viền brand hoặc liên kết chữ; giữ một nút champagne cho cả khối. Thẻ "Thang tải hàng, bệnh viện…" màu tối nên dùng nút viền trắng.
- **Hộp kết quả gửi form đang màu xanh lá "Đã ghi nhận".** Màu thành công khiến khách nghĩ yêu cầu đã tới công ty, trong khi thực tế chưa gửi. Đổi sang tông thông tin (nền `--color-brand-soft`, viền brand) và đưa nút "Gửi qua email / Gọi hotline / Zalo" lên làm hành động chính.
- **`DESIGN.md` mục 6 còn ghi mã bóng xanh navy cũ** (`rgba(11,58,130,…)`, `rgba(7,29,69,…)`), trong khi `style.css` đã dùng `rgb(var(--rgb-brand) / …)`. Cập nhật `DESIGN.md` cho khớp code để lần sửa sau không quay lại màu cũ.
- **Viền trên 6px màu champagne ở CTA band và footer.** Bộ quét `avoid-ai-design` gắn cờ K4 (sọc màu). Có thể giữ vì là chủ đích thương hiệu, nhưng nên chọn một chỗ (footer) thay vì cả hai dải tối liền nhau.

## 3. Layout

- **Trang chủ quá dài.** Mobile cao khoảng 14.550px (gần 18 màn hình), desktop khoảng 8.450px. Đề xuất:
  - Gộp "Ý nghĩa tên ATS" vào khối "Về Fuji ATS" (3 chữ A · T · S thành một hàng nhỏ cạnh đoạn giới thiệu). Trên mobile mỗi thẻ chữ đang chiếm gần một màn hình.
  - Lưới "Công trình đã bàn giao" giảm từ 9 ảnh xuống 5–6 ảnh, còn lại để trang Dự án.
  - Khối "Kiến thức và công cụ" giữ 2 thẻ (Dự toán, Bài viết); quy trình 5 bước đã có trên trang Dịch vụ.
- **Nhiều khối cùng một khuôn "ô icon vuông + tiêu đề + đoạn"** (dịch vụ, công cụ, thẻ tải hàng). `impeccable` gắn cờ 9 lần (`icon-tile-stack`). Đề xuất: thẻ dịch vụ dùng ảnh thật thay icon (dữ liệu `services[].img` đã có sẵn); thẻ công cụ đặt icon cùng hàng với tiêu đề.
- **Hero.** Tiêu đề tô màu một cụm ("lắp đặt trọn gói") và eyebrow có gạch đầu là hai mẫu quen của trang do AI tạo. Có thể giữ eyebrow, bỏ tô màu cụm từ, hoặc thay bằng khẩu hiệu thương hiệu "Nâng tầm mọi công trình" làm H1.
- **Khối Công cụ** có thẻ "Dự toán kinh phí" trống phía dưới vì cao bằng thẻ bên cạnh; đặt liên kết sát nội dung hoặc thêm ảnh xem trước của công cụ.
- **FAQ** đang dùng mũi tên mặc định của trình duyệt (▶). Thay bằng icon chevron cùng bộ Lucide, thêm khoảng đệm, và bổ sung 3–5 câu hỏi (bảo hành, thời gian khảo sát, giấy tờ kiểm định).
- **Vùng chạm** của liên kết footer chỉ cao 32–36px trên mobile; tăng `padding-block` để đạt 44px.

## 4. Nội dung

- **Ảnh bàn giao có chữ quảng cáo và logo dính sẵn** (bài đăng Facebook "BÀN GIAO CÔNG TRÌNH…"). Khi đặt cạnh ảnh sạch, lưới trông giống trang mạng xã hội. Xin Fuji ATS ảnh gốc không chữ, hoặc crop bỏ phần chữ.
- **3/6 dòng sản phẩm chưa có ảnh** (tải hàng, bệnh viện, tải thực phẩm). Ô trống "Ảnh dòng thang này đang cập nhật" chiếm nửa trang Sản phẩm. Cần ảnh thật; nếu chưa có, gom 3 dòng này thành một thẻ chữ.
- **Giá tham khảo** (~380 triệu, ~560 triệu…) và công thức dự toán là số nội bộ của demo. Cần Fuji ATS xác nhận trước khi công khai; nếu chưa xác nhận, ghi `[CẦN BỔ SUNG]` thay cho con số.
- **Thông số và nội dung blog** (bảng kích thước hố thang, 7 kinh nghiệm…) có ích cho SEO nhưng cần kỹ thuật viên của Fuji ATS duyệt.
- **Bổ sung dữ kiện đã xác thực** để tăng niềm tin: mã số thuế, tên pháp nhân, năm thành lập, hãng thiết bị phân phối, ảnh giấy chứng nhận kiểm định. Chỉ thêm khi doanh nghiệp cung cấp.
- **Trang Phản hồi** đang trống ("Chưa có đánh giá được công bố"). Có thể ẩn khỏi menu chính tới khi có đánh giá thật, để tránh tạo ấn tượng chưa có khách hàng.
- **Giọng văn:** vài chỗ gọi "bạn" (tiêu đề CTA band "công trình của bạn", câu cuối bài blog đầu tiên), lệch quy ước "quý khách" ở `DESIGN.md` mục 10.

## 5. Tính năng

| Ưu tiên | Đề xuất | Lý do |
|---|---|---|
| Cao | Thêm nút **Zalo** (`https://zalo.me/0942439222`) ở thanh gọi mobile, nút nổi và trang Liên hệ | Kênh liên hệ chính của khách Việt; demo chỉ có Messenger |
| Cao | Form nhanh trang chủ đang gửi `GET` nên **họ tên và số điện thoại nằm trên URL** (lưu vào lịch sử trình duyệt, log máy chủ, referrer) | Rủi ro dữ liệu cá nhân. Chuyển sang `POST` hoặc chuyển dữ liệu qua `sessionStorage` |
| Cao | Form nhanh trang chủ chưa được kiểm tra số điện thoại (form Báo giá, Liên hệ đã có) | Khách có thể bấm "Tiếp tục" khi để trống |
| Cao | Kết nối form với backend thật (Google Forms/Apps Script, Formspree, hoặc API riêng) và **thông báo Nghị định 13/2023 về bảo vệ dữ liệu cá nhân** cạnh form | Demo hiện chỉ lưu `localStorage`. Nội dung thông báo cần bộ phận Pháp chế/Compliance duyệt |
| Trung bình | Thêm thẻ **Open Graph** (`og:title`, `og:image`, `og:description`) cho mọi trang | Link chia sẻ qua Zalo/Facebook hiện không có ảnh xem trước |
| Trung bình | Schema `LocalBusiness`: dùng URL tuyệt đối cho `image`, thêm `openingHours` (sau khi xác nhận), `geo`, `url` | SEO địa phương |
| Trung bình | Thêm `sitemap.xml`, `robots.txt`, thẻ `canonical`; xuất trang bài viết thành HTML tĩnh thay vì `bai-viet.html?slug=` | Nội dung blog do JS dựng nên công cụ tìm kiếm khó lập chỉ mục |
| Trung bình | Bỏ độ trễ giả 400ms khi gửi form (`main.js` dòng 299) | Tạo cảm giác "đang gửi" không có thật |
| Thấp | Ảnh dùng WebP/AVIF qua `<picture>`, thêm `srcset` | Ảnh hiện ~100KB, ổn; tối ưu thêm cho 3G/4G |
| Thấp | Trang chi tiết cho từng công trình (ảnh trước/sau, loại thang, tải trọng) | Nội dung bán hàng mạnh nhất của ngành thang máy |
| Thấp | Nút "Tải bảng thông số (PDF)" ở trang Sản phẩm | Chủ đầu tư và kiến trúc sư thường cần file gửi đi |

## 6. Kết quả công cụ quét

- **`avoid-ai-design`**: 0 P0, 11 P1. 10 cờ K7 (thiếu focus) là báo nhầm vì `:focus-visible` nằm trong `style.css`; 1 cờ K4 (sọc màu ở CTA band, footer) là thật. Stack 1/file, xa mức "trông như template" (6).
- **`impeccable` (trang đang chạy)**: 9 mẫu `icon-tile-stack`, 1 `hero-eyebrow-chip`, 5 ghi chú chữ mồ côi cuối đoạn (thêm `text-wrap: pretty` cho đoạn văn). Cờ `cramped-padding` khi quét file tĩnh là báo nhầm vì công cụ không đọc CSS.

## 7. Thứ tự làm đề xuất

1. Sửa mục 1 (vi phạm `DESIGN.md`) và chuyển form nhanh khỏi `GET`.
2. Thêm Zalo, kiểm tra số điện thoại ở form nhanh, đổi hộp kết quả form sang tông thông tin.
3. Rút gọn trang chủ (gộp ATS vào giới thiệu, giảm lưới ảnh, gọn khối công cụ).
4. Xin Fuji ATS: ảnh gốc không chữ, ảnh 3 dòng thang còn thiếu, xác nhận giá, giờ làm việc, thời gian thi công.
5. SEO: Open Graph, sitemap, trang bài viết tĩnh.

## Cập nhật Dec 12, 2026: đã sửa

- Mục 1.1 đến 1.6 (vi phạm `DESIGN.md`).
- Form nhanh trang chủ: gửi bằng JS qua `sessionStorage` (không còn họ tên, số điện thoại trên URL), có kiểm tra số điện thoại, nút đổi sang màu thương hiệu.
- Hộp kết quả của 3 form đổi sang tông thông tin, tiêu đề nói rõ yêu cầu chưa được chuyển đi; đổi "bạn" thành "quý khách" trong các hộp này.
- Bỏ độ trễ giả 400ms khi gửi form.
- Giờ làm việc: ẩn ở footer, trang Liên hệ hiện `[CẦN BỔ SUNG]` tới khi Fuji ATS xác nhận.

## Cập nhật Dec 12, 2026: layout trang chủ

- Chiều cao trang chủ: mobile 14.550px → 11.808px, desktop 8.447px → khoảng 7.900px.
- Khối ATS giữ riêng theo `DESIGN.md` mục 8, trên mobile mỗi thẻ thành một hàng ngang (chữ cái bên trái, nội dung bên phải).
- Khối Sản phẩm trên mobile chuyển thành hàng vuốt ngang (không tự chạy), thẻ kế tiếp ló ra ở mép.
- Thẻ dịch vụ, thẻ công cụ, thẻ "Thang tải hàng…": icon nằm cùng hàng với tiêu đề.
- Lưới công trình còn 6 ảnh (desktop hiện 5 để lưới đủ 2 hàng).
- FAQ dùng chevron riêng thay cho mũi tên mặc định; liên kết footer cao 44px; bỏ dải champagne ở CTA band, giữ ở footer.
- Bỏ tô màu cụm "lắp đặt trọn gói" trong H1; đoạn văn dùng `text-wrap: pretty`.
- Giữ nguyên eyebrow ở hero và quy trình 5 bước vì `DESIGN.md` quy định.
- `DESIGN.md` mục 6: cập nhật mã bóng cho khớp `style.css`.

## Cập nhật Dec 12, 2026: góp ý 13 điểm

- Badge hero một dòng; khối ATS viết lại tiêu đề ("Ba tiêu chí trong từng chiếc thang"); khối giới thiệu bỏ icon, dạng hàng nhãn / nội dung.
- Thẻ sản phẩm: thông số dạng hàng nhãn trái, giá trị phải; tiêu đề, thông số, giá, nút thẳng hàng giữa các thẻ (CSS subgrid); nút "Nhận báo giá" nền than chì; "Dự toán" màu đồng có gạch chân; thẻ tối dùng danh sách hàng, cùng lề với thẻ khác.
- Zalo: nút nổi (desktop), thanh dưới đáy (mobile), footer, trang Liên hệ. Link `https://zalo.me/0942439222` chờ Fuji ATS xác nhận số này dùng Zalo.
- Khoảng cách section: 48 / 56 / 64px (cập nhật `DESIGN.md` mục 4).
- Tiêu đề cuối trang Sản phẩm, Dịch vụ không xuống dòng từ 760px; caption ảnh nằm trong ảnh, dải tối mờ ở đáy; thêm khoảng cách trên dòng đếm bài viết / ảnh.
- Sửa lỗi tràn ngang trên mobile do hàng vuốt sản phẩm (chữ ẩn `sr-only` thoát khỏi thẻ).
- Chưa sửa: cột tiêu đề hàng của bảng so sánh xuất xứ (trang Sản phẩm) quá hẹp, chữ xuống dòng từng từ.
