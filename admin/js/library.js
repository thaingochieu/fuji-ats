/* Thư viện ảnh vật liệu, mẫu cabin: tải ảnh lên (thu nhỏ trước khi gửi), lấy ảnh từ file Word, xem, xóa. */
import { $, $$, esc, api, toast, confirmDialog } from "./app.js";
import { unzip } from "./docx.js";

const CAT = { cabin: "Cabin", cua: "Cửa", tran: "Trần", san: "Sàn", "tay-vin": "Tay vịn", "nut-bam": "Nút bấm", khac: "Khác" };
const MAX_SIDE = 640;

/* Thu nhỏ ảnh về cạnh dài 640 px, xuất JPEG. Trả base64 không có tiền tố. */
async function shrink(blob) {
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    const out = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.82));
    const bytes = new Uint8Array(await out.arrayBuffer());
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  } finally { URL.revokeObjectURL(url); }
}

export async function mount(root) {
  root.innerHTML = `
<div class="office-head"><h1 class="admin-h2">Thư viện ảnh</h1></div>
<p class="admin-note">Chỉ tải ảnh Fuji ATS có quyền sử dụng (ảnh tự chụp, ảnh nhà cung cấp cho phép dùng). Ảnh được thu nhỏ về 640 px trước khi lưu và chỉ xem được sau khi đăng nhập.</p>
<form class="panel form office-upload" id="up" novalidate>
  <div class="form-row">
    <div class="field"><label for="up-cat">Nhóm</label><select class="input" id="up-cat">${Object.entries(CAT).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></div>
    <div class="field"><label for="up-file">Ảnh (JPG, PNG, WEBP) hoặc file Word (.docx) chứa ảnh</label><input class="input" id="up-file" type="file" accept="image/jpeg,image/png,image/webp,.docx" multiple></div>
  </div>
  <div class="btn-row"><button class="btn btn--sm" type="submit">Tải lên</button></div>
  <p class="hint" id="up-msg" aria-live="polite"></p>
</form>
<nav class="admin-tabs" aria-label="Lọc theo nhóm" id="lib-tabs"></nav>
<ul class="lib-grid" id="lib"></ul>`;
  let cat = "";
  const tabs = () => {
    $("#lib-tabs").innerHTML = [["", "Tất cả"], ...Object.entries(CAT)].map(([k, v]) => `<button type="button" class="admin-tab" data-cat="${k}" aria-pressed="${cat === k}">${v}</button>`).join("");
  };
  const load = async () => {
    tabs();
    const { items } = await api("library" + (cat ? "?cat=" + cat : ""));
    $("#lib").innerHTML = items.length ? items.map((x) => `<li class="lib-item"><img src="/api/admin/library/${x.id}" alt="${esc(x.name)}" loading="lazy" width="200" height="150">
<p><strong>${esc(x.name)}</strong><span class="admin-sub">${CAT[x.cat] || x.cat} · ${Math.round(x.size / 1024)} KB</span></p>
<button class="btn btn--sm btn--outline" type="button" data-del="${x.id}" aria-label="Xóa ảnh ${esc(x.name)}">Xóa</button></li>`).join("") : '<li class="muted">Chưa có ảnh trong nhóm này.</li>';
  };
  $("#up").addEventListener("submit", async (e) => {
    e.preventDefault();
    const files = [...$("#up-file").files], msg = $("#up-msg"), c = $("#up-cat").value;
    if (!files.length) { msg.textContent = "Chọn ít nhất một file."; return; }
    const queue = [];
    for (const f of files) {
      if (/\.docx$/i.test(f.name)) {
        try {
          const parts = await unzip(new Uint8Array(await f.arrayBuffer()));
          parts.filter((p) => /^word\/media\/.+\.(png|jpe?g|webp)$/i.test(p.name) && p.data).forEach((p, i) =>
            queue.push({ name: `${f.name.replace(/\.docx$/i, "")} ${i + 1}`, blob: new Blob([p.data]) }));
        } catch (x) { msg.textContent = `${f.name}: ${x.message}`; }
      } else queue.push({ name: f.name.replace(/\.\w+$/, ""), blob: f });
    }
    let ok = 0, dup = 0, fail = 0;
    for (const [i, q] of queue.entries()) {
      msg.textContent = `Đang tải ${i + 1}/${queue.length}…`;
      try {
        const r = await api("library", { method: "POST", body: { cat: c, name: q.name.slice(0, 120), mime: "image/jpeg", data: await shrink(q.blob) } });
        r.duplicate ? dup++ : ok++;
      } catch { fail++; }
    }
    msg.textContent = `Đã thêm ${ok} ảnh${dup ? `, ${dup} ảnh đã có sẵn` : ""}${fail ? `, ${fail} ảnh lỗi` : ""}.`;
    $("#up-file").value = "";
    load();
  });
  root.addEventListener("click", async (e) => {
    const t = e.target.closest("[data-cat]");
    if (t) { cat = t.dataset.cat; load(); return; }
    const d = e.target.closest("[data-del]");
    if (d && await confirmDialog("Xóa ảnh này khỏi thư viện?", "Xóa ảnh")) {
      try { await api("library/" + d.dataset.del, { method: "DELETE" }); toast("Đã xóa ảnh."); load(); } catch (x) { toast(x.message, "err"); }
    }
  });
  load().catch((x) => { $("#lib").innerHTML = `<li>${esc(x.message)}</li>`; });
}
