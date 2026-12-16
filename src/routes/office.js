/* API nội bộ cho chức năng hợp đồng: cài đặt, bảng giá, hợp đồng, hồ sơ, bảo trì, thư viện, sao lưu, AI.
   Mọi route ở đây đã qua kiểm tra quyền trong index.js. Ghi dữ liệu luôn kiểm tra cùng origin. */
import { json, fail, sameOrigin, sha256Hex } from "../lib/http.js";
import { priceConfig, DEFAULT_PRICING } from "../../admin/js/engine.js";
import { generateJson, stripPII, ADMIN_TASKS } from "../lib/gemini.js";

export const SETTING_KEYS = ["pricing", "seller", "terms", "contract_template", "quote_template", "dossier_template", "items_template"];
export const CONTRACT_STATUSES = ["draft", "signed", "production", "installing", "inspection", "handed_over", "cancelled"];
const MAINT_STATUSES = ["planned", "done", "skipped"];
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const LIB_CATS = ["cabin", "cua", "tran", "san", "tay-vin", "nut-bam", "khac"];
const LIB_MIME = ["image/jpeg", "image/png", "image/webp"];
const LIB_MAX = 400 * 1024;

/* Đọc JSON với giới hạn riêng (mẫu hợp đồng và bảng giá lớn hơn form công khai). */
async function readBody(request, max = 256 * 1024) {
  if (!(request.headers.get("content-type") || "").includes("application/json")) return null;
  const len = Number(request.headers.get("content-length") || 0);
  if (len > max) return null;
  const text = await request.text();
  if (text.length > max) return null;
  try {
    const v = JSON.parse(text);
    return v && typeof v === "object" && !Array.isArray(v) ? v : null;
  } catch { return null; }
}

const str = (v, max) => (typeof v === "string" ? v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, max) : "");
const digits = (v) => String(v ?? "").replace(/\D/g, "");
const now = () => new Date().toISOString();

export function lookupCode() {
  const b = crypto.getRandomValues(new Uint8Array(8));
  return "HD" + [...b].map((x) => CODE_ALPHABET[x % CODE_ALPHABET.length]).join("");
}

export const audit = (env, actor, action, target, detail) =>
  env.DB.prepare("INSERT INTO audit_log (actor, action, target, detail, created_at) VALUES (?, ?, ?, ?, ?)")
    .bind(actor, action, target ?? null, detail ? String(detail).slice(0, 500) : null, now());

/* ---------- Cài đặt ---------- */
export async function readSettings(env, keys = SETTING_KEYS) {
  const { results } = await env.DB.prepare(`SELECT key, value, updated_by, updated_at FROM settings WHERE key IN (${keys.map(() => "?").join(",")})`).bind(...keys).all();
  const out = {};
  for (const r of results) { try { out[r.key] = JSON.parse(r.value); } catch { /* bỏ dòng hỏng */ } }
  return { values: out, meta: Object.fromEntries(results.map((r) => [r.key, { by: r.updated_by, at: r.updated_at }])) };
}

export async function getSettings(request, env) {
  const { values, meta } = await readSettings(env);
  return json({ ok: true, settings: values, meta });
}

function checkSetting(key, value) {
  if (key === "pricing") {
    if (!value || typeof value !== "object" || !Array.isArray(value.brands)) return "Bảng giá thiếu danh sách hãng.";
    const n = (v) => v === undefined || (Number.isFinite(Number(v)) && Number(v) >= 0);
    if (!n(value.vat) || Number(value.vat) > 100) return "VAT không hợp lệ.";
    if (!n(value.margin?.pct) || !n(value.margin?.max) || Number(value.margin?.max) >= 100) return "Tỷ lệ lợi nhuận không hợp lệ (tối đa phải dưới 100%).";
    if (Number(value.margin?.pct) > Number(value.margin?.max)) return "Lợi nhuận mặc định lớn hơn mức tối đa.";
    for (const b of value.brands) {
      if (!b.id || !b.name || !Array.isArray(b.models)) return "Mỗi hãng cần mã, tên và danh sách model.";
      for (const m of b.models) {
        if (!m.id || !m.name) return `Model của hãng ${b.name} thiếu mã hoặc tên.`;
        for (const k of ["price", "perStopUp", "perStopDown", "stopsBase", "maxStops"]) if (!n(m[k])) return `Model ${m.name}: ${k} phải là số không âm.`;
      }
    }
  }
  if (key === "terms") {
    if (!value || typeof value !== "object") return "Điều khoản không hợp lệ.";
    const pays = Array.isArray(value.payments) ? value.payments.filter((p) => p && p.pct !== "" && p.pct != null) : [];
    if (pays.length) {
      if (pays.some((p) => !(Number(p.pct) > 0))) return "Mỗi đợt thanh toán phải có tỷ lệ lớn hơn 0.";
      const sum = pays.reduce((a, p) => a + Number(p.pct), 0);
      if (Math.abs(sum - 100) > 1e-9) return `Tổng các đợt thanh toán phải bằng 100% (hiện ${sum}%).`;
    }
  }
  if (key.endsWith("_template") && typeof value !== "string" && !Array.isArray(value)) return "Mẫu phải là văn bản.";
  return "";
}

export async function putSetting(request, env, key, actor) {
  if (!sameOrigin(request)) return fail(403, "bad-origin");
  if (!SETTING_KEYS.includes(key)) return fail(404, "not-found");
  const body = await readBody(request);
  if (!body || !("value" in body)) return fail(400, "bad-request");
  const msg = checkSetting(key, body.value);
  if (msg) return fail(422, "invalid", { message: msg });
  const value = JSON.stringify(body.value);
  const t = now();
  await env.DB.batch([
    env.DB.prepare("INSERT INTO settings (key, value, updated_by, updated_at) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(key) DO UPDATE SET value = ?2, updated_by = ?3, updated_at = ?4").bind(key, value, actor, t),
    env.DB.prepare("INSERT INTO settings_history (key, value, updated_by, created_at) VALUES (?, ?, ?, ?)").bind(key, value, actor, t),
    audit(env, actor, "settings.update", key, body.note ? str(body.note, 200) : null)
  ]);
  return json({ ok: true, at: t });
}

export async function settingHistory(request, env, key, id) {
  if (!SETTING_KEYS.includes(key)) return fail(404, "not-found");
  if (id) {
    const row = await env.DB.prepare("SELECT id, value, updated_by, created_at FROM settings_history WHERE key = ? AND id = ?").bind(key, Number(id)).first();
    return row ? json({ ok: true, item: { ...row, value: JSON.parse(row.value) } }) : fail(404, "not-found");
  }
  const { results } = await env.DB.prepare("SELECT id, updated_by, created_at, length(value) AS size FROM settings_history WHERE key = ? ORDER BY id DESC LIMIT 30").bind(key).all();
  return json({ ok: true, items: results });
}

/* ---------- Hợp đồng ---------- */
function cleanContract(body) {
  const d = body.data && typeof body.data === "object" ? body.data : {};
  const buyer = d.buyer || {};
  return {
    contract_no: str(body.contract_no, 60) || null,
    request_code: str(body.request_code, 20) || null,
    status: CONTRACT_STATUSES.includes(body.status) ? body.status : undefined,
    customer: str(buyer.name, 160),
    phone: digits(buyer.phone).slice(0, 15) || null,
    site_address: str(d.site, 300) || null,
    sign_date: DATE.test(d.signDate || "") ? d.signDate : null,
    handover_date: DATE.test(d.handoverDate || "") ? d.handoverDate : null,
    data: d
  };
}

/* Tóm tắt không chứa thông tin cá nhân, dùng cho trang tra cứu. */
function publicSummary(pricing, cfg) {
  const brand = pricing.brands?.find((b) => b.id === cfg?.brand);
  const model = brand?.models?.find((m) => m.id === cfg?.model);
  if (!model) return "";
  return `${model.name}, ${cfg.stops} điểm dừng${cfg.qty > 1 ? `, ${cfg.qty} thang` : ""}`;
}

async function pricingNow(env) {
  const { values } = await readSettings(env, ["pricing"]);
  return { ...DEFAULT_PRICING, ...(values.pricing || {}) };
}

async function duplicateNo(env, no, exceptId = 0) {
  if (!no) return null;
  return env.DB.prepare("SELECT id, lookup_code FROM contracts WHERE contract_no = ? AND id != ? LIMIT 1").bind(no, exceptId).first();
}

const contractOut = (r) => ({ ...r, data: JSON.parse(r.data || "{}") });

export async function listContracts(request, env) {
  const p = new URL(request.url).searchParams;
  const where = [], args = [];
  const status = p.get("status");
  if (CONTRACT_STATUSES.includes(status)) { where.push("status = ?"); args.push(status); }
  const q = (p.get("q") || "").trim().slice(0, 80);
  if (q) {
    const like = "%" + q.replace(/[\\%_]/g, "\\$&") + "%";
    const d = digits(q);
    where.push("(contract_no LIKE ? ESCAPE '\\' OR lookup_code LIKE ? ESCAPE '\\' OR customer LIKE ? ESCAPE '\\'" + (d.length >= 3 ? " OR phone LIKE ?" : "") + ")");
    args.push(like, like, like);
    if (d.length >= 3) args.push("%" + d + "%");
  }
  const sql = where.length ? "WHERE " + where.join(" AND ") : "";
  const { results } = await env.DB.prepare(`SELECT id, contract_no, lookup_code, request_code, status, customer, phone, summary, total, profit, sign_date, handover_date, updated_at, updated_by
    FROM contracts ${sql} ORDER BY updated_at DESC LIMIT 200`).bind(...args).all();
  return json({ ok: true, items: results });
}

export async function getContract(request, env, id) {
  const row = await env.DB.prepare("SELECT * FROM contracts WHERE id = ?").bind(Number(id)).first();
  if (!row) return fail(404, "not-found");
  const [dossier, maint] = await env.DB.batch([
    env.DB.prepare("SELECT data, updated_by, updated_at FROM dossiers WHERE contract_id = ?").bind(row.id),
    env.DB.prepare("SELECT id, due_date, status, technician, note, done_at FROM maintenance WHERE contract_id = ? ORDER BY due_date").bind(row.id)
  ]);
  const d = dossier.results[0];
  return json({ ok: true, item: contractOut(row), dossier: d ? { ...d, data: JSON.parse(d.data) } : null, maintenance: maint.results });
}

export async function saveContract(request, env, actor, id = null) {
  if (!sameOrigin(request)) return fail(403, "bad-origin");
  const body = await readBody(request);
  if (!body) return fail(400, "bad-request");
  const c = cleanContract(body);
  const pricing = await pricingNow(env);
  const price = priceConfig(c.data.config || {}, pricing);
  const warnings = [];
  if (!price.ok) warnings.push(...price.errors.map((e) => "Giá: " + e));
  const dup = await duplicateNo(env, c.contract_no, id ? Number(id) : 0);
  if (dup) warnings.push(`Số hợp đồng ${c.contract_no} đã dùng cho hợp đồng ${dup.lookup_code}.`);
  if (dup && !body.allowDuplicate) return fail(409, "duplicate-no", { warnings });

  const total = price.ok ? price.total : 0, profit = price.ok ? price.profit : 0;
  const summary = publicSummary(pricing, c.data.config);
  const data = JSON.stringify(c.data);
  if (data.length > 200 * 1024) return fail(413, "too-large");
  const t = now();

  if (!id) {
    let code;
    for (let i = 0; i < 3; i++) {
      code = lookupCode();
      try {
        const r = await env.DB.prepare(`INSERT INTO contracts (contract_no, lookup_code, request_code, status, customer, phone, site_address, summary, total, profit, sign_date, handover_date, data, created_by, updated_by, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(c.contract_no, code, c.request_code, c.status || "draft", c.customer, c.phone, c.site_address, summary, total, profit, c.sign_date, c.handover_date, data, actor, actor, t, t).run();
        await audit(env, actor, "contract.create", code, c.contract_no).run();
        const res = await getContract(request, env, r.meta.last_row_id);
        const out = await res.json();
        return json({ ...out, warnings, price }, 201);
      } catch (e) {
        if (i === 2 || !String(e.message).includes("UNIQUE")) throw e;
      }
    }
  }
  const row = await env.DB.prepare("SELECT id, status, lookup_code FROM contracts WHERE id = ?").bind(Number(id)).first();
  if (!row) return fail(404, "not-found");
  const status = c.status || row.status;
  await env.DB.batch([
    env.DB.prepare(`UPDATE contracts SET contract_no = ?, request_code = ?, status = ?, customer = ?, phone = ?, site_address = ?, summary = ?, total = ?, profit = ?, sign_date = ?, handover_date = ?, data = ?, updated_by = ?, updated_at = ? WHERE id = ?`)
      .bind(c.contract_no, c.request_code, status, c.customer, c.phone, c.site_address, summary, total, profit, c.sign_date, c.handover_date, data, actor, t, row.id),
    audit(env, actor, status !== row.status ? "contract.status" : "contract.update", row.lookup_code, status !== row.status ? `${row.status} → ${status}` : null)
  ]);
  const res = await getContract(request, env, row.id);
  return json({ ...(await res.json()), warnings, price });
}

export async function deleteContract(request, env, id, actor) {
  if (!sameOrigin(request)) return fail(403, "bad-origin");
  const row = await env.DB.prepare("SELECT id, status, lookup_code FROM contracts WHERE id = ?").bind(Number(id)).first();
  if (!row) return fail(404, "not-found");
  if (!["draft", "cancelled"].includes(row.status)) return fail(422, "not-deletable", { message: "Chỉ xóa được hợp đồng nháp hoặc đã hủy." });
  await env.DB.batch([
    env.DB.prepare("DELETE FROM maintenance WHERE contract_id = ?").bind(row.id),
    env.DB.prepare("DELETE FROM dossiers WHERE contract_id = ?").bind(row.id),
    env.DB.prepare("DELETE FROM contracts WHERE id = ?").bind(row.id),
    audit(env, actor, "contract.delete", row.lookup_code)
  ]);
  return json({ ok: true });
}

export async function duplicateContract(request, env, id, actor) {
  if (!sameOrigin(request)) return fail(403, "bad-origin");
  const row = await env.DB.prepare("SELECT * FROM contracts WHERE id = ?").bind(Number(id)).first();
  if (!row) return fail(404, "not-found");
  const data = JSON.parse(row.data || "{}");
  data.signDate = ""; data.handoverDate = "";
  const code = lookupCode(), t = now();
  const r = await env.DB.prepare(`INSERT INTO contracts (contract_no, lookup_code, status, customer, phone, site_address, summary, total, profit, data, created_by, updated_by, created_at, updated_at)
    VALUES (NULL, ?, 'draft', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(code, row.customer, row.phone, row.site_address, row.summary, row.total, row.profit, JSON.stringify(data), actor, actor, t, t).run();
  await audit(env, actor, "contract.duplicate", code, "từ " + row.lookup_code).run();
  return json({ ok: true, id: r.meta.last_row_id, lookup_code: code }, 201);
}

export async function saveDossier(request, env, id, actor) {
  if (!sameOrigin(request)) return fail(403, "bad-origin");
  const body = await readBody(request);
  if (!body || typeof body.data !== "object") return fail(400, "bad-request");
  const row = await env.DB.prepare("SELECT id, lookup_code FROM contracts WHERE id = ?").bind(Number(id)).first();
  if (!row) return fail(404, "not-found");
  const t = now();
  await env.DB.batch([
    env.DB.prepare("INSERT INTO dossiers (contract_id, data, updated_by, updated_at) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(contract_id) DO UPDATE SET data = ?2, updated_by = ?3, updated_at = ?4")
      .bind(row.id, JSON.stringify(body.data), actor, t),
    audit(env, actor, "dossier.update", row.lookup_code)
  ]);
  return json({ ok: true, at: t });
}

/* ---------- Bảo trì ---------- */
const addMonths = (iso, n) => {
  const [y, m, d] = iso.split("-").map(Number);
  const last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + n, Math.min(d, last))).toISOString().slice(0, 10);
};

/* Lịch bảo trì: từ ngày bắt đầu, mỗi tháng perMonth lần, trong months tháng. */
export function maintenancePlan(start, months, perMonth) {
  const out = [];
  const step = Math.floor(30 / perMonth);
  for (let i = 0; i < months; i++) {
    const base = addMonths(start, i + 1);
    for (let k = 0; k < perMonth; k++) {
      const dt = new Date(base + "T00:00:00Z");
      dt.setUTCDate(dt.getUTCDate() + k * step);
      out.push(dt.toISOString().slice(0, 10));
    }
  }
  return out;
}

export async function generateMaintenance(request, env, id, actor) {
  if (!sameOrigin(request)) return fail(403, "bad-origin");
  const body = await readBody(request);
  const start = body?.start, months = Number(body?.months), perMonth = Number(body?.perMonth);
  if (!DATE.test(start || "") || !Number.isInteger(months) || months < 1 || months > 60 || !Number.isInteger(perMonth) || perMonth < 1 || perMonth > 4) {
    return fail(422, "invalid", { message: "Cần ngày bắt đầu, số tháng (1 đến 60) và số lần mỗi tháng (1 đến 4)." });
  }
  const row = await env.DB.prepare("SELECT id, lookup_code FROM contracts WHERE id = ?").bind(Number(id)).first();
  if (!row) return fail(404, "not-found");
  const dates = maintenancePlan(start, months, perMonth);
  const t = now();
  await env.DB.batch([
    env.DB.prepare("DELETE FROM maintenance WHERE contract_id = ? AND status = 'planned'").bind(row.id),
    ...dates.map((d) => env.DB.prepare("INSERT INTO maintenance (contract_id, due_date, updated_by, created_at) VALUES (?, ?, ?, ?)").bind(row.id, d, actor, t)),
    audit(env, actor, "maintenance.generate", row.lookup_code, `${dates.length} lần từ ${start}`)
  ]);
  return json({ ok: true, count: dates.length });
}

export async function listMaintenance(request, env) {
  const p = new URL(request.url).searchParams;
  const where = [], args = [];
  if (MAINT_STATUSES.includes(p.get("status"))) { where.push("m.status = ?"); args.push(p.get("status")); }
  if (DATE.test(p.get("from") || "")) { where.push("m.due_date >= ?"); args.push(p.get("from")); }
  if (DATE.test(p.get("to") || "")) { where.push("m.due_date <= ?"); args.push(p.get("to")); }
  const sql = where.length ? "WHERE " + where.join(" AND ") : "";
  const { results } = await env.DB.prepare(`SELECT m.id, m.contract_id, m.due_date, m.status, m.technician, m.note, m.done_at,
      c.lookup_code, c.contract_no, c.customer, c.phone, c.site_address, c.summary
    FROM maintenance m JOIN contracts c ON c.id = m.contract_id ${sql} ORDER BY m.due_date LIMIT 300`).bind(...args).all();
  return json({ ok: true, items: results });
}

export async function updateMaintenance(request, env, id, actor) {
  if (!sameOrigin(request)) return fail(403, "bad-origin");
  const body = await readBody(request);
  if (!body) return fail(400, "bad-request");
  const row = await env.DB.prepare("SELECT m.*, c.lookup_code FROM maintenance m JOIN contracts c ON c.id = m.contract_id WHERE m.id = ?").bind(Number(id)).first();
  if (!row) return fail(404, "not-found");
  const status = MAINT_STATUSES.includes(body.status) ? body.status : row.status;
  const due = DATE.test(body.due_date || "") ? body.due_date : row.due_date;
  const tech = body.technician !== undefined ? str(body.technician, 80) || null : row.technician;
  const note = body.note !== undefined ? str(body.note, 1000) || null : row.note;
  const doneAt = status === "done" ? row.done_at || now() : null;
  await env.DB.batch([
    env.DB.prepare("UPDATE maintenance SET status = ?, due_date = ?, technician = ?, note = ?, done_at = ?, updated_by = ? WHERE id = ?").bind(status, due, tech, note, doneAt, actor, row.id),
    audit(env, actor, "maintenance.update", row.lookup_code, `${row.due_date}: ${status}`)
  ]);
  return json({ ok: true });
}

/* ---------- Thư viện ảnh ---------- */
export async function listLibrary(request, env) {
  const cat = new URL(request.url).searchParams.get("cat");
  const stmt = LIB_CATS.includes(cat)
    ? env.DB.prepare("SELECT id, cat, name, mime, size, created_at FROM library WHERE cat = ? ORDER BY name").bind(cat)
    : env.DB.prepare("SELECT id, cat, name, mime, size, created_at FROM library ORDER BY cat, name");
  const { results } = await stmt.all();
  return json({ ok: true, items: results, cats: LIB_CATS });
}

export async function getLibraryImage(request, env, id) {
  const row = await env.DB.prepare("SELECT mime, bytes FROM library WHERE id = ?").bind(Number(id)).first();
  if (!row) return fail(404, "not-found");
  return new Response(new Uint8Array(row.bytes), { headers: { "content-type": row.mime, "cache-control": "private, max-age=3600", "x-content-type-options": "nosniff" } });
}

const MAGIC = { "image/jpeg": [0xff, 0xd8, 0xff], "image/png": [0x89, 0x50, 0x4e, 0x47], "image/webp": [0x52, 0x49, 0x46, 0x46] };

export async function addLibrary(request, env, actor) {
  if (!sameOrigin(request)) return fail(403, "bad-origin");
  const body = await readBody(request, 700 * 1024);
  if (!body) return fail(400, "bad-request");
  const cat = LIB_CATS.includes(body.cat) ? body.cat : null;
  const name = str(body.name, 120);
  const mime = LIB_MIME.includes(body.mime) ? body.mime : null;
  if (!cat || !name || !mime || typeof body.data !== "string") return fail(422, "invalid", { message: "Thiếu nhóm, tên hoặc định dạng ảnh không hỗ trợ." });
  let bytes;
  try { bytes = Uint8Array.from(atob(body.data), (c) => c.charCodeAt(0)); } catch { return fail(422, "invalid", { message: "Dữ liệu ảnh hỏng." }); }
  if (bytes.length > LIB_MAX) return fail(413, "too-large", { message: "Ảnh lớn hơn 400 KB sau khi thu nhỏ." });
  if (!MAGIC[mime].every((b, i) => bytes[i] === b)) return fail(422, "invalid", { message: "Nội dung file không khớp định dạng ảnh." });
  const hash = await sha256Hex(Array.from(bytes, (b) => String.fromCharCode(b)).join(""));
  const exists = await env.DB.prepare("SELECT id FROM library WHERE hash = ?").bind(hash).first();
  if (exists) return json({ ok: true, id: exists.id, duplicate: true });
  const r = await env.DB.prepare("INSERT INTO library (cat, name, mime, hash, size, bytes, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(cat, name, mime, hash, bytes.length, bytes, actor, now()).run();
  await audit(env, actor, "library.add", String(r.meta.last_row_id), name).run();
  return json({ ok: true, id: r.meta.last_row_id }, 201);
}

export async function deleteLibrary(request, env, id, actor) {
  if (!sameOrigin(request)) return fail(403, "bad-origin");
  const row = await env.DB.prepare("SELECT id, name FROM library WHERE id = ?").bind(Number(id)).first();
  if (!row) return fail(404, "not-found");
  await env.DB.batch([env.DB.prepare("DELETE FROM library WHERE id = ?").bind(row.id), audit(env, actor, "library.delete", String(row.id), row.name)]);
  return json({ ok: true });
}

/* ---------- Nhật ký, sao lưu ---------- */
export async function listAudit(request, env) {
  const { results } = await env.DB.prepare("SELECT actor, action, target, detail, created_at FROM audit_log ORDER BY id DESC LIMIT 200").all();
  return json({ ok: true, items: results });
}

export async function backup(request, env, actor) {
  const [s, c, d, m] = await env.DB.batch([
    env.DB.prepare("SELECT key, value FROM settings"),
    env.DB.prepare("SELECT * FROM contracts ORDER BY id"),
    env.DB.prepare("SELECT d.data, c.lookup_code FROM dossiers d JOIN contracts c ON c.id = d.contract_id"),
    env.DB.prepare("SELECT m.due_date, m.status, m.technician, m.note, m.done_at, c.lookup_code FROM maintenance m JOIN contracts c ON c.id = m.contract_id")
  ]);
  await audit(env, actor, "backup.export").run();
  const out = {
    format: "fuji-ats-office", version: 1, exported_at: now(),
    settings: Object.fromEntries(s.results.map((r) => [r.key, JSON.parse(r.value)])),
    contracts: c.results.map(({ id, ...r }) => ({ ...r, data: JSON.parse(r.data || "{}") })),
    dossiers: d.results.map((r) => ({ lookup_code: r.lookup_code, data: JSON.parse(r.data) })),
    maintenance: m.results
  };
  return new Response(JSON.stringify(out), {
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "content-disposition": `attachment; filename="fuji-ats-noi-bo-${out.exported_at.slice(0, 10)}.json"` }
  });
}

/* Khôi phục kiểu gộp: cài đặt ghi đè, hợp đồng cập nhật theo mã tra cứu, không xóa dữ liệu đang có. */
export async function restore(request, env, actor) {
  if (!sameOrigin(request)) return fail(403, "bad-origin");
  const b = await readBody(request, 8 * 1024 * 1024);
  if (!b || b.format !== "fuji-ats-office" || b.version !== 1) return fail(422, "invalid", { message: "File sao lưu không đúng định dạng." });
  const t = now();
  const stmts = [];
  for (const [k, v] of Object.entries(b.settings || {})) {
    if (!SETTING_KEYS.includes(k) || checkSetting(k, v)) continue;
    stmts.push(env.DB.prepare("INSERT INTO settings (key, value, updated_by, updated_at) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(key) DO UPDATE SET value = ?2, updated_by = ?3, updated_at = ?4").bind(k, JSON.stringify(v), actor, t));
  }
  let n = 0;
  for (const c of (b.contracts || []).slice(0, 5000)) {
    if (!/^HD[A-Z0-9]{6,10}$/.test(c.lookup_code || "")) continue;
    const st = CONTRACT_STATUSES.includes(c.status) ? c.status : "draft";
    stmts.push(env.DB.prepare(`INSERT INTO contracts (contract_no, lookup_code, request_code, status, customer, phone, site_address, summary, total, profit, sign_date, handover_date, data, created_by, updated_by, created_at, updated_at)
      VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?14, ?15, ?15)
      ON CONFLICT(lookup_code) DO UPDATE SET contract_no = ?1, request_code = ?3, status = ?4, customer = ?5, phone = ?6, site_address = ?7, summary = ?8, total = ?9, profit = ?10, sign_date = ?11, handover_date = ?12, data = ?13, updated_by = ?14, updated_at = ?15`)
      .bind(str(c.contract_no, 60) || null, c.lookup_code, str(c.request_code, 20) || null, st, str(c.customer, 160), digits(c.phone).slice(0, 15) || null, str(c.site_address, 300) || null, str(c.summary, 200) || null,
        Math.round(Number(c.total) || 0), Math.round(Number(c.profit) || 0), DATE.test(c.sign_date || "") ? c.sign_date : null, DATE.test(c.handover_date || "") ? c.handover_date : null, JSON.stringify(c.data || {}), actor, t));
    n++;
  }
  for (const d of (b.dossiers || []).slice(0, 5000)) {
    if (!/^HD[A-Z0-9]{6,10}$/.test(d.lookup_code || "")) continue;
    stmts.push(env.DB.prepare("INSERT INTO dossiers (contract_id, data, updated_by, updated_at) SELECT id, ?2, ?3, ?4 FROM contracts WHERE lookup_code = ?1 ON CONFLICT(contract_id) DO UPDATE SET data = ?2, updated_by = ?3, updated_at = ?4")
      .bind(d.lookup_code, JSON.stringify(d.data || {}), actor, t));
  }
  stmts.push(audit(env, actor, "backup.restore", null, `${n} hợp đồng`));
  for (let i = 0; i < stmts.length; i += 50) await env.DB.batch(stmts.slice(i, i + 50));
  return json({ ok: true, contracts: n });
}

/* ---------- AI nội bộ ---------- */
export async function adminAi(request, env, actor, deps = {}) {
  if (!sameOrigin(request)) return fail(403, "bad-origin");
  const body = await readBody(request, 128 * 1024);
  const task = ADMIN_TASKS[body?.task];
  const text = str(body?.text, 60000);
  if (!task || text.length < 10) return fail(422, "invalid", { message: "Thiếu nội dung hoặc tác vụ không hỗ trợ." });
  const known = Array.isArray(body.known) ? body.known.filter((k) => typeof k === "string").slice(0, 20) : [];
  const safe = stripPII(text, known);
  try {
    const out = await generateJson(env, task(safe), deps.fetch);
    await audit(env, actor, "ai." + body.task, null, `${safe.length} ký tự`).run();
    return json({ ok: true, result: out, sentChars: safe.length });
  } catch (e) {
    return fail(e.code === "not-configured" ? 503 : 502, "ai-" + (e.code || "error"), { message: e.message });
  }
}
