/* Kiểm tra dữ liệu form ở server. Quy tắc khớp với fieldMsg() trong assets/js/main.js. */

const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const PHONE = /^(\+?84|0)\d{9,10}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const TYPES = ["quote", "contact", "feedback"];
export const STATUSES = ["new", "contacted", "quoted", "closed", "spam"];

const clean = (v, max) => {
  if (v === undefined || v === null) return "";
  if (typeof v !== "string" && typeof v !== "number") return null;
  const s = String(v).replace(CONTROL, "").replace(/\r\n?/g, "\n").trim();
  return s.length > max ? null : s;
};

const truthy = (v) => v === true || v === "on" || v === "1" || v === 1 || v === "true";

/* Mỗi trường: [tên, độ dài tối đa, bắt buộc, thông báo lỗi] */
const SPEC = {
  quote: [["building", 100], ["stops", 3], ["service", 100], ["note", 2000], ["calc", 3000], ["cfg", 2000]],
  contact: [["email", 254], ["topic", 100], ["message", 4000, true, "Vui lòng nhập nội dung tin nhắn"]],
  feedback: [["role", 120], ["text", 4000, true, "Vui lòng nhập nội dung phản hồi"]]
};

/**
 * Trả { ok: true, value } hoặc { ok: false, errors: { field: message } }.
 * value: { type, name, phone, email, rating, publishConsent, payload }
 */
export function validateSubmission(body) {
  const errors = {};
  const type = body?.type;
  if (!TYPES.includes(type)) return { ok: false, errors: { type: "Loại yêu cầu không hợp lệ" } };

  const name = clean(body.name, 80);
  if (name === null) errors.name = "Họ và tên quá dài";
  else if (!name) errors.name = "Vui lòng nhập họ và tên";

  let phone = "";
  if (type !== "feedback") {
    const raw = clean(body.phone, 20);
    phone = raw === null ? null : raw.replace(/[\s.-]/g, "");
    if (!phone) errors.phone = "Vui lòng nhập số điện thoại";
    else if (!PHONE.test(phone)) errors.phone = "Số điện thoại chưa đúng, ví dụ 0942 439 222";
  }

  const payload = {};
  for (const [field, max, required, msg] of SPEC[type]) {
    const v = clean(body[field], max);
    if (v === null) { errors[field] = "Nội dung quá dài"; continue; }
    if (required && !v) { errors[field] = msg; continue; }
    if (v) payload[field] = v;
  }

  let email = "";
  if (type === "contact" && payload.email) {
    if (!EMAIL.test(payload.email)) errors.email = "Email chưa đúng định dạng, ví dụ ten@gmail.com";
    email = payload.email;
    delete payload.email;
  }

  if (type === "quote" && payload.stops) {
    const n = Number(payload.stops);
    if (!Number.isInteger(n) || n < 2 || n > 60) errors.stops = "Số tầng cần là số nguyên từ 2 đến 60";
    else payload.stops = n;
  }

  /* cfg: cấu hình máy đọc được từ công cụ dự toán, chỉ giữ các khóa ngắn dạng chữ/số. */
  if (type === "quote" && payload.cfg) {
    let cfg = null;
    try { cfg = JSON.parse(payload.cfg); } catch { /* sai định dạng thì bỏ */ }
    if (cfg && typeof cfg === "object" && !Array.isArray(cfg)) {
      const safe = {};
      for (const [k, v] of Object.entries(cfg).slice(0, 40)) {
        if (!/^[A-Za-z]{1,20}$/.test(k)) continue;
        if (typeof v === "number" && Number.isFinite(v)) safe[k] = v;
        else if (typeof v === "string" && /^[A-Za-z0-9-]{0,30}$/.test(v)) safe[k] = v;
      }
      payload.cfg = JSON.stringify(safe);
    } else delete payload.cfg;
  }

  let rating = null;
  if (type === "feedback") {
    rating = Number(body.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) errors.rating = "Vui lòng chọn mức độ hài lòng";
  }

  if (!truthy(body.consent)) errors.consent = "Vui lòng đồng ý để Fuji ATS xử lý thông tin liên hệ";

  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    value: { type, name, phone: phone || null, email: email || null, rating, publishConsent: type === "feedback" && truthy(body.publish_consent) ? 1 : 0, payload }
  };
}

/* Ô honeypot ẩn: người thật để trống. */
export const isBot = (body) => typeof body?.website === "string" && body.website.trim() !== "";
