/* Trang quản trị yêu cầu từ website. Chỉ chạy sau khi Worker đã xác thực qua Cloudflare Access. */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const TYPE = { quote: "Báo giá", contact: "Liên hệ", feedback: "Phản hồi" };
  const STATUS = { new: "Mới", contacted: "Đã liên hệ", quoted: "Đã báo giá", closed: "Đã đóng", spam: "Spam" };
  const TABS = [["open", "Đang mở"], ["new", "Mới"], ["contacted", "Đã liên hệ"], ["quoted", "Đã báo giá"], ["closed", "Đã đóng"], ["spam", "Spam"], ["all", "Tất cả"]];
  const RATING = { 5: "Rất hài lòng", 4: "Hài lòng", 3: "Bình thường", 2: "Chưa hài lòng", 1: "Không hài lòng" };
  const FIELD = { building: "Loại công trình", stops: "Số tầng dừng", service: "Nhu cầu", note: "Ghi chú", topic: "Chủ đề", message: "Nội dung", role: "Công trình, khu vực", text: "Nội dung phản hồi" };

  const fmt = (iso) => new Date(iso).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
  const state = { status: "open", page: 1, current: null };

  async function api(path, opts = {}) {
    const res = await fetch("/api/admin/" + path, { headers: { "content-type": "application/json" }, credentials: "same-origin", ...opts });
    if (res.status === 401) { location.reload(); throw new Error("unauthorized"); }
    const out = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(out.error || "error"), { code: out.error });
    return out;
  }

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
  <td><a class="admin-code" href="#${esc(r.code)}">${esc(r.code)}</a></td>
  <td><strong>${esc(r.name)}</strong>${r.phone ? `<span class="admin-sub">${esc(r.phone)}</span>` : ""}</td>
  <td>${TYPE[r.type]}</td>
  <td><span class="admin-status admin-status--${r.status}">${STATUS[r.status]}</span>${r.published ? '<span class="admin-sub">Đang công bố</span>' : ""}</td>
  <td class="admin-num">${fmt(r.created_at)}</td>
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
      ...Object.entries(it.payload).map(([k, v]) => [FIELD[k] || esc(k), esc(v).replace(/\n/g, "<br>")]),
      ["Ngày gửi", fmt(it.created_at)]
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
<form class="form admin-update" id="update" novalidate>
  <div class="field"><label for="u-status">Trạng thái</label><select class="input" id="u-status" name="status">${Object.entries(STATUS).map(([k, n]) => `<option value="${k}"${k === it.status ? " selected" : ""}>${n}</option>`).join("")}</select></div>
  <div class="field"><label for="u-note">Ghi chú xử lý</label><textarea class="input" id="u-note" name="note" maxlength="2000"></textarea></div>
  ${canPublish ? `<label class="check" for="u-pub"><input type="checkbox" id="u-pub" name="published"${it.published ? " checked" : ""}><span>Hiển thị trên trang Phản hồi</span></label>` : ""}
  <p class="field-error" id="u-error" hidden></p>
  <div><button class="btn btn--sm" type="submit">Lưu thay đổi</button></div>
</form>
<h3 class="admin-h3">Lịch sử xử lý</h3>
${notes.length ? `<ol class="admin-history">${notes.map((n) => `
<li><p class="admin-sub">${fmt(n.created_at)}, ${esc(n.author)}</p>
${n.status_from !== n.status_to ? `<p>${STATUS[n.status_from]} sang ${STATUS[n.status_to]}</p>` : ""}
${n.note ? `<p>${esc(n.note).replace(/\n/g, "<br>")}</p>` : ""}</li>`).join("")}</ol>` : '<p class="muted">Chưa có cập nhật nào.</p>'}`;
  }

  async function open(code) {
    state.current = code;
    const box = $("#detail");
    let out;
    try { out = await api("requests/" + encodeURIComponent(code)); }
    catch { box.innerHTML = '<div class="admin-empty"><h2 class="admin-h2" id="detail-title">Không tìm thấy yêu cầu</h2><p class="muted">Mã này không tồn tại hoặc đã bị xóa.</p></div>'; return; }
    box.innerHTML = detailHtml(out.item, out.notes);
    document.querySelectorAll("#rows tr").forEach((tr) => tr.classList.toggle("is-current", $(".admin-code", tr)?.textContent === code));
    $("#detail-title").setAttribute("tabindex", "-1");
    $("#detail-title").focus();
  }

  const ERR = { "no-change": "Chưa có thay đổi nào để lưu.", "no-consent": "Khách chưa đồng ý công bố phản hồi này." };

  document.addEventListener("submit", async (e) => {
    if (e.target.id === "filters") { e.preventDefault(); state.page = 1; load(); return; }
    if (e.target.id !== "update") return;
    e.preventDefault();
    const f = e.target, err = $("#u-error", f), btn = $("button[type=submit]", f);
    const body = { status: f.status.value, note: f.note.value };
    if (f.published) body.published = f.published.checked;
    btn.disabled = true;
    try {
      const out = await api("requests/" + encodeURIComponent(state.current), { method: "PATCH", body: JSON.stringify(body) });
      $("#detail").innerHTML = detailHtml(out.item, out.notes);
      $("#detail-title").setAttribute("tabindex", "-1");
      $("#detail-title").focus();
      load();
    } catch (x) {
      err.hidden = false;
      err.textContent = ERR[x.code] || "Không lưu được. Tải lại trang rồi thử lại.";
      btn.disabled = false;
    }
  });

  document.addEventListener("click", (e) => {
    const tab = e.target.closest(".admin-tab");
    if (tab) { state.status = tab.dataset.s; state.page = 1; load(); return; }
    const pg = e.target.closest("[data-p]");
    if (pg) { state.page = Number(pg.dataset.p); load(); }
  });

  window.addEventListener("hashchange", () => { const c = location.hash.slice(1); if (c) open(c); });

  api("me").then((o) => { $("#admin-user").textContent = o.email; }).catch(() => {});
  drawTabs();
  load();
  if (location.hash.length > 1) open(location.hash.slice(1));
})();
