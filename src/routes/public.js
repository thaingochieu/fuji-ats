import { json, fail, readJson, sha256Hex, newCode } from "../lib/http.js";
import { validateSubmission, isBot } from "../lib/validate.js";
import { verifyTurnstile } from "../lib/turnstile.js";
import { sendNotification } from "../lib/notify.js";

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
