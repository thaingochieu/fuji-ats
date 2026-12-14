import { fail } from "./lib/http.js";
import { adminEmail } from "./lib/access.js";
import { createRequest, listReviews } from "./routes/public.js";
import { listRequests, getRequest, updateRequest, exportCsv, me } from "./routes/admin.js";

const ADMIN_HEADERS = { "cache-control": "no-store", "x-robots-tag": "noindex, nofollow", "x-frame-options": "DENY", "referrer-policy": "same-origin" };

async function route(request, env, ctx) {
  const url = new URL(request.url);
  const { pathname } = url;
  const m = request.method;

  if (pathname === "/api/requests") return m === "POST" ? createRequest(request, env, ctx) : fail(405, "method");
  if (pathname === "/api/reviews") return m === "GET" ? listReviews(request, env) : fail(405, "method");

  const isAdminPage = pathname === "/admin" || pathname.startsWith("/admin/");
  const isAdminApi = pathname.startsWith("/api/admin/");
  if (isAdminPage || isAdminApi) {
    const email = await adminEmail(request, env);
    if (!email) {
      return isAdminApi ? fail(401, "unauthorized") : new Response("Không có quyền truy cập.", { status: 401, headers: { ...ADMIN_HEADERS, "content-type": "text/plain; charset=utf-8" } });
    }
    if (isAdminPage) {
      if (pathname === "/admin") return Response.redirect(url.origin + "/admin/", 302);
      const target = pathname === "/admin/" ? new URL("/admin/index.html", url) : url;
      const res = await env.ASSETS.fetch(new Request(target, request));
      const out = new Response(res.body, res);
      for (const [k, v] of Object.entries(ADMIN_HEADERS)) out.headers.set(k, v);
      return out;
    }
    if (pathname === "/api/admin/me") return me(email);
    if (pathname === "/api/admin/requests" && m === "GET") return listRequests(request, env);
    if (pathname === "/api/admin/export" && m === "GET") return exportCsv(request, env);
    const item = pathname.match(/^\/api\/admin\/requests\/([A-Za-z0-9]{1,20})$/);
    if (item && m === "GET") return getRequest(request, env, item[1]);
    if (item && m === "PATCH") return updateRequest(request, env, item[1], email);
  }

  if (pathname.startsWith("/api/")) return fail(404, "not-found");
  if (pathname === "/") return env.ASSETS.fetch(new Request(new URL("/index.html", url), request));
  return env.ASSETS.fetch(request);
}

export default {
  async fetch(request, env, ctx) {
    try {
      return await route(request, env, ctx);
    } catch (e) {
      console.error("unhandled", e?.stack || e);
      return fail(500, "server");
    }
  },

  /* Hằng tháng: xóa yêu cầu đã đóng hoặc spam quá thời gian lưu (không xóa phản hồi đang công bố). */
  async scheduled(event, env, ctx) {
    const months = Math.max(1, parseInt(env.RETENTION_MONTHS, 10) || 24);
    const cutoff = new Date();
    cutoff.setUTCMonth(cutoff.getUTCMonth() - months);
    const where = "status IN ('closed', 'spam') AND published = 0 AND updated_at < ?";
    ctx.waitUntil(env.DB.batch([
      env.DB.prepare(`DELETE FROM request_notes WHERE request_id IN (SELECT id FROM requests WHERE ${where})`).bind(cutoff.toISOString()),
      env.DB.prepare(`DELETE FROM requests WHERE ${where}`).bind(cutoff.toISOString())
    ]));
  }
};
