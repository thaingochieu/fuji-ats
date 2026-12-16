/* Cài đặt: thông tin bên bán, điều khoản mặc định, mẫu văn bản, sao lưu, nhật ký thao tác. */
import { $, esc, api, toast, bind, settings, invalidateSettings, download, fmtDateTime, setLeaveGuard, confirmDialog } from "./app.js";
import { DEFAULT_SELLER, DEFAULT_TERMS, DEFAULT_ITEMS, CONTRACT_TEMPLATE, QUOTE_TEMPLATE, DOSSIER_TEMPLATE } from "./templates.js";

const TPL = {
  contract_template: ["Mẫu hợp đồng", CONTRACT_TEMPLATE],
  quote_template: ["Mẫu báo giá", QUOTE_TEMPLATE],
  dossier_template: ["Mẫu hồ sơ, biên bản bàn giao", DOSSIER_TEMPLATE]
};
const f = (k, label, attrs = "") => `<div class="field"><label for="s-${k.replace(/\./g, "-")}">${label}</label><input class="input" id="s-${k.replace(/\./g, "-")}" data-k="${k}" ${attrs}></div>`;

export async function mount(root) {
  const set = await settings(true);
  const S = {
    seller: { ...DEFAULT_SELLER, ...(set.seller || {}) },
    terms: { ...DEFAULT_TERMS, ...(set.terms || {}) },
    items: structuredClone(Array.isArray(set.items_template) && set.items_template.length ? set.items_template : DEFAULT_ITEMS),
    tpl: Object.fromEntries(Object.entries(TPL).map(([k, [, def]]) => [k, typeof set[k] === "string" && set[k].trim() ? set[k] : def]))
  };
  S.terms.payments = structuredClone(S.terms.payments || []);
  const dirty = new Set();
  setLeaveGuard(() => dirty.size > 0);

  root.innerHTML = `
<h1 class="admin-h2">Cài đặt</h1>
<div class="office-grid">
<form class="panel form ed-sec" id="seller" novalidate><h2 class="admin-h3">Thông tin bên bán (Bên B)</h2>
  ${f("seller.name", "Tên công ty")}${f("seller.address", "Địa chỉ")}
  <div class="form-row">${f("seller.taxCode", "Mã số thuế")}${f("seller.phone", "Điện thoại")}</div>
  <div class="form-row">${f("seller.rep", "Người đại diện")}${f("seller.position", "Chức vụ")}</div>
  <div class="form-row">${f("seller.bankAccount", "Số tài khoản")}${f("seller.bankName", "Ngân hàng")}</div>
  <div class="form-row">${f("seller.accountName", "Chủ tài khoản")}${f("seller.email", "Email")}</div>
  <div><button class="btn btn--sm" type="button" data-save="seller">Lưu thông tin bên bán</button></div>
</form>
<form class="panel form ed-sec" id="terms" novalidate><h2 class="admin-h3">Điều khoản mặc định cho hợp đồng mới</h2>
  <p class="hint">Để trống mục chưa chốt; văn bản sẽ hiện [CẦN BỔ SUNG] để nhân viên điền.</p>
  ${f("terms.place", "Nơi ký mặc định")}
  <div class="form-row">${f("terms.deliveryDays", "Giao hàng (ngày)", 'data-type="number" inputmode="numeric"')}${f("terms.installDays", "Lắp đặt (ngày)", 'data-type="number" inputmode="numeric"')}</div>
  <div class="form-row">${f("terms.warrantyMonths", "Bảo hành (tháng)", 'data-type="number" inputmode="numeric"')}${f("terms.maintPerMonth", "Bảo trì mỗi tháng (lần)", 'data-type="number" inputmode="numeric"')}</div>
  <h3 class="admin-h3">Các đợt thanh toán</h3><div id="pays"></div>
  <div class="btn-row"><button class="btn btn--sm btn--outline" type="button" data-act="add-pay">Thêm đợt</button><button class="btn btn--sm" type="button" data-save="terms">Lưu điều khoản</button></div>
</form>
<form class="panel form ed-sec office-wide" id="items" novalidate><h2 class="admin-h3">Danh mục tài liệu bàn giao mặc định</h2><div id="item-rows"></div>
  <div class="btn-row"><button class="btn btn--sm btn--outline" type="button" data-act="add-item">Thêm tài liệu</button><button class="btn btn--sm" type="button" data-save="items">Lưu danh mục</button></div>
</form>
${Object.entries(TPL).map(([k, [label]]) => `<form class="panel form ed-sec office-wide" data-tpl="${k}" novalidate><h2 class="admin-h3">${label}</h2>
  <p class="admin-note">Mẫu mặc định là bản nháp do hệ thống soạn, chưa được bộ phận pháp chế duyệt. Cần pháp chế rà soát trước khi dùng với khách.</p>
  <div class="field"><label for="t-${k}">Nội dung mẫu</label><textarea class="input tpl-area" id="t-${k}" rows="16" spellcheck="false">${esc(S.tpl[k])}</textarea>
  <p class="hint">Cú pháp: "# " tiêu đề, "## " mục, "- " gạch đầu dòng, ">> " căn giữa, **đậm**, {{seller.name}}, {{buyer.title}}, {{contract.no}}, {{total.number}}, {{total.words}}, {{table:items}}, {{table:specs}}, {{table:payments}}, {{table:docs}}, {{table:equipment}}, {{image:cabin}}, "---" sang trang, "|sign|" ô chữ ký, "//" ghi chú không in.</p></div>
  <div class="btn-row"><button class="btn btn--sm" type="button" data-save="${k}">Lưu mẫu</button><button class="btn btn--sm btn--outline" type="button" data-reset="${k}">Về mẫu mặc định</button></div>
</form>`).join("")}
<section class="panel ed-sec" aria-labelledby="bk-title"><h2 class="admin-h3" id="bk-title">Sao lưu và khôi phục</h2>
  <p class="hint">File sao lưu chứa cài đặt, bảng giá, hợp đồng, hồ sơ và lịch bảo trì (có thông tin cá nhân của khách). Lưu trữ an toàn, không gửi qua kênh công khai. Ảnh thư viện không nằm trong file.</p>
  <div class="btn-row"><a class="btn btn--sm" href="/api/admin/backup">Tải file sao lưu</a>
  <label class="btn btn--sm btn--outline file-btn">Khôi phục từ file<input type="file" accept="application/json,.json" id="restore" class="sr-only"></label></div>
  <p class="hint">Khôi phục ghi đè cài đặt và cập nhật hợp đồng trùng mã công trình; không xóa hợp đồng đang có.</p>
</section>
<section class="panel ed-sec" aria-labelledby="au-title"><h2 class="admin-h3" id="au-title">Nhật ký thao tác</h2><div id="audit" class="audit"></div></section>
</div>`;

  bind($("#seller", root), S, () => dirty.add("seller"));
  bind($("#terms", root), S, () => dirty.add("terms"));
  const drawPays = () => {
    $("#pays").innerHTML = S.terms.payments.map((p, i) => `<div class="row-ed" data-i="${i}">
<div class="field" style="flex:1"><label for="tp-n-${i}">Đợt</label><input class="input" id="tp-n-${i}" data-p="name" value="${esc(p.name)}"></div>
<div class="field" style="flex:3"><label for="tp-w-${i}">Thời điểm</label><input class="input" id="tp-w-${i}" data-p="when" value="${esc(p.when)}"></div>
<div class="field" style="flex:1"><label for="tp-p-${i}">Tỷ lệ (%)</label><input class="input" id="tp-p-${i}" data-p="pct" inputmode="numeric" value="${esc(p.pct ?? "")}"></div>
<button class="btn btn--sm btn--outline row-del" type="button" data-act="del-pay" data-i="${i}">Xóa</button></div>`).join("");
  };
  const drawItems = () => {
    $("#item-rows").innerHTML = S.items.map((x, i) => `<div class="row-ed" data-i="${i}">
<div class="field" style="flex:5"><label for="ti-n-${i}">Tài liệu</label><input class="input" id="ti-n-${i}" data-it="name" value="${esc(x.name)}"></div>
<div class="field" style="flex:1"><label for="ti-q-${i}">SL</label><input class="input" id="ti-q-${i}" data-it="qty" inputmode="numeric" value="${esc(x.qty ?? 1)}"></div>
<button class="btn btn--sm btn--outline row-del" type="button" data-act="del-item" data-i="${i}">Xóa</button></div>`).join("");
  };
  drawPays(); drawItems();

  root.addEventListener("input", (e) => {
    const t = e.target, i = Number(t.closest(".row-ed")?.dataset.i);
    if (t.dataset.p) { S.terms.payments[i][t.dataset.p] = t.dataset.p === "pct" ? (t.value === "" ? null : Number(t.value.replace(/[^\d.]/g, ""))) : t.value; dirty.add("terms"); }
    if (t.dataset.it) { S.items[i][t.dataset.it] = t.dataset.it === "qty" ? Number(t.value) || 1 : t.value; dirty.add("items"); }
    const tf = t.closest("[data-tpl]");
    if (tf) { S.tpl[tf.dataset.tpl] = t.value; dirty.add(tf.dataset.tpl); }
  });

  const put = async (key, value) => {
    await api("settings/" + key, { method: "PUT", body: { value } });
    invalidateSettings();
  };
  root.addEventListener("click", async (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const act = b.dataset.act;
    if (act === "add-pay") { S.terms.payments.push({ name: `Đợt ${S.terms.payments.length + 1}`, when: "", pct: null }); drawPays(); dirty.add("terms"); }
    if (act === "del-pay") { S.terms.payments.splice(Number(b.dataset.i), 1); drawPays(); dirty.add("terms"); }
    if (act === "add-item") { S.items.push({ name: "", qty: 1 }); drawItems(); dirty.add("items"); }
    if (act === "del-item") { S.items.splice(Number(b.dataset.i), 1); drawItems(); dirty.add("items"); }
    if (b.dataset.reset) {
      if (!(await confirmDialog("Thay nội dung bằng mẫu mặc định? Cần bấm Lưu mẫu để áp dụng.", "Thay mẫu"))) return;
      S.tpl[b.dataset.reset] = TPL[b.dataset.reset][1];
      $("#t-" + b.dataset.reset).value = S.tpl[b.dataset.reset];
      dirty.add(b.dataset.reset);
    }
    const k = b.dataset.save;
    if (!k) return;
    try {
      if (k === "seller") await put("seller", S.seller);
      else if (k === "terms") {
        const sum = S.terms.payments.reduce((s, p) => s + (Number(p.pct) || 0), 0);
        if (S.terms.payments.some((p) => p.pct) && sum !== 100) { toast(`Tổng tỷ lệ các đợt đang là ${sum}%, cần đúng 100% (hoặc để trống tất cả).`, "err"); return; }
        await put("terms", S.terms);
      } else if (k === "items") await put("items_template", S.items.filter((x) => x.name.trim()));
      else await put(k, S.tpl[k]);
      dirty.delete(k);
      toast("Đã lưu.");
      loadAudit();
    } catch (x) { toast(x.message, "err"); }
  });

  $("#restore").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    let data;
    try { data = JSON.parse(await file.text()); } catch { toast("File không phải JSON hợp lệ.", "err"); return; }
    if (data.format !== "fuji-ats-office") { toast("File không phải bản sao lưu của hệ thống này.", "err"); return; }
    if (!(await confirmDialog(`Khôi phục từ bản sao lưu ngày ${fmtDateTime(data.exported_at)} (${data.contracts?.length || 0} hợp đồng)? Cài đặt hiện tại sẽ bị ghi đè.`, "Khôi phục"))) return;
    try {
      const r = await api("restore", { method: "POST", body: data });
      invalidateSettings();
      toast(`Đã khôi phục ${r.contracts} hợp đồng.`);
      dirty.clear();
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    } catch (x) { toast(x.message, "err"); }
  });

  const ACT = { "settings.update": "Lưu cài đặt", "contract.create": "Tạo hợp đồng", "contract.update": "Sửa hợp đồng", "contract.status": "Đổi trạng thái", "contract.delete": "Xóa hợp đồng", "contract.duplicate": "Nhân bản hợp đồng", "dossier.update": "Lưu hồ sơ", "maintenance.generate": "Tạo lịch bảo trì", "maintenance.update": "Cập nhật bảo trì", "library.add": "Thêm ảnh", "library.delete": "Xóa ảnh", "backup.export": "Tải sao lưu", "backup.restore": "Khôi phục", "ai.review-contract": "AI rà soát hợp đồng", "ai.draft-message": "AI soạn tin", "ai.summarize-request": "AI tóm tắt yêu cầu" };
  async function loadAudit() {
    try {
      const { items } = await api("audit");
      $("#audit").innerHTML = items.length ? `<ol class="admin-history">${items.slice(0, 60).map((a) => `<li><p class="admin-sub">${fmtDateTime(a.created_at)}, ${esc(a.actor)}</p><p>${esc(ACT[a.action] || a.action)}${a.target ? ` <strong>${esc(a.target)}</strong>` : ""}${a.detail ? `: ${esc(a.detail)}` : ""}</p></li>`).join("")}</ol>` : '<p class="muted">Chưa có thao tác nào.</p>';
    } catch (x) { $("#audit").textContent = x.message; }
  }
  loadAudit();
}
