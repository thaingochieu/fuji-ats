import { describe, it, expect } from "vitest";
import { validateSubmission, isBot } from "../src/lib/validate.js";

const quote = { type: "quote", name: "Nguyễn Văn A", phone: "0942 439 222", building: "Văn phòng", stops: "6", service: "Bảo trì định kỳ", note: "", consent: "on" };

describe("validateSubmission", () => {
  it("accepts a valid quote and normalises phone and stops", () => {
    const r = validateSubmission(quote);
    expect(r.ok).toBe(true);
    expect(r.value.phone).toBe("0942439222");
    expect(r.value.payload.stops).toBe(6);
    expect(r.value.payload.note).toBeUndefined();
  });

  it("rejects an unknown type", () => {
    expect(validateSubmission({ ...quote, type: "admin" }).errors.type).toBeTruthy();
  });

  it("requires consent", () => {
    expect(validateSubmission({ ...quote, consent: undefined }).errors.consent).toBeTruthy();
  });

  it("rejects a bad phone and out-of-range stops", () => {
    const r = validateSubmission({ ...quote, phone: "12345", stops: "99" });
    expect(Object.keys(r.errors).sort()).toEqual(["phone", "stops"]);
  });

  it("rejects over-long fields and non-string values", () => {
    expect(validateSubmission({ ...quote, note: "x".repeat(2001) }).errors.note).toBeTruthy();
    expect(validateSubmission({ ...quote, name: { $ne: 1 } }).errors.name).toBeTruthy();
  });

  it("strips control characters but keeps SQL text as plain data", () => {
    const r = validateSubmission({ ...quote, note: "'); DROP TABLE requests;--\u0000" });
    expect(r.ok).toBe(true);
    expect(r.value.payload.note).toBe("'); DROP TABLE requests;--");
  });

  it("validates contact email and message", () => {
    const base = { type: "contact", name: "B", phone: "0975862425", topic: "Khác", consent: true };
    expect(validateSubmission({ ...base, message: "" }).errors.message).toBeTruthy();
    expect(validateSubmission({ ...base, message: "Hi", email: "sai" }).errors.email).toBeTruthy();
    const ok = validateSubmission({ ...base, message: "Hi", email: "a@b.vn" });
    expect(ok.value.email).toBe("a@b.vn");
    expect(ok.value.payload.email).toBeUndefined();
  });

  it("validates feedback rating and publish consent without a phone", () => {
    const base = { type: "feedback", name: "C", text: "Tốt", consent: "on" };
    expect(validateSubmission({ ...base, rating: "6" }).errors.rating).toBeTruthy();
    const r = validateSubmission({ ...base, rating: "5", publish_consent: "on" });
    expect(r.ok).toBe(true);
    expect(r.value.phone).toBeNull();
    expect(r.value.publishConsent).toBe(1);
  });
});

describe("isBot", () => {
  it("flags a filled honeypot", () => {
    expect(isBot({ website: "http://spam" })).toBe(true);
    expect(isBot({ website: "" })).toBe(false);
    expect(isBot({})).toBe(false);
  });
});
