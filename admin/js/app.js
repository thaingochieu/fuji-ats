/* Ứng dụng quản trị nội bộ: điều hướng theo hash, gọi API, tiện ích dùng chung. */

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const fmtDateTime = (iso) => (iso ? new Date(iso).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "");
export const fmtDate = (iso) => (iso ? new Date(String(iso).slice(0, 10) + "T00:00:00").toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }) : "");
export const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
export const FUJI = window.FUJI || {};

export const CONTRACT_STATUS = {
  draft: "Nháp", signed: "Đã ký", production: "Sản xuất, nhập hàng", installing: "Đang lắp đặt",
  inspection: "Kiểm định", handed_over: "Đã bàn giao", cancelled: "Đã hủy"
};

const ERR = {
  "bad-origin": "Yêu cầu bị chặn vì không cùng trang. Tải lại trang rồi thử lại.",
  "duplicate-no": "Số hợp đồng đã được dùng.",
  "not-found": "Không tìm thấy dữ liệu.",
  "too-large": "Dữ liệu quá lớn.",
  "ai-not-configured": "Chưa cấu hình khóa Gemini trên máy chủ.",
  "ai-upstream": "Gemini đang lỗi hoặc quá tải. Thử lại sau ít phút.",
  "ai-timeout": "Gemini phản hồi quá lâu. Thử lại sau.",
  "ai-bad-output": "Gemini trả kết quả không đọc được. Thử lại."
};

export async function api(path, opts = {}) {
  const init = { credentials: "same-origin", ...opts, headers: { ...(opts.body ? { "content-type": "application/json" } : {}), ...(opts.headers || {}) } };
  if (opts.body && typeof opts.body !== "string") init.body = JSON.stringify(opts.body);
  const res = await fetch("/api/admin/" + path, init);
  if (res.status === 401) { location.reload(); throw new Error("Phiên đăng nhập đã hết."); }
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(out.message || ERR[out.error] || "Không thực hiện được. Thử lại sau."), { code: out.error, data: out });
  return out;
}

let toastTimer;
export function toast(msg, kind = "ok") {
  const t = $("#toast");
  t.textContent = msg;
  t.className = "toast toast--" + kind;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, kind === "err" ? 7000 : 3500);
}

/* Đọc/ghi giá trị theo đường dẫn "a.b.c". */
export const getPath = (o, p) => p.split(".").reduce((x, k) => (x == null ? undefined : x[k]), o);
export function setPath(o, p, v) {
  const ks = p.split(".");
  let x = o;
  ks.slice(0, -1).forEach((k) => { if (x[k] == null || typeof x[k] !== "object") x[k] = {}; x = x[k]; });
  x[ks[ks.length - 1]] = v;
}

/* Gắn các ô có data-k vào object: điền giá trị và cập nhật khi nhập. */
export function bind(root, obj, onChange) {
  $$("[data-k]", root).forEach((el) => {
    const v = getPath(obj, el.dataset.k);
    if (el.type === "checkbox") el.checked = !!v;
    else if (v !== undefined && v !== null) el.value = v;
  });
  const handler = (e) => {
    const el = e.target.closest("[data-k]");
    if (!el || !root.contains(el)) return;
    let v = el.type === "checkbox" ? el.checked : el.value;
    if (el.dataset.type === "number") v = v === "" ? null : Number(String(v).replace(/[^\d.-]/g, ""));
    setPath(obj, el.dataset.k, v);
    onChange?.(el.dataset.k, v, el);
  };
  root.addEventListener("input", handler);
  root.addEventListener("change", handler);
}

export function download(name, data, type) {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

/* In một văn bản HTML (trình duyệt cho chọn "Lưu thành PDF"). */
export function printHtml(html, title) {
  const root = $("#print-root");
  root.innerHTML = `<article class="doc doc--print">${html}</article>`;
  const old = document.title;
  if (title) document.title = title;
  document.body.classList.add("is-printing");
  const done = () => { document.body.classList.remove("is-printing"); root.innerHTML = ""; document.title = old; window.removeEventListener("afterprint", done); };
  window.addEventListener("afterprint", done);
  setTimeout(() => window.print(), 50);
}

/* SVG → PNG (Uint8Array) để chèn vào file Word. */
export async function svgToPng(svg, width = 900) {
  const src = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    img.src = src;
    await img.decode();
    const ratio = img.naturalHeight / img.naturalWidth || 1;
    const c = document.createElement("canvas");
    c.width = width; c.height = Math.round(width * ratio);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, "image/png"));
    return { png: new Uint8Array(await blob.arrayBuffer()), w: c.width, h: c.height };
  } finally { URL.revokeObjectURL(src); }
}

/* Cài đặt dùng chung, tải một lần mỗi phiên và làm mới khi lưu. */
let settingsCache = null;
export async function settings(force = false) {
  if (!settingsCache || force) settingsCache = (await api("settings")).settings;
  return settingsCache;
}
export const invalidateSettings = () => { settingsCache = null; };

export function confirmDialog(message, okLabel = "Đồng ý") {
  return new Promise((resolve) => {
    const d = document.createElement("dialog");
    d.className = "dialog";
    d.innerHTML = `<form method="dialog"><p>${esc(message)}</p><div class="btn-row"><button class="btn btn--sm" value="ok">${esc(okLabel)}</button><button class="btn btn--sm btn--outline" value="cancel">Hủy</button></div></form>`;
    document.body.appendChild(d);
    d.addEventListener("close", () => { resolve(d.returnValue === "ok"); d.remove(); });
    d.showModal();
    $("button[value=cancel]", d).focus();
  });
}

/* ---------- Điều hướng ---------- */
const ROUTES = {
  "yeu-cau": () => import("./requests.js"),
  "hop-dong": () => import("./contracts.js"),
  "bao-tri": () => import("./maintenance.js"),
  "thu-vien": () => import("./library.js"),
  "bang-gia": () => import("./prices.js"),
  "cai-dat": () => import("./settings.js")
};

let leaveGuard = null;
/* View đang có thay đổi chưa lưu thì đăng ký hàm trả về true để hỏi trước khi rời. */
export const setLeaveGuard = (fn) => { leaveGuard = fn; };
let lastHash = location.hash;

async function route() {
  let h = location.hash.replace(/^#\/?/, "");
  /* Liên kết cũ trong email: /admin/#FAXXXXXX */
  if (/^FA[A-Z0-9]{4,}$/.test(h)) { location.replace("#/yeu-cau/" + h); return; }
  if (leaveGuard && leaveGuard() && location.hash !== lastHash) {
    if (!(await confirmDialog("Có thay đổi chưa lưu. Rời trang này?", "Rời trang"))) { history.replaceState(null, "", lastHash); return; }
  }
  leaveGuard = null;
  lastHash = location.hash;
  const [name, ...rest] = h.split("/");
  const key = ROUTES[name] ? name : "yeu-cau";
  $$("#admin-nav a").forEach((a) => { if (a.dataset.r === key) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  /* Thay khung chính mới mỗi lần đổi trang để không dồn trình xử lý sự kiện của view cũ. */
  const old = $("#main");
  const main = old.cloneNode(false);
  old.replaceWith(main);
  try {
    const mod = await ROUTES[key]();
    await mod.mount(main, rest.map(decodeURIComponent));
  } catch (e) {
    console.error(e);
    main.innerHTML = `<div class="admin-empty"><h1 class="admin-h2">Không mở được trang</h1><p class="muted">${esc(e.message)}</p></div>`;
  }
}

window.addEventListener("hashchange", route);
window.addEventListener("beforeunload", (e) => { if (leaveGuard && leaveGuard()) { e.preventDefault(); e.returnValue = ""; } });
api("me").then((o) => { $("#admin-user").textContent = o.email; }).catch(() => {});
if (!location.hash) location.replace("#/yeu-cau"); else route();
