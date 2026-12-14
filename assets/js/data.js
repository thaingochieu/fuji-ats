/* Nội dung website Thang Máy Fuji ATS.
   Chỉ đưa vào thông tin đã xác thực. Chỗ còn thiếu để trống, giao diện sẽ hiển thị nhãn [CẦN BỔ SUNG]. */
window.FUJI = {
  company: {
    name: "Thang Máy Fuji ATS",
    slogan: "An Toàn – Tiện Nghi – Sang Trọng",
    tagline: "An toàn · Tiện nghi · Sang trọng",
    /* ATS = An toàn – Tiện nghi – Sang trọng */
    ats: [["A", "An toàn"], ["T", "Tiện nghi"], ["S", "Sang trọng"]],
    motto: "Nâng Tầm Mọi Công Trình",
    intro: "Chuyên sản xuất, lắp đặt và cung cấp các giải pháp thang máy",
    phones: [
      { label: "0942 439 222", tel: "0942439222" },
      { label: "0975 862 425", tel: "0975862425" }
    ],
    email: "thangmayfujiats@gmail.com",
    address: "Tầng 4 tòa nhà HUD3 Tower, Số 121-123 Tô Hiệu, Hà Đông, Hà Nội",
    /* Giờ làm việc: chờ Fuji ATS xác nhận. Để trống thì footer ẩn dòng này. */
    hours: "",
    facebook: "https://www.facebook.com/profile.php?id=61585035511204",
    messenger: "https://m.me/61585035511204",
    /* Zalo theo hotline chính: chờ Fuji ATS xác nhận số này có dùng Zalo. */
    zalo: "https://zalo.me/0942439222",
    mapQuery: "HUD3 Tower 121-123 Tô Hiệu, Hà Đông, Hà Nội",
    /* Theo ảnh bìa trang Facebook */
    headline: "Tổng kho thang máy",
    values: ["An toàn", "Sang trọng", "Đẳng cấp"],
    customize: "Tùy chỉnh linh hoạt cho mọi công trình",
    /* Site key Cloudflare Turnstile (công khai). Để trống thì form gửi bằng email soạn sẵn như trước. */
    turnstileSiteKey: ""
  },

  /* Thông số là dải phổ biến của từng dòng thang; giá là số tham khảo, chờ Fuji ATS xác nhận. */
  products: [
    { id: "gia-dinh", img: "assets/img/projects/thang-gia-dinh-cua-mo.jpg", name: "Thang máy gia đình", fit: "Nhà phố, biệt thự", load: "250 – 550 kg", stops: "2 – 8", speed: "0,5 – 1,0 m/s", note: "Có phương án hố pit nông, không phòng máy", ref: "~380 triệu" },
    { id: "tai-khach", img: "assets/img/projects/cabin-inox-tran-hoa-van.jpg", name: "Thang máy tải khách", fit: "Văn phòng, khách sạn, chung cư mini", load: "450 – 1.600 kg", stops: "đến 30", speed: "1,0 – 2,5 m/s", note: "Điều khiển biến tần, bộ cứu hộ ARD", ref: "~560 triệu" },
    { id: "tai-hang", img: "", name: "Thang máy tải hàng", fit: "Nhà xưởng, kho, siêu thị", load: "500 – 3.000 kg", stops: "2 – 10", speed: "0,25 – 1,0 m/s", note: "Cabin gia cường, sàn thép chống trượt", ref: "~480 triệu" },
    { id: "kinh", img: "assets/img/projects/thang-kinh-canh-cau-thang.jpg", name: "Thang máy kính quan sát", fit: "Biệt thự, trung tâm thương mại", load: "350 – 1.000 kg", stops: "2 – 12", speed: "0,5 – 1,5 m/s", note: "Cabin và giếng thang kính cường lực", ref: "~650 triệu" },
    { id: "benh-vien", img: "", name: "Thang máy bệnh viện", fit: "Bệnh viện, phòng khám", load: "1.000 – 1.600 kg", stops: "đến 20", speed: "1,0 – 1,75 m/s", note: "Cabin sâu chở băng ca", ref: "~880 triệu" },
    { id: "thuc-pham", img: "", name: "Thang tải thực phẩm", fit: "Nhà hàng, khách sạn", load: "50 – 300 kg", stops: "2 – 6", speed: "0,3 – 0,4 m/s", note: "Thang tời nhỏ, inox dễ vệ sinh", ref: "~120 triệu" }
  ],

  services: [
    { id: "thiet-ke", img: "assets/img/projects/thi-cong-do-dac-ho-pit.jpg", icon: "ruler", title: "Khảo sát và thiết kế", desc: "Đo hiện trạng, tư vấn kích thước hố thang, tải trọng và tốc độ; lập bản vẽ phù hợp kiến trúc và ngân sách.",
      items: ["Khảo sát tại công trình", "Bản vẽ mặt bằng, mặt cắt hố thang", "Tư vấn tải trọng và tốc độ", "Phương án cabin theo nội thất"] },
    { id: "lap-dat", img: "assets/img/projects/thi-cong-ray-dan-huong.jpg", icon: "wrench", title: "Cung cấp và lắp đặt trọn gói", desc: "Một đầu mối từ vận chuyển, dựng ray, lắp máy, căn chỉnh đến kiểm định và bàn giao.",
      items: ["Vận chuyển và bảo quản vật tư", "Lắp ray, máy kéo, tủ điện, cabin", "Chạy thử và căn chỉnh", "Kiểm định an toàn trước bàn giao"] },
    { id: "sua-chua", img: "assets/img/projects/thi-cong-ho-thang-tang.jpg", icon: "tool", title: "Sửa chữa và cải tạo", desc: "Xử lý sự cố, thay linh kiện hư hỏng, nâng cấp thang cũ: tủ điều khiển, cửa tầng, cabin.",
      items: ["Tiếp nhận báo sự cố qua hotline", "Thay cáp, puly, bo mạch, cửa tầng", "Cải tạo, hiện đại hóa thang cũ", "Lắp bổ sung bộ cứu hộ ARD"] },
    { id: "bao-tri", img: "assets/img/projects/cabin-inox-guong.jpg", icon: "shield", title: "Bảo trì định kỳ", desc: "Kiểm tra theo danh mục kỹ thuật hằng tháng để thang vận hành an toàn và ổn định.",
      items: ["Kiểm tra, vệ sinh, tra dầu", "Kiểm tra phanh, cáp, cửa, thiết bị an toàn", "Ghi nhật ký bảo trì", "Ưu tiên xử lý khi có sự cố"] }
  ],

  process: [
    ["Khảo sát", "Đo đạc hiện trạng, ghi nhận nhu cầu và điều kiện công trình."],
    ["Thiết kế và báo giá", "Bản vẽ kỹ thuật và báo giá theo từng hạng mục."],
    ["Sản xuất, nhập thiết bị", "Chuẩn bị cabin, máy kéo, tủ điện theo cấu hình đã chốt."],
    ["Lắp đặt", "Lắp đặt, chạy thử và căn chỉnh tại công trình."],
    ["Kiểm định và bàn giao", "Kiểm định an toàn, hướng dẫn sử dụng, chuyển sang bảo trì."]
  ],

  /* Ảnh thật lấy từ trang Facebook Thang máy fuji ATS. Chỉ ghi tên công trình khi đã có trong ảnh gốc. */
  projects: [
    { title: "Bàn giao thang máy tại KĐT HUD3 Sơn Tây", cat: "ban-giao", image: "assets/img/projects/ban-giao-hud3-son-tay.jpg" },
    { title: "Bàn giao thang máy tại Ocean Park 3", cat: "ban-giao", image: "assets/img/projects/ban-giao-ocean-park-3.jpg" },
    { title: "Thang máy kính khung vàng", cat: "thang-kinh", image: "assets/img/projects/thang-kinh-khung-vang.jpg" },
    { title: "Thang máy gia đình, cửa inox mở", cat: "ban-giao", image: "assets/img/projects/thang-gia-dinh-cua-mo.jpg" },
    { title: "Thang máy kính đặt cạnh cầu thang", cat: "thang-kinh", image: "assets/img/projects/thang-kinh-canh-cau-thang.jpg" },
    { title: "Cabin inox, trần hoa văn", cat: "cabin", image: "assets/img/projects/cabin-inox-tran-hoa-van.jpg" },
    { title: "Thang máy gia đình cạnh cầu thang", cat: "ban-giao", image: "assets/img/projects/thang-gia-dinh-canh-cau-thang.jpg" },
    { title: "Thang máy kính khung inox", cat: "thang-kinh", image: "assets/img/projects/thang-kinh-khung-inox.jpg" },
    { title: "Cabin inox gương, trần đèn", cat: "cabin", image: "assets/img/projects/cabin-inox-guong.jpg" },
    { title: "Thang kính khung vàng, cửa tự động", cat: "thang-kinh", image: "assets/img/projects/thang-kinh-khung-vang-2.jpg" },
    { title: "Thang máy gia đình cửa kính", cat: "ban-giao", image: "assets/img/projects/thang-gia-dinh-cua-kinh.jpg" },
    { title: "Thi công hố thang xây gạch", cat: "thi-cong", image: "assets/img/projects/thi-cong-ho-thang-gach.jpg" },
    { title: "Giếng thang nhìn từ trên xuống", cat: "thi-cong", image: "assets/img/projects/thi-cong-gieng-thang-1.jpg" },
    { title: "Kiểm tra giếng thang trước lắp đặt", cat: "thi-cong", image: "assets/img/projects/thi-cong-gieng-thang-2.jpg" },
    { title: "Đo đạc hố pit", cat: "thi-cong", image: "assets/img/projects/thi-cong-do-dac-ho-pit.jpg" },
    { title: "Chuẩn bị hố pit", cat: "thi-cong", image: "assets/img/projects/thi-cong-ho-pit.jpg" },
    { title: "Mặt bằng thi công tầng 1", cat: "thi-cong", image: "assets/img/projects/thi-cong-mat-bang.jpg" },
    { title: "Hố thang tại tầng", cat: "thi-cong", image: "assets/img/projects/thi-cong-ho-thang-tang.jpg" },
    { title: "Vật tư ray dẫn hướng tại công trình", cat: "thi-cong", image: "assets/img/projects/thi-cong-ray-dan-huong.jpg" },
    { title: "Đáy giếng thang", cat: "thi-cong", image: "assets/img/projects/thi-cong-day-gieng.jpg" },
    { title: "Công trình nhà phố đang thi công", cat: "thi-cong", image: "assets/img/projects/thi-cong-nha-pho.jpg" },
    { title: "Mặt tiền công trình", cat: "thi-cong", image: "assets/img/projects/thi-cong-mat-tien.jpg" }
  ],
  projectCats: [
    ["all", "Tất cả"], ["ban-giao", "Đã bàn giao"], ["thang-kinh", "Thang kính"], ["cabin", "Cabin, nội thất"], ["thi-cong", "Thi công thực tế"]
  ],

  pricing: {
    types: {
      "gia-dinh":  { name: "Thang gia đình", base: 380, perStop: 28, caps: [250, 300, 350, 450, 550], baseCap: 350, perCap100: 18, speed: "0,5 – 1,0 m/s" },
      "tai-khach": { name: "Thang tải khách", base: 560, perStop: 34, caps: [450, 550, 630, 750, 900, 1000, 1150, 1350, 1600], baseCap: 750, perCap100: 22, speed: "1,0 – 2,5 m/s" },
      "tai-hang":  { name: "Thang tải hàng", base: 480, perStop: 30, caps: [500, 750, 1000, 1500, 2000, 2500, 3000], baseCap: 1000, perCap100: 15, speed: "0,25 – 1,0 m/s" },
      "kinh":      { name: "Thang kính quan sát", base: 650, perStop: 40, caps: [350, 450, 630, 750, 1000], baseCap: 450, perCap100: 22, speed: "0,5 – 1,5 m/s" },
      "benh-vien": { name: "Thang bệnh viện", base: 880, perStop: 38, caps: [1000, 1150, 1350, 1600], baseCap: 1000, perCap100: 22, speed: "1,0 – 1,75 m/s" },
      "thuc-pham": { name: "Thang tải thực phẩm", base: 120, perStop: 14, caps: [50, 100, 200, 300], baseCap: 100, perCap100: 30, speed: "0,3 – 0,4 m/s" }
    },
    origins: {
      "lien-doanh": { name: "Liên doanh (lắp ráp trong nước)", factor: 1 },
      "linh-kien": { name: "Linh kiện nhập khẩu chính hãng", factor: 1.25 },
      "nguyen-chiec": { name: "Nhập khẩu nguyên chiếc", factor: 1.75 }
    },
    machine: {
      "phong-may": { name: "Có phòng máy", factor: 1 },
      "khong-phong-may": { name: "Không phòng máy (MRL)", factor: 1.05 }
    },
    cabin: {
      "soc": { name: "Inox sọc nhuyễn", add: 0 },
      "guong": { name: "Inox gương", add: 18 },
      "vang": { name: "Inox vàng gương / hoa văn ăn mòn", add: 40 },
      "kinh": { name: "Cabin kính cường lực", add: 55 }
    },
    door: {
      "inox": { name: "Cửa inox sọc nhuyễn", perStop: 0 },
      "vang": { name: "Cửa inox vàng gương", perStop: 3 },
      "kinh": { name: "Cửa kính khung inox", perStop: 6 }
    },
    shaft: {
      "san-co": { name: "Đã có hố thang bê tông/gạch", perStop: 0 },
      "khung-thep": { name: "Cần dựng khung thép + bao che kính/alu", perStop: 45 }
    },
    extras: {
      "ard": { name: "Bộ cứu hộ tự động ARD", add: 18 },
      "camera": { name: "Camera & liên lạc nội bộ", add: 8 },
      "the-tu": { name: "Kiểm soát thẻ từ", add: 12 },
      "dieu-hoa": { name: "Điều hòa cabin", add: 15 }
    },
    regions: {
      "ha-noi": { name: "Nội thành Hà Nội", factor: 1 },
      "lan-can": { name: "Tỉnh lân cận Hà Nội", factor: 1.02 },
      "xa": { name: "Tỉnh/thành khác", factor: 1.05 }
    },
    spread: 0.07
  },

  posts: [
    {
      slug: "kinh-nghiem-chon-thang-may-gia-dinh", img: "assets/img/projects/thang-gia-dinh-cua-mo.jpg",
      title: "7 kinh nghiệm chọn thang máy gia đình cho nhà phố",
      cat: "Tư vấn", date: "2026-11-28", read: 6,
      excerpt: "Từ tải trọng, kích thước hố thang đến xuất xứ và chi phí vận hành – những điều chủ nhà nên cân nhắc trước khi lắp thang máy.",
      body: `
<p>Thang máy gia đình ngày càng phổ biến ở nhà phố và biệt thự. Một chiếc thang phù hợp giúp việc di chuyển giữa các tầng nhẹ nhàng hơn, đặc biệt với người cao tuổi và trẻ nhỏ. Dưới đây là 7 điểm chủ nhà nên cân nhắc trước khi chọn thang.</p>
<h2>1. Xác định số người sử dụng và tải trọng</h2>
<p>Gia đình 4–6 người thường chọn tải trọng <strong>300–350 kg</strong> (4–5 người). Nếu có người dùng xe lăn hoặc muốn chở đồ nội thất, nên cân nhắc <strong>450 kg</strong>.</p>
<h2>2. Tận dụng tối đa diện tích hố thang</h2>
<p>Kích thước hố thang quyết định kích thước cabin. Với nhà phố, hố thang phổ biến khoảng 1.400 × 1.400 mm đến 1.600 × 1.600 mm. Hãy mời đơn vị thang máy khảo sát <em>trước khi xây thô</em> để tối ưu.</p>
<h2>3. Chọn có phòng máy hay không phòng máy</h2>
<p>Thang không phòng máy (MRL) giúp tiết kiệm diện tích tầng tum, chiều cao tầng trên cùng thấp hơn; thang có phòng máy dễ bảo trì và chi phí thường thấp hơn. Xem chi tiết trong bài <a href="bai-viet.html?slug=thang-may-co-phong-may-va-khong-phong-may">so sánh hai loại thang</a>.</p>
<h2>4. Xuất xứ và thương hiệu linh kiện</h2>
<p>Các bộ phận quan trọng gồm máy kéo, tủ điều khiển, biến tần, ray dẫn hướng và hệ thống cửa. Hãy yêu cầu đơn vị cung cấp nêu rõ xuất xứ từng linh kiện trong báo giá.</p>
<h2>5. Tính năng an toàn bắt buộc phải có</h2>
<ul>
<li>Bộ cứu hộ tự động <strong>ARD</strong> đưa cabin về tầng gần nhất khi mất điện.</li>
<li>Rèm hồng ngoại an toàn cửa, chống kẹp.</li>
<li>Bộ khống chế vượt tốc, phanh cơ khí, giảm chấn hố pit.</li>
<li>Chuông báo, điện thoại liên lạc khẩn cấp.</li>
</ul>
<h2>6. Thẩm mỹ cabin hài hòa nội thất</h2>
<p>Inox sọc nhuyễn bền và dễ vệ sinh; inox gương, inox vàng hoặc cabin kính mang lại vẻ sang trọng. Sàn đá granite giúp cabin chắc chắn và dễ lau chùi.</p>
<h2>7. Chi phí vận hành và dịch vụ sau bán hàng</h2>
<p>Ngoài giá mua, hãy hỏi rõ thời gian bảo hành, chi phí bảo trì định kỳ và thời gian phản hồi sự cố. Dịch vụ tốt quan trọng không kém chất lượng thiết bị.</p>
<blockquote>Quý khách có thể dùng <a href="du-toan.html">công cụ dự toán chi phí</a> để ước tính ngân sách tham khảo.</blockquote>`
    },
    {
      slug: "kich-thuoc-ho-thang-may-tieu-chuan", img: "assets/img/projects/thi-cong-do-dac-ho-pit.jpg",
      title: "Kích thước hố thang máy tham khảo cho từng loại thang",
      cat: "Kỹ thuật", date: "2026-11-20", read: 7,
      excerpt: "Bảng kích thước hố thang, chiều sâu pit và chiều cao tầng trên cùng (OH) tham khảo cho thang gia đình, tải khách và tải hàng.",
      body: `
<p>Hố thang (giếng thang) là khoảng không gian thẳng đứng để lắp ray, cabin và đối trọng. Thiết kế đúng ngay từ đầu giúp tránh phải đục phá, cải tạo tốn kém.</p>
<h2>Các thông số cần quan tâm</h2>
<ul>
<li><strong>Kích thước lọt lòng hố thang</strong> (rộng × sâu).</li>
<li><strong>Chiều sâu hố pit</strong>: khoảng âm dưới cốt sàn tầng thấp nhất.</li>
<li><strong>Chiều cao tầng trên cùng (OH)</strong>: từ sàn tầng trên cùng tới trần giếng thang.</li>
<li><strong>Phòng máy</strong> (nếu thang có phòng máy).</li>
</ul>
<h2>Bảng kích thước tham khảo</h2>
<table>
<thead><tr><th>Loại thang</th><th>Tải trọng</th><th>Hố thang (R × S, mm)</th><th>Pit (mm)</th><th>OH (mm)</th></tr></thead>
<tbody>
<tr><td>Gia đình</td><td>300 – 350 kg</td><td>1.400 × 1.400 – 1.600 × 1.500</td><td>500 – 1.200</td><td>3.600 – 4.200</td></tr>
<tr><td>Gia đình</td><td>450 kg</td><td>1.600 × 1.600 – 1.700 × 1.700</td><td>1.000 – 1.300</td><td>3.800 – 4.400</td></tr>
<tr><td>Tải khách</td><td>750 kg</td><td>1.900 × 1.800 – 2.000 × 2.000</td><td>1.300 – 1.500</td><td>4.200 – 4.600</td></tr>
<tr><td>Tải khách</td><td>1.000 kg</td><td>2.100 × 2.100 – 2.300 × 2.200</td><td>1.400 – 1.600</td><td>4.400 – 4.800</td></tr>
<tr><td>Tải hàng</td><td>2.000 kg</td><td>2.700 × 2.700 trở lên</td><td>1.400 – 1.700</td><td>4.400 – 5.000</td></tr>
</tbody></table>
<blockquote>Số liệu chỉ mang tính tham khảo. Kích thước chính xác phụ thuộc loại máy, cửa và tốc độ – cần bản vẽ kỹ thuật riêng cho từng công trình sau khảo sát.</blockquote>
<h2>Lưu ý khi xây dựng hố thang</h2>
<ol>
<li>Thành hố thang thẳng đứng, sai lệch nhỏ; nên đổ dầm bê tông tại mỗi tầng để bắt ray.</li>
<li>Đáy pit chống thấm tốt, không để đường ống nước đi qua giếng thang.</li>
<li>Chừa lỗ cửa tầng đúng kích thước và cao độ hoàn thiện sàn.</li>
<li>Bố trí nguồn điện 3 pha (hoặc 1 pha với thang gia đình phù hợp) tới tủ điều khiển.</li>
</ol>`
    },
    {
      slug: "thang-may-co-phong-may-va-khong-phong-may", img: "assets/img/projects/thi-cong-gieng-thang-1.jpg",
      title: "Thang máy có phòng máy và không phòng máy: nên chọn loại nào?",
      cat: "Kỹ thuật", date: "2026-11-12", read: 5,
      excerpt: "So sánh ưu nhược điểm về không gian, chi phí, bảo trì giữa thang có phòng máy và thang không phòng máy (MRL).",
      body: `
<p>Hai cấu hình phổ biến hiện nay là thang <strong>có phòng máy</strong> (máy kéo đặt trong phòng riêng phía trên giếng thang) và thang <strong>không phòng máy – MRL</strong> (máy kéo đặt ngay trong giếng thang).</p>
<h2>Bảng so sánh</h2>
<table>
<thead><tr><th>Tiêu chí</th><th>Có phòng máy</th><th>Không phòng máy (MRL)</th></tr></thead>
<tbody>
<tr><td>Không gian</td><td>Cần phòng máy trên mái</td><td>Tiết kiệm diện tích, hợp nhà phố</td></tr>
<tr><td>Chi phí đầu tư</td><td>Thường thấp hơn</td><td>Cao hơn khoảng 5–10%</td></tr>
<tr><td>Bảo trì</td><td>Thuận tiện, thao tác trong phòng máy</td><td>Thao tác trong giếng thang, cần kỹ thuật viên có kinh nghiệm</td></tr>
<tr><td>Thẩm mỹ kiến trúc</td><td>Có khối phòng máy nhô trên mái</td><td>Mái gọn, đẹp</td></tr>
<tr><td>Phù hợp</td><td>Tòa nhà, khách sạn, tải hàng</td><td>Nhà phố, biệt thự, cải tạo</td></tr>
</tbody></table>
<h2>Lời khuyên</h2>
<p>Nếu công trình bị hạn chế chiều cao (quy hoạch) hoặc muốn tận dụng sân thượng, hãy chọn MRL. Với tòa nhà nhiều tầng, tải trọng lớn hoặc ưu tiên chi phí bảo trì thấp, thang có phòng máy vẫn là lựa chọn kinh tế.</p>`
    },
    {
      slug: "checklist-bao-tri-thang-may-dinh-ky", img: "assets/img/projects/cabin-inox-guong.jpg",
      title: "Checklist bảo trì thang máy định kỳ hằng tháng",
      cat: "Bảo trì", date: "2026-10-30", read: 6,
      excerpt: "Những hạng mục kỹ thuật viên cần kiểm tra mỗi tháng để thang máy vận hành an toàn, êm ái và bền bỉ.",
      body: `
<p>Thang máy là thiết bị có yêu cầu nghiêm ngặt về an toàn. Bảo trì định kỳ giúp phát hiện sớm hư hỏng, kéo dài tuổi thọ và giảm chi phí sửa chữa lớn.</p>
<h2>Phòng máy / tủ điều khiển</h2>
<ul>
<li>Kiểm tra máy kéo: tiếng ồn, độ rung, nhiệt độ, mức dầu hộp số (nếu có).</li>
<li>Kiểm tra phanh: độ mòn má phanh, khe hở, lực phanh.</li>
<li>Siết đầu cốt, vệ sinh tủ điện, kiểm tra biến tần, contactor, quạt làm mát.</li>
<li>Kiểm tra bộ khống chế vượt tốc và cáp khống chế.</li>
</ul>
<h2>Giếng thang & cabin</h2>
<ul>
<li>Kiểm tra cáp tải: độ mòn, đứt sợi, độ căng đồng đều.</li>
<li>Vệ sinh, tra dầu ray dẫn hướng; kiểm tra guốc trượt.</li>
<li>Kiểm tra công tắc hành trình, giảm chấn hố pit, thiết bị chống rơi (bộ hãm bảo hiểm).</li>
</ul>
<h2>Cửa tầng & cửa cabin</h2>
<ul>
<li>Căn chỉnh khe hở cửa, khóa cửa tầng, tiếp điểm an toàn cửa.</li>
<li>Kiểm tra rèm hồng ngoại / cảm biến chống kẹp.</li>
<li>Vệ sinh ray trượt cửa, thay guốc cửa khi mòn.</li>
</ul>
<h2>Hệ thống an toàn & tiện ích</h2>
<ul>
<li>Thử bộ cứu hộ ARD, đèn sự cố, chuông và liên lạc khẩn cấp.</li>
<li>Kiểm tra độ chính xác dừng tầng, hiển thị và nút bấm.</li>
</ul>
<blockquote>Ngoài bảo trì, thang máy phải được <strong>kiểm định an toàn</strong> theo đúng chu kỳ ghi trên giấy chứng nhận kiểm định. Hãy hỏi đơn vị bảo trì về lịch kiểm định tiếp theo.</blockquote>`
    },
    {
      slug: "xu-ly-khi-bi-ket-trong-thang-may", img: "assets/img/projects/cabin-inox-tran-hoa-van.jpg",
      title: "Bị kẹt trong thang máy: làm gì để an toàn?",
      cat: "An toàn", date: "2026-10-18", read: 4,
      excerpt: "Hướng dẫn bình tĩnh xử lý khi thang máy dừng giữa chừng và vai trò của bộ cứu hộ tự động ARD.",
      body: `
<p>Thang máy có thể dừng đột ngột do mất điện, quá tải hoặc thiết bị an toàn tác động. Hãy nhớ: thang máy được thiết kế với nhiều lớp bảo vệ, cabin <strong>không thể rơi tự do</strong> nhờ phanh và bộ hãm bảo hiểm.</p>
<h2>Những việc NÊN làm</h2>
<ol>
<li>Giữ bình tĩnh, trấn an người đi cùng.</li>
<li>Nhấn nút chuông/điện thoại khẩn cấp trong cabin.</li>
<li>Gọi điện cho ban quản lý tòa nhà hoặc hotline bảo trì: <a href="tel:0942439222">0942 439 222</a>.</li>
<li>Chờ kỹ thuật viên cứu hộ, cabin có khe thông gió nên không lo thiếu không khí.</li>
</ol>
<h2>Những việc KHÔNG nên làm</h2>
<ul>
<li>Không cố cạy cửa hoặc trèo ra ngoài khi cabin dừng giữa hai tầng.</li>
<li>Không nhảy, rung lắc cabin.</li>
<li>Không hút thuốc, không dùng lửa trong cabin.</li>
</ul>
<h2>Bộ cứu hộ tự động ARD là gì?</h2>
<p>ARD (Automatic Rescue Device) dùng ắc quy dự phòng để đưa cabin về tầng gần nhất và mở cửa khi mất điện lưới. Đây là thiết bị Fuji ATS khuyến nghị trang bị cho mọi công trình, kể cả thang gia đình.</p>`
    },
    {
      slug: "chi-phi-lap-dat-thang-may-gia-dinh", img: "assets/img/projects/thang-kinh-khung-vang.jpg",
      title: "Chi phí lắp đặt thang máy gia đình gồm những gì?",
      cat: "Báo giá", date: "2026-10-05", read: 5,
      excerpt: "Giải thích các yếu tố cấu thành giá thang máy: loại thang, số điểm dừng, xuất xứ, cabin, cửa, khung thép và tùy chọn.",
      body: `
<p>Giá thang máy không cố định mà phụ thuộc nhiều yếu tố. Hiểu rõ cấu thành giúp chủ nhà chủ động ngân sách và so sánh báo giá chính xác.</p>
<h2>Các yếu tố ảnh hưởng đến giá</h2>
<ol>
<li><strong>Loại thang và tải trọng</strong>: tải trọng lớn cần máy kéo, ray, cabin lớn hơn.</li>
<li><strong>Số điểm dừng</strong>: mỗi tầng thêm cửa tầng, ray, cáp, dây điện.</li>
<li><strong>Xuất xứ</strong>: liên doanh, linh kiện nhập khẩu hay nhập khẩu nguyên chiếc.</li>
<li><strong>Có/không phòng máy</strong>: MRL thường cao hơn.</li>
<li><strong>Vật liệu cabin và cửa</strong>: inox sọc, inox gương, inox vàng, kính.</li>
<li><strong>Hố thang</strong>: nếu chưa có, cần dựng khung thép và bao che.</li>
<li><strong>Tùy chọn</strong>: ARD, camera, thẻ từ, điều hòa cabin.</li>
</ol>
<h2>Một báo giá trọn gói nên ghi rõ</h2>
<ul>
<li>Thiết bị thang máy theo cấu hình đã chọn.</li>
<li>Vận chuyển, lắp đặt, chạy thử, căn chỉnh.</li>
<li>Bên chịu trách nhiệm làm thủ tục kiểm định an toàn trước khi đưa vào sử dụng.</li>
<li>Thời hạn bảo hành và điều kiện bảo trì.</li>
</ul>
<blockquote>Dùng <a href="du-toan.html">công cụ dự toán</a> để có con số tham khảo, sau đó <a href="bao-gia.html">gửi yêu cầu báo giá</a> để Fuji ATS báo giá theo khảo sát thực tế.</blockquote>`
    }
  ]
};
