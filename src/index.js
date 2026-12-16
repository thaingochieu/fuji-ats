import { fail } from "./lib/http.js";
import { adminEmail } from "./lib/access.js";
import { createRequest, listReviews, lookupProject, aiStyle } from "./routes/public.js";
import { listRequests, getRequest, updateRequest, exportCsv, me } from "./routes/admin.js";
import * as office from "./routes/office.js";
import { sendReminders } from "./lib/reminders.js";
import "../assets/js/catalog.js";

const ADMIN_HEADERS = { "cache-control": "no-store", "x-robots-tag": "noindex, nofollow", "x-frame-options": "DENY", "referrer-policy": "same-origin" };
/* Trang quản trị chỉ chạy script của chính site; ảnh blob/data cho xem trước và xuất file. */
const ADMIN_CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'";

async function route(request, env, ctx) {
  const url = new URL(request.url);
  const { pathname } = url;
  const m = request.method;

  if (pathname === "/api/requests") return m === "POST" ? createRequest(request, env, ctx) : fail(405, "method");
  if (pathname === "/api/reviews") return m === "GET" ? listReviews(request, env) : fail(405, "method");
  if (pathname === "/api/lookup") return m === "POST" ? lookupProject(request, env) : fail(405, "method");
  if (pathname === "/api/ai/style") return m === "POST" ? aiStyle(request, env) : fail(405, "method");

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
      if ((out.headers.get("content-type") || "").includes("text/html")) out.headers.set("content-security-policy", ADMIN_CSP);
      return out;
    }
    if (pathname === "/api/admin/me") return me(email);
    if (pathname === "/api/admin/requests" && m === "GET") return listRequests(request, env);
    if (pathname === "/api/admin/export" && m === "GET") return exportCsv(request, env);
    const item = pathname.match(/^\/api\/admin\/requests\/([A-Za-z0-9]{1,20})$/);
    if (item && m === "GET") return getRequest(request, env, item[1]);
    if (item && m === "PATCH") return updateRequest(request, env, item[1], email);
    const r = await officeRoute(request, env, pathname, m, email);
    if (r) return r;
  }

  if (pathname.startsWith("/api/")) return fail(404, "not-found");
  if (pathname === "/") return env.ASSETS.fetch(new Request(new URL("/index.html", url), request));
  return env.ASSETS.fetch(request);
}

/* /api/admin/... cho phần hợp đồng nội bộ. Trả null nếu không khớp route nào. */
function officeRoute(request, env, pathname, m, email) {
  const p = pathname.slice("/api/admin".length);
  let x;
  if (p === "/settings" && m === "GET") return office.getSettings(request, env);
  if ((x = p.match(/^\/settings\/(\w+)$/)) && m === "PUT") return office.putSetting(request, env, x[1], email);
  if ((x = p.match(/^\/settings\/(\w+)\/history(?:\/(\d+))?$/)) && m === "GET") return office.settingHistory(request, env, x[1], x[2]);
  if (p === "/contracts" && m === "GET") return office.listContracts(request, env);
  if (p === "/contracts" && m === "POST") return office.saveContract(request, env, email);
  if ((x = p.match(/^\/contracts\/(\d+)$/))) {
    if (m === "GET") return office.getContract(request, env, x[1]);
    if (m === "PUT") return office.saveContract(request, env, email, x[1]);
    if (m === "DELETE") return office.deleteContract(request, env, x[1], email);
  }
  if ((x = p.match(/^\/contracts\/(\d+)\/duplicate$/)) && m === "POST") return office.duplicateContract(request, env, x[1], email);
  if ((x = p.match(/^\/contracts\/(\d+)\/dossier$/)) && m === "PUT") return office.saveDossier(request, env, x[1], email);
  if ((x = p.match(/^\/contracts\/(\d+)\/maintenance$/)) && m === "POST") return office.generateMaintenance(request, env, x[1], email);
  if (p === "/maintenance" && m === "GET") return office.listMaintenance(request, env);
  if ((x = p.match(/^\/maintenance\/(\d+)$/)) && m === "PATCH") return office.updateMaintenance(request, env, x[1], email);
  if (p === "/library" && m === "GET") return office.listLibrary(request, env);
  if (p === "/library" && m === "POST") return office.addLibrary(request, env, email);
  if ((x = p.match(/^\/library\/(\d+)$/))) {
    if (m === "GET") return office.getLibraryImage(request, env, x[1]);
    if (m === "DELETE") return office.deleteLibrary(request, env, x[1], email);
  }
  if (p === "/audit" && m === "GET") return office.listAudit(request, env);
  if (p === "/backup" && m === "GET") return office.backup(request, env, email);
  if (p === "/restore" && m === "POST") return office.restore(request, env, email);
  if (p === "/ai" && m === "POST") return office.adminAi(request, env, email);
  return null;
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
    if (event.cron === "0 1 * * *") { ctx.waitUntil(sendReminders(env)); return; }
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
