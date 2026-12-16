/* Mẫu văn bản mặc định và dữ liệu điền vào mẫu.
   CÁC MẪU NÀY LÀ BẢN NHÁP KỸ THUẬT, CHƯA ĐƯỢC BỘ PHẬN PHÁP CHẾ DUYỆT. Fuji ATS cần cho pháp chế rà soát trước khi dùng với khách.
   Quy ước vai trò thống nhất trong mọi văn bản: Bên A = khách hàng (bên mua, bên nhận bàn giao), Bên B = Fuji ATS (bên bán, bên bàn giao). */
import { vnd, moneyWords, splitPayments, MAT_LABEL, DOOR_LABEL, FRAME_LABEL, CW_LABEL } from "./engine.js";

const F = (typeof window !== "undefined" && window.FUJI) || {};
const co = F.company || {};

export const DEFAULT_SELLER = {
  name: co.name || "", address: co.address || "", phone: co.phones?.map((p) => p.label).join(", ") || "", email: co.email || "",
  taxCode: "", rep: "", position: "", bankAccount: "", bankName: "", accountName: ""
};

export const DEFAULT_TERMS = {
  place: "Hà Nội",
  deliveryDays: null, installDays: null, warrantyMonths: null, maintPerMonth: null,
  payments: (F.terms?.payments || []).slice(0, 3).map((p) => ({ name: p.name, when: p.when, pct: null }))
};

export const DEFAULT_ITEMS = [
  { name: "Hồ sơ kỹ thuật thang máy (lý lịch thang)", qty: 1 },
  { name: "Bản vẽ lắp đặt", qty: 1 },
  { name: "Sơ đồ mạch điện điều khiển", qty: 1 },
  { name: "Hướng dẫn sử dụng và xử lý sự cố", qty: 1 },
  { name: "Biên bản và giấy chứng nhận kiểm định", qty: 1 },
  { name: "Phiếu bảo hành", qty: 1 },
  { name: "Chứng nhận xuất xứ (CO), chất lượng (CQ) của thiết bị chính (nếu có)", qty: 1 },
  { name: "Chìa khóa cứu hộ, chìa khóa tủ điện", qty: 1 }
];

export const CONTRACT_TEMPLATE = `// Mẫu hợp đồng nháp. Chưa được pháp chế duyệt. Dòng bắt đầu bằng // không in ra.
>> **CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM**
>> **Độc lập - Tự do - Hạnh phúc**
# HỢP ĐỒNG MUA BÁN VÀ LẮP ĐẶT THANG MÁY
>> Số: {{contract.no}}
Hôm nay, ngày {{contract.date}}, tại {{contract.place}}, chúng tôi gồm:
## BÊN A (BÊN MUA): {{buyer.title}}
{{buyer.lines}}
## BÊN B (BÊN BÁN): {{seller.name}}
- Địa chỉ: {{seller.address}}
- Mã số thuế: {{seller.taxCode}}
- Điện thoại: {{seller.phone}}
- Đại diện: {{seller.rep}}, chức vụ: {{seller.position}}
- Tài khoản: {{seller.bankAccount}} tại {{seller.bankName}}
Hai bên thống nhất ký hợp đồng với các điều khoản sau:
## Điều 1. Hàng hóa, dịch vụ và giá trị hợp đồng
Bên B cung cấp, lắp đặt và bàn giao cho Bên A hệ thống thang máy tại công trình: {{site}}.
{{table:items}}
Tổng giá trị hợp đồng (đã gồm VAT {{vat.pct}}%): **{{total.number}} đồng**. Bằng chữ: {{total.words}}.
Giá trị trên đã gồm thiết bị, vận chuyển đến công trình, lắp đặt, chạy thử, kiểm định lần đầu và hướng dẫn sử dụng. Giá trị không gồm phần xây dựng hố thang, nguồn điện đến tủ điện thang và các hạng mục nêu tại Điều 5.
{{article1}}
## Điều 2. Thông số kỹ thuật
{{table:specs}}
Thông số chi tiết theo bản vẽ kỹ thuật được hai bên ký xác nhận, là phần không tách rời của hợp đồng.
## Điều 3. Thanh toán
{{table:payments}}
Hình thức thanh toán: chuyển khoản vào tài khoản của Bên B nêu trên. Bên B xuất hóa đơn giá trị gia tăng theo quy định.
## Điều 4. Tiến độ
- Bên B giao thiết bị đến công trình trong vòng {{terms.deliveryDays}} ngày kể từ ngày Bên A thanh toán đợt 1 và hai bên ký duyệt bản vẽ kỹ thuật.
- Thời gian lắp đặt, chạy thử: {{terms.installDays}} ngày kể từ khi thiết bị đến công trình và mặt bằng đủ điều kiện theo Điều 5.
- Thời gian bị chậm do Bên A chưa đủ điều kiện mặt bằng hoặc do sự kiện bất khả kháng không tính vào tiến độ của Bên B.
## Điều 5. Trách nhiệm của Bên A
- Hoàn thiện hố thang, PIT, phần trên cùng (OH), lỗ cửa tầng và móc treo theo bản vẽ kỹ thuật Bên B cung cấp.
- Cấp nguồn điện riêng có aptomat đến vị trí tủ điện thang, hệ thống tiếp địa và chiếu sáng giếng thang.
- Bố trí mặt bằng tập kết thiết bị, nguồn điện thi công; bảo quản thiết bị đã giao tại công trình.
- Thanh toán đúng hạn theo Điều 3; cử người phối hợp nghiệm thu, bàn giao.
## Điều 6. Trách nhiệm của Bên B
- Cung cấp thiết bị mới, đúng chủng loại, xuất xứ và thông số nêu tại Điều 2.
- Lắp đặt, chạy thử, phối hợp tổ chức kiểm định lần đầu (chi phí kiểm định lần đầu đã gồm trong giá trị hợp đồng).
- Đảm bảo an toàn lao động trong thời gian thi công; hướng dẫn Bên A sử dụng và xử lý tình huống thường gặp.
- Bàn giao hồ sơ thiết bị theo biên bản bàn giao tài liệu.
## Điều 7. Nghiệm thu, bàn giao
Thang máy được nghiệm thu, bàn giao sau khi có kết quả kiểm định đạt. Hai bên ký biên bản bàn giao thiết bị và biên bản bàn giao tài liệu. Từ ngày ký biên bản bàn giao, Bên A chịu trách nhiệm quản lý, vận hành thang.
## Điều 8. Bảo hành, bảo trì
- Thời gian bảo hành: {{terms.warrantyMonths}} tháng kể từ ngày bàn giao.
- Trong thời gian bảo hành, Bên B bảo trì định kỳ {{terms.maintPerMonth}} lần mỗi tháng và sửa chữa, thay thế các hư hỏng do lỗi thiết bị hoặc lắp đặt theo điều kiện bảo hành [CẦN BỔ SUNG: chi phí do bên nào chịu].
- Bảo hành không áp dụng với hư hỏng do sử dụng sai hướng dẫn, thiên tai, cháy nổ, nguồn điện không ổn định hoặc do bên thứ ba can thiệp vào thiết bị.
- Hết thời gian bảo hành, hai bên có thể ký hợp đồng bảo trì riêng.
## Điều 9. Điều khoản chung
- Hai bên cam kết thực hiện đúng hợp đồng. Mọi thay đổi phải lập thành phụ lục có chữ ký của hai bên.
- Tranh chấp phát sinh được giải quyết bằng thương lượng; không thương lượng được thì đưa ra Tòa án có thẩm quyền.
- Hợp đồng có hiệu lực từ ngày ký, lập thành 04 bản có giá trị như nhau, mỗi bên giữ 02 bản.
{{appendix}}
|sign|`;

export const QUOTE_TEMPLATE = `// Mẫu báo giá. Giá là giá tham khảo cho tới khi Fuji ATS xác nhận bằng hợp đồng.
>> **{{seller.name}}**
>> {{seller.address}} · {{seller.phone}} · {{seller.email}}
# BÁO GIÁ THANG MÁY
>> Ngày {{contract.date}}
Kính gửi: **{{buyer.title}}**
Công trình: {{site}}
Fuji ATS trân trọng gửi quý khách phương án và báo giá như sau:
{{image:cabin}}
{{table:specs}}
{{table:items}}
Tổng cộng (đã gồm VAT {{vat.pct}}%): **{{total.number}} đồng**. Bằng chữ: {{total.words}}.
- Báo giá có hiệu lực trong 30 ngày kể từ ngày lập.
- Giá chưa gồm phần xây dựng hố thang và nguồn điện đến tủ điện thang.
- Thông số và giá chính thức theo hợp đồng sau khi khảo sát thực tế.
|sign|`;

export const DOSSIER_TEMPLATE = `// Hồ sơ thiết bị và biên bản bàn giao. Bên A = khách hàng (bên nhận), Bên B = Fuji ATS (bên giao).
>> **{{seller.name}}**
# HỒ SƠ THIẾT BỊ THANG MÁY
>> Công trình: {{site}}
>> Chủ đầu tư: {{buyer.title}}
>> Hợp đồng số: {{contract.no}}
>> Mã công trình: {{contract.lookup}}
{{table:specs}}
>> Số chế tạo: {{dossier.serial}}
>> Ngày bàn giao: {{dossier.handoverDate}}
---
>> **CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM**
>> **Độc lập - Tự do - Hạnh phúc**
# BIÊN BẢN BÀN GIAO TÀI LIỆU
Căn cứ hợp đồng số {{contract.no}}. Hôm nay, ngày {{dossier.handoverDate}}, tại công trình {{site}}, chúng tôi gồm:
- **Bên A (bên nhận):** {{buyer.title}}
- **Bên B (bên giao):** {{seller.name}}, đại diện {{seller.rep}}
Bên B bàn giao cho Bên A các tài liệu sau:
{{table:docs}}
Bên A đã nhận đủ số lượng tài liệu nêu trên.
|sign|
---
>> **CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM**
>> **Độc lập - Tự do - Hạnh phúc**
# BIÊN BẢN BÀN GIAO THIẾT BỊ
Căn cứ hợp đồng số {{contract.no}} và kết quả kiểm định số {{dossier.inspectionNo}} ngày {{dossier.inspectionDate}}. Hôm nay, ngày {{dossier.handoverDate}}, tại công trình {{site}}, chúng tôi gồm:
- **Bên A (bên nhận):** {{buyer.title}}
- **Bên B (bên giao):** {{seller.name}}, đại diện {{seller.rep}}
Bên B bàn giao cho Bên A thang máy đã lắp đặt hoàn chỉnh, chạy thử và kiểm định đạt, gồm các thiết bị chính:
{{table:equipment}}
Kể từ ngày ký biên bản này, Bên A tiếp nhận quản lý, vận hành thang máy. Thời gian bảo hành tính từ ngày ký biên bản.
|sign|`;

/* ---------- Dữ liệu điền mẫu ---------- */
const dmy = (iso) => (iso && /^\d{4}-\d{2}-\d{2}/.test(iso) ? iso.slice(0, 10).split("-").reverse().join("/") : "");

export function brandModel(pricing, cfg) {
  const brand = pricing?.brands?.find((b) => b.id === cfg?.brand);
  return { brand, model: brand?.models?.find((m) => m.id === cfg?.model) };
}

export function specRows(pricing, cfg) {
  const { brand, model } = brandModel(pricing, cfg);
  const M = F.materials || {};
  const mm = (a, b) => (a && b ? `${vnd(a)} × ${vnd(b)} mm` : "");
  const opts = (cfg.options || []).map((id) => pricing?.options?.find((o) => o.id === id)?.name).filter(Boolean).join(", ");
  const look = [
    M.wall?.[cfg.wall]?.name && `vách ${M.wall[cfg.wall].name.toLowerCase()}`,
    M.wallPattern?.[cfg.wallPattern] && cfg.wallPattern !== "none" && `hoa văn ${M.wallPattern[cfg.wallPattern].name.toLowerCase()}`,
    M.ceiling?.[cfg.ceiling]?.name && `trần ${M.ceiling[cfg.ceiling].name.toLowerCase()}`,
    M.floor?.[cfg.floor]?.name && `sàn ${M.floor[cfg.floor].name.toLowerCase()}`
  ].filter(Boolean).join("; ");
  return [
    ["Hãng, model", brand && model ? `${brand.name}, ${model.name}` : ""],
    ["Tải trọng", model?.load ? `${model.load} kg` : ""],
    ["Tốc độ", model?.speed ? `${String(model.speed).replace(".", ",")} m/s` : ""],
    ["Số điểm dừng", cfg.stops ? String(cfg.stops) : ""],
    ["Số lượng thang", String(cfg.qty || 1)],
    ["Kiểu cửa", [DOOR_LABEL[cfg.doorType], cfg.doorW ? `rộng ${vnd(cfg.doorW)} mm` : ""].filter(Boolean).join(", ")],
    ["Kích thước hố thang", mm(cfg.hoW, cfg.hoD)],
    ["Kích thước cabin", mm(cfg.cabW, cfg.cabD)],
    ["PIT, OH", cfg.pit || cfg.oh ? `PIT ${cfg.pit ? vnd(cfg.pit) + " mm" : "chưa đo"}, OH ${cfg.oh ? vnd(cfg.oh) + " mm" : "chưa đo"}` : ""],
    ["Vật liệu cabin", [MAT_LABEL.cabin[cfg.cabinMat], look].filter(Boolean).join("; ")],
    ["Cửa tầng", [MAT_LABEL.door[cfg.doorMat], FRAME_LABEL[cfg.frame] && `bao che ${FRAME_LABEL[cfg.frame].toLowerCase()}`].filter(Boolean).join(", ")],
    ["Đối trọng", CW_LABEL[cfg.cw] || ""],
    ["Hố thang", cfg.glass ? "Khung thép, vách kính" : "Hố xây"],
    ["Tùy chọn", opts || "Không"]
  ].filter(([, v]) => v !== "");
}

/* Thiết bị chính bàn giao, sinh từ cấu hình. */
export function equipmentRows(pricing, cfg) {
  const { model } = brandModel(pricing, cfg);
  const stops = Number(cfg.stops) || 0, qty = Number(cfg.qty) || 1;
  const rows = [
    ["Máy kéo", model?.name || "", 1],
    ["Tủ điện điều khiển", "", 1],
    ["Cabin hoàn chỉnh", MAT_LABEL.cabin[cfg.cabinMat] || "", 1],
    ["Cửa tầng", [DOOR_LABEL[cfg.doorType], MAT_LABEL.door[cfg.doorMat]].filter(Boolean).join(", "), stops],
    ["Bảng gọi tầng", "", stops],
    ["Hệ ray dẫn hướng cabin và đối trọng", "", 1],
    ["Cáp tải, hệ puly", "", 1],
    ["Khung và khối đối trọng", CW_LABEL[cfg.cw] || "", 1],
    ["Bộ khống chế vượt tốc, bộ hãm bảo hiểm", "", 1],
    ["Giảm chấn đáy hố", "", 1]
  ];
  for (const id of cfg.options || []) {
    const o = pricing?.options?.find((x) => x.id === id);
    if (o) rows.push([o.name, "", 1]);
  }
  return rows.map(([n, s, q], i) => [String(i + 1), n, s, String(q * qty)]);
}

/**
 * Dữ liệu cho mẫu: rec = { contract_no, lookup_code, data }, set = cài đặt, price = kết quả priceConfig, dossier = data hồ sơ.
 */
export function docData(rec, set, price, dossier = {}) {
  const d = rec.data || {}, b = d.buyer || {}, cfg = d.config || {};
  const seller = { ...DEFAULT_SELLER, ...(set.seller || {}) };
  const terms = { ...DEFAULT_TERMS, ...(set.terms || {}), ...(d.terms || {}) };
  const pricing = set.pricing || {};
  const isCo = b.kind === "company";
  const need = (v, key) => (v ? v : `[CẦN BỔ SUNG: buyer.${key}]`);
  const buyerLines = isCo
    ? [`Địa chỉ: ${need(b.address, "address")}`, `Mã số thuế: ${need(b.taxCode, "taxCode")}`, `Đại diện: ${need(b.rep, "rep")}, chức vụ: ${need(b.position, "position")}`, `Điện thoại: ${need(b.phone, "phone")}`]
    : [`Số CCCD: ${need(b.idNo, "idNo")}${b.idDate ? `, cấp ngày ${dmy(b.idDate)}` : ""}${b.idPlace ? ` tại ${b.idPlace}` : ""}`, `Địa chỉ: ${need(b.address, "address")}`, `Điện thoại: ${need(b.phone, "phone")}`];

  const tables = {};
  tables.specs = { head: ["Thông số", "Nội dung"], rows: specRows(pricing, cfg), widths: [3000, 6000] };
  if (price?.ok) {
    const { model } = brandModel(pricing, cfg);
    const unit = Math.round(price.sell / price.qty);
    const rows = [
      ["1", `Thang máy ${model?.name || ""}, ${cfg.stops} điểm dừng, trọn gói cung cấp, lắp đặt, kiểm định lần đầu`, String(price.qty), vnd(unit), vnd(price.sell)]
    ];
    if (price.discount) rows.push({ cells: ["", "Chiết khấu", "", "", "-" + vnd(price.discount)] });
    rows.push({ cells: ["", "Cộng trước thuế", "", "", vnd(price.beforeVat)], strong: true });
    rows.push({ cells: ["", `Thuế VAT ${price.vatPct}%`, "", "", vnd(price.vat)] });
    rows.push({ cells: ["", "Tổng cộng", "", "", vnd(price.total)], strong: true });
    tables.items = { head: ["STT", "Hạng mục", "SL", "Đơn giá (đ)", "Thành tiền (đ)"], rows, align: ["", "", "r", "r", "r"], widths: [600, 4400, 600, 1700, 1700] };
  } else {
    tables.items = { head: ["STT", "Hạng mục", "Thành tiền (đ)"], rows: [["1", "[CẦN BỔ SUNG: cấu hình và giá]", ""]], widths: [600, 6400, 2000] };
  }
  const pays = Array.isArray(d.payments) && d.payments.length ? d.payments : terms.payments;
  const split = price?.ok ? splitPayments(price.total, pays.map((p) => p.pct)) : { ok: false, amounts: [] };
  tables.payments = {
    head: ["Đợt", "Thời điểm", "Tỷ lệ", "Số tiền (đ)"], align: ["", "", "r", "r"], widths: [1300, 4300, 1000, 2400],
    rows: pays.map((p, i) => [p.name || `Đợt ${i + 1}`, p.when || "[CẦN BỔ SUNG]", p.pct ? `${p.pct}%` : "[CẦN BỔ SUNG]", split.ok ? vnd(split.amounts[i]) : "[CẦN BỔ SUNG]"])
  };
  const docs = Array.isArray(dossier.docs) && dossier.docs.length ? dossier.docs : (Array.isArray(set.items_template) ? set.items_template : DEFAULT_ITEMS);
  tables.docs = { head: ["STT", "Tài liệu", "Số lượng", "Ghi chú"], widths: [700, 5500, 1200, 1600], align: ["", "", "r", ""],
    rows: docs.map((x, i) => [String(i + 1), x.name, String(x.qty ?? 1), x.note || ""]) };
  tables.equipment = { head: ["STT", "Thiết bị", "Quy cách", "Số lượng"], widths: [700, 4000, 3100, 1200], align: ["", "", "", "r"],
    rows: Array.isArray(dossier.equipment) && dossier.equipment.length ? dossier.equipment.map((r, i) => [String(i + 1), r[1] ?? r.name, r[2] ?? r.spec ?? "", String(r[3] ?? r.qty ?? "")]) : equipmentRows(pricing, cfg) };

  const repLine = (role, name, rep) => `**${role}**\n(Ký, ghi rõ họ tên${role.includes("B") ? ", đóng dấu" : ""})\n\n\n\n${rep || name || ""}`;
  return {
    seller, terms, site: d.site || "",
    buyer: { ...b, title: b.name || "", lines: buyerLines.map((l) => "- " + l).join("\n") },
    contract: { no: rec.contract_no || "", date: dmy(d.signDate) || "....../....../.........", place: d.signPlace || terms.place || "", lookup: rec.lookup_code || "" },
    total: price?.ok ? { number: vnd(price.total), words: moneyWords(price.total) } : {},
    vat: { pct: price?.ok ? price.vatPct : (pricing.vat ?? 10) },
    article1: d.article1 || "", appendix: d.appendix || "",
    dossier: { ...dossier, handoverDate: dmy(dossier.handoverDate || d.handoverDate), inspectionDate: dmy(dossier.inspectionDate) },
    tables,
    signLeft: repLine("ĐẠI DIỆN BÊN A", b.name, isCo ? b.rep : b.name),
    signRight: repLine("ĐẠI DIỆN BÊN B", seller.name, seller.rep)
  };
}

/* Mẫu có dòng "{{buyer.lines}}" chứa nhiều dòng gạch đầu dòng: tách trước khi chuyển khối. */
export function expandTemplate(tpl, data) {
  return String(tpl).split(/\r?\n/).filter((l) => !l.trim().startsWith("//")).map((l) => (l.trim() === "{{buyer.lines}}" ? data.buyer.lines : l))
    .map((l) => (/^\{\{(article1|appendix)\}\}$/.test(l.trim()) ? (data[l.trim().slice(2, -2)] || "") : l)).join("\n");
}
