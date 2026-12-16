/* Hợp đồng: danh sách, soạn thảo, xem trước, in PDF, xuất Word, báo giá, hồ sơ thiết bị, rà soát bằng AI. */
import { $, $$, esc, api, toast, bind, settings, download, printHtml, svgToPng, fmtDateTime, fmtDate, today, setLeaveGuard, confirmDialog, CONTRACT_STATUS, FUJI } from "./app.js";
import { priceConfig, splitPayments, moneyWords, vnd, toBlocks, blocksToHtml, missingFields, MAT_LABEL, DOOR_LABEL, FRAME_LABEL, CW_LABEL, DEFAULT_PRICING } from "./engine.js";
import { blocksToDocx } from "./docx.js";
import { CONTRACT_TEMPLATE, QUOTE_TEMPLATE, DOSSIER_TEMPLATE, DEFAULT_TERMS, DEFAULT_ITEMS, docData, expandTemplate, equipmentRows } from "./templates.js";

const opt = (obj, sel, empty) => (empty ? `<option value="">${esc(empty)}</option>` : "") + Object.entries(obj).map(([k, v]) => `<option value="${esc(k)}"${k === sel ? " selected" : ""}>${esc(typeof v === "string" ? v : v.name)}</option>`).join("");
const field = (k, label, attrs = "", hint = "") => `<div class="field"><label for="f-${k.replace(/\./g, "-")}">${label}</label><input class="input" id="f-${k.replace(/\./g, "-")}" data-k="${k}" ${attrs}>${hint ? `<p class="hint">${hint}</p>` : ""}</div>`;
const num = (k, label, hint = "") => field(k, label, 'data-type="number" inputmode="numeric"', hint);
const statusBadge = (s) => `<span class="admin-status cstat cstat--${s}">${CONTRACT_STATUS[s] || s}</span>`;

/* ---------- Danh sách ---------- */
async function mountList(root) {
  root.innerHTML = `
<div class="office-head"><h1 class="admin-h2">Hợp đồng</h1><a class="btn btn--sm" href="#/hop-dong/moi">Tạo hợp đồng</a></div>
<form class="admin-filters office-filters" id="c-filters" role="search" aria-label="Tìm hợp đồng">
  <div class="field"><label for="c-q">Tìm theo số hợp đồng, mã công trình, khách hàng, điện thoại</label><input class="input" id="c-q" name="q" type="search" autocomplete="off"></div>
  <div class="field"><label for="c-st">Trạng thái</label><select class="input" id="c-st" name="status"><option value="">Tất cả</option>${opt(CONTRACT_STATUS)}</select></div>
  <div class="admin-filter-actions"><button class="btn btn--sm" type="submit">Lọc</button></div>
</form>
<h2 class="admin-h2" id="c-count">Đang tải…</h2>
<div class="admin-table-wrap"><table class="admin-table">
  <thead><tr><th scope="col">Mã công trình</th><th scope="col">Số HĐ</th><th scope="col">Khách hàng</th><th scope="col">Cấu hình</th><th scope="col" class="t-r">Giá trị (đ)</th><th scope="col" class="t-r">Lợi nhuận (đ)</th><th scope="col">Trạng thái</th><th scope="col">Cập nhật</th></tr></thead>
  <tbody id="c-rows"></tbody>
</table></div>`;
  const load = async () => {
    const f = $("#c-filters"), p = new URLSearchParams();
    if (f.q.value) p.set("q", f.q.value);
    if (f.status.value) p.set("status", f.status.value);
    try {
      const { items } = await api("contracts?" + p);
      $("#c-count").textContent = items.length ? `${items.length} hợp đồng` : "Chưa có hợp đồng nào khớp bộ lọc";
      $("#c-rows").innerHTML = items.map((c) => `<tr>
<td><a class="admin-code" href="#/hop-dong/${c.id}">${esc(c.lookup_code)}</a></td><td>${esc(c.contract_no || "")}</td>
<td><strong>${esc(c.customer || "(chưa nhập)")}</strong>${c.phone ? `<span class="admin-sub">${esc(c.phone)}</span>` : ""}</td>
<td>${esc(c.summary || "")}</td><td class="admin-num t-r">${c.total ? vnd(c.total) : ""}</td><td class="admin-num t-r">${c.total ? vnd(c.profit) : ""}</td>
<td>${statusBadge(c.status)}</td><td class="admin-num">${fmtDateTime(c.updated_at)}</td></tr>`).join("");
    } catch (e) { $("#c-count").textContent = e.message; }
  };
  $("#c-filters").addEventListener("submit", (e) => { e.preventDefault(); load(); });
  load();
}

/* ---------- Soạn hợp đồng ---------- */
function blankContract(set) {
  const terms = { ...DEFAULT_TERMS, ...(set.terms || {}) };
  return {
    contract_no: "", status: "draft", request_code: "",
    data: {
      buyer: { kind: "person" }, site: "", signDate: "", signPlace: terms.place || "", handoverDate: "",
      config: { stops: 5, qty: 1, doorType: "co2", frame: "narrow", cw: "concrete", cabinMat: "inox-soc", doorMat: "inox-soc", options: [], extras: [], wall: "soc", wallPattern: "none", ceiling: "led-tron", floor: "granite-den", floorLayout: "tron", handrail: "inox" },
      payments: structuredClone(terms.payments || []),
      terms: { deliveryDays: terms.deliveryDays, installDays: terms.installDays, warrantyMonths: terms.warrantyMonths, maintPerMonth: terms.maintPerMonth },
      article1: "", appendix: ""
    }
  };
}

/* Điền từ yêu cầu báo giá trên website (cấu hình công cụ dự toán). */
function fromRequest(rec, req) {
  const d = rec.data, c = d.config;
  rec.request_code = req.code;
  d.buyer.name = req.name; d.buyer.phone = req.phone || ""; d.buyer.email = req.email || "";
  let cfg = {};
  try { cfg = JSON.parse(req.payload.cfg || "{}"); } catch { /* bỏ qua */ }
  if (cfg.stops || req.payload.stops) c.stops = Number(cfg.stops || req.payload.stops);
  if (cfg.doortype) c.doorType = cfg.doortype;
  if (cfg.frame) c.frame = cfg.frame;
  if (cfg.cw) c.cw = cfg.cw;
  for (const k of ["wall", "wallPattern", "ceiling", "floor", "floorLayout", "handrail", "cabW", "cabD", "doorW", "pit", "oh", "floorH", "hoW", "hoD"]) if (cfg[k] !== undefined) c[k] = cfg[k];
  if (cfg.kind === "glass") c.glass = true;
  c.cabinMat = { soc: "inox-soc", guong: "inox-guong", "vang-soc": "inox-vang", vang: "inox-vang", kinh: "kinh" }[cfg.wall] || c.cabinMat;
  c.doorMat = { inox: "inox-soc", vang: "inox-vang" }[cfg.door] || c.doorMat;
  d.article1 = req.payload.note ? `Ghi chú của khách: ${req.payload.note}` : "";
}

const cabinSel = (c) => ({
  wall: c.wall || "soc", wallPattern: c.wallPattern || "none", ceiling: c.ceiling || "led-tron", floor: c.floor || "granite-den",
  floorLayout: c.floorLayout || "tron", handrail: c.handrail || "inox", door: c.doorMat === "inox-vang" ? "vang" : "soc",
  wallName: FUJI.materials?.wall?.[c.wall]?.name, floorName: FUJI.materials?.floor?.[c.floor]?.name
});

function editorHtml(rec, set) {
  const P = { ...DEFAULT_PRICING, ...(set.pricing || {}) }, M = FUJI.materials || {};
  const c = rec.data.config;
  const brands = Object.fromEntries((P.brands || []).map((b) => [b.id, b.name]));
  const optBoxes = (P.options || []).map((o) => `<label class="check"><input type="checkbox" name="opt" value="${esc(o.id)}"${c.options?.includes(o.id) ? " checked" : ""}><span>${esc(o.name)} <small class="muted">${vnd(o.price)} đ</small></span></label>`).join("") || '<p class="hint">Chưa có tùy chọn trong bảng giá.</p>';
  return `
<div class="office-head">
  <div><p class="admin-sub"><a href="#/hop-dong">Hợp đồng</a></p><h1 class="admin-h2">${rec.id ? `Hợp đồng ${esc(rec.lookup_code)}` : "Hợp đồng mới"}</h1>${rec.id ? `<p class="admin-sub">Cập nhật ${fmtDateTime(rec.updated_at)}${rec.updated_by ? ", " + esc(rec.updated_by) : ""}</p>` : ""}</div>
  <div class="btn-row">${rec.id ? `<a class="btn btn--sm btn--outline" href="#/hop-dong/${rec.id}/ho-so">Hồ sơ, nghiệm thu</a><button class="btn btn--sm btn--outline" type="button" data-act="dup">Nhân bản</button><button class="btn btn--sm btn--outline" type="button" data-act="del">Xóa</button>` : ""}</div>
</div>
${(P.brands || []).length ? "" : '<p class="admin-note">Bảng giá chưa có hãng, model nào. Vào <a href="#/bang-gia">Bảng giá</a> để nhập giá hoặc tạo dữ liệu ví dụ.</p>'}
<div class="editor">
<form class="editor-form form" id="ed" novalidate>
  <fieldset class="panel ed-sec"><legend>Thông tin hợp đồng</legend>
    <div class="form-row">${field("contract_no", "Số hợp đồng", 'maxlength="60"')}<div class="field"><label for="f-status">Trạng thái</label><select class="input" id="f-status" data-k="status">${opt(CONTRACT_STATUS, rec.status)}</select></div></div>
    <div class="form-row">${field("data.signDate", "Ngày ký", 'type="date"')}${field("data.signPlace", "Nơi ký", 'maxlength="80"')}</div>
    <div class="form-row">${field("data.handoverDate", "Ngày bàn giao", 'type="date"')}${field("request_code", "Mã yêu cầu website", 'maxlength="20"')}</div>
  </fieldset>
  <fieldset class="panel ed-sec"><legend>Khách hàng (Bên A)</legend>
    <div class="choices"><label class="choice"><input type="radio" name="bkind" value="person"${rec.data.buyer.kind !== "company" ? " checked" : ""}><span>Cá nhân</span></label><label class="choice"><input type="radio" name="bkind" value="company"${rec.data.buyer.kind === "company" ? " checked" : ""}><span>Doanh nghiệp</span></label></div>
    ${field("data.buyer.name", "Họ tên hoặc tên doanh nghiệp", 'maxlength="160" autocomplete="off"')}
    <div class="form-row only-co">${field("data.buyer.rep", "Người đại diện", 'maxlength="80"')}${field("data.buyer.position", "Chức vụ", 'maxlength="80"')}</div>
    <div class="form-row only-co">${field("data.buyer.taxCode", "Mã số thuế", 'maxlength="20"')}<span></span></div>
    <div class="form-row only-person">${field("data.buyer.idNo", "Số CCCD", 'maxlength="20" autocomplete="off"')}${field("data.buyer.idDate", "Ngày cấp", 'type="date"')}</div>
    <div class="only-person">${field("data.buyer.idPlace", "Nơi cấp", 'maxlength="120"')}</div>
    ${field("data.buyer.address", "Địa chỉ", 'maxlength="300"')}
    <div class="form-row">${field("data.buyer.phone", "Điện thoại", 'type="tel" maxlength="20"', "Dùng để khách tra cứu tiến độ.")}${field("data.buyer.email", "Email", 'type="email" maxlength="120"')}</div>
    ${field("data.site", "Địa chỉ công trình", 'maxlength="300"')}
  </fieldset>
  <fieldset class="panel ed-sec"><legend>Cấu hình thang</legend>
    <div class="form-row"><div class="field"><label for="f-brand">Hãng</label><select class="input" id="f-brand" data-k="data.config.brand">${opt(brands, c.brand, "Chọn hãng")}</select></div>
    <div class="field"><label for="f-model">Model</label><select class="input" id="f-model" data-k="data.config.model"></select></div></div>
    <div class="form-row">${num("data.config.stops", "Số điểm dừng")}${num("data.config.qty", "Số lượng thang")}</div>
    <div class="form-row"><div class="field"><label for="f-door">Kiểu cửa</label><select class="input" id="f-door" data-k="data.config.doorType">${opt(DOOR_LABEL, c.doorType)}</select></div>
    <div class="field"><label for="f-frame">Bao che cửa tầng</label><select class="input" id="f-frame" data-k="data.config.frame">${opt(FRAME_LABEL, c.frame)}</select></div></div>
    <div class="form-row"><div class="field"><label for="f-cw">Đối trọng</label><select class="input" id="f-cw" data-k="data.config.cw">${opt(CW_LABEL, c.cw)}</select></div>
    <label class="check ed-check"><input type="checkbox" data-k="data.config.glass"><span>Hố khung thép, vách kính</span></label></div>
    <div class="form-row"><div class="field"><label for="f-cmat">Vật liệu cabin (tính giá)</label><select class="input" id="f-cmat" data-k="data.config.cabinMat">${opt(MAT_LABEL.cabin, c.cabinMat)}</select></div>
    <div class="field"><label for="f-dmat">Vật liệu cửa tầng (tính giá)</label><select class="input" id="f-dmat" data-k="data.config.doorMat">${opt(MAT_LABEL.door, c.doorMat)}</select></div></div>
    <fieldset class="field"><legend>Tùy chọn</legend><div class="ed-opts">${optBoxes}</div></fieldset>
    <h3 class="admin-h3">Hố thang và cabin (mm)</h3>
    <div class="form-row">${num("data.config.hoW", "Rộng hố")}${num("data.config.hoD", "Sâu hố")}</div>
    <div class="form-row">${num("data.config.pit", "PIT")}${num("data.config.oh", "OH")}</div>
    <div class="btn-row"><button class="btn btn--sm btn--outline" type="button" data-act="shaft">Tính cabin theo hố</button></div>
    <p class="hint" id="shaft-msg"></p>
    <div class="form-row">${num("data.config.cabW", "Rộng cabin")}${num("data.config.cabD", "Sâu cabin")}</div>
    <div class="form-row">${num("data.config.doorW", "Rộng cửa")}<span></span></div>
    <h3 class="admin-h3">Trang trí cabin (minh họa)</h3>
    <div class="form-row"><div class="field"><label for="f-wall">Vách</label><select class="input" id="f-wall" data-k="data.config.wall">${opt(M.wall || {}, c.wall)}</select></div><div class="field"><label for="f-wp">Hoa văn</label><select class="input" id="f-wp" data-k="data.config.wallPattern">${opt(M.wallPattern || {}, c.wallPattern)}</select></div></div>
    <div class="form-row"><div class="field"><label for="f-ceil">Trần</label><select class="input" id="f-ceil" data-k="data.config.ceiling">${opt(M.ceiling || {}, c.ceiling)}</select></div><div class="field"><label for="f-floor">Sàn</label><select class="input" id="f-floor" data-k="data.config.floor">${opt(M.floor || {}, c.floor)}</select></div></div>
    <div class="form-row"><div class="field"><label for="f-fl">Kiểu lát sàn</label><select class="input" id="f-fl" data-k="data.config.floorLayout">${opt(M.floorLayout || {}, c.floorLayout)}</select></div><div class="field"><label for="f-hr">Tay vịn</label><select class="input" id="f-hr" data-k="data.config.handrail">${opt(M.handrail || {}, c.handrail)}</select></div></div>
  </fieldset>
  <fieldset class="panel ed-sec"><legend>Giá</legend>
    <div class="form-row">${num("data.config.marginPct", "Tỷ lệ lợi nhuận (%)", `Để trống dùng mặc định ${P.margin?.pct ?? 0}%, tối đa ${P.margin?.max ?? 60}%. Tính theo ${P.margin?.mode === "cost" ? "giá vốn" : "giá bán"}.`)}${num("data.config.discount", "Chiết khấu (đ)")}</div>
    <h3 class="admin-h3">Khoản cộng thêm</h3>
    <div id="extras"></div>
    <button class="btn btn--sm btn--outline" type="button" data-act="add-extra">Thêm khoản</button>
  </fieldset>
  <fieldset class="panel ed-sec"><legend>Thanh toán và tiến độ</legend>
    <div id="pays"></div>
    <button class="btn btn--sm btn--outline" type="button" data-act="add-pay">Thêm đợt</button>
    <div class="form-row mt-4">${num("data.terms.deliveryDays", "Giao hàng (ngày)")}${num("data.terms.installDays", "Lắp đặt (ngày)")}</div>
    <div class="form-row">${num("data.terms.warrantyMonths", "Bảo hành (tháng)")}${num("data.terms.maintPerMonth", "Bảo trì mỗi tháng (lần)")}</div>
  </fieldset>
  <fieldset class="panel ed-sec"><legend>Nội dung bổ sung</legend>
    <div class="field"><label for="f-a1">Ghi chú thêm ở Điều 1</label><textarea class="input" id="f-a1" data-k="data.article1" maxlength="4000" rows="3"></textarea></div>
    <div class="field"><label for="f-app">Phụ lục, điều khoản riêng</label><textarea class="input" id="f-app" data-k="data.appendix" maxlength="8000" rows="4"></textarea><p class="hint">Mỗi dòng một đoạn. Dòng bắt đầu bằng "- " thành gạch đầu dòng, "## " thành tiêu đề.</p></div>
  </fieldset>
</form>
<aside class="editor-side" aria-label="Giá và thao tác">
  <div class="panel side-card">
    <div class="side-cabin" id="side-cabin"></div>
    <div id="price-box" aria-live="polite"></div>
    <div class="side-actions">
      <button class="btn btn--gold btn--block" type="button" data-act="save">Lưu hợp đồng</button>
      <div class="side-grid">
        <button class="btn btn--sm btn--outline" type="button" data-act="preview">Xem trước</button>
        <button class="btn btn--sm btn--outline" type="button" data-act="print">In, lưu PDF</button>
        <button class="btn btn--sm btn--outline" type="button" data-act="docx">Tải file Word</button>
        <button class="btn btn--sm btn--outline" type="button" data-act="quote">Báo giá PDF</button>
        <button class="btn btn--sm btn--outline" type="button" data-act="quote-docx">Báo giá Word</button>
        <button class="btn btn--sm btn--outline" type="button" data-act="ai">Rà soát bằng AI</button>
      </div>
      <p class="hint">Mẫu hợp đồng là bản nháp, cần bộ phận pháp chế duyệt trước khi gửi khách. Rà soát AI chỉ gửi nội dung đã ẩn tên, số điện thoại, số giấy tờ, địa chỉ.</p>
    </div>
  </div>
</aside>
</div>
<section class="doc-wrap" id="doc-wrap" hidden aria-labelledby="doc-title"><div class="office-head"><h2 class="admin-h2" id="doc-title">Xem trước</h2><button class="btn btn--sm btn--outline" type="button" data-act="close-doc">Đóng xem trước</button></div><div id="doc-missing"></div><article class="doc" id="doc"></article></section>
<section class="doc-wrap" id="ai-wrap" hidden aria-labelledby="ai-title"><h2 class="admin-h2" id="ai-title">Kết quả rà soát bằng AI</h2><div id="ai-box"></div></section>`;
}

function rowsEditor(list, cols, act) {
  return list.map((r, i) => `<div class="row-ed" data-i="${i}">${cols.map(([k, label, type, w]) =>
    `<div class="field"${w ? ` style="flex:${w}"` : ""}><label for="${act}-${k}-${i}">${label}</label><input class="input" id="${act}-${k}-${i}" data-row="${k}" ${type === "number" ? 'inputmode="numeric"' : ""} value="${esc(r[k] ?? "")}"></div>`).join("")}
<button class="btn btn--sm btn--outline row-del" type="button" data-act="${act}-del" data-i="${i}" aria-label="Xóa dòng ${i + 1}">Xóa</button></div>`).join("");
}

async function mountEditor(root, id, reqCode) {
  const set = await settings();
  let rec;
  if (id) {
    const out = await api("contracts/" + id);
    rec = out.item;
  } else {
    rec = blankContract(set);
    if (reqCode) {
      try { const { item } = await api("requests/" + encodeURIComponent(reqCode)); fromRequest(rec, item); }
      catch { toast("Không tải được yêu cầu " + reqCode, "err"); }
    }
  }
  const d = rec.data;
  d.config.options ||= []; d.config.extras ||= []; d.payments ||= []; d.terms ||= {};
  let dirty = !id && !!reqCode;
  setLeaveGuard(() => dirty);
  root.innerHTML = editorHtml(rec, set);
  const P = { ...DEFAULT_PRICING, ...(set.pricing || {}) };
  const form = $("#ed", root);

  const fillModels = () => {
    const b = P.brands.find((x) => x.id === d.config.brand);
    $("#f-model").innerHTML = opt(Object.fromEntries((b?.models || []).map((m) => [m.id, m.name])), d.config.model, "Chọn model");
  };
  const kind = () => { form.classList.toggle("is-company", d.buyer.kind === "company"); };
  const drawRows = () => {
    $("#extras").innerHTML = rowsEditor(d.config.extras, [["name", "Nội dung", "", 3], ["amount", "Số tiền (đ)", "number", 2]], "extra");
    $("#pays").innerHTML = rowsEditor(d.payments, [["name", "Đợt", "", 1], ["when", "Thời điểm", "", 3], ["pct", "Tỷ lệ (%)", "number", 1]], "pay");
  };

  let price = null;
  const recompute = () => {
    price = priceConfig(d.config, P);
    const box = $("#price-box");
    if (!price.ok) {
      box.innerHTML = `<div class="status status--info"><p><strong>Chưa tính được giá</strong></p><ul>${price.errors.map((e) => `<li>${esc(e)}</li>`).join("")}</ul></div>`;
    } else {
      const split = splitPayments(price.total, d.payments.map((p) => p.pct));
      box.innerHTML = `
<details class="cost-lines"><summary>Chi tiết giá vốn (${price.lines.length} dòng)</summary><table class="mini-table">${price.lines.map((l) => `<tr><td>${esc(l.label)}</td><td class="t-r">${vnd(l.amount)}</td></tr>`).join("")}</table></details>
<dl class="price-dl">
  <div><dt>Giá vốn${price.qty > 1 ? ` (${price.qty} thang)` : ""}</dt><dd>${vnd(price.cost)}</dd></div>
  <div><dt>Giá bán trước thuế</dt><dd>${vnd(price.beforeVat)}</dd></div>
  <div><dt>Lợi nhuận (${price.marginPct}%)</dt><dd>${vnd(price.profit)}</dd></div>
  <div><dt>VAT ${price.vatPct}%</dt><dd>${vnd(price.vat)}</dd></div>
  <div class="price-total"><dt>Tổng giá trị</dt><dd>${vnd(price.total)} đ</dd></div>
</dl>
<p class="hint">${esc(moneyWords(price.total))}</p>
${split.ok ? `<table class="mini-table">${d.payments.map((p, i) => `<tr><td>${esc(p.name || "Đợt " + (i + 1))} (${p.pct}%)</td><td class="t-r">${vnd(split.amounts[i])}</td></tr>`).join("")}</table>`
    : `<div class="status status--info"><ul>${split.errors.map((e) => `<li>${esc(e)}</li>`).join("")}</ul></div>`}`;
    }
    const dims = d.config.cabW && d.config.cabD ? { cabW: d.config.cabW, cabD: d.config.cabD } : {};
    $("#side-cabin").innerHTML = window.FujiCabin ? window.FujiCabin.cabin(cabinSel(d.config), dims) : "";
  };

  bind(form, rec, (k) => {
    dirty = true;
    if (k === "data.config.brand") { d.config.model = ""; fillModels(); }
    recompute();
  });
  fillModels(); kind(); drawRows(); recompute();

  form.addEventListener("change", (e) => {
    if (e.target.name === "bkind") { d.buyer.kind = e.target.value; kind(); dirty = true; }
    if (e.target.name === "opt") { d.config.options = $$("input[name=opt]:checked", form).map((x) => x.value); dirty = true; recompute(); }
  });
  form.addEventListener("input", (e) => {
    const row = e.target.closest(".row-ed");
    if (!row || !e.target.dataset.row) return;
    const list = row.parentElement.id === "extras" ? d.config.extras : d.payments;
    const k = e.target.dataset.row;
    list[Number(row.dataset.i)][k] = ["amount", "pct"].includes(k) ? (e.target.value === "" ? null : Number(e.target.value.replace(/[^\d.-]/g, ""))) : e.target.value;
    dirty = true; recompute();
  });

  const save = async () => {
    const btn = $("[data-act=save]", root);
    btn.disabled = true;
    const body = { contract_no: rec.contract_no, status: rec.status, request_code: rec.request_code, data: d };
    try {
      let out;
      try { out = await api(rec.id ? "contracts/" + rec.id : "contracts", { method: rec.id ? "PUT" : "POST", body }); }
      catch (e) {
        if (e.code !== "duplicate-no") throw e;
        if (!(await confirmDialog(e.data.warnings.join(" ") + " Vẫn lưu?", "Vẫn lưu"))) return;
        out = await api(rec.id ? "contracts/" + rec.id : "contracts", { method: rec.id ? "PUT" : "POST", body: { ...body, allowDuplicate: true } });
      }
      dirty = false;
      const warn = (out.warnings || []).filter((w) => !w.startsWith("Số hợp đồng"));
      toast(warn.length ? "Đã lưu. Lưu ý: " + warn.join(" ") : "Đã lưu hợp đồng " + out.item.lookup_code, warn.length ? "warn" : "ok");
      if (!rec.id) { setLeaveGuard(null); location.hash = "#/hop-dong/" + out.item.id; return; }
      Object.assign(rec, out.item);
    } catch (e) { toast(e.message, "err"); }
    finally { btn.disabled = false; }
  };

  const build = (tpl, withImage) => {
    const data = docData(rec, set, price?.ok ? price : null);
    if (withImage && window.FujiCabin) {
      const svg = window.FujiCabin.cabin(cabinSel(d.config), d.config.cabW ? { cabW: d.config.cabW, cabD: d.config.cabD } : {});
      data.images = { cabin: { svg, src: "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg), alt: "Minh họa cabin", caption: "Hình minh họa cabin, màu sắc thực tế theo mẫu vật liệu", widthMm: 80 } };
    }
    return toBlocks(expandTemplate(tpl, data), data);
  };
  const contractTpl = () => (typeof set.contract_template === "string" && set.contract_template.trim() ? set.contract_template : CONTRACT_TEMPLATE);
  const quoteTpl = () => (typeof set.quote_template === "string" && set.quote_template.trim() ? set.quote_template : QUOTE_TEMPLATE);
  const fname = (kind, ext) => `${kind}-${(rec.contract_no || rec.lookup_code || "nhap").replace(/[^\w-]+/g, "-")}.${ext}`;

  const preview = (blocks, title) => {
    const html = blocksToHtml(blocks);
    const miss = [...new Set(missingFields(blocks.map((b) => [b.text, ...(b.rows || []).flatMap((r) => r.cells || r)].join(" ")).join(" ")))];
    $("#doc-title").textContent = title;
    $("#doc-missing").innerHTML = miss.length ? `<p class="admin-note">Còn ${miss.length} mục cần bổ sung (tô vàng trong văn bản): ${miss.map(esc).join(", ")}</p>` : "";
    $("#doc").innerHTML = html;
    $("#doc-wrap").hidden = false;
    $("#doc-wrap").scrollIntoView({ behavior: "smooth" });
    return html;
  };
  const toDocx = async (blocks, title, name) => {
    for (const b of blocks) if (b.t === "image" && b.svg) Object.assign(b, await svgToPng(b.svg, 700));
    download(name, blocksToDocx(blocks, { title }), "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
  };

  const aiReview = async (btn) => {
    const blocks = build(contractTpl(), false);
    const text = blocks.map((b) => b.t === "table" ? (b.rows || []).map((r) => (r.cells || r).join(" | ")).join("\n") : b.text || "").join("\n");
    const b = d.buyer;
    btn.disabled = true; btn.textContent = "Đang rà soát…";
    try {
      const { result, sentChars } = await api("ai", { method: "POST", body: { task: "review-contract", text, known: [b.name, b.rep, b.idNo, b.address, b.phone, b.email, b.taxCode, d.site].filter(Boolean) } });
      $("#ai-wrap").hidden = false;
      $("#ai-box").innerHTML = `<p class="admin-sub">Gợi ý của AI (đã gửi ${sentChars.toLocaleString("vi-VN")} ký tự, thông tin cá nhân đã ẩn). Không thay thế ý kiến pháp chế.</p>
<p>${esc(result.summary)}</p>
${result.findings?.length ? `<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th scope="col">Mức</th><th scope="col">Vị trí</th><th scope="col">Vấn đề</th><th scope="col">Gợi ý</th></tr></thead><tbody>${result.findings.map((f) => `<tr><td>${esc(f.level)}</td><td>${esc(f.where)}</td><td>${esc(f.issue)}</td><td>${esc(f.suggestion)}</td></tr>`).join("")}</tbody></table></div>` : "<p>Không có phát hiện.</p>"}`;
      $("#ai-wrap").scrollIntoView({ behavior: "smooth" });
    } catch (e) { toast(e.message, "err"); }
    finally { btn.disabled = false; btn.textContent = "Rà soát bằng AI"; }
  };

  root.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-act]");
    if (!b) return;
    const act = b.dataset.act;
    if (act === "save") return save();
    if (act === "add-extra") { d.config.extras.push({ name: "", amount: null }); drawRows(); dirty = true; return; }
    if (act === "add-pay") { d.payments.push({ name: `Đợt ${d.payments.length + 1}`, when: "", pct: null }); drawRows(); dirty = true; return; }
    if (act === "extra-del") { d.config.extras.splice(Number(b.dataset.i), 1); drawRows(); recompute(); dirty = true; return; }
    if (act === "pay-del") { d.payments.splice(Number(b.dataset.i), 1); drawRows(); recompute(); dirty = true; return; }
    if (act === "preview") return preview(build(contractTpl()), "Xem trước hợp đồng");
    if (act === "close-doc") { $("#doc-wrap").hidden = true; return; }
    if (act === "print") return printHtml(blocksToHtml(build(contractTpl())), fname("hop-dong", "pdf"));
    if (act === "docx") return toDocx(build(contractTpl()), "Hợp đồng", fname("hop-dong", "docx"));
    if (act === "quote") return printHtml(blocksToHtml(build(quoteTpl(), true)), fname("bao-gia", "pdf"));
    if (act === "quote-docx") return toDocx(build(quoteTpl(), true), "Báo giá", fname("bao-gia", "docx"));
    if (act === "ai") return aiReview(b);
    if (act === "shaft") {
      const S = window.FujiShaft, msg = $("#shaft-msg");
      const { model } = { model: P.brands.find((x) => x.id === d.config.brand)?.models?.find((m) => m.id === d.config.model) };
      const r = S.analyze(FUJI.shaft, { kind: d.config.glass ? "glass" : "concrete", w: d.config.hoW, d: d.config.hoD, stops: Number(d.config.stops) || 2, pit: d.config.pit || "", oh: d.config.oh || "", speed: model?.speed || 1 });
      if (!r.ok) { msg.textContent = Object.values(r.errors).join(" "); return; }
      const o = r.options.find((x) => x.door === d.config.doorType) || r.options[0];
      Object.assign(d.config, { cabW: o.cabW, cabD: o.cabD, doorW: o.doorW });
      ["cabW", "cabD", "doorW"].forEach((k) => { $(`#f-data-config-${k}`).value = o[k]; });
      msg.textContent = `Cabin ${vnd(o.cabW)} × ${vnd(o.cabD)} mm, diện tích ${o.area.toLocaleString("vi-VN")} m², tải tối thiểu ${o.load} kg, cửa ${vnd(o.doorW)} mm (đối trọng ${o.cw === "rear" ? "sau" : "hông"}).${model?.load && model.load < o.load ? ` Model đang chọn ${model.load} kg nhỏ hơn tải tối thiểu theo diện tích.` : ""}${r.warnings.length ? " " + r.warnings.map((w) => w.t).join(" ") : ""}`;
      dirty = true; recompute(); return;
    }
    if (act === "dup") {
      try { const out = await api(`contracts/${rec.id}/duplicate`, { method: "POST" }); toast("Đã tạo bản sao " + out.lookup_code); location.hash = "#/hop-dong/" + out.id; }
      catch (x) { toast(x.message, "err"); }
      return;
    }
    if (act === "del") {
      if (!(await confirmDialog(`Xóa hợp đồng ${rec.lookup_code}? Hồ sơ và lịch bảo trì đi kèm cũng bị xóa, không khôi phục được (trừ khi có file sao lưu).`, "Xóa hợp đồng"))) return;
      try { await api("contracts/" + rec.id, { method: "DELETE" }); setLeaveGuard(null); toast("Đã xóa hợp đồng."); location.hash = "#/hop-dong"; }
      catch (x) { toast(x.message, "err"); }
    }
  });
}

/* ---------- Hồ sơ thiết bị, nghiệm thu, lịch bảo trì ---------- */
async function mountDossier(root, id) {
  const [set, out] = await Promise.all([settings(), api("contracts/" + id)]);
  const rec = out.item, P = { ...DEFAULT_PRICING, ...(set.pricing || {}) };
  const price = priceConfig(rec.data.config || {}, P);
  const ds = out.dossier?.data || {};
  ds.handoverDate ||= rec.data.handoverDate || "";
  ds.docs ||= structuredClone(Array.isArray(set.items_template) && set.items_template.length ? set.items_template : DEFAULT_ITEMS);
  ds.equipment ||= equipmentRows(P, rec.data.config || {});
  let dirty = false;
  setLeaveGuard(() => dirty);
  const terms = { ...DEFAULT_TERMS, ...(set.terms || {}), ...(rec.data.terms || {}) };
  root.innerHTML = `
<div class="office-head"><div><p class="admin-sub"><a href="#/hop-dong/${rec.id}">Hợp đồng ${esc(rec.lookup_code)}</a></p><h1 class="admin-h2">Hồ sơ thiết bị và nghiệm thu</h1><p class="admin-sub">${esc(rec.customer || "")} · ${esc(rec.data.site || "")}</p></div>
<div class="btn-row"><button class="btn btn--sm btn--gold" type="button" data-act="save">Lưu hồ sơ</button><button class="btn btn--sm btn--outline" type="button" data-act="preview">Xem trước</button><button class="btn btn--sm btn--outline" type="button" data-act="print">In, lưu PDF</button><button class="btn btn--sm btn--outline" type="button" data-act="docx">Tải file Word</button></div></div>
<form class="form office-grid" id="ds" novalidate>
  <fieldset class="panel ed-sec"><legend>Thông tin bàn giao</legend>
    <div class="form-row">${field("serial", "Số chế tạo", 'maxlength="60"')}${field("handoverDate", "Ngày bàn giao", 'type="date"')}</div>
    <div class="form-row">${field("inspectionNo", "Số biên bản kiểm định", 'maxlength="60"')}${field("inspectionDate", "Ngày kiểm định", 'type="date"')}</div>
  </fieldset>
  <fieldset class="panel ed-sec"><legend>Lịch bảo trì</legend>
    <p class="hint">${out.maintenance.length ? `Đã có ${out.maintenance.length} lần bảo trì. Tạo lại sẽ thay các lần chưa thực hiện.` : "Chưa có lịch bảo trì."}</p>
    <div class="form-row"><div class="field"><label for="m-start">Bắt đầu từ</label><input class="input" id="m-start" type="date" value="${esc(ds.handoverDate || today())}"></div><div class="field"><label for="m-months">Số tháng</label><input class="input" id="m-months" inputmode="numeric" value="${esc(terms.warrantyMonths || "")}"></div></div>
    <div class="form-row"><div class="field"><label for="m-per">Số lần mỗi tháng</label><input class="input" id="m-per" inputmode="numeric" value="${esc(terms.maintPerMonth || "")}"></div><div class="field ed-end"><button class="btn btn--sm btn--outline" type="button" data-act="maint">Tạo lịch bảo trì</button></div></div>
    ${out.maintenance.length ? `<ul class="maint-mini">${out.maintenance.slice(0, 6).map((m) => `<li>${fmtDate(m.due_date)}: ${m.status === "done" ? "đã làm" : m.status === "skipped" ? "bỏ qua" : "kế hoạch"}</li>`).join("")}${out.maintenance.length > 6 ? `<li><a href="#/bao-tri">Xem tất cả</a></li>` : ""}</ul>` : ""}
  </fieldset>
  <fieldset class="panel ed-sec office-wide"><legend>Tài liệu bàn giao</legend><div id="docs"></div><button class="btn btn--sm btn--outline" type="button" data-act="add-doc">Thêm tài liệu</button></fieldset>
  <fieldset class="panel ed-sec office-wide"><legend>Thiết bị bàn giao</legend><div id="equip"></div>
    <div class="btn-row"><button class="btn btn--sm btn--outline" type="button" data-act="add-eq">Thêm thiết bị</button><button class="btn btn--sm btn--outline" type="button" data-act="regen">Sinh lại từ cấu hình</button></div></fieldset>
</form>
<section class="doc-wrap" id="doc-wrap" hidden aria-labelledby="doc-title"><h2 class="admin-h2" id="doc-title">Xem trước hồ sơ</h2><div id="doc-missing"></div><article class="doc" id="doc"></article></section>`;
  const form = $("#ds", root);
  bind(form, ds, () => { dirty = true; });
  const eqObj = () => ds.equipment.map((r) => (Array.isArray(r) ? { name: r[1], spec: r[2], qty: r[3] } : r));
  const draw = () => {
    ds.equipment = eqObj();
    $("#docs").innerHTML = rowsEditor(ds.docs, [["name", "Tài liệu", "", 4], ["qty", "SL", "number", 1], ["note", "Ghi chú", "", 2]], "doc");
    $("#equip").innerHTML = rowsEditor(ds.equipment, [["name", "Thiết bị", "", 3], ["spec", "Quy cách", "", 3], ["qty", "SL", "number", 1]], "eq");
  };
  draw();
  form.addEventListener("input", (e) => {
    const row = e.target.closest(".row-ed");
    if (!row || !e.target.dataset.row) return;
    const list = row.parentElement.id === "docs" ? ds.docs : ds.equipment;
    list[Number(row.dataset.i)][e.target.dataset.row] = e.target.value;
    dirty = true;
  });
  const tpl = () => (typeof set.dossier_template === "string" && set.dossier_template.trim() ? set.dossier_template : DOSSIER_TEMPLATE);
  const blocks = () => {
    const data = docData(rec, set, price.ok ? price : null, { ...ds, equipment: ds.equipment.map((r, i) => [String(i + 1), r.name, r.spec || "", r.qty]) });
    return toBlocks(expandTemplate(tpl(), data), data);
  };
  const name = (ext) => `ho-so-${(rec.contract_no || rec.lookup_code).replace(/[^\w-]+/g, "-")}.${ext}`;
  root.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-act]");
    if (!b) return;
    const act = b.dataset.act;
    if (act === "add-doc") { ds.docs.push({ name: "", qty: 1 }); draw(); dirty = true; }
    if (act === "add-eq") { ds.equipment.push({ name: "", spec: "", qty: 1 }); draw(); dirty = true; }
    if (act === "doc-del") { ds.docs.splice(Number(b.dataset.i), 1); draw(); dirty = true; }
    if (act === "eq-del") { ds.equipment.splice(Number(b.dataset.i), 1); draw(); dirty = true; }
    if (act === "regen") { ds.equipment = equipmentRows(P, rec.data.config || {}); draw(); dirty = true; }
    if (act === "preview") {
      const bl = blocks();
      const miss = [...new Set(missingFields(bl.map((x) => [x.text, ...(x.rows || []).flatMap((r) => r.cells || r)].join(" ")).join(" ")))];
      $("#doc-missing").innerHTML = miss.length ? `<p class="admin-note">Còn thiếu: ${miss.map(esc).join(", ")}</p>` : "";
      $("#doc").innerHTML = blocksToHtml(bl); $("#doc-wrap").hidden = false; $("#doc-wrap").scrollIntoView({ behavior: "smooth" });
    }
    if (act === "print") printHtml(blocksToHtml(blocks()), name("pdf"));
    if (act === "docx") download(name("docx"), blocksToDocx(blocks(), { title: "Hồ sơ thiết bị" }), "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    if (act === "save") {
      try { await api(`contracts/${rec.id}/dossier`, { method: "PUT", body: { data: ds } }); dirty = false; toast("Đã lưu hồ sơ."); }
      catch (x) { toast(x.message, "err"); }
    }
    if (act === "maint") {
      const body = { start: $("#m-start").value, months: Number($("#m-months").value), perMonth: Number($("#m-per").value) };
      try { const r = await api(`contracts/${rec.id}/maintenance`, { method: "POST", body }); toast(`Đã tạo ${r.count} lần bảo trì.`); if (!dirty) window.dispatchEvent(new HashChangeEvent("hashchange")); }
      catch (x) { toast(x.message, "err"); }
    }
  });
}

export async function mount(root, [a, b]) {
  if (!a) return mountList(root);
  if (a === "moi") return mountEditor(root, null, b);
  if (b === "ho-so") return mountDossier(root, a);
  return mountEditor(root, a);
}
