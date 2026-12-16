/* Bảng giá nội bộ: hãng, model, chi phí theo tầng, theo thang, vật liệu, tùy chọn. Nhập, xuất CSV, lịch sử. */
import { $, $$, esc, api, toast, bind, settings, invalidateSettings, download, fmtDateTime, setLeaveGuard, confirmDialog } from "./app.js";
import { DEFAULT_PRICING, examplePricing, MAT_LABEL, vnd } from "./engine.js";

const MODEL_COLS = [["id", "Mã"], ["name", "Tên model"], ["load", "Tải (kg)", 1], ["speed", "Tốc độ (m/s)", 1], ["stopsBase", "Điểm dừng gốc", 1], ["price", "Giá vốn gốc (đ)", 1], ["perStopUp", "Thêm 1 điểm dừng (đ)", 1], ["perStopDown", "Bớt 1 điểm dừng (đ)", 1], ["maxStops", "Tối đa điểm dừng", 1]];
const CSV_HEAD = ["brand_id", "brand_name", ...MODEL_COLS.map(([k]) => k)];

const money = (k, label) => `<div class="field"><label for="p-${k.replace(/\./g, "-")}">${label}</label><input class="input" id="p-${k.replace(/\./g, "-")}" data-k="${k}" data-type="number" inputmode="numeric"></div>`;
const slug = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30);

function parseCsv(text) {
  const rows = [];
  let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') q = false; else cell += ch; continue; }
    if (ch === '"') q = true;
    else if (ch === "," || ch === ";") { row.push(cell); cell = ""; }
    else if (ch === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else if (ch !== "\r") cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim()));
}

export async function mount(root) {
  const set = await settings(true);
  const P = structuredClone({ ...DEFAULT_PRICING, ...(set.pricing || {}) });
  for (const k of ["perFloor", "perLift", "materials", "margin"]) P[k] = { ...DEFAULT_PRICING[k], ...(P[k] || {}) };
  P.materials.cabin ||= {}; P.materials.door ||= {};
  let dirty = false;
  setLeaveGuard(() => dirty);

  root.innerHTML = `
<div class="office-head"><div><h1 class="admin-h2">Bảng giá nội bộ</h1><p class="admin-sub">Giá vốn, đơn vị đồng. Chỉ nhân viên đăng nhập xem được. Lưu lại tạo một bản trong lịch sử.</p></div>
<div class="btn-row"><button class="btn btn--sm btn--gold" type="button" data-act="save">Lưu bảng giá</button><button class="btn btn--sm btn--outline" type="button" data-act="example">Tạo dữ liệu ví dụ</button></div></div>
<form class="form office-grid" id="pf" novalidate>
  <fieldset class="panel ed-sec"><legend>Chung</legend>
    <div class="form-row">${money("vat", "VAT (%)")}${money("roundTo", "Làm tròn giá bán lên bội số (đ)")}</div>
    <div class="form-row"><div class="field"><label for="p-mode">Cách tính lợi nhuận</label><select class="input" id="p-mode" data-k="margin.mode"><option value="price">Theo giá bán: giá bán = vốn / (1 - %)</option><option value="cost">Theo giá vốn: giá bán = vốn × (1 + %)</option></select></div>${money("margin.pct", "Lợi nhuận mặc định (%)")}</div>
    <div class="form-row">${money("margin.max", "Lợi nhuận tối đa cho phép (%)")}<span></span></div>
  </fieldset>
  <fieldset class="panel ed-sec"><legend>Chi phí theo mỗi điểm dừng</legend>
    <div class="form-row">${money("perFloor.mechLabor", "Nhân công cơ khí")}${money("perFloor.elecLabor", "Nhân công điện")}</div>
    <div class="form-row">${money("perFloor.door4co", "Phụ thu cửa 4 cánh")}${money("perFloor.cwCast", "Phụ thu đối trọng gang")}</div>
    <div class="form-row">${money("perFloor.frame2d", "Bao che bản rộng 2D")}${money("perFloor.frame3d", "Bao che bản rộng 3D")}</div>
    <div class="form-row">${money("perFloor.glassFrame", "Khung thép, vách kính")}<span></span></div>
  </fieldset>
  <fieldset class="panel ed-sec"><legend>Chi phí theo mỗi thang</legend>
    <div class="form-row">${money("perLift.transport", "Vận chuyển")}${money("perLift.inspection", "Kiểm định lần đầu")}</div>
    <div class="form-row">${money("perLift.other", "Chi phí khác")}<span></span></div>
  </fieldset>
  <fieldset class="panel ed-sec"><legend>Phụ thu vật liệu</legend>
    <p class="hint">Cabin tính một lần mỗi thang; cửa tầng tính theo số điểm dừng.</p>
    ${Object.entries(MAT_LABEL.cabin).map(([k, v]) => money("materials.cabin." + k, "Cabin: " + v)).join("")}
    ${Object.entries(MAT_LABEL.door).map(([k, v]) => money("materials.door." + k, "Cửa tầng: " + v)).join("")}
  </fieldset>
  <fieldset class="panel ed-sec office-wide"><legend>Tùy chọn</legend><div id="opts"></div><button class="btn btn--sm btn--outline" type="button" data-act="add-opt">Thêm tùy chọn</button></fieldset>
  <fieldset class="panel ed-sec office-wide"><legend>Hãng và model</legend>
    <div class="btn-row"><button class="btn btn--sm btn--outline" type="button" data-act="add-brand">Thêm hãng</button><button class="btn btn--sm btn--outline" type="button" data-act="csv-out">Xuất CSV</button>
    <label class="btn btn--sm btn--outline file-btn">Nhập CSV<input type="file" accept=".csv,text/csv" id="csv-in" class="sr-only"></label></div>
    <p class="hint">CSV gồm cột: ${CSV_HEAD.join(", ")}. Nhập CSV thay toàn bộ danh sách hãng, model.</p>
    <div id="brands"></div>
  </fieldset>
</form>
<section class="panel mt-6" aria-labelledby="h-title"><h2 class="admin-h2" id="h-title">Lịch sử bảng giá</h2><div id="hist"></div></section>`;
  const form = $("#pf", root);
  bind(form, P, () => { dirty = true; });

  const drawOpts = () => {
    $("#opts").innerHTML = P.options.map((o, i) => `<div class="row-ed" data-i="${i}">
<div class="field" style="flex:3"><label for="o-n-${i}">Tên</label><input class="input" id="o-n-${i}" data-o="name" value="${esc(o.name)}"></div>
<div class="field" style="flex:2"><label for="o-p-${i}">Giá vốn (đ)</label><input class="input" id="o-p-${i}" data-o="price" inputmode="numeric" value="${esc(o.price ?? "")}"></div>
<button class="btn btn--sm btn--outline row-del" type="button" data-act="del-opt" data-i="${i}" aria-label="Xóa tùy chọn ${i + 1}">Xóa</button></div>`).join("") || '<p class="hint">Chưa có tùy chọn.</p>';
  };
  const drawBrands = () => {
    $("#brands").innerHTML = P.brands.map((b, bi) => `<div class="brand" data-b="${bi}">
<div class="row-ed"><div class="field" style="flex:1"><label for="b-id-${bi}">Mã hãng</label><input class="input" id="b-id-${bi}" data-bf="id" value="${esc(b.id)}"></div>
<div class="field" style="flex:3"><label for="b-n-${bi}">Tên hãng</label><input class="input" id="b-n-${bi}" data-bf="name" value="${esc(b.name)}"></div>
<button class="btn btn--sm btn--outline row-del" type="button" data-act="del-brand" data-i="${bi}">Xóa hãng</button></div>
<div class="admin-table-wrap"><table class="admin-table price-table"><thead><tr>${MODEL_COLS.map(([, l]) => `<th scope="col">${l}</th>`).join("")}<th scope="col"><span class="sr-only">Xóa</span></th></tr></thead><tbody>
${b.models.map((m, mi) => `<tr data-m="${mi}">${MODEL_COLS.map(([k, l, n]) => `<td><input class="input input--sm" aria-label="${esc(l)}, dòng ${mi + 1}" data-mf="${k}"${n ? ' inputmode="decimal"' : ""} value="${esc(m[k] ?? "")}"></td>`).join("")}
<td><button class="btn btn--sm btn--outline" type="button" data-act="del-model" data-i="${mi}">Xóa</button></td></tr>`).join("")}
</tbody></table></div><button class="btn btn--sm btn--outline" type="button" data-act="add-model">Thêm model</button></div>`).join("") || '<p class="hint">Chưa có hãng nào.</p>';
  };
  const redraw = () => { drawOpts(); drawBrands(); };
  redraw();

  form.addEventListener("input", (e) => {
    const t = e.target;
    if (t.dataset.o) { const i = Number(t.closest(".row-ed").dataset.i); P.options[i][t.dataset.o] = t.dataset.o === "price" ? Number(t.value.replace(/\D/g, "")) : t.value; if (t.dataset.o === "name" && !P.options[i].id) P.options[i].id = slug(t.value); dirty = true; }
    if (t.dataset.bf) { P.brands[Number(t.closest("[data-b]").dataset.b)][t.dataset.bf] = t.value; dirty = true; }
    if (t.dataset.mf) {
      const b = P.brands[Number(t.closest("[data-b]").dataset.b)], m = b.models[Number(t.closest("[data-m]").dataset.m)];
      const isNum = MODEL_COLS.find(([k]) => k === t.dataset.mf)[2];
      m[t.dataset.mf] = isNum ? (t.value === "" ? null : Number(t.value.replace(",", ".").replace(/[^\d.]/g, ""))) : t.value;
      dirty = true;
    }
  });

  const loadHist = async () => {
    try {
      const { items } = await api("settings/pricing/history");
      $("#hist").innerHTML = items.length ? `<ul class="hist-list">${items.map((h) => `<li><span>${fmtDateTime(h.created_at)}, ${esc(h.updated_by || "")}</span><button class="btn btn--sm btn--outline" type="button" data-act="restore" data-id="${h.id}">Khôi phục bản này</button></li>`).join("")}</ul>` : '<p class="muted">Chưa có bản lưu nào.</p>';
    } catch (x) { $("#hist").textContent = x.message; }
  };
  loadHist();

  $("#csv-in").addEventListener("change", async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const rows = parseCsv((await f.text()).replace(/^﻿/, ""));
    const head = rows.shift()?.map((h) => h.trim());
    if (!head || CSV_HEAD.some((h) => !head.includes(h))) { toast("CSV thiếu cột. Cần: " + CSV_HEAD.join(", "), "err"); return; }
    const brands = new Map();
    for (const r of rows) {
      const o = Object.fromEntries(head.map((h, i) => [h, (r[i] ?? "").trim()]));
      if (!o.brand_id || !o.id) continue;
      if (!brands.has(o.brand_id)) brands.set(o.brand_id, { id: o.brand_id, name: o.brand_name || o.brand_id, models: [] });
      const m = {};
      for (const [k, , n] of MODEL_COLS) m[k] = n ? (o[k] === "" ? null : Number(o[k].replace(",", ".").replace(/[^\d.]/g, ""))) : o[k];
      brands.get(o.brand_id).models.push(m);
    }
    if (!brands.size) { toast("CSV không có dòng hợp lệ.", "err"); return; }
    P.brands = [...brands.values()];
    dirty = true; redraw();
    toast(`Đã đọc ${rows.length} dòng, ${brands.size} hãng. Bấm "Lưu bảng giá" để lưu.`, "warn");
    e.target.value = "";
  });

  root.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-act]");
    if (!b) return;
    const act = b.dataset.act, bi = Number(b.closest("[data-b]")?.dataset.b);
    if (act === "add-opt") { P.options.push({ id: "", name: "", price: 0 }); drawOpts(); dirty = true; }
    if (act === "del-opt") { P.options.splice(Number(b.dataset.i), 1); drawOpts(); dirty = true; }
    if (act === "add-brand") { P.brands.push({ id: "hang-" + (P.brands.length + 1), name: "", models: [] }); drawBrands(); dirty = true; }
    if (act === "del-brand" && await confirmDialog(`Xóa hãng ${P.brands[Number(b.dataset.i)].name || ""} và toàn bộ model?`, "Xóa hãng")) { P.brands.splice(Number(b.dataset.i), 1); drawBrands(); dirty = true; }
    if (act === "add-model") { P.brands[bi].models.push({ id: "", name: "", stopsBase: 5 }); drawBrands(); dirty = true; }
    if (act === "del-model") { P.brands[bi].models.splice(Number(b.dataset.i), 1); drawBrands(); dirty = true; }
    if (act === "csv-out") {
      const q = (v) => (/[",;\n]/.test(String(v ?? "")) ? `"${String(v).replace(/"/g, '""')}"` : String(v ?? ""));
      const lines = [CSV_HEAD.join(","), ...P.brands.flatMap((br) => br.models.map((m) => [br.id, br.name, ...MODEL_COLS.map(([k]) => m[k])].map(q).join(",")))];
      download("bang-gia-model.csv", "﻿" + lines.join("\r\n"), "text/csv;charset=utf-8");
    }
    if (act === "example") {
      if (P.brands.length && !(await confirmDialog("Thay bảng giá hiện tại bằng dữ liệu ví dụ? Dữ liệu ví dụ là số giả định, không phải giá của Fuji ATS.", "Thay bằng ví dụ"))) return;
      Object.assign(P, examplePricing());
      dirty = true;
      mountAgain();
    }
    if (act === "save") {
      for (const br of P.brands) for (const m of br.models) if (!m.id && m.name) m.id = slug(m.name);
      try {
        await api("settings/pricing", { method: "PUT", body: { value: P } });
        dirty = false; invalidateSettings(); toast("Đã lưu bảng giá."); loadHist();
      } catch (x) { toast(x.message, "err"); }
    }
    if (act === "restore") {
      if (!(await confirmDialog("Nạp bản giá này vào màn hình? Cần bấm Lưu để áp dụng.", "Nạp bản này"))) return;
      const { item } = await api("settings/pricing/history/" + b.dataset.id);
      Object.keys(P).forEach((k) => delete P[k]);
      Object.assign(P, structuredClone({ ...DEFAULT_PRICING, ...item.value }));
      dirty = true; mountAgain();
      toast("Đã nạp bản lưu ngày " + fmtDateTime(item.created_at) + ". Bấm Lưu để áp dụng.", "warn");
    }
  });

  /* Vẽ lại toàn bộ form từ P (giữ trạng thái chưa lưu). */
  function mountAgain() {
    $$("[data-k]", form).forEach((el) => {
      const v = el.dataset.k.split(".").reduce((o, k) => (o == null ? undefined : o[k]), P);
      el.value = v ?? "";
    });
    redraw();
  }
}

export { vnd };
