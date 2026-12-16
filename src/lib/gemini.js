/* Gọi Gemini ở phía máy chủ. Khóa API chỉ nằm trong secret GEMINI_API_KEY, không bao giờ gửi về trình duyệt.
   Mọi văn bản gửi đi phải qua stripPII trước: không gửi tên, số điện thoại, email, số giấy tờ, địa chỉ của khách. */

const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models/";
export const DEFAULT_MODEL = "gemini-3.5-flash-lite";

const MASK = "[đã ẩn]";

/**
 * Ẩn thông tin cá nhân khỏi văn bản: email, số điện thoại Việt Nam, dãy số dài (CCCD, tài khoản, mã số thuế),
 * và các chuỗi cụ thể truyền vào (tên khách, địa chỉ...).
 */
export function stripPII(text, known = []) {
  let s = String(text ?? "");
  for (const k of known) {
    const v = String(k ?? "").trim();
    if (v.length >= 3) s = s.split(v).join(MASK);
  }
  return s
    .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, MASK)
    .replace(/(?:\+?84|0)(?:[\s.-]?\d){8,10}/g, MASK)
    .replace(/\d(?:[\s.-]?\d){8,}/g, MASK);
}

/**
 * Gọi generateContent, yêu cầu trả JSON theo schema. Trả object đã parse, hoặc ném lỗi có .code.
 * code: not-configured | upstream | timeout | bad-output
 */
export async function generateJson(env, { system, prompt, schema, maxTokens = 1024, temperature = 0.3 }, fetchImpl = fetch, retryDelay = 1500) {
  const key = env.GEMINI_API_KEY;
  if (!key) throw Object.assign(new Error("Chưa cấu hình GEMINI_API_KEY"), { code: "not-configured" });
  const model = /^[\w.-]{1,60}$/.test(env.GEMINI_MODEL || "") ? env.GEMINI_MODEL : DEFAULT_MODEL;
  const body = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: { responseMimeType: "application/json", responseSchema: schema, temperature, maxOutputTokens: maxTokens }
  };
  let res;
  /* Thử lại một lần khi Gemini quá tải (429, 500, 503). */
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      res = await fetchImpl(ENDPOINT + model + ":generateContent", {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(25000)
      });
    } catch (e) {
      throw Object.assign(new Error("Không kết nối được Gemini"), { code: e?.name === "TimeoutError" ? "timeout" : "upstream" });
    }
    if (res.ok || ![429, 500, 503].includes(res.status) || attempt === 1) break;
    await new Promise((r) => setTimeout(r, retryDelay));
  }
  if (!res.ok) {
    const t = await res.text().catch(() => "");
    console.error("gemini", res.status, t.slice(0, 300));
    throw Object.assign(new Error(res.status === 503 || res.status === 429 ? "Gemini đang quá tải, thử lại sau ít phút." : "Gemini trả lỗi " + res.status), { code: "upstream", status: res.status });
  }
  const data = await res.json().catch(() => null);
  const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
  try {
    return JSON.parse(text);
  } catch {
    throw Object.assign(new Error("Gemini trả dữ liệu không đúng định dạng"), { code: "bad-output" });
  }
}

/* ---------- Gợi ý phối vật liệu cabin (trang công khai) ---------- */
export function styleTask(catalog, doors, handrails, userText) {
  const list = (obj) => Object.entries(obj).map(([id, v]) => `${id}: ${v.name}`).join("; ");
  const groups = ["wall", "wallPattern", "ceiling", "floor", "floorLayout"];
  const system = "Bạn là chuyên viên thiết kế nội thất cabin thang máy gia đình. Chỉ chọn mã có trong danh mục được cung cấp. Trả lời bằng tiếng Việt, ngắn gọn, không nhắc giá, không hứa hẹn bảo hành hay khuyến mại.";
  const prompt = [
    "Danh mục (mã: tên):",
    ...groups.map((g) => `${g} = ${list(catalog[g])}`),
    `door = ${list(doors)}`,
    `handrail = ${list(handrails)}`,
    "",
    "Mô tả phong cách khách muốn (có thể không đầy đủ):",
    userText,
    "",
    "Chọn một mã cho mỗi nhóm sao cho hài hòa. reason: một câu dưới 30 từ giải thích vì sao phối như vậy."
  ].join("\n");
  const str = { type: "STRING" };
  const schema = {
    type: "OBJECT",
    properties: { ...Object.fromEntries([...groups, "door", "handrail"].map((g) => [g, str])), reason: str },
    required: [...groups, "door", "handrail", "reason"]
  };
  return { system, prompt, schema, maxTokens: 400 };
}

/* Chỉ giữ mã có thật trong danh mục; lý do cắt ngắn và bỏ ký tự điều khiển. */
export function validateStyle(out, catalog, doors, handrails) {
  const pick = {};
  for (const g of ["wall", "wallPattern", "ceiling", "floor", "floorLayout"]) if (catalog[g]?.[out?.[g]]) pick[g] = out[g];
  if (doors[out?.door]) pick.door = out.door;
  if (handrails[out?.handrail]) pick.handrail = out.handrail;
  const reason = typeof out?.reason === "string" ? out.reason.replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, 240) : "";
  return Object.keys(pick).length >= 3 ? { pick, reason } : null;
}

/* ---------- Tác vụ nội bộ ---------- */
const NOTE = "Không đưa ra ý kiến pháp lý ràng buộc; chỉ nêu điểm cần bộ phận pháp chế xem lại.";

export const ADMIN_TASKS = {
  /* Rà soát hợp đồng: phát hiện mâu thuẫn, thiếu sót, chỗ chưa điền. */
  "review-contract": (text) => ({
    system: `Bạn hỗ trợ nhân viên kinh doanh công ty thang máy rà soát bản nháp hợp đồng tiếng Việt trước khi gửi pháp chế. ${NOTE} Thông tin cá nhân đã được ẩn thành [đã ẩn], không cần nhắc.`,
    prompt: `Rà soát bản hợp đồng dưới đây. Tìm: (1) chỗ mâu thuẫn giữa các điều (số tiền, tỷ lệ, thời hạn, nghĩa vụ hai bên), (2) chỗ còn [CẦN BỔ SUNG] hoặc thiếu thông tin, (3) câu chữ mơ hồ dễ gây tranh chấp. Mỗi phát hiện ghi rõ vị trí (điều, khoản) và gợi ý sửa.\n\n---\n${text}`,
    schema: {
      type: "OBJECT",
      properties: {
        summary: { type: "STRING" },
        findings: { type: "ARRAY", items: { type: "OBJECT", properties: { where: { type: "STRING" }, issue: { type: "STRING" }, suggestion: { type: "STRING" }, level: { type: "STRING", enum: ["cao", "trung bình", "thấp"] } }, required: ["where", "issue", "suggestion", "level"] } }
      },
      required: ["summary", "findings"]
    },
    maxTokens: 2048
  }),
  /* Soạn tin nhắn gửi khách (Zalo/SMS/email). */
  "draft-message": (text) => ({
    system: "Bạn soạn tin nhắn ngắn, lịch sự, xưng 'Fuji ATS' và gọi khách là 'quý khách'. Không hứa giá, không hứa miễn phí, không hứa thời gian bảo hành nếu ngữ cảnh không nêu. Không dùng biểu tượng cảm xúc.",
    prompt: `Ngữ cảnh và mục đích tin nhắn:\n${text}\n\nViết 2 phương án: một bản ngắn (dưới 60 từ, cho Zalo/SMS) và một bản đầy đủ (cho email).`,
    schema: { type: "OBJECT", properties: { short: { type: "STRING" }, long: { type: "STRING" } }, required: ["short", "long"] },
    maxTokens: 1024, temperature: 0.5
  }),
  /* Tóm tắt yêu cầu từ website và gợi ý bước tiếp theo. */
  "summarize-request": (text) => ({
    system: "Bạn giúp nhân viên kinh doanh thang máy đọc nhanh yêu cầu khách gửi qua website. Thông tin cá nhân đã được ẩn.",
    prompt: `Yêu cầu:\n${text}\n\nTóm tắt nhu cầu trong 1 đến 2 câu, liệt kê thông tin còn thiếu cần hỏi khách, và gợi ý bước tiếp theo.`,
    schema: { type: "OBJECT", properties: { summary: { type: "STRING" }, missing: { type: "ARRAY", items: { type: "STRING" } }, next: { type: "STRING" } }, required: ["summary", "missing", "next"] },
    maxTokens: 800
  })
};
