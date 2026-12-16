import { json, fail, readJson, sha256Hex, newCode, sameOrigin } from "../lib/http.js";
import { validateSubmission, isBot } from "../lib/validate.js";
import { verifyTurnstile } from "../lib/turnstile.js";
import { sendNotification } from "../lib/notify.js";
import { generateJson, stripPII, styleTask, validateStyle } from "../lib/gemini.js";

/* POST /api/requests: nhận form báo giá, liên hệ, phản hồi. */
export async function createRequest(request, env, ctx, deps = {}) {
  const body = await readJson(request);
  if (!body) return fail(400, "bad-request");

  const ip = request.headers.get("cf-connecting-ip") || "";
  const ipHash = ip ? await sha256Hex((env.IP_SALT || "") + ip) : null;

  if (env.FORM_LIMITER && ipHash) {
    const { success } = await env.FORM_LIMITER.limit({ key: ipHash });
    if (!success) return fail(429, "rate-limited");
  }

  /* Bot điền ô ẩn: trả như thành công để không lộ cơ chế, không lưu. */
  if (isBot(body)) return json({ ok: true, code: newCode() }, 201);

  const check = validateSubmission(body);
  if (!check.ok) return fail(422, "invalid", { errors: check.errors });

  const ts = await verifyTurnstile(body.turnstile, env.TURNSTILE_SECRET, ip, deps.fetch);
  if (!ts.ok) return fail(ts.reason === "not-configured" || ts.reason === "unreachable" ? 503 : 403, "turnstile-" + ts.reason);

  const v = check.value;
  const now = new Date().toISOString();
  let code;
  for (let attempt = 0; attempt < 3; attempt++) {
    code = newCode();
    try {
      await env.DB.prepare(
        `INSERT INTO requests (code, type, name, phone, email, payload, rating, publish_consent, consent_at, ip_hash, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?9, ?9)`
      ).bind(code, v.type, v.name, v.phone, v.email, JSON.stringify(v.payload), v.rating, v.publishConsent, now, ipHash).run();
      break;
    } catch (e) {
      if (attempt === 2 || !String(e.message).includes("UNIQUE")) {
        console.error("insert failed", e.message);
        return fail(500, "storage");
      }
    }
  }

  const origin = new URL(request.url).origin;
  const send = sendNotification(env, { ...v, code }, origin).catch((e) => console.error("notify failed", e.message));
  if (ctx?.waitUntil) ctx.waitUntil(send);

  return json({ ok: true, code }, 201);
}

/* GET /api/reviews: phản hồi khách đã đồng ý công bố và được nhân viên duyệt. */
export async function listReviews(request, env) {
  const { results } = await env.DB.prepare(
    `SELECT name, json_extract(payload, '$.role') AS role, rating, json_extract(payload, '$.text') AS text, substr(created_at, 1, 10) AS date
     FROM requests WHERE type = 'feedback' AND published = 1 AND publish_consent = 1 AND status != 'spam'
     ORDER BY created_at DESC LIMIT 20`
  ).all();
  return json({ ok: true, reviews: results }, 200, { "cache-control": "public, max-age=60" });
}

/* ---------- Tra cứu công trình ---------- */
async function limited(request, env, prefix) {
  const ip = request.headers.get("cf-connecting-ip") || "";
  const ipHash = ip ? await sha256Hex((env.IP_SALT || "") + ip) : "";
  if (env.FORM_LIMITER && ipHash) {
    const { success } = await env.FORM_LIMITER.limit({ key: prefix + ipHash });
    if (!success) return { blocked: true, ip };
  }
  return { blocked: false, ip };
}

const lastDigits = (v) => String(v ?? "").replace(/\D/g, "").slice(-9);

/* POST /api/lookup: mã công trình + số điện thoại. Chỉ trả trạng thái và lịch bảo trì, không trả thông tin cá nhân. */
export async function lookupProject(request, env, deps = {}) {
  const body = await readJson(request);
  if (!body) return fail(400, "bad-request");
  const lim = await limited(request, env, "lk:");
  if (lim.blocked) return fail(429, "rate-limited");
  if (isBot(body)) return fail(404, "not-found");
  const code = String(body.code ?? "").trim().toUpperCase().replace(/\s/g, "");
  const phone = lastDigits(body.phone);
  const errors = {};
  if (!/^HD[A-Z0-9]{6,10}$/.test(code)) errors.code = "Mã công trình gồm chữ HD và 8 ký tự, ví dụ HD7K2M9QAB";
  if (phone.length < 9) errors.phone = "Vui lòng nhập số điện thoại đã đăng ký";
  if (Object.keys(errors).length) return fail(422, "invalid", { errors });
  const ts = await verifyTurnstile(body.turnstile, env.TURNSTILE_SECRET, lim.ip, deps.fetch);
  if (!ts.ok) return fail(ts.reason === "not-configured" || ts.reason === "unreachable" ? 503 : 403, "turnstile-" + ts.reason);

  const row = await env.DB.prepare("SELECT id, lookup_code, status, phone, summary, updated_at FROM contracts WHERE lookup_code = ? AND status != 'draft'").bind(code).first();
  if (!row || lastDigits(row.phone) !== phone) return fail(404, "not-found");
  const next = await env.DB.prepare("SELECT due_date FROM maintenance WHERE contract_id = ? AND status = 'planned' AND due_date >= date('now') ORDER BY due_date LIMIT 1").bind(row.id).first();
  return json({ ok: true, code: row.lookup_code, status: row.status, summary: row.summary || "", nextMaintenance: next?.due_date || null, updated: row.updated_at });
}

/* ---------- Gợi ý phối vật liệu bằng AI ---------- */
const DOORS = { inox: { name: "Cửa inox sọc nhuyễn" }, vang: { name: "Cửa inox vàng gương" }, kinh: { name: "Cửa kính khung inox" } };

export async function aiStyle(request, env, deps = {}) {
  if (!sameOrigin(request)) return fail(403, "bad-origin");
  const body = await readJson(request);
  if (!body) return fail(400, "bad-request");
  const lim = await limited(request, env, "ai:");
  if (lim.blocked) return fail(429, "rate-limited");
  const text = String(body.text ?? "").replace(/[\u0000-\u001F\u007F]/g, " ").trim();
  if (text.length < 3 || text.length > 300) return fail(422, "invalid");
  const catalog = deps.catalog || globalThis.FUJI?.materials;
  if (!catalog) return fail(503, "no-catalog");
  /* Ẩn số điện thoại, email nếu khách lỡ nhập vào ô mô tả. */
  const task = styleTask(catalog, DOORS, catalog.handrail, stripPII(text));
  try {
    const out = validateStyle(await generateJson(env, task, deps.fetch), catalog, DOORS, catalog.handrail);
    if (!out) return fail(502, "ai-bad-output");
    return json({ ok: true, ...out });
  } catch (e) {
    return fail(e.code === "not-configured" ? 503 : 502, "ai-" + (e.code || "error"));
  }
}
