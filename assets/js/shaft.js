/* Tính phương án cabin từ kích thước hố thang. Không phụ thuộc DOM; dùng chung cho website, trang quản trị và test.
   Cấu hình lấy từ FUJI.shaft (catalog.js). */
(function (g) {
  "use strict";

  const floorTo = (v, step) => Math.floor(v / step) * step;

  /* Diện tích cabin tối đa (m²) của một tải định mức. */
  function maxArea(cfg, load) {
    const t = cfg.loadArea;
    const last = t[t.length - 1];
    if (load > last[0]) return +(last[1] + ((load - last[0]) / 100) * 0.16).toFixed(2);
    for (let i = 0; i < t.length; i++) {
      if (t[i][0] === load) return t[i][1];
      if (t[i][0] > load) {
        const [l0, a0] = t[i - 1] || [0, 0], [l1, a1] = t[i];
        return +(a0 + ((load - l0) / (l1 - l0)) * (a1 - a0)).toFixed(3);
      }
    }
    return last[1];
  }

  /* Tải định mức nhỏ nhất trong bảng có diện tích tối đa không nhỏ hơn diện tích cabin. */
  function loadForArea(cfg, area) {
    for (const [load, a] of cfg.loadArea) if (area <= a + 1e-9) return load;
    const [l, a] = cfg.loadArea[cfg.loadArea.length - 1];
    return l + Math.ceil((area - a) / 0.16 - 1e-9) * 100;
  }

  function clearanceFor(cfg, speed) {
    return cfg.clearance.find((c) => speed <= c.speed + 1e-9) || cfg.clearance[cfg.clearance.length - 1];
  }

  /* Đọc số nguyên dương (mm). Trả { v } hoặc { err }. */
  function num(raw, label, min, max, { optional = false } = {}) {
    const s = String(raw ?? "").trim().replace(/[.\s]/g, "").replace(",", ".");
    if (!s) return optional ? { v: null } : { err: `Vui lòng nhập ${label}` };
    const v = Number(s);
    if (!Number.isFinite(v)) return { err: `${label[0].toUpperCase() + label.slice(1)} phải là số, đơn vị mm` };
    if (v <= 0) return { err: `${label[0].toUpperCase() + label.slice(1)} phải lớn hơn 0` };
    if (v < min) return { err: `${label[0].toUpperCase() + label.slice(1)} tối thiểu ${min.toLocaleString("vi-VN")} mm` };
    if (v > max) return { err: `${label[0].toUpperCase() + label.slice(1)} vượt ${max.toLocaleString("vi-VN")} mm, cần Fuji ATS lập phương án riêng` };
    return { v: Math.round(v) };
  }

  /**
   * input: { w, d, kind: "concrete"|"glass", stops, floorH, pit, oh, speed, doors?: ["co2","so2","co4"] }
   * Trả { ok, errors, warnings, input, options, best, travel, clearance }
   */
  function analyze(cfg, input) {
    const errors = {}, warnings = [];
    const kind = input.kind === "glass" ? "glass" : "concrete";
    const W = num(input.w, "chiều rộng hố", cfg.shaftMin, cfg.shaftMax);
    const Dp = num(input.d, "chiều sâu hố", cfg.shaftMin, cfg.shaftMax);
    const H = num(input.floorH, "chiều cao tầng", cfg.floorH.min, cfg.floorH.max, { optional: true });
    const PIT = num(input.pit, "chiều sâu PIT", 100, 5000, { optional: true });
    const OH = num(input.oh, "chiều cao OH", 1500, 8000, { optional: true });
    for (const [k, r] of [["w", W], ["d", Dp], ["floorH", H], ["pit", PIT], ["oh", OH]]) if (r.err) errors[k] = r.err;
    const stops = Number(input.stops);
    if (!Number.isInteger(stops) || stops < 2 || stops > 40) errors.stops = "Số điểm dừng cần là số nguyên từ 2 đến 40";
    const speed = Number(input.speed) > 0 ? Number(input.speed) : 1.0;

    if (Object.keys(errors).length) return { ok: false, errors, warnings, options: [], best: -1 };

    const w = W.v, d = Dp.v, floorH = H.v ?? cfg.floorH.def;
    const clr = clearanceFor(cfg, speed);
    const pit = PIT.v, oh = OH.v;
    const travel = (stops - 1) * floorH;

    const fr = cfg.frame[kind] || 0;
    const doors = (input.doors && input.doors.length ? input.doors : Object.keys(cfg.door)).filter((k) => cfg.door[k]);
    const options = [];
    for (const cw of ["rear", "side"]) {
      const ded = cfg.deduct[cw];
      const cabW = w - fr - ded.w, cabD = d - fr - ded.d;
      if (cabW < cfg.cabinMin.w || cabD < cfg.cabinMin.d) continue;
      const area = +((cabW * cabD) / 1e6).toFixed(2);
      const load = loadForArea(cfg, area);
      for (const dk of doors) {
        const doorW = Math.min(cfg.doorMax, floorTo(cabW - cfg.door[dk].gap, cfg.doorStep));
        if (doorW < cfg.doorMin) continue;
        options.push({ id: `${cw}-${dk}`, cw, door: dk, cabW, cabD, area, load, persons: Math.floor(load / cfg.kgPerPerson), doorW, frame: fr });
      }
    }
    /* Gợi ý: đối trọng sau trước, rồi cửa mở tim 2 cánh (phổ biến cho thang gia đình). */
    const dOrder = Object.keys(cfg.door);
    options.sort((a, b) => (a.cw === b.cw ? 0 : a.cw === "rear" ? -1 : 1) || dOrder.indexOf(a.door) - dOrder.indexOf(b.door));

    if (!options.length) {
      const need = cfg.deduct.rear;
      return {
        ok: false,
        errors: { w: `Hố quá nhỏ để đặt cabin. Cần hố rộng hơn ${(need.w + fr + cfg.cabinMin.w).toLocaleString("vi-VN")} mm và sâu hơn ${(Math.min(need.d, cfg.deduct.side.d) + fr + cfg.cabinMin.d).toLocaleString("vi-VN")} mm.` },
        warnings, options: [], best: -1
      };
    }

    if (pit == null) warnings.push({ k: "pit", t: `Chưa nhập PIT. Mức tối thiểu khuyến nghị cho tốc độ ${speed.toLocaleString("vi-VN")} m/s là ${clr.pit.toLocaleString("vi-VN")} mm.` });
    else if (pit < cfg.lowPit) warnings.push({ k: "pit", level: "high", t: `PIT ${pit.toLocaleString("vi-VN")} mm rất thấp (dưới ${cfg.lowPit} mm). Cần dòng thang PIT thấp chuyên dụng, Fuji ATS phải khảo sát trước khi báo giá.` });
    else if (pit < clr.pit) warnings.push({ k: "pit", level: "high", t: `PIT ${pit.toLocaleString("vi-VN")} mm thấp hơn mức khuyến nghị ${clr.pit.toLocaleString("vi-VN")} mm. Có thể cần giảm tốc độ hoặc dùng giải pháp PIT thấp.` });
    if (oh == null) warnings.push({ k: "oh", t: `Chưa nhập OH (chiều cao tầng trên cùng). Mức tối thiểu khuyến nghị là ${clr.oh.toLocaleString("vi-VN")} mm.` });
    else if (oh < clr.oh) warnings.push({ k: "oh", level: "high", t: `OH ${oh.toLocaleString("vi-VN")} mm thấp hơn mức khuyến nghị ${clr.oh.toLocaleString("vi-VN")} mm. Cần giải pháp OH thấp hoặc nâng mái tum.` });
    if (w / d > 2 || d / w > 2) warnings.push({ k: "ratio", t: "Hố thang có tỷ lệ dài và hẹp. Fuji ATS sẽ kiểm tra lại vị trí ray và cửa khi khảo sát." });

    return { ok: true, errors: {}, warnings, options, best: 0, travel, floorH, pit, oh, speed, clearance: clr, kind, w, d, stops };
  }

  const api = { analyze, maxArea, loadForArea, clearanceFor };
  g.FujiShaft = api;
})(typeof window !== "undefined" ? window : globalThis);
