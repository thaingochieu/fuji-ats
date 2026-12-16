/* Lịch bảo trì: lọc theo khoảng ngày, cập nhật kết quả, soạn tin nhắn nhắc khách bằng AI. */
import { $, esc, api, toast, fmtDate, today } from "./app.js";

const ST = { planned: "Kế hoạch", done: "Đã làm", skipped: "Bỏ qua" };
const plusDays = (n) => { const d = new Date(today() + "T00:00:00"); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

export async function mount(root) {
  root.innerHTML = `
<div class="office-head"><h1 class="admin-h2">Lịch bảo trì</h1></div>
<form class="admin-filters office-filters" id="m-f" aria-label="Lọc lịch bảo trì">
  <div class="field"><label for="m-from">Từ ngày</label><input class="input" id="m-from" name="from" type="date" value="${plusDays(-7)}"></div>
  <div class="field"><label for="m-to">Đến ngày</label><input class="input" id="m-to" name="to" type="date" value="${plusDays(30)}"></div>
  <div class="field"><label for="m-st">Trạng thái</label><select class="input" id="m-st" name="status"><option value="">Tất cả</option>${Object.entries(ST).map(([k, v]) => `<option value="${k}"${k === "planned" ? " selected" : ""}>${v}</option>`).join("")}</select></div>
  <div class="admin-filter-actions"><button class="btn btn--sm" type="submit">Lọc</button></div>
</form>
<h2 class="admin-h2" id="m-count">Đang tải…</h2>
<div class="admin-table-wrap"><table class="admin-table">
  <thead><tr><th scope="col">Ngày</th><th scope="col">Công trình</th><th scope="col">Khách hàng</th><th scope="col">Kỹ thuật viên</th><th scope="col">Trạng thái</th><th scope="col">Ghi chú</th><th scope="col"><span class="sr-only">Thao tác</span></th></tr></thead>
  <tbody id="m-rows"></tbody>
</table></div>
<section class="doc-wrap" id="msg-wrap" hidden aria-labelledby="msg-title"><h2 class="admin-h2" id="msg-title">Tin nhắn nhắc lịch (gợi ý của AI)</h2><div id="msg-box"></div></section>`;
  let items = [];
  const overdue = (m) => m.status === "planned" && m.due_date < today();
  const load = async () => {
    const f = $("#m-f"), p = new URLSearchParams();
    for (const k of ["from", "to", "status"]) if (f[k].value) p.set(k, f[k].value);
    try {
      ({ items } = await api("maintenance?" + p));
      $("#m-count").textContent = items.length ? `${items.length} lần bảo trì` : "Không có lịch bảo trì trong khoảng này";
      $("#m-rows").innerHTML = items.map((m) => `<tr data-id="${m.id}"${overdue(m) ? ' class="is-overdue"' : ""}>
<td class="admin-num">${fmtDate(m.due_date)}${overdue(m) ? '<span class="admin-sub">Quá hạn</span>' : ""}</td>
<td><a class="admin-code" href="#/hop-dong/${m.contract_id}">${esc(m.lookup_code)}</a><span class="admin-sub">${esc(m.summary || "")}</span></td>
<td><strong>${esc(m.customer || "")}</strong>${m.phone ? `<span class="admin-sub"><a href="tel:${esc(m.phone)}">${esc(m.phone)}</a></span>` : ""}<span class="admin-sub">${esc(m.site_address || "")}</span></td>
<td><label class="sr-only" for="t-${m.id}">Kỹ thuật viên</label><input class="input input--sm" id="t-${m.id}" data-f="technician" maxlength="80" value="${esc(m.technician || "")}"></td>
<td><label class="sr-only" for="s-${m.id}">Trạng thái</label><select class="input input--sm" id="s-${m.id}" data-f="status">${Object.entries(ST).map(([k, v]) => `<option value="${k}"${k === m.status ? " selected" : ""}>${v}</option>`).join("")}</select></td>
<td><label class="sr-only" for="n-${m.id}">Ghi chú</label><input class="input input--sm" id="n-${m.id}" data-f="note" maxlength="1000" value="${esc(m.note || "")}"></td>
<td><div class="btn-row nowrap"><button class="btn btn--sm" type="button" data-save>Lưu</button><button class="btn btn--sm btn--outline" type="button" data-msg>Soạn tin</button></div></td></tr>`).join("");
    } catch (e) { $("#m-count").textContent = e.message; }
  };
  $("#m-f").addEventListener("submit", (e) => { e.preventDefault(); load(); });
  root.addEventListener("click", async (e) => {
    const tr = e.target.closest("tr[data-id]");
    if (!tr) return;
    const m = items.find((x) => String(x.id) === tr.dataset.id);
    if (e.target.closest("[data-save]")) {
      const body = Object.fromEntries([...tr.querySelectorAll("[data-f]")].map((el) => [el.dataset.f, el.value]));
      try { await api("maintenance/" + m.id, { method: "PATCH", body }); toast("Đã cập nhật lịch " + fmtDate(m.due_date)); load(); }
      catch (x) { toast(x.message, "err"); }
    }
    const btn = e.target.closest("[data-msg]");
    if (btn) {
      btn.disabled = true;
      /* Chỉ gửi ngày và loại việc; tên, số điện thoại, địa chỉ không gửi đi. */
      const text = `Nhắc quý khách lịch bảo trì định kỳ thang máy vào ngày ${fmtDate(m.due_date)}. Kỹ thuật viên Fuji ATS sẽ gọi trước khi đến. Đề nghị quý khách xác nhận hoặc báo đổi lịch.`;
      try {
        const { result } = await api("ai", { method: "POST", body: { task: "draft-message", text } });
        $("#msg-wrap").hidden = false;
        $("#msg-box").innerHTML = `<p class="admin-sub">Kiểm tra lại trước khi gửi cho ${esc(m.customer || "khách")}. Hệ thống không tự gửi tin.</p>
<div class="field"><label for="msg-s">Bản ngắn (Zalo, SMS)</label><textarea class="input" id="msg-s" rows="3">${esc(result.short)}</textarea></div>
<div class="field"><label for="msg-l">Bản đầy đủ (email)</label><textarea class="input" id="msg-l" rows="7">${esc(result.long)}</textarea></div>`;
        $("#msg-wrap").scrollIntoView({ behavior: "smooth" });
      } catch (x) { toast(x.message, "err"); }
      finally { btn.disabled = false; }
    }
  });
  load();
}
