import { json, fail, readJson, sameOrigin } from "../lib/http.js";
import { TYPES, STATUSES } from "../lib/validate.js";
import { toCsv } from "../lib/csv.js";

const PAGE_SIZE = 50;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/* Điều kiện lọc dùng chung cho danh sách và xuất CSV. Luôn bind tham số. */
function filters(url) {
  const where = [], args = [];
  const p = url.searchParams;
  const type = p.get("type"), status = p.get("status"), q = (p.get("q") || "").trim().slice(0, 80);
  const from = p.get("from"), to = p.get("to");
  if (TYPES.includes(type)) { where.push("type = ?"); args.push(type); }
  if (STATUSES.includes(status)) { where.push("status = ?"); args.push(status); }
  else if (status === "open") { where.push("status IN ('new', 'contacted', 'quoted')"); }
  else if (status !== "all") { where.push("status != 'spam'"); }
  if (q) {
    where.push("(code LIKE ? ESCAPE '\\' OR name LIKE ? ESCAPE '\\' OR phone LIKE ? ESCAPE '\\')");
    const like = "%" + q.replace(/[\\%_]/g, "\\$&") + "%";
    args.push(like, like, like.replace(/[\s.-]/g, ""));
  }
  if (DATE.test(from || "")) { where.push("created_at >= ?"); args.push(from); }
  if (DATE.test(to || "")) { where.push("created_at < date(?, '+1 day')"); args.push(to); }
  return { sql: where.length ? "WHERE " + where.join(" AND ") : "", args };
}

const parseRow = (r) => ({ ...r, payload: JSON.parse(r.payload || "{}") });

export async function listRequests(request, env) {
  const url = new URL(request.url);
  const page = Math.max(1, Math.min(1000, parseInt(url.searchParams.get("page"), 10) || 1));
  const { sql, args } = filters(url);
  const [rows, count, counts] = await env.DB.batch([
    env.DB.prepare(`SELECT id, code, type, status, name, phone, email, rating, published, publish_consent, payload, created_at, updated_at
                    FROM requests ${sql} ORDER BY created_at DESC LIMIT ? OFFSET ?`).bind(...args, PAGE_SIZE, (page - 1) * PAGE_SIZE),
    env.DB.prepare(`SELECT COUNT(*) AS n FROM requests ${sql}`).bind(...args),
    env.DB.prepare(`SELECT status, COUNT(*) AS n FROM requests GROUP BY status`)
  ]);
  return json({
    ok: true, page, pageSize: PAGE_SIZE, total: count.results[0].n,
    byStatus: Object.fromEntries(counts.results.map((r) => [r.status, r.n])),
    items: rows.results.map(parseRow)
  });
}

const findRequest = (env, key) => /^\d+$/.test(key)
  ? env.DB.prepare("SELECT * FROM requests WHERE id = ?").bind(Number(key)).first()
  : env.DB.prepare("SELECT * FROM requests WHERE code = ?").bind(key.toUpperCase()).first();

export async function getRequest(request, env, key) {
  const row = await findRequest(env, key);
  if (!row) return fail(404, "not-found");
  const { results } = await env.DB.prepare("SELECT author, note, status_from, status_to, created_at FROM request_notes WHERE request_id = ? ORDER BY created_at DESC").bind(row.id).all();
  const { ip_hash, ...rest } = row;
  return json({ ok: true, item: parseRow(rest), notes: results });
}

export async function updateRequest(request, env, key, author) {
  if (!sameOrigin(request)) return fail(403, "bad-origin");
  const body = await readJson(request);
  if (!body) return fail(400, "bad-request");
  const row = await findRequest(env, key);
  if (!row) return fail(404, "not-found");

  const status = body.status ?? row.status;
  if (!STATUSES.includes(status)) return fail(422, "invalid-status");
  const note = typeof body.note === "string" ? body.note.trim().slice(0, 2000) : "";
  let published = row.published;
  if (body.published !== undefined) {
    published = body.published ? 1 : 0;
    if (published && (row.type !== "feedback" || !row.publish_consent)) return fail(422, "no-consent");
  }
  if (status === "spam") published = 0;
  if (status === row.status && published === row.published && !note) return fail(422, "no-change");

  const now = new Date().toISOString();
  const pubNote = published !== row.published ? (published ? "Công bố phản hồi lên website" : "Gỡ phản hồi khỏi website") : "";
  await env.DB.batch([
    env.DB.prepare("UPDATE requests SET status = ?, published = ?, updated_at = ? WHERE id = ?").bind(status, published, now, row.id),
    env.DB.prepare("INSERT INTO request_notes (request_id, author, note, status_from, status_to, created_at) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(row.id, author, [note, pubNote].filter(Boolean).join("\n") || null, row.status, status, now)
  ]);
  return getRequest(request, env, String(row.id));
}

const TYPE_VI = { quote: "Báo giá", contact: "Liên hệ", feedback: "Phản hồi" };
const STATUS_VI = { new: "Mới", contacted: "Đã liên hệ", quoted: "Đã báo giá", closed: "Đã đóng", spam: "Spam" };

export async function exportCsv(request, env) {
  const { sql, args } = filters(new URL(request.url));
  const { results } = await env.DB.prepare(`SELECT * FROM requests ${sql} ORDER BY created_at DESC LIMIT 5000`).bind(...args).all();
  const header = ["Mã", "Ngày gửi", "Loại", "Trạng thái", "Họ tên", "Điện thoại", "Email", "Mức hài lòng", "Chi tiết"];
  const rows = results.map((r) => {
    const p = JSON.parse(r.payload || "{}");
    return [r.code, r.created_at, TYPE_VI[r.type], STATUS_VI[r.status], r.name, r.phone, r.email, r.rating,
      Object.entries(p).map(([k, v]) => `${k}: ${v}`).join(" | ")];
  });
  const day = new Date().toISOString().slice(0, 10);
  return new Response(toCsv(header, rows), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="fuji-ats-yeu-cau-${day}.csv"`,
      "cache-control": "no-store"
    }
  });
}

export const me = (email) => json({ ok: true, email });
