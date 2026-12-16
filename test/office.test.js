import { describe, it, expect } from "vitest";
import { priceConfig, splitPayments, moneyWords, fillText, toBlocks, blocksToHtml, examplePricing, missingFields } from "../admin/js/engine.js";
import { blocksToDocx, crc32, zipStore } from "../admin/js/docx.js";
import { stripPII, validateStyle, generateJson, styleTask } from "../src/lib/gemini.js";
import { maintenancePlan, lookupCode, putSetting } from "../src/routes/office.js";
import { validateSubmission } from "../src/lib/validate.js";
import "../assets/js/catalog.js";
import "../assets/js/shaft.js";

const P = examplePricing();
const base = { brand: "vd", model: "vd-450", stops: 5, qty: 1, doorType: "co2", frame: "narrow", cw: "concrete", cabinMat: "inox-soc", doorMat: "inox-soc", options: [] };

describe("priceConfig", () => {
  it("prices the base model with per-floor and per-lift costs", () => {
    const r = priceConfig(base, P);
    expect(r.ok).toBe(true);
    const expectedCost = 340000000 + 5 * (4000000 + 2500000) + 5000000 + 6000000;
    expect(r.cost).toBe(expectedCost);
    expect(r.sell).toBe(Math.ceil(expectedCost / 0.85 / 1e6) * 1e6);
    expect(r.total).toBe(r.beforeVat + Math.round(r.beforeVat * 0.1));
    expect(r.profit).toBe(r.beforeVat - r.cost);
  });
  it("adds and removes stops from the base", () => {
    const up = priceConfig({ ...base, stops: 7 }, P), down = priceConfig({ ...base, stops: 3 }, P);
    expect(up.lines.find((l) => l.label.startsWith("Thêm 2")).amount).toBe(54000000);
    expect(down.lines.find((l) => l.label.startsWith("Bớt 2")).amount).toBe(-44000000);
  });
  it("applies per-floor surcharges, options, quantity and cost margin mode", () => {
    const r = priceConfig({ ...base, doorType: "co4", cw: "cast", frame: "wide3d", doorMat: "inox-vang", glass: true, options: ["ard"], qty: 2 }, { ...P, margin: { mode: "cost", pct: 10, max: 60 } });
    expect(r.ok).toBe(true);
    expect(r.cost).toBe(r.unitCost * 2);
    expect(r.sell).toBe(Math.ceil((r.cost * 1.1) / 1e6) * 1e6);
    expect(r.lines.some((l) => l.label.includes("ARD"))).toBe(true);
  });
  it("rejects bad input instead of silently fixing it", () => {
    expect(priceConfig({ ...base, stops: 1 }, P).errors[0]).toMatch(/từ 2/);
    expect(priceConfig({ ...base, stops: 9 }, { ...P, brands: [{ ...P.brands[0], models: [{ ...P.brands[0].models[0], id: "vd-450", maxStops: 8 }] }] }).ok).toBe(false);
    expect(priceConfig({ ...base, marginPct: 70 }, P).errors.join()).toMatch(/tối đa 60/);
    expect(priceConfig({ ...base, brand: "x" }, P).ok).toBe(false);
    expect(priceConfig({ ...base, discount: 9e12 }, P).ok).toBe(false);
  });
});

describe("splitPayments", () => {
  it("rounds instalments and gives the remainder to the last one", () => {
    const r = splitPayments(1234567, [30, 30, 40]);
    expect(r.ok).toBe(true);
    expect(r.amounts.reduce((a, b) => a + b, 0)).toBe(1234567);
    expect(r.amounts[0] % 1000).toBe(0);
  });
  it("blocks totals other than 100% and non-positive instalments", () => {
    expect(splitPayments(1e9, [30, 30]).ok).toBe(false);
    expect(splitPayments(1e9, [50, 60, -10]).ok).toBe(false);
    expect(splitPayments(1e9, [100, null]).ok).toBe(false);
  });
});

describe("moneyWords", () => {
  it("reads Vietnamese amounts", () => {
    expect(moneyWords(0)).toBe("Không đồng");
    expect(moneyWords(15)).toBe("Mười lăm đồng");
    expect(moneyWords(21)).toBe("Hai mươi mốt đồng");
    expect(moneyWords(105)).toBe("Một trăm linh năm đồng");
    expect(moneyWords(1000005)).toBe("Một triệu không trăm linh năm đồng");
    expect(moneyWords(450000000)).toBe("Bốn trăm năm mươi triệu đồng");
    expect(moneyWords(1234500000)).toBe("Một tỷ hai trăm ba mươi bốn triệu năm trăm nghìn đồng");
  });
  it("reads amounts of 1000 tỷ and more", () => {
    expect(moneyWords(1000000000000)).toBe("Một nghìn tỷ đồng");
    expect(moneyWords(2005000000000)).toBe("Hai nghìn không trăm linh năm tỷ đồng");
    expect(moneyWords(1000000000001)).toBe("Một nghìn tỷ không trăm linh một đồng");
  });
});

describe("templates", () => {
  it("fills placeholders and flags missing ones", () => {
    expect(fillText("Bên A: {{buyer.name}}, MST {{buyer.tax}}", { buyer: { name: "X" } })).toBe("Bên A: X, MST [CẦN BỔ SUNG: buyer.tax]");
    const blocks = toBlocks("// ghi chú\n# Tiêu đề\n## Điều 1\n- **đậm** <b>\n{{table:t}}\n---\n|sign|", { tables: { t: { head: ["a"], rows: [["<x>"]] } }, signLeft: "A", signRight: "B" });
    expect(blocks.map((b) => b.t)).toEqual(["h1", "h2", "li", "table", "break", "sign"]);
    const html = blocksToHtml(blocks);
    expect(html).toContain("<strong>đậm</strong> &lt;b&gt;");
    expect(html).toContain("&lt;x&gt;");
    expect(missingFields("a [CẦN BỔ SUNG: x.y] b")).toEqual(["x.y"]);
  });
});

describe("docx", () => {
  it("computes CRC32", () => {
    expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926);
  });
  it("writes a zip with the Word parts", () => {
    const bytes = blocksToDocx([{ t: "h1", text: "Hợp đồng" }, { t: "p", text: "A & B <c>" }, { t: "table", head: ["x", "y"], rows: [["1", "2"]] }, { t: "sign", left: "A", right: "B" }]);
    const text = new TextDecoder("latin1").decode(bytes);
    expect(bytes[0]).toBe(0x50); expect(bytes[1]).toBe(0x4b);
    for (const n of ["[Content_Types].xml", "word/document.xml", "_rels/.rels", "word/styles.xml"]) expect(text).toContain(n);
    const z = zipStore([{ name: "a.txt", data: "hi" }]);
    expect(new DataView(z.buffer).getUint32(z.length - 22, true)).toBe(0x06054b50);
  });
});

describe("shaft analyze", () => {
  const S = globalThis.FujiShaft, C = globalThis.FUJI.shaft;
  it("matches the reference case 1600 × 1600, rear counterweight, 2CO", () => {
    const r = S.analyze(C, { kind: "concrete", w: 1600, d: 1600, stops: 5, floorH: 3300, pit: 1200, oh: 3700, speed: 1 });
    expect(r.ok).toBe(true);
    const o = r.options.find((x) => x.cw === "rear" && x.door === "co2");
    expect([o.cabW, o.cabD, o.area, o.load, o.doorW]).toEqual([1200, 1000, 1.2, 450, 750]);
    expect(r.options[0].id).toBe("rear-co2");
  });
  it("explains invalid input", () => {
    const r = S.analyze(C, { kind: "concrete", w: "abc", d: -5, stops: 1 });
    expect(r.ok).toBe(false);
    expect(Object.keys(r.errors)).toEqual(expect.arrayContaining(["w", "d", "stops"]));
  });
  it("warns when PIT is too shallow", () => {
    const r = S.analyze(C, { kind: "glass", w: 1500, d: 1500, stops: 4, pit: 400, oh: 3600, speed: 1 });
    expect(r.ok).toBe(true);
    expect(r.warnings.some((w) => /PIT/.test(w.t))).toBe(true);
  });
});

describe("AI helpers", () => {
  it("strips personal data before sending", () => {
    const s = stripPII("Anh Nguyễn Văn A, 0942 439 222, a@b.vn, CCCD 001203004005, ở 12 Tô Hiệu", ["Nguyễn Văn A", "12 Tô Hiệu"]);
    expect(s).not.toMatch(/Nguyễn Văn A|0942|a@b\.vn|001203004005|Tô Hiệu/);
  });
  it("keeps only catalog ids from the model output", () => {
    const M = globalThis.FUJI.materials, doors = { inox: {}, vang: {} };
    const out = validateStyle({ wall: "vang", wallPattern: "hack", ceiling: "mica", floor: "van-go", floorLayout: "vien", door: "vang", handrail: "vang", reason: "Ấm\u0007 áp" }, M, doors, M.handrail);
    expect(out.pick).toEqual({ wall: "vang", ceiling: "mica", floor: "van-go", floorLayout: "vien", door: "vang", handrail: "vang" });
    expect(out.reason).toBe("Ấm  áp");
    expect(validateStyle({ wall: "x" }, M, doors, M.handrail)).toBeNull();
  });
  it("calls Gemini with the key in a header and parses JSON", async () => {
    let seen;
    const fake = async (url, init) => { seen = { url, init }; return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"a":1}' }] } }] })); };
    const out = await generateJson({ GEMINI_API_KEY: "k-test" }, styleTask(globalThis.FUJI.materials, { inox: { name: "x" } }, globalThis.FUJI.materials.handrail, "hiện đại"), fake);
    expect(out).toEqual({ a: 1 });
    expect(seen.url).toContain("gemini-3.5-flash-lite:generateContent");
    expect(seen.url).not.toContain("k-test");
    expect(seen.init.headers["x-goog-api-key"]).toBe("k-test");
    await expect(generateJson({}, { system: "", prompt: "", schema: {} })).rejects.toMatchObject({ code: "not-configured" });
  });
});

describe("office helpers", () => {
  it("plans maintenance dates and clamps month ends", () => {
    expect(maintenancePlan("2026-01-31", 3, 1)).toEqual(["2026-02-28", "2026-03-31", "2026-04-30"]);
    expect(maintenancePlan("2026-05-10", 1, 2)).toEqual(["2026-06-10", "2026-06-25"]);
  });
  it("makes lookup codes", () => {
    expect(lookupCode()).toMatch(/^HD[A-HJ-NP-Z2-9]{8}$/);
  });
  it("accepts the calculator fields on quote requests and cleans cfg", () => {
    const r = validateSubmission({ type: "quote", name: "A", phone: "0942439222", consent: true, calc: "Thang gia đình", cfg: JSON.stringify({ type: "gia-dinh", stops: 5, "bad key": 1, x: "<script>" }) });
    expect(r.ok).toBe(true);
    expect(JSON.parse(r.value.payload.cfg)).toEqual({ type: "gia-dinh", stops: 5 });
  });
});

describe("Gemini retry", () => {
  it("retries once on 503 and then succeeds", async () => {
    let n = 0;
    const fake = async () => (++n === 1 ? new Response("busy", { status: 503 }) : new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"ok":1}' }] } }] })));
    expect(await generateJson({ GEMINI_API_KEY: "k" }, { system: "", prompt: "", schema: {} }, fake, 1)).toEqual({ ok: 1 });
    expect(n).toBe(2);
  });
  it("does not retry on 400", async () => {
    let n = 0;
    const fake = async () => { n++; return new Response("bad", { status: 400 }); };
    await expect(generateJson({ GEMINI_API_KEY: "k" }, { system: "", prompt: "", schema: {} }, fake, 1)).rejects.toMatchObject({ code: "upstream" });
    expect(n).toBe(1);
  });
});

describe("terms setting validation", () => {
  const req = (value) => new Request("http://localhost/api/admin/settings/terms", { method: "PUT", headers: { "content-type": "application/json", origin: "http://localhost" }, body: JSON.stringify({ value }) });
  it("rejects payments that do not sum to 100", async () => {
    const res = await putSetting(req({ payments: [{ label: "a", pct: 60 }, { label: "b", pct: 30 }] }), {}, "terms", "t");
    expect(res.status).toBe(422);
  });
});
