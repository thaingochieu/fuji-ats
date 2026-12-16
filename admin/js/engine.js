/* Bộ máy tính giá, chia đợt thanh toán, đọc số thành chữ cho phần hợp đồng nội bộ.
   Dùng chung cho trình duyệt (trang quản trị) và Worker (kiểm tra lại khi lưu). Không phụ thuộc DOM.
   Mọi số tiền tính bằng đồng (VND), số nguyên. */

export const DEFAULT_PRICING = {
  vat: 10,
  margin: { mode: "price", pct: 0, max: 60 },
  roundTo: 1000000,
  brands: [],
  perFloor: { mechLabor: 0, elecLabor: 0, door4co: 0, cwCast: 0, frame2d: 0, frame3d: 0, glassFrame: 0 },
  materials: { cabin: {}, door: {} },
  perLift: { transport: 0, inspection: 0, other: 0 },
  options: []
};

/* Dữ liệu ví dụ để thử phần mềm. Tên và giá đều là giả định, KHÔNG phải bảng giá của Fuji ATS. */
export function examplePricing() {
  return {
    ...structuredClone(DEFAULT_PRICING),
    margin: { mode: "price", pct: 15, max: 60 },
    brands: [{
      id: "vd", name: "Hãng ví dụ (dữ liệu thử)", models: [
        { id: "vd-350", name: "VD 350 kg, 1 m/s", load: 350, speed: 1, stopsBase: 5, price: 300000000, perStopUp: 25000000, perStopDown: 20000000, maxStops: 8 },
        { id: "vd-450", name: "VD 450 kg, 1 m/s", load: 450, speed: 1, stopsBase: 5, price: 340000000, perStopUp: 27000000, perStopDown: 22000000, maxStops: 10 },
        { id: "vd-750", name: "VD 750 kg, 1,5 m/s", load: 750, speed: 1.5, stopsBase: 5, price: 480000000, perStopUp: 32000000, perStopDown: 26000000, maxStops: 20 }
      ]
    }],
    perFloor: { mechLabor: 4000000, elecLabor: 2500000, door4co: 4000000, cwCast: 3000000, frame2d: 2000000, frame3d: 3000000, glassFrame: 25000000 },
    materials: {
      cabin: { "inox-soc": 0, "inox-guong": 18000000, "inox-vang": 40000000, kinh: 55000000 },
      door: { "inox-soc": 0, "inox-guong": 2000000, "inox-vang": 4000000 }
    },
    perLift: { transport: 5000000, inspection: 6000000, other: 0 },
    options: [
      { id: "ard", name: "Bộ cứu hộ tự động (ARD)", price: 15000000 },
      { id: "camera", name: "Camera cabin", price: 5000000 },
      { id: "the-tu", name: "Kiểm soát bằng thẻ từ", price: 8000000 }
    ]
  };
}

export const MAT_LABEL = {
  cabin: { "inox-soc": "Inox sọc nhuyễn", "inox-guong": "Inox gương", "inox-vang": "Inox vàng gương", kinh: "Kính cường lực" },
  door: { "inox-soc": "Inox sọc nhuyễn", "inox-guong": "Inox gương", "inox-vang": "Inox vàng gương" }
};
export const DOOR_LABEL = { co2: "Mở tim 2 cánh (2CO)", so2: "Mở lệch 2 cánh (2SO)", co4: "Mở tim 4 cánh (4CO)" };
export const FRAME_LABEL = { narrow: "Bản nhỏ", wide2d: "Bản rộng 2D", wide3d: "Bản rộng 3D" };
export const CW_LABEL = { concrete: "Đối trọng bê tông", cast: "Đối trọng gang" };

const int = (v) => (Number.isFinite(Number(v)) ? Math.round(Number(v)) : NaN);

/**
 * Tính giá một cấu hình.
 * cfg: { brand, model, stops, qty, doorType, frame, cw, cabinMat, doorMat, glass, options: [id], extras: [{ name, amount }], marginPct?, discount? }
 * Trả { ok, errors, lines, unitCost, cost, sell, discount, beforeVat, vat, total, profit, marginPct }
 */
export function priceConfig(cfg, pricing = DEFAULT_PRICING) {
  const P = { ...DEFAULT_PRICING, ...pricing };
  const errors = [];
  const brand = (P.brands || []).find((b) => b.id === cfg.brand);
  const model = brand?.models?.find((m) => m.id === cfg.model);
  if (!brand) errors.push("Chưa chọn hãng hoặc hãng không còn trong bảng giá.");
  else if (!model) errors.push("Chưa chọn model hoặc model không còn trong bảng giá.");

  const stops = int(cfg.stops);
  if (!Number.isInteger(stops) || stops < 2) errors.push("Số điểm dừng phải từ 2 trở lên.");
  else if (model?.maxStops && stops > model.maxStops) errors.push(`Model ${model.name} tối đa ${model.maxStops} điểm dừng.`);
  const qty = int(cfg.qty ?? 1);
  if (!Number.isInteger(qty) || qty < 1 || qty > 50) errors.push("Số lượng thang phải từ 1 đến 50.");

  const maxM = Number(P.margin?.max ?? 60);
  const m = Number(cfg.marginPct ?? P.margin?.pct ?? 0);
  if (!Number.isFinite(m) || m < 0) errors.push("Tỷ lệ lợi nhuận không hợp lệ.");
  else if (m > maxM) errors.push(`Tỷ lệ lợi nhuận vượt mức tối đa ${maxM}%.`);
  if ((P.margin?.mode || "price") === "price" && m >= 100) errors.push("Lợi nhuận theo giá bán phải nhỏ hơn 100%.");

  const extras = Array.isArray(cfg.extras) ? cfg.extras : [];
  for (const x of extras) if (!Number.isFinite(Number(x.amount))) errors.push(`Khoản "${x.name || "khác"}" chưa có số tiền hợp lệ.`);

  const discount = int(cfg.discount || 0);
  if (!Number.isFinite(discount) || discount < 0) errors.push("Chiết khấu không hợp lệ.");

  if (errors.length) return { ok: false, errors, lines: [] };

  const lines = [];
  const add = (label, amount, group = "lift") => { if (amount) lines.push({ label, amount: Math.round(amount), group }); };
  const base = model.stopsBase || 5;
  add(`${brand.name}, ${model.name}, ${base} điểm dừng`, model.price);
  if (stops > base) add(`Thêm ${stops - base} điểm dừng`, (stops - base) * (model.perStopUp || 0));
  if (stops < base) add(`Bớt ${base - stops} điểm dừng`, -(base - stops) * (model.perStopDown || 0));

  const F = P.perFloor || {};
  add(`Nhân công lắp đặt cơ khí × ${stops}`, stops * (F.mechLabor || 0));
  add(`Nhân công lắp đặt điện × ${stops}`, stops * (F.elecLabor || 0));
  if (cfg.doorType === "co4") add(`Phụ thu cửa 4 cánh × ${stops}`, stops * (F.door4co || 0));
  if (cfg.cw === "cast") add(`Phụ thu đối trọng gang × ${stops}`, stops * (F.cwCast || 0));
  if (cfg.frame === "wide2d") add(`Bao che bản rộng 2D × ${stops}`, stops * (F.frame2d || 0));
  if (cfg.frame === "wide3d") add(`Bao che bản rộng 3D × ${stops}`, stops * (F.frame3d || 0));
  const cm = P.materials?.cabin?.[cfg.cabinMat];
  if (cm) add(`Vật liệu cabin: ${MAT_LABEL.cabin[cfg.cabinMat] || cfg.cabinMat}`, cm);
  const dm = P.materials?.door?.[cfg.doorMat];
  if (dm) add(`Vật liệu cửa tầng: ${MAT_LABEL.door[cfg.doorMat] || cfg.doorMat} × ${stops}`, stops * dm);
  if (cfg.glass) add(`Khung thép, vách kính × ${stops}`, stops * (F.glassFrame || 0));

  const L = P.perLift || {};
  add("Vận chuyển", L.transport);
  add("Kiểm định lần đầu", L.inspection);
  add("Chi phí khác", L.other);
  for (const id of cfg.options || []) {
    const o = (P.options || []).find((x) => x.id === id);
    if (o) add(o.name, o.price);
  }
  for (const x of extras) add(x.name || "Khoản khác", Number(x.amount));

  const unitCost = lines.reduce((s, l) => s + l.amount, 0);
  const cost = unitCost * qty;
  const mode = P.margin?.mode || "price";
  const raw = mode === "price" ? cost / (1 - m / 100) : cost * (1 + m / 100);
  const roundTo = Math.max(1, int(P.roundTo) || 1);
  const sell = Math.ceil(raw / roundTo) * roundTo;
  const beforeVat = sell - discount;
  if (beforeVat <= 0) return { ok: false, errors: ["Chiết khấu lớn hơn giá bán."], lines };
  const vatPct = Number(P.vat ?? 10);
  const vat = Math.round((beforeVat * vatPct) / 100);
  const total = beforeVat + vat;
  return { ok: true, errors: [], lines, qty, unitCost, cost, sell, discount, beforeVat, vatPct, vat, total, profit: beforeVat - cost, marginPct: m };
}

/**
 * Chia tổng tiền theo tỷ lệ các đợt. Đợt cuối nhận phần dư để tổng khớp tuyệt đối.
 * Trả { ok, errors, amounts }.
 */
export function splitPayments(total, pcts, roundTo = 1000) {
  const errors = [];
  const list = (pcts || []).map(Number);
  if (!list.length) errors.push("Chưa có đợt thanh toán.");
  if (list.some((p) => !Number.isFinite(p) || p <= 0)) errors.push("Tỷ lệ mỗi đợt phải lớn hơn 0.");
  const sum = Math.round(list.reduce((s, p) => s + (Number.isFinite(p) ? p : 0), 0) * 1000) / 1000;
  if (sum !== 100) errors.push(`Tổng tỷ lệ các đợt đang là ${sum}%, cần đúng 100%.`);
  if (!Number.isFinite(total) || total <= 0) errors.push("Tổng giá trị hợp đồng chưa hợp lệ.");
  if (errors.length) return { ok: false, errors, amounts: [] };
  const amounts = list.map((p) => Math.round((total * p) / 100 / roundTo) * roundTo);
  amounts[amounts.length - 1] = total - amounts.slice(0, -1).reduce((s, a) => s + a, 0);
  if (amounts.some((a) => a <= 0)) return { ok: false, errors: ["Có đợt thanh toán bằng 0 hoặc âm sau khi làm tròn."], amounts: [] };
  return { ok: true, errors: [], amounts };
}

/* ---------- Đọc số thành chữ ---------- */
const DIGITS = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"];

function read3(n, full) {
  const h = Math.floor(n / 100), t = Math.floor((n % 100) / 10), u = n % 10;
  const out = [];
  if (full || h) out.push(DIGITS[h], "trăm");
  if (t === 0) {
    if (u && (full || h)) out.push("linh");
  } else if (t === 1) out.push("mười");
  else out.push(DIGITS[t], "mươi");
  if (u) {
    if (u === 1 && t >= 2) out.push("mốt");
    else if (u === 5 && t >= 1) out.push("lăm");
    else out.push(DIGITS[u]);
  }
  return out.join(" ");
}

/* Dưới 1 tỷ. full = có nhóm đứng trước nên phải đọc đủ "không trăm". */
function readBelowBillion(n, full) {
  const groups = [Math.floor(n / 1e6), Math.floor((n % 1e6) / 1e3), n % 1e3];
  const units = ["triệu", "nghìn", ""];
  const out = [];
  let started = full;
  groups.forEach((g, i) => {
    if (g) { out.push(read3(g, started), units[i]); started = true; }
  });
  return out.filter(Boolean).join(" ");
}

function readInt(n, full = false) {
  if (n >= 1e9) {
    const hi = Math.floor(n / 1e9), lo = n % 1e9;
    return [readInt(hi, full), "tỷ", lo ? readBelowBillion(lo, true) : ""].filter(Boolean).join(" ");
  }
  return readBelowBillion(n, full);
}

/* 1234500000 → "Một tỷ hai trăm ba mươi bốn triệu năm trăm nghìn đồng". */
export function moneyWords(amount) {
  const n = Math.round(Number(amount));
  if (!Number.isFinite(n) || n < 0 || n > Number.MAX_SAFE_INTEGER) return "";
  const s = n === 0 ? "không" : readInt(n);
  return s.charAt(0).toUpperCase() + s.slice(1) + " đồng";
}

export const vnd = (n) => (Number.isFinite(Number(n)) ? Math.round(Number(n)).toLocaleString("vi-VN") : "");

/* ---------- Mẫu văn bản ---------- */
const PLACEHOLDER = /\{\{\s*([a-zA-Z][\w.]*)\s*\}\}/g;

/* Thay {{a.b}} bằng giá trị trong data. Thiếu dữ liệu thì để [CẦN BỔ SUNG: a.b]. */
export function fillText(text, data) {
  return String(text).replace(PLACEHOLDER, (_, key) => {
    const v = key.split(".").reduce((o, k) => (o == null ? undefined : o[k]), data);
    return v === undefined || v === null || v === "" ? `[CẦN BỔ SUNG: ${key}]` : String(v);
  });
}

/* Liệt kê chỗ còn thiếu sau khi điền. */
export const missingFields = (text) => [...String(text).matchAll(/\[CẦN BỔ SUNG: ([^\]]+)\]/g)].map((m) => m[1]);

/**
 * Chuyển mẫu dạng dòng thành khối.
 * "# " tiêu đề lớn, "## " tiêu đề mục, "- " gạch đầu dòng, "{{table:key}}" bảng lấy từ data.tables[key], "---" ngắt trang,
 * ">> " dòng căn giữa, "|sign|" khối chữ ký hai bên. Dòng trống tách đoạn.
 */
export function toBlocks(template, data) {
  const blocks = [];
  for (const raw of String(template).split(/\r?\n/)) {
    const line = raw.trimEnd();
    if (!line.trim()) continue;
    const tbl = line.trim().match(/^\{\{table:(\w+)\}\}$/);

    if (line.trim().startsWith("//")) continue;
    if (tbl) { const t = data.tables?.[tbl[1]]; if (t) blocks.push({ t: "table", ...t }); continue; }
    const img = line.trim().match(/^\{\{image:(\w+)\}\}$/);
    if (img) { const i = data.images?.[img[1]]; if (i) blocks.push({ t: "image", ...i }); continue; }
    if (line.trim() === "---") { blocks.push({ t: "break" }); continue; }
    if (line.trim() === "|sign|") { blocks.push({ t: "sign", left: data.signLeft || "", right: data.signRight || "" }); continue; }
    if (line.startsWith("# ")) blocks.push({ t: "h1", text: fillText(line.slice(2), data) });
    else if (line.startsWith("## ")) blocks.push({ t: "h2", text: fillText(line.slice(3), data) });
    else if (line.startsWith(">> ")) blocks.push({ t: "center", text: fillText(line.slice(3), data) });
    else if (line.startsWith("- ")) blocks.push({ t: "li", text: fillText(line.slice(2), data) });
    else blocks.push({ t: "p", text: fillText(line, data) });
  }
  return blocks;
}

const escHtml = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
/* **đậm** trong đoạn văn. */
const inline = (s) => escHtml(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\[CẦN BỔ SUNG: ([^\]]+)\]/g, '<mark class="doc-missing">[CẦN BỔ SUNG: $1]</mark>');

export function blocksToHtml(blocks) {
  const out = [];
  let list = false;
  for (const b of blocks) {
    if (b.t !== "li" && list) { out.push("</ul>"); list = false; }
    if (b.t === "h1") out.push(`<h1>${inline(b.text)}</h1>`);
    else if (b.t === "h2") out.push(`<h2>${inline(b.text)}</h2>`);
    else if (b.t === "center") out.push(`<p class="doc-center">${inline(b.text)}</p>`);
    else if (b.t === "p") out.push(`<p>${inline(b.text)}</p>`);
    else if (b.t === "li") { if (!list) { out.push("<ul>"); list = true; } out.push(`<li>${inline(b.text)}</li>`); }
    else if (b.t === "break") out.push('<div class="doc-break" aria-hidden="true"></div>');
    else if (b.t === "image") out.push(`<figure class="doc-fig"><img src="${escHtml(b.src)}" alt="${escHtml(b.alt || "")}"${b.width ? ` width="${b.width}"` : ""}>${b.caption ? `<figcaption>${escHtml(b.caption)}</figcaption>` : ""}</figure>`);
    else if (b.t === "sign") out.push(`<table class="doc-sign"><tr><td>${inline(b.left).replace(/\n/g, "<br>")}</td><td>${inline(b.right).replace(/\n/g, "<br>")}</td></tr></table>`);
    else if (b.t === "table") {
      const head = b.head ? `<thead><tr>${b.head.map((h) => `<th>${escHtml(h)}</th>`).join("")}</tr></thead>` : "";
      const body = b.rows.map((r) => `<tr${r.strong ? ' class="doc-strong"' : ""}>${(r.cells || r).map((c, i) => `<td${b.align?.[i] === "r" ? ' class="doc-r"' : ""}>${inline(c)}</td>`).join("")}</tr>`).join("");
      const total = (b.widths || []).reduce((a, w) => a + w, 0);
      const cols = total ? `<colgroup>${b.widths.map((w) => `<col style="width:${((w / total) * 100).toFixed(1)}%">`).join("")}</colgroup>` : "";
      out.push(`<table class="doc-table">${cols}${head}<tbody>${body}</tbody></table>`);
    }
  }
  if (list) out.push("</ul>");
  return out.join("\n");
}
