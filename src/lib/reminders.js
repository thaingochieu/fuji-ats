/* Email nhắc nhân viên lịch bảo trì trong 3 ngày tới. Gửi tới NOTIFY_TO, không gửi cho khách. */
import { buildMime } from "./notify.js";

export function reminderText(rows, adminUrl) {
  const lines = [`Lịch bảo trì trong 3 ngày tới: ${rows.length} lần`, ""];
  for (const r of rows) {
    lines.push(`${r.due_date}  ${r.lookup_code}${r.contract_no ? ` (HĐ ${r.contract_no})` : ""}  ${r.customer || ""}`);
    if (r.site_address) lines.push(`    Địa chỉ: ${r.site_address}`);
    if (r.technician) lines.push(`    Kỹ thuật: ${r.technician}`);
  }
  lines.push("", `Cập nhật kết quả: ${adminUrl}`);
  return lines.join("\n");
}

export async function sendReminders(env, today = new Date()) {
  const from = today.toISOString().slice(0, 10);
  const to = new Date(today.getTime() + 3 * 86400000).toISOString().slice(0, 10);
  const { results } = await env.DB.prepare(`SELECT m.id, m.due_date, m.technician, c.lookup_code, c.contract_no, c.customer, c.site_address
    FROM maintenance m JOIN contracts c ON c.id = m.contract_id
    WHERE m.status = 'planned' AND m.reminded_at IS NULL AND m.due_date BETWEEN ? AND ? ORDER BY m.due_date`).bind(from, to).all();
  if (!results.length) return 0;
  if (!env.NOTIFY || !env.NOTIFY_FROM || !env.NOTIFY_TO) { console.warn("reminders skipped: email not configured"); return 0; }
  const { EmailMessage } = await import("cloudflare:email");
  const raw = buildMime({ from: env.NOTIFY_FROM, to: env.NOTIFY_TO, subject: `[Nội bộ] Lịch bảo trì ${from} đến ${to}`, text: reminderText(results, "/admin/#/bao-tri") });
  await env.NOTIFY.send(new EmailMessage(env.NOTIFY_FROM, env.NOTIFY_TO, raw));
  const stamp = new Date().toISOString();
  await env.DB.batch(results.map((r) => env.DB.prepare("UPDATE maintenance SET reminded_at = ? WHERE id = ?").bind(stamp, r.id)));
  return results.length;
}
