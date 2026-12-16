/* Email báo cho Fuji ATS khi có yêu cầu mới (Cloudflare Email Routing, binding NOTIFY). */

const TYPE_LABEL = { quote: "Yêu cầu báo giá", contact: "Liên hệ", feedback: "Phản hồi khách hàng" };
const FIELD_LABEL = {
  building: "Loại công trình", stops: "Số tầng dừng", service: "Nhu cầu", note: "Ghi chú",
  topic: "Chủ đề", message: "Nội dung", role: "Công trình, khu vực", text: "Nội dung phản hồi", calc: "Cấu hình dự toán"
};
const RATING = { 5: "Rất hài lòng", 4: "Hài lòng", 3: "Bình thường", 2: "Chưa hài lòng", 1: "Không hài lòng" };

const b64utf8 = (s) => {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
};
const wrap76 = (s) => s.replace(/.{1,76}/g, "$&\r\n");
const headerSafe = (s) => String(s).replace(/[\r\n]+/g, " ");

export function notificationText(rec, adminUrl) {
  const lines = [
    `${TYPE_LABEL[rec.type]} mới từ website`,
    "",
    `Mã: ${rec.code}`,
    `Họ tên: ${rec.name}`
  ];
  if (rec.phone) lines.push(`Điện thoại: ${rec.phone}`);
  if (rec.email) lines.push(`Email: ${rec.email}`);
  if (rec.rating) lines.push(`Mức độ hài lòng: ${RATING[rec.rating]}`);
  if (rec.type === "feedback") lines.push(`Đồng ý công bố: ${rec.publishConsent ? "Có" : "Không"}`);
  for (const [k, v] of Object.entries(rec.payload)) if (k !== "cfg") lines.push(`${FIELD_LABEL[k] || k}: ${v}`);
  lines.push("", `Xem và cập nhật trạng thái: ${adminUrl}`);
  return lines.join("\n");
}

export function buildMime({ from, to, subject, text, date = new Date() }) {
  const domain = from.split("@")[1] || "localhost";
  return [
    `From: Website Fuji ATS <${headerSafe(from)}>`,
    `To: ${headerSafe(to)}`,
    `Subject: =?UTF-8?B?${b64utf8(headerSafe(subject))}?=`,
    `Date: ${date.toUTCString()}`,
    `Message-ID: <${crypto.randomUUID()}@${domain}>`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    wrap76(b64utf8(text))
  ].join("\r\n");
}

export async function sendNotification(env, rec, origin) {
  if (!env.NOTIFY || !env.NOTIFY_FROM || !env.NOTIFY_TO) {
    console.warn("notify skipped: email binding or addresses not configured");
    return false;
  }
  const { EmailMessage } = await import("cloudflare:email");
  const subject = `[Website] ${TYPE_LABEL[rec.type]} ${rec.code} - ${rec.name}`;
  const raw = buildMime({ from: env.NOTIFY_FROM, to: env.NOTIFY_TO, subject, text: notificationText(rec, origin + "/admin/#" + rec.code) });
  await env.NOTIFY.send(new EmailMessage(env.NOTIFY_FROM, env.NOTIFY_TO, raw));
  return true;
}
