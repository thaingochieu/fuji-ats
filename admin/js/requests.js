/* Yêu cầu từ website: danh sách, chi tiết, cập nhật trạng thái, tóm tắt bằng AI, lập hợp đồng. */
import { $, $$, esc, api, fmtDateTime, toast } from "./app.js";

const TYPE = { quote: "Báo giá", contact: "Liên hệ", feedback: "Phản hồi" };
const STATUS = { new: "Mới", contacted: "Đã liên hệ", quoted: "Đã báo giá", closed: "Đã đóng", spam: "Spam" };
const TABS = [["open", "Đang mở"], ["new", "Mới"], ["contacted", "Đã liên hệ"], ["quoted", "Đã báo giá"], ["closed", "Đã đóng"], ["spam", "Spam"], ["all", "Tất cả"]];
const RATING = { 5: "Rất hài lòng", 4: "Hài lòng", 3: "Bình thường", 2: "Chưa hài lòng", 1: "Không hài lòng" };
const FIELD = { building: "Loại công trình", stops: "Số tầng dừng", service: "Nhu cầu", note: "Ghi chú", topic: "Chủ đề", message: "Nội dung", role: "Công trình, khu vực", text: "Nội dung phản hồi", calc: "Cấu hình dự toán" };
const ERR = { "no-change": "Chưa có thay đổi nào để lưu.", "no-consent": "Khách chưa đồng ý công bố phản hồi này." };

const state = { status: "open", page: 1, current: null, item: null };

const shell = () => `
<h1 class="sr-only">Yêu cầu từ website</h1>
<nav class="admin-tabs" aria-label="Lọc theo trạng thái" id="status-tabs"></nav>
<form class="admin-filters" id="filters" role="search" aria-label="Tìm và lọc yêu cầu">
  <div class="field"><label for="f-q">Tìm theo mã, tên, số điện thoại</label><input class="input" id="f-q" name="q" type="search" autocomplete="off"></div>
  <div class="field"><label for="f-type">Loại</label><select class="input" id="f-type" name="type">
    <option value="">Tất cả</option><option value="quote">Báo giá</option><option value="contact">Liên hệ</option><option value="feedback">Phản hồi</option>
  </select></div>
  <div class="field"><label for="f-from">Từ ngày</label><input class="input" id="f-from" name="from" type="date"></div>
  <div class="field"><label for="f-to">Đến ngày</label><input class="input" id="f-to" name="to" type="date"></div>
  <div class="admin-filter-actions">
    <button class="btn btn--sm" type="submit">Lọc</button>
    <a class="btn btn--sm btn--outline" id="export" href="/api/admin/export">Xuất CSV</a>
  </div>
</form>
<div class="admin-layout">
  <section aria-labelledby="list-title">
    <h2 class="admin-h2" id="list-title"><span id="list-count">Đang tải…</span></h2>
    <div class="admin-table-wrap"><table class="admin-table">
      <thead><tr><th scope="col">Mã</th><th scope="col">Khách hàng</th><th scope="col">Loại</th><th scope="col">Trạng thái</th><th scope="col">Ngày gửi</th></tr></thead>
      <tbody id="rows"></tbody>
    </table></div>
    <nav class="admin-pager" aria-label="Phân trang" id="pager"></nav>
  </section>
  <section class="admin-detail" id="detail" aria-labelledby="detail-title" aria-live="polite">
    <div class="admin-empty"><h2 class="admin-h2" id="detail-title">Chọn một yêu cầu</h2><p class="muted">Bấm vào một dòng trong danh sách để xem chi tiết và cập nhật trạng thái.</p></div>
  </section>
</div>`;

const query = () => {
  const p = new URLSearchParams();
  const f = $("#filters");
  for (const k of ["q", "type", "from", "to"]) if (f[k].value) p.set(k, f[k].value);
  if (state.status) p.set("status", state.status);
  return p;
};

function drawTabs(byStatus = {}) {
  const open = (byStatus.new || 0) + (byStatus.contacted || 0) + (byStatus.quoted || 0);
  const total = Object.values(byStatus).reduce((a, b) => a + b, 0);
  const count = (k) => (k === "open" ? open : k === "all" ? total : byStatus[k] || 0);
  $("#status-tabs").innerHTML = TABS.map(([k, n]) =>
    `<button type="button" class="admin-tab" data-s="${k}" aria-pressed="${state.status === k}">${n}<span class="admin-tab-n">${count(k)}</span></button>`).join("");
}

async function load() {
  const p = query();
  p.set("page", state.page);
  $("#export").href = "/api/admin/export?" + query().toString();
  let out;
  try { out = await api("requests?" + p.toString()); }
  catch { $("#list-count").textContent = "Không tải được danh sách. Tải lại trang để thử lại."; return; }
  drawTabs(out.byStatus);
  $("#list-count").textContent = out.total ? `${out.total} yêu cầu` : "Không có yêu cầu nào khớp bộ lọc";
  $("#rows").innerHTML = out.items.map((r) => `
<tr class="${state.current === r.code ? "is-current" : ""}">
  <td><a class="admin-code" href="#/yeu-cau/${esc(r.code)}">${esc(r.code)}</a></td>
  <td><strong>${esc(r.name)}</strong>${r.phone ? `<span class="admin-sub">${esc(r.phone)}</span>` : ""}</td>
  <td>${TYPE[r.type]}</td>
  <td><span class="admin-status admin-status--${r.status}">${STATUS[r.status]}</span>${r.published ? '<span class="admin-sub">Đang công bố</span>' : ""}</td>
  <td class="admin-num">${fmtDateTime(r.created_at)}</td>
</tr>`).join("");
  const pages = Math.max(1, Math.ceil(out.total / out.pageSize));
  $("#pager").innerHTML = pages > 1 ? `
<button type="button" class="btn btn--sm btn--outline" data-p="${state.page - 1}"${state.page <= 1 ? " disabled" : ""}>Trang trước</button>
<span>Trang ${state.page} / ${pages}</span>
<button type="button" class="btn btn--sm btn--outline" data-p="${state.page + 1}"${state.page >= pages ? " disabled" : ""}>Trang sau</button>` : "";
}

function detailHtml(it, notes) {
  const rows = [
    ["Họ tên", esc(it.name)],
    it.phone && ["Điện thoại", `<a href="tel:${esc(it.phone)}">${esc(it.phone)}</a>`],
    it.email && ["Email", `<a href="mailto:${esc(it.email)}">${esc(it.email)}</a>`],
    it.rating && ["Mức độ hài lòng", RATING[it.rating]],
    ...Object.entries(it.payload).filter(([k]) => k !== "cfg").map(([k, v]) => [FIELD[k] || esc(k), esc(v).replace(/\n/g, "<br>")]),
    ["Ngày gửi", fmtDateTime(it.created_at)]
  ].filter(Boolean);
  const canPublish = it.type === "feedback" && it.publish_consent && it.status !== "spam";
  return `
<div class="admin-detail-head">
  <p class="admin-sub">${TYPE[it.type]}</p>
  <h2 class="admin-h2" id="detail-title">${esc(it.code)}</h2>
  <span class="admin-status admin-status--${it.status}">${STATUS[it.status]}</span>
</div>
<dl class="admin-dl">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>
${it.type === "feedback" ? `<p class="admin-note">${it.publish_consent ? (it.published ? "Phản hồi này đang hiển thị trên trang Phản hồi." : "Khách đồng ý công bố phản hồi này.") : "Khách không đồng ý công bố, chỉ dùng nội bộ."}</p>` : ""}
<div class="btn-row mt-4">
  ${it.type === "quote" ? `<a class="btn btn--sm" href="#/hop-dong/moi/${esc(it.code)}">Lập hợp đồng từ yêu cầu</a>` : ""}
  ${it.type !== "feedback" ? '<button class="btn btn--sm btn--outline" type="button" id="ai-sum">Tóm tắt bằng AI</button>' : ""}
</div>
<div id="ai-out" class="ai-out" hidden></div>
<form class="form admin-update" id="update" novalidate>
  <div class="field"><label for="u-status">Trạng thái</label><select class="input" id="u-status" name="status">${Object.entries(STATUS).map(([k, n]) => `<option value="${k}"${k === it.status ? " selected" : ""}>${n}</option>`).join("")}</select></div>
  <div class="field"><label for="u-note">Ghi chú xử lý</label><textarea class="input" id="u-note" name="note" maxlength="2000"></textarea></div>
  ${canPublish ? `<label class="check" for="u-pub"><input type="checkbox" id="u-pub" name="published"${it.published ? " checked" : ""}><span>Hiển thị trên trang Phản hồi</span></label>` : ""}
  <p class="field-error" id="u-error" hidden></p>
  <div><button class="btn btn--sm" type="submit">Lưu thay đổi</button></div>
</form>
<h3 class="admin-h3">Lịch sử xử lý</h3>
${notes.length ? `<ol class="admin-history">${notes.map((n) => `
<li><p class="admin-sub">${fmtDateTime(n.created_at)}, ${esc(n.author)}</p>
${n.status_from !== n.status_to ? `<p>${STATUS[n.status_from]} sang ${STATUS[n.status_to]}</p>` : ""}
${n.note ? `<p>${esc(n.note).replace(/\n/g, "<br>")}</p>` : ""}</li>`).join("")}</ol>` : '<p class="muted">Chưa có cập nhật nào.</p>'}`;
}

function showDetail(out) {
  state.item = out.item;
  $("#detail").innerHTML = detailHtml(out.item, out.notes);
  $$("#rows tr").forEach((tr) => tr.classList.toggle("is-current", $(".admin-code", tr)?.textContent === state.current));
  $("#detail-title").setAttribute("tabindex", "-1");
  $("#detail-title").focus();
}

async function open(code) {
  state.current = code;
  try { showDetail(await api("requests/" + encodeURIComponent(code))); }
  catch { $("#detail").innerHTML = '<div class="admin-empty"><h2 class="admin-h2" id="detail-title">Không tìm thấy yêu cầu</h2><p class="muted">Mã này không tồn tại hoặc đã bị xóa.</p></div>'; }
}

/* Gửi nội dung yêu cầu (không gồm tên, điện thoại, email) cho AI tóm tắt. */
async function summarize(btn) {
  const it = state.item, box = $("#ai-out");
  const text = [`Loại: ${TYPE[it.type]}`, ...Object.entries(it.payload).filter(([k]) => k !== "cfg").map(([k, v]) => `${FIELD[k] || k}: ${v}`)].join("\n");
  btn.disabled = true; btn.textContent = "Đang tóm tắt…";
  try {
    const { result } = await api("ai", { method: "POST", body: { task: "summarize-request", text, known: [it.name, it.phone, it.email].filter(Boolean) } });
    box.hidden = false;
    box.innerHTML = `<p class="admin-sub">Gợi ý của AI, cần nhân viên kiểm tra lại</p><p>${esc(result.summary)}</p>
${result.missing?.length ? `<p><strong>Cần hỏi thêm:</strong></p><ul>${result.missing.map((m) => `<li>${esc(m)}</li>`).join("")}</ul>` : ""}
<p><strong>Bước tiếp theo:</strong> ${esc(result.next)}</p>`;
  } catch (e) { toast(e.message, "err"); }
  finally { btn.disabled = false; btn.textContent = "Tóm tắt bằng AI"; }
}

export async function mount(root, [code]) {
  root.innerHTML = shell();
  root.addEventListener("submit", async (e) => {
    if (e.target.id === "filters") { e.preventDefault(); state.page = 1; load(); return; }
    if (e.target.id !== "update") return;
    e.preventDefault();
    const f = e.target, err = $("#u-error", f), btn = $("button[type=submit]", f);
    const body = { status: f.status.value, note: f.note.value };
    if (f.published) body.published = f.published.checked;
    btn.disabled = true;
    try {
      showDetail(await api("requests/" + encodeURIComponent(state.current), { method: "PATCH", body }));
      toast("Đã lưu thay đổi.");
      load();
    } catch (x) {
      err.hidden = false;
      err.textContent = ERR[x.code] || "Không lưu được. Tải lại trang rồi thử lại.";
      btn.disabled = false;
    }
  });
  root.addEventListener("click", (e) => {
    const tab = e.target.closest(".admin-tab");
    if (tab) { state.status = tab.dataset.s; state.page = 1; load(); return; }
    const pg = e.target.closest("[data-p]");
    if (pg) { state.page = Number(pg.dataset.p); load(); return; }
    if (e.target.closest("#ai-sum")) summarize(e.target.closest("#ai-sum"));
  });
  drawTabs();
  await load();
  if (code) open(code);
}
