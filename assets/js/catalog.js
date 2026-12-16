/* Dữ liệu cho công cụ kiểm tra hố thang, giả lập cabin và dự toán.
   Mọi khoảng trừ, mức tối thiểu và phụ thu là SỐ THAM KHẢO, chờ bộ phận kỹ thuật Fuji ATS xác nhận.
   Bảng tải trọng theo diện tích cabin lấy theo EN 81-20 (Bảng 6); kỹ thuật cần đối chiếu QCVN 02:2019/BLĐTBXH trước khi dùng chính thức. */
(function (g) {
  "use strict";
  const F = g.FUJI || (g.FUJI = {});

  F.shaft = {
    /* Khoảng trừ từ hố thông thủy ra cabin (mm), theo vị trí đối trọng. */
    deduct: { rear: { w: 400, d: 600 }, side: { w: 600, d: 300 } },
    /* Thang khung kính: trừ thêm khung thép ở mỗi chiều (tổng hai bên). */
    frame: { concrete: 0, glass: 80 },
    cabinMin: { w: 600, d: 600 },
    shaftMin: 800, shaftMax: 4000,
    /* Rộng cửa tối đa = rộng cabin trừ khoảng này, làm tròn xuống bước 50 mm. */
    door: {
      co2: { name: "Mở tim 2 cánh (2CO)", gap: 450 },
      so2: { name: "Mở lệch 2 cánh (2SO)", gap: 450 },
      co4: { name: "Mở tim 4 cánh (4CO)", gap: 300 }
    },
    doorMin: 600, doorMax: 1100, doorStep: 50,
    /* PIT và OH tối thiểu khuyến nghị theo tốc độ (m/s). */
    clearance: [
      { speed: 0.63, pit: 1000, oh: 3500 },
      { speed: 1.0, pit: 1200, oh: 3700 },
      { speed: 1.75, pit: 1500, oh: 4200 },
      { speed: 2.5, pit: 1800, oh: 4600 }
    ],
    lowPit: 600,
    floorH: { min: 2500, max: 8000, def: 3300 },
    /* EN 81-20 Bảng 6: tải định mức (kg) và diện tích sàn cabin tối đa (m²). Trên 2500 kg: +0,16 m² mỗi 100 kg. */
    loadArea: [[100, 0.37], [180, 0.58], [225, 0.70], [300, 0.90], [375, 1.10], [400, 1.17], [450, 1.30], [525, 1.45], [600, 1.60], [630, 1.66], [675, 1.75], [750, 1.90], [800, 2.00], [825, 2.05], [900, 2.20], [975, 2.35], [1000, 2.40], [1050, 2.50], [1125, 2.65], [1200, 2.80], [1250, 2.90], [1275, 2.95], [1350, 3.10], [1425, 3.25], [1500, 3.40], [1600, 3.56], [1800, 3.88], [2000, 4.20], [2500, 5.00]],
    kgPerPerson: 75
  };

  /* Vật liệu và hoa văn cabin. "add" là phụ thu tham khảo (triệu đồng), "perStop" tính theo số điểm dừng. */
  F.materials = {
    wall: {
      soc: { name: "Inox sọc nhuyễn", add: 0 },
      guong: { name: "Inox gương", add: 18 },
      "vang-soc": { name: "Inox vàng sọc nhuyễn", add: 30 },
      vang: { name: "Inox vàng gương", add: 40 },
      kinh: { name: "Kính cường lực viền inox", add: 55 }
    },
    wallPattern: {
      none: { name: "Trơn", add: 0 },
      "o-vuong": { name: "Ô vuông ăn mòn", add: 8 },
      "kim-cuong": { name: "Hình thoi ăn mòn", add: 8 },
      "hoa-van": { name: "Hoa văn tân cổ điển", add: 12 },
      song: { name: "Sóng dọc", add: 10 }
    },
    ceiling: {
      "led-tron": { name: "Inox gương, đèn LED tròn", add: 0 },
      "led-day": { name: "Dải LED hắt sáng", add: 6 },
      mica: { name: "Mica tán quang khung inox", add: 4 },
      "hoa-van": { name: "Hoa văn ăn mòn mạ vàng", add: 12 }
    },
    floor: {
      "granite-den": { name: "Đá granite đen kim sa", add: 0 },
      "granite-trang": { name: "Đá granite trắng", add: 0 },
      "marble-vang": { name: "Đá marble vàng", add: 6 },
      "van-go": { name: "Sàn vân gỗ", add: 0 },
      pvc: { name: "Sàn PVC chống trơn", add: 0 }
    },
    floorLayout: {
      tron: { name: "Lát trơn", add: 0 },
      vien: { name: "Có viền đá", add: 3 },
      "o-co": { name: "Ô cờ chéo", add: 4 },
      "trung-tam": { name: "Họa tiết trung tâm", add: 6 }
    },
    handrail: {
      none: { name: "Không tay vịn", add: 0 },
      inox: { name: "Tay vịn inox tròn", add: 2 },
      vang: { name: "Tay vịn inox vàng", add: 3 }
    }
  };

  /* Các phụ thu thêm cho dự toán (triệu đồng, tham khảo). */
  Object.assign(F.pricing || (F.pricing = {}), {
    doorType: {
      co2: { name: "Mở tim 2 cánh (2CO)", perStop: 0 },
      so2: { name: "Mở lệch 2 cánh (2SO)", perStop: 0 },
      co4: { name: "Mở tim 4 cánh (4CO)", perStop: 4 }
    },
    frame: {
      narrow: { name: "Bao che bản hẹp", perStop: 0 },
      wide2d: { name: "Bao che bản rộng 2D", perStop: 2 },
      wide3d: { name: "Bao che bản rộng 3D", perStop: 3 }
    },
    counterweight: {
      concrete: { name: "Đối trọng bo bê tông", perStop: 0 },
      cast: { name: "Đối trọng bo gang", perStop: 3 }
    }
  });

  /* Thông tin quy trình hiển thị trên trang Dịch vụ. Để trống (null) là chưa được Fuji ATS xác nhận. */
  F.terms = {
    timeline: [
      { step: "Khảo sát, đo hố thang", days: null },
      { step: "Bản vẽ kỹ thuật, chốt cấu hình", days: null },
      { step: "Sản xuất, nhập thiết bị", days: null },
      { step: "Lắp đặt, chạy thử", days: null },
      { step: "Kiểm định, bàn giao", days: null }
    ],
    payments: [
      { name: "Đợt 1", when: "Khi ký hợp đồng (tạm ứng)", pct: null },
      { name: "Đợt 2", when: "Khi thiết bị về công trình", pct: null },
      { name: "Đợt 3", when: "Sau khi lắp đặt, kiểm định, bàn giao", pct: null },
      { name: "Đợt 4", when: "Khi hết thời gian bảo hành (nếu có giữ lại)", pct: null }
    ],
    warrantyYears: null,
    maintVisitsPerMonth: null
  };
})(typeof window !== "undefined" ? window : globalThis);
